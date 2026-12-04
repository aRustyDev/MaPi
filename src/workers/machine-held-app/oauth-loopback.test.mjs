import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import relay from './oauth-loopback.js';
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = timingSafeEqual;
const token='a'.repeat(64), rows=[{projectId:'proj_a',origin:'https://a.machine-stage.invalid'},{projectId:'proj_b',origin:'https://b.machine-stage.invalid'}];
const calls=[];
const env={HELD_APP_LOOPBACK_TOKEN:token,HELD_APP_LOOPBACK_SCOPE:JSON.stringify(rows),APP:{fetch:async r=>{calls.push(r);return new Response(null,{status:204});}},EVIDENCE:{read:async()=>({ok:true})}};
const send=(path,options={},e=env)=>relay.fetch(new Request('http://127.0.0.1:8788'+path,{...options,headers:{'x-fixture-gate':token,...options.headers}}),e);
test('forwards exact OAuth and flow routes for the selected project',async()=>{
 calls.length=0;
 for(const [path,method] of [['/a/_mapi/admin/oidc/init','POST'],['/b/_mapi/admin/oidc/clients','POST'],['/a/_mapi/admin/users','POST'],['/a/oauth/proj_a/authorize?state=x','GET'],['/b/oauth/proj_b/token','POST'],['/a/oauth/proj_a/userinfo','GET'],['/a/oauth/proj_a/jwks','GET'],['/a/oauth/continue?request=x','GET'],['/a/__nextgen/flows','POST'],['/a/__nextgen/flows/flow_abc/submit','POST'],['/a/__nextgen/sessions/exchange?project_id=proj_a','POST']]) assert.equal((await send(path,{method})).status,204,path);
 assert.equal(calls[3].url,'https://a.machine-stage.invalid/oauth/proj_a/authorize?state=x');assert.equal(calls[3].headers.get('x-fixture-gate'),null);
});
test('rejects cross-project paths, unsupported operations, bad gates and invalid scopes',async()=>{
 calls.length=0;
 for(const [path,method] of [['/a/oauth/proj_b/token','POST'],['/a/oauth/proj_a/token','GET'],['/a/oauth/proj_a/revoke','POST'],['/a/_mapi/admin/oidc/init?x=1','POST'],['/a/__nextgen/flows/flow_abc/delete','POST'],['/a/unlisted','GET']]) assert.equal((await send(path,{method})).status,404,path);
 assert.equal((await send('/a/oauth/proj_a/jwks',{headers:{'x-fixture-gate':'bad'}})).status,404);
 assert.equal((await send('/a/oauth/proj_a/jwks',{}, {...env,HELD_APP_LOOPBACK_SCOPE:'[]'})).status,503);
 assert.equal(calls.length,0);
});
test('existing gated machine and evidence routes remain available',async()=>{
 assert.equal((await send('/a/_mapi/machine/project/status',{headers:{authorization:'Bearer fixture',cookie:'sid=fixture'}})).status,204);
 assert.equal((await send('/b/evidence')).status,200);
});
test('integrated profile retains held identity and private bindings',async()=>{
 const {readFile}=await import('node:fs/promises');
 const base=JSON.parse(await readFile(new URL('./wrangler.jsonc',import.meta.url)));
 const oidc=JSON.parse(await readFile(new URL('./wrangler.oidc.jsonc',import.meta.url)));
 for(const field of ['name','compatibility_date','workers_dev','preview_urls']) assert.deepEqual(oidc[field],base[field],field);
 assert.equal(oidc.main,'integrated.js');
 assert.deepEqual(oidc.services,[
  {binding:'TALOS_MACHINE',service:'mapi-machine-outage-private-staging',entrypoint:'OutageTalos'},
  {binding:'MAPI_MACHINE_PERMISSION',service:'mapi-machine-outage-private-staging',entrypoint:'OutagePermission'},
  base.services[2],
 ]);
 assert.deepEqual(oidc.durable_objects.bindings,[...base.durable_objects.bindings,{name:'GITHUB_PING',class_name:'GithubPing'}]);
 assert.deepEqual(oidc.migrations,[...base.migrations,{tag:'v3',new_sqlite_classes:['GithubPing']}]);
 assert.equal(oidc.routes,undefined);assert.equal(oidc.route,undefined);
 for(const [key,value] of Object.entries(base.vars))assert.equal(oidc.vars[key],value);
 assert.equal(oidc.vars.MAPI_OFFICIAL_LOGIN,'1');assert.equal(oidc.vars.MAPI_OIDC_EXPERIMENTAL,'1');
 assert.deepEqual(oidc.alias,{'./wasm-module.js':'../../../worker/oidc-wasm-module.js'});
 assert.equal(oidc.assets.binding,'ASSETS');assert.equal(oidc.assets.run_worker_first,true);
});
