export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, app: "Bolluca ColdTrack", device: "D25-0868" });
    }
    if (url.pathname === "/api/latest" && request.method === "GET") {
      const row = await env.DB.prepare(
        "SELECT fridge_c, ambient_c, humidity_pct, recorded_at FROM readings ORDER BY id DESC LIMIT 1"
      ).first();
      return row ? json(row) : json({ error: "no_readings_yet" }, 404);
    }
    if (url.pathname === "/api/history" && request.method === "GET") {
      const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 24)));
      const result = await env.DB.prepare(
        "SELECT fridge_c, ambient_c, humidity_pct, recorded_at FROM readings ORDER BY id DESC LIMIT ?"
      ).bind(limit).all();
      return json(result.results || []);
    }
    if (url.pathname === "/api/ingest" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";
      if (!env.INGEST_TOKEN || auth !== `Bearer ${env.INGEST_TOKEN}`) {
        return json({ error: "unauthorized" }, 401);
      }
      let d;
      try { d = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
      const fridge = Number(d.fridge_c);
      const ambient = d.ambient_c == null ? null : Number(d.ambient_c);
      const humidity = d.humidity_pct == null ? null : Number(d.humidity_pct);
      if (!Number.isFinite(fridge) || (ambient !== null && !Number.isFinite(ambient)) ||
          (humidity !== null && !Number.isFinite(humidity))) {
        return json({ error: "invalid_reading" }, 400);
      }
      const recordedAt = d.recorded_at || new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO readings (fridge_c, ambient_c, humidity_pct, recorded_at, source) VALUES (?, ?, ?, ?, ?)"
      ).bind(fridge, ambient, humidity, recordedAt, "local-bridge").run();
      return json({ ok: true, recorded_at: recordedAt }, 201);
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "not_found" }, 404);
    return env.ASSETS.fetch(request);
  }
};
function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status, headers: { "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
}