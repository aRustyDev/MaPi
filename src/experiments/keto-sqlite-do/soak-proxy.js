// Local-only bridge; never deploy this Worker. The remote service remains private.
export default {
  async fetch(request, env) {
    if (request.method === "GET" && new URL(request.url).pathname === "/health") return new Response("ok");
    const path = new URL(request.url).pathname;
    if (!((request.method === "PATCH" && path === "/admin/relation-tuples") ||
      (request.method === "POST" && path === "/relation-tuples/check/openapi"))) return new Response(null, { status: 404 });
    const project = request.headers.get("x-keto-fixture-project");
    if (!project || !/^[a-f0-9]{32}-t[01]p[01]$/.test(project)) return new Response(null, { status: 400 });
    return env.KETO.fetch(`https://private${path}`, {
      method: request.method,
      headers: { "content-type": "application/json", "x-keto-fixture-project": project },
      body: request.body,
    });
  },
};
