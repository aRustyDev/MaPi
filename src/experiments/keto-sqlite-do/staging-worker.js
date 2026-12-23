import { KetoGraph } from "./worker.js";
import { fixtureGraph } from "./fixture-project.js";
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
    const name = fixtureGraph(request.headers.get("x-keto-fixture-project"));
    if (name === null) return new Response(null, { status: 400 });
    // Only cancellation observed before dispatch is a known no-op. Once the RPC
    // is dispatched, resolve an ambiguous mutation by retrying its operation ID.
    if (request.signal.aborted) return new Response(null, { status: 503 });
    const graph = env.GRAPH.getByName(name);
    // Only the isolated sender has opted in to AbortSignal RPC. Keep the
    // deployed call shape unchanged. Never take a cancellation token from HTTP.
    const local = env.KETO_LOCAL_CANCELLATION === "1";
    // The isolated profile owns the deadline. Never let a missed native
    // disconnect authorize an unbounded attempt or a late response.
    const stop = local ? AbortSignal.any([request.signal, AbortSignal.timeout(1500)]) : request.signal;
    const signals = local ? [stop] : [];
    const result = request.method === "PATCH"
      ? await graph.patch(body, undefined, request.headers.get("idempotency-key"), ...signals)
      : await graph.check(body, ...(local ? [undefined, ...signals] : []));
    if (local && result.status === 200 && result.allowed &&
        (stop.aborted || !await graph.current(result.generation))) {
      return new Response(null, { status: 503 });
    }
    // On the local cancellation profile, fence changes while the first
    // authority reply was in flight. This second read cannot make RPC and
    // response delivery atomic. Keep that remaining interval explicit.
    if (local && result.status === 200 && result.allowed &&
        (stop.aborted || !await graph.current(result.generation))) {
      return new Response(null, { status: 503 });
    }
    if (stop.aborted) return new Response(null, { status: 503 });
    return result.status === 200 ? Response.json({ allowed: result.allowed }) : new Response(null, { status: result.status });
  },
};
