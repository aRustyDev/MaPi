// Local Wrangler dev proxy; never deploy this Worker.
export default { fetch(request, env) {
  if (new URL(request.url).origin !== 'http://127.0.0.1:8788') return new Response(null, { status: 404 });
  return env.KRATOS.fetch(request, { signal: AbortSignal.any([request.signal]) });
} };
