import { readBoundedText } from "../worker/request-body.js";

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !b || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

// Deploy only for isolated staging races. ENGINE is a private service binding,
// GATE_SECRET is a high-entropy Worker secret, and the gate is deleted after use.
export default {
  async fetch(request, env) {
    if (request.method !== "POST" || typeof env.GATE_SECRET !== "string" || env.GATE_SECRET.length < 32 ||
        !sameSecret(request.headers.get("authorization"), `Bearer ${env.GATE_SECRET}`)) {
      return new Response(null, { status: 404 });
    }
    try {
      const args = JSON.parse(await readBoundedText(request, 8192));
      const result = await env.ENGINE.testFence(args.identity, args.operation, args.phase, args.state);
      return Response.json(result, { headers: { "cache-control": "no-store" } });
    } catch {
      return new Response(null, { status: 503 });
    }
  },
};
