// Local operator proxy only. The private service validates the bootstrap token.
export default { async fetch(request, env) {
  const url=new URL(request.url);
  if(url.origin!=='http://127.0.0.1:18789' || url.pathname!=='/initialize' || url.search || request.method!=='POST') return new Response(null,{status:404});
  const token=request.headers.get('authorization') || '';
  if(token.length>512) return new Response(null,{status:403});
  try { await env.BOOTSTRAP.initialize(token);return new Response(null,{status:204,headers:{'cache-control':'no-store'}}); }
  catch { return new Response(null,{status:403,headers:{'cache-control':'no-store'}}); }
} };
