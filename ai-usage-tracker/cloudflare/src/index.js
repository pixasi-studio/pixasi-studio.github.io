const cors = {
  "Access-Control-Allow-Origin": "https://pixasi-studio.github.io",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
};
const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" }
});
const authorized = (request, token) => !!token && request.headers.get("Authorization") === "Bearer " + token;
const isoNow = () => new Date().toISOString();

async function latest(env) {
  const row = await env.DB.prepare(
    "SELECT id, captured_at, source, payload_json FROM usage_snapshots ORDER BY id DESC LIMIT 1"
  ).first();
  if (!row) return null;
  let payload;
  try { payload = JSON.parse(row.payload_json); } catch { return null; }
  const age = Math.max(0, Math.floor((Date.now() - Date.parse(row.captured_at))/1000));
  return {
    ...payload,
    cloud: {
      status: age <= 150 ? "live" : "stale",
      last_seen: row.captured_at,
      age_seconds: age,
      source: row.source,
      verified: true
    }
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ok:true, service:"AI Usage Tracker Cloud", time:isoNow()});
    }
    if (url.pathname === "/api/ingest" && request.method === "POST") {
      if (!authorized(request, env.INGEST_TOKEN)) return json({error:"unauthorized"},401);
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_json"},400); }
      if (!body || !Array.isArray(body.groups) || body.groups.length > 100) return json({error:"invalid_usage_payload"},422);
      const capturedAt = body.updated_at && !Number.isNaN(Date.parse(body.updated_at)) ? new Date(body.updated_at).toISOString() : isoNow();
      const source = String(body.source || "agy usage --json").slice(0,100);
      const result = await env.DB.prepare(
        "INSERT INTO usage_snapshots (captured_at, source, payload_json) VALUES (?, ?, ?)"
      ).bind(capturedAt, source, JSON.stringify(body)).run();
      await env.DB.prepare("INSERT INTO tracker_meta(key,value) VALUES('last_ingest',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
        .bind(capturedAt).run();
      return json({ok:true, id:result.meta?.last_row_id ?? null, captured_at:capturedAt});
    }
    if (url.pathname === "/api/usage" && request.method === "GET") {
      if (!authorized(request, env.READ_TOKEN)) return json({error:"unauthorized"},401);
      const data = await latest(env);
      if (!data) return json({error:"no_mac_snapshot_yet",message:"Start the Mac collector once to publish the first verified quota reading."},404);
      return json(data);
    }
    if (url.pathname === "/api/history" && request.method === "GET") {
      if (!authorized(request, env.READ_TOKEN)) return json({error:"unauthorized"},401);
      const limit = Math.min(500, Math.max(1, Number(url.searchParams.get("limit")) || 100));
      const rows = await env.DB.prepare(
        "SELECT id,captured_at,source,payload_json FROM usage_snapshots ORDER BY id DESC LIMIT ?"
      ).bind(limit).all();
      const items = (rows.results || []).map(row => {
        try {
          const p = JSON.parse(row.payload_json);
          return {id:row.id,captured_at:row.captured_at,source:row.source,groups:p.groups || []};
        } catch { return null; }
      }).filter(Boolean);
      return json({items});
    }
    return json({error:"not_found"},404);
  },
  async scheduled(controller, env) {
    // Scheduled maintenance only. Never fabricate fresh quota readings.
    await env.DB.prepare("DELETE FROM usage_snapshots WHERE julianday(captured_at) < julianday('now','-45 days')").run();
    await env.DB.prepare("INSERT INTO tracker_meta(key,value) VALUES('last_maintenance',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .bind(isoNow()).run();
  }
};
