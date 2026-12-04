// Local Wrangler dev proxy; never deploy this Worker.
export default { fetch(request, env) {
  const url = new URL(request.url);
  if (url.origin !== 'http://127.0.0.1:8789' || request.method !== 'DELETE' || !/^\/sessions\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(url.pathname) || url.search) return new Response(null, { status: 404 });
  return env.KRATOS_ADMIN.fetch(request);
} };
