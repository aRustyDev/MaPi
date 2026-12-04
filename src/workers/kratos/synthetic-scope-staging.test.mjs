import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const browser=JSON.parse(await readFile('src/workers/kratos/wrangler.private-browser-staging.jsonc','utf8'));
const scopeConfig=JSON.parse(await readFile('src/workers/kratos/wrangler.synthetic-scope-staging.jsonc','utf8'));
for(const config of [browser,scopeConfig]) {assert.equal(config.workers_dev,false);assert.equal(config.preview_urls,false);assert.equal(config.routes,undefined);}
assert.deepEqual(browser.services.map(s=>[s.binding,s.service,s.entrypoint??null]),[['KRATOS','mapi-kratos-staging-ingress',null],['IDENTITY_OWNERS','mapi-kratos-identity-owner-candidate','IdentityOwner']]);
const browserBundle=await build({entryPoints:['src/workers/kratos/private-browser.mjs'],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
const bundle=await build({entryPoints:['src/workers/kratos/synthetic-scope-staging.mjs'],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
const caller=`export default {async fetch(req,env){const p=new URL(req.url).pathname;if(p==='/init'){try{return Response.json(await env.BOOT.initialize(await req.text()));}catch{return new Response(null,{status:403});}} if(p==='/resolve')return Response.json(await env.REGISTRY.getByName('projects').resolve('https://localhost:18476')); if(p==='/login')return env.BROWSER.fetch(new Request('https://localhost:18476/login')); if(p==='/foreign')return env.BROWSER.fetch(new Request('https://foreign.invalid/login')); if(p==='/flow')return env.BROWSER.fetch(new Request('https://localhost:18476/__nextgen/flows',{method:'POST',headers:{origin:'https://localhost:18476','content-type':'application/json'},body:JSON.stringify({project_id:'proj_mapi_synthetic_143',purpose:'login'})})); if(p==='/binding')return Response.json(await env.BINDINGS.getByName('private').lookup('proj_mapi_synthetic_143')); return new Response(null,{status:404});}}`;
const token='test-only-token-0123456789-abcdef0123456789';
const temp=await mkdtemp(join(tmpdir(),'mapi-scope-stage-'));let mf;
try {
  mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,durableObjectsPersist:temp,telemetry:{enabled:false},workers:[
    {name:'caller',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'caller.mjs',contents:caller}],serviceBindings:{BOOT:{name:'scope',entrypoint:'SyntheticBootstrap'},BROWSER:'browser'},durableObjects:{REGISTRY:{className:'ProjectRegistry',scriptName:'scope'},BINDINGS:{className:'SyntheticScopeBindings',scriptName:'scope'}}},
    {name:'browser',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'browser.mjs',contents:browserBundle.outputFiles[0].text}],bindings:{KRATOS_DATABASE:'kratos-staging-synthetic-143'},durableObjects:{REGISTRY:{className:'ProjectRegistry',scriptName:'scope'},BINDINGS:{className:'SyntheticScopeBindings',scriptName:'scope'},SESSIONS:{className:'SessionStore',useSQLite:true},BROWSER:{className:'PrivateBrowser',useSQLite:true}},serviceBindings:{IDENTITY_OWNERS:{name:'mock-owner',entrypoint:'Owner'},ASSETS:async()=>new Response('asset'),KRATOS:async req=>{const p=new URL(req.url).pathname;if(p==='/self-service/login/browser')return new Response(null,{status:303,headers:{location:'/login?flow=12345678-1234-1234-1234-123456789abc','set-cookie':'csrf_token=synthetic; Path=/'}});if(p==='/self-service/login/flows')return Response.json({type:'browser',ui:{nodes:[{attributes:{name:'csrf_token',value:'synthetic'}}]}});return new Response(null,{status:404});}}},
    {name:'mock-owner',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'owner.mjs',contents:`import {WorkerEntrypoint} from 'cloudflare:workers';export class Owner extends WorkerEntrypoint {lookup(){return null;}} export default {fetch(){return new Response(null,{status:404});}};`}]},
    {name:'scope',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'scope.mjs',contents:bundle.outputFiles[0].text}],bindings:{SYNTHETIC_BOOTSTRAP_TOKEN:token},durableObjects:{REGISTRY:{className:'ProjectRegistry',useSQLite:true},BINDINGS:{className:'SyntheticScopeBindings',useSQLite:true},NEXTGEN_APPLICATION:{className:'SyntheticProjectOwner',useSQLite:true}}}
  ]}));await mf.ready;
  const init=token=>mf.dispatchFetch('http://fixture.test/init',{method:'POST',body:token});
  assert.equal((await init('wrong-token-0123456789-abcdef0123456789')).status,403);
  assert.equal(await (await mf.dispatchFetch('http://fixture.test/resolve')).json(),null);
  assert.equal((await init(token)).status,200);assert.equal((await init(token)).status,200);
  const route=await (await mf.dispatchFetch('http://fixture.test/resolve')).json();assert.deepEqual([route.state,route.project_id,route.generation],['active','proj_mapi_synthetic_143',1]);
  const row=await (await mf.dispatchFetch('http://fixture.test/binding')).json();assert.deepEqual([row.org_id,row.database_id,row.schema_id,row.schema_version],['org-mapi-synthetic-143','kratos-staging-synthetic-143','default',1]);
  assert.equal((await mf.dispatchFetch('http://fixture.test/login')).status,200);assert.equal((await mf.dispatchFetch('http://fixture.test/foreign')).status,403);assert.equal((await mf.dispatchFetch('http://fixture.test/flow')).status,201);
  const direct=await mf.getWorker('scope');assert.equal((await direct.fetch('http://scope.test/')).status,404);
  console.log('PASS private synthetic scope bootstrap: denied token, idempotent activation, exact route and private-only service');
} finally {await mf?.dispose();await rm(temp,{recursive:true,force:true});}
