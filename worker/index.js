const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function authorized(request, env) {
  if (!env.API_SECRET) return true;
  return request.headers.get("Authorization") === `Bearer ${env.API_SECRET}`;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }

    if (!authorized(request, env)) {
      return json({ error: "Unauthorized" }, 401);
    }

    // GET /api/entries
    if (pathname === "/api/entries" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM entries ORDER BY datetime DESC"
      ).all();
      return json(results);
    }

    // POST /api/entries
    if (pathname === "/api/entries" && request.method === "POST") {
      const { id, datetime, systolic, diastolic, pulse } = await request.json();
      await env.DB.prepare(
        "INSERT OR REPLACE INTO entries (id, datetime, systolic, diastolic, pulse) VALUES (?, ?, ?, ?, ?)"
      )
        .bind(id, datetime, systolic, diastolic, pulse ?? null)
        .run();
      return json({ ok: true });
    }

    // DELETE /api/entries/:id
    const del = pathname.match(/^\/api\/entries\/(.+)$/);
    if (del && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM entries WHERE id = ?")
        .bind(del[1])
        .run();
      return json({ ok: true });
    }

    return json({ error: "Not found" }, 404);
  },
};
