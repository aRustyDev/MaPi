import { KetoGraph } from "./worker.js";
export { KetoGraph };

// This entry point accepts only calls from a service binding. The graph name and
// failure behavior are fixed by the service, never selected by its caller.
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!((request.method === "PATCH" && path === "/admin/relation-tuples") ||
          (request.method === "POST" && path === "/relation-tuples/check/openapi"))) {
      return new Response(null, { status: 404 });
    }
    let body;
    try { body = await request.json(); } catch { return new Response(null, { status: 400 }); }
    // The selector is restricted to synthetic fixture objects. Calls without a
    // selector retain the original smoke namespace and storage identity.
    const fixture = request.headers.get("x-keto-fixture-project");
    if (fixture !== null && !/^[a-f0-9]{32}-t[01]p[01]$/.test(fixture)) return new Response(null, { status: 400 });
    const graph = env.GRAPH.getByName(fixture === null ? "staging-smoke" : `soak-${fixture}`);
    const result = request.method === "PATCH" ? await graph.patch(body) : await graph.check(body);
    return result.status === 200 ? Response.json({ allowed: result.allowed }) : new Response(null, { status: result.status });
  },
};
