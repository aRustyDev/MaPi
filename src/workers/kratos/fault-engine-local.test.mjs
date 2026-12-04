import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const project='proj_fault_'+'a'.repeat(24),origin='http://127.0.0.1:18882',flowId='11111111-1111-1111-1111-111111111111';let down=false;
const bundle=await build({entryPoints:['src/workers/kratos/fault-engine-local.mjs'],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
const runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'fault',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],durableObjects:{BROWSER:{className:'OutageBrowser',useSQLite:true},SESSIONS:{className:'SessionStore',useSQLite:true}},bindings:{PROJECT:project,ORIGIN:'https://localhost:18478'},serviceBindings:{ENGINE:async req=>{
  assert.equal(new URL(req.url).origin,'http://127.0.0.1:8788');if(down)return new Response(null,{status:503});
  const path=new URL(req.url).pathname;
  if(path==='/self-service/login/browser')return new Response(null,{status:303,headers:{location:'http://127.0.0.1:8788/login?flow='+flowId,'set-cookie':'csrf_token=synthetic; Path=/'}});
  if(path==='/self-service/login/flows')return Response.json({type:'browser',ui:{nodes:[{attributes:{name:'csrf_token',value:'synthetic'}}]}});
  if(path==='/self-service/login')return Response.json({session:{active:true}},{headers:{'set-cookie':'ory_kratos_session=synthetic; Path=/'}});
  if(path==='/sessions/whoami')return Response.json({id:'session',active:true,identity:{id:'identity',state:'active'},expires_at:'2099-01-01T00:00:00Z'});
  return new Response(null,{status:404});
}}}]}));
try {
  await runtime.ready;
  const request=(path,body,cookie='')=>runtime.dispatchFetch(origin+path,{method:body?'POST':'GET',headers:{...(body?{origin,'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
  let response=await request('/session');assert.deepEqual(await response.json(),{status:'unauthenticated'});
  response=await runtime.dispatchFetch(origin+'/__nextgen/flows',{method:'POST',headers:{origin:'https://foreign.invalid'}});assert.equal(response.status,403);
  response=await runtime.dispatchFetch('http://127.0.0.1:18883/session');assert.equal(response.status,404);
  async function start(){const r=await request('/__nextgen/flows',{project_id:project,purpose:'login'});assert.equal(r.status,201);return {id:(await r.json()).id,cookie:r.headers.get('set-cookie').split(';')[0]};}
  const flow=await start(),pending=await start();response=await request('/__nextgen/flows/'+flow.id+'/submit',{action:'submit',fields:{identifier:'fixture@example.invalid',password:'synthetic'}},flow.cookie);assert.equal(response.status,200);const completed=await response.json();
  response=await request('/__nextgen/sessions/exchange?project_id='+project,{handoff_token:completed.handoff_token},flow.cookie);assert.equal(response.status,200);const session=response.headers.get('set-cookie').split(';')[0];
  assert.deepEqual(await (await request('/session',null,session)).json(),{status:'active'});down=true;
  assert.deepEqual(await (await request('/session',null,session)).json(),{status:'unavailable'});
  response=await request('/__nextgen/flows/'+pending.id+'/submit',{action:'submit',fields:{identifier:'fixture@example.invalid',password:'synthetic'}},pending.cookie);assert.equal(response.status,502);assert.equal((await response.json()).code,'flow.unavailable');
  down=false;assert.deepEqual(await (await request('/session',null,session)).json(),{status:'active'});
  console.log('PASS local fault adapter flow, typed outage, scope and recovery');
} finally {await runtime.dispose();}
