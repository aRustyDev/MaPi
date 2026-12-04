// Loopback Wrangler proxy only. Bind OPERATOR to a private KratosOperator
// entrypoint; never deploy this proxy or expose its listener.
export default {async fetch(request,env){
  const url=new URL(request.url), port=String(env.LOCAL_PORT||'');
  if(!['18880','18881'].includes(port) || url.origin!==`http://127.0.0.1:${port}` || url.pathname!=='/read' || url.search || request.method!=='POST' || !/^proj_[A-Za-z0-9_-]{1,120}$/.test(env.PROJECT_ID||'')) return new Response(null,{status:404});
  const operator=request.headers.get('authorization')||'';
  if(!/^[A-Za-z0-9_-]{43}$/.test(operator))return Response.json({status:'denied'},{status:403,headers:{'cache-control':'no-store'}});
  try {
    const result=await env.OPERATOR.read({projectId:env.PROJECT_ID,operator,action:'list',limit:1,cursor:''});
    const status=result?.status==='ok' && Array.isArray(result.identities) ? 'ok' : result?.status==='denied' ? 'denied' : 'unavailable';
    return Response.json(status==='ok'?{status,projectId:env.PROJECT_ID}:{status},{headers:{'cache-control':'no-store'}});
  } catch {return Response.json({status:'unavailable'},{status:503,headers:{'cache-control':'no-store'}});}
}};
