// Local Wrangler proxy only. Never deploy or expose this listener.
export default { async fetch(request, env) {
  const url=new URL(request.url);
  if (url.origin!=='http://127.0.0.1:18788' || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(url.pathname)) return new Response(null,{status:404});
  const target=new URL(url.pathname+url.search,'https://localhost:18476');
  if (target.origin!=='https://localhost:18476') return new Response(null,{status:404});
  return env.BROWSER.fetch(new Request(target,request));
} };
