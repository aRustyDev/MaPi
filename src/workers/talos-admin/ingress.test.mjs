import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleLifecycle,scopedRoute,control,reconcile,lifecyclePath} from './ingress.mjs';
const origins=['https://a.talos-admin.invalid','https://b.talos-admin.invalid'], ids=['proj_a','proj_b'];
const calls=[];
function environment() {return {MAPI_TALOS_ADMIN_PROJECTS:JSON.stringify(ids),PROJECT_REGISTRY:{getByName:()=>({resolveMachine:async origin=>({origin,project_id:ids[origins.indexOf(origin)],state:'active',object_name:'application',generation:1})})},NEXTGEN_APPLICATION:{getByName:name=>({talosLifecycle:async(...args)=>{calls.push([name,...args]);return {status:201,headers:{location:'/key'},body:Buffer.from('{"ok":true}').toString('base64')};},setTalosLifecycleGrant:async(...args)=>args,reconcileTalosLifecycle:async(...args)=>args})}};}
const req=(path,options={})=>new Request(origins[0]+path,{method:'POST',headers:{origin:origins[0],cookie:'session=abc','x-zitadel-csrf':'csrf'},body:'{}',...options});
test('forwards only fixed scoped route with session, CSRF, body and response headers',async()=>{
 calls.length=0;const env=environment();const response=await handleLifecycle(req('/v2alpha1/admin/issuedApiKeys'),env);
 assert.equal(response.status,201);assert.equal(response.headers.get('location'),'/key');assert.deepEqual(await response.json(),{ok:true});
 assert.equal(calls[0][0],'application');assert.deepEqual(calls[0][1],{projectId:'proj_a',origin:origins[0],objectName:'application',generation:1});assert.equal(calls[0][2].body,Buffer.from('{}').toString('base64'));assert.deepEqual(calls[0].slice(3),['session=abc','csrf']);
 env.NEXTGEN_APPLICATION.getByName=()=>({talosLifecycle:async()=>({status:403})});assert.equal((await handleLifecycle(req('/v2alpha1/admin/issuedApiKeys'),env)).status,403);
 assert.equal((await handleLifecycle(req('/v2alpha1/admin/issuedApiKeys?x=1'),env)).status,404);
 assert.equal((await handleLifecycle(req('/v2alpha1/admin/issuedApiKeys',{headers:{origin:origins[1]}}),env)).status,403);
 assert.equal(lifecyclePath('/v2alpha1/admin/issuedApiKeys/extra'),true);assert.equal((await handleLifecycle(req('/v2alpha1/admin/issuedApiKeys/extra'),env)).status,404);
});
test('missing scope or mismatched route fails before owner access',async()=>{
 const env=environment();env.MAPI_TALOS_ADMIN_PROJECTS='[]';assert.equal((await handleLifecycle(req('/v2alpha1/admin/issuedApiKeys'),env)).status,503);await assert.rejects(scopedRoute(env,0));
 const e=environment();e.PROJECT_REGISTRY.getByName=()=>({resolveMachine:async()=>({state:'active',origin:origins[0],project_id:'proj_b',object_name:'application',generation:1})});await assert.rejects(scopedRoute(e,0));await assert.rejects(control(e,0,'t','p','issue',true));
});
test('named controls resolve only a scoped current route',async()=>{
 const env=environment();const result=await control(env,1,'t','p','issue',true);assert.equal(result[0].projectId,'proj_b');assert.deepEqual(result.slice(1),['t','p','issue',true]);assert.equal((await reconcile(env,1,'t'))[0].origin,origins[1]);await assert.rejects(reconcile(env,2,'t'));
});

test('bounded observation covers success, owner outage and recovery without private data',async(t)=>{
 const events=[], spans=[]; const original=console.log;
 t.after(()=>{console.log=original;});
 console.log=value=>events.push(JSON.parse(value));
 const env=environment(); env.MAPI_TALOS_ADMIN_OBSERVE='1';
 const ctx={tracing:{getActiveSpan:()=>({setAttribute:(key,value)=>spans.push([key,value])})}};
 const path='/v2alpha1/admin/issuedApiKeys';
 const sentinel='private-sentinel';
 const request=()=>req(path,{headers:{origin:origins[0],cookie:sentinel,'x-zitadel-csrf':sentinel},body:JSON.stringify({sentinel})});
 assert.equal((await handleLifecycle(request(),env,ctx)).status,201);
 const getOwner=env.NEXTGEN_APPLICATION.getByName;
 env.NEXTGEN_APPLICATION.getByName=()=>({talosLifecycle:async()=>{throw Error(sentinel);}});
 assert.equal((await handleLifecycle(request(),env,ctx)).status,503);
 env.NEXTGEN_APPLICATION.getByName=getOwner;
 assert.equal((await handleLifecycle(request(),env,ctx)).status,201);
 assert.deepEqual(events.map(({stage,outcome})=>({stage,outcome})),[
  {stage:'owner',outcome:'success'},{stage:'owner',outcome:'unavailable'},{stage:'owner',outcome:'success'}]);
 assert.ok(events.every(e=>Number.isFinite(e.duration_ms)&&e.duration_ms>=0));
 assert.equal(spans.length,9);
 assert.doesNotMatch(JSON.stringify({events,spans}),/private-sentinel|issuedApiKeys|session|csrf/);
 ctx.tracing.getActiveSpan=()=>{throw Error(sentinel);}; console.log=()=>{throw Error(sentinel);};
 assert.equal((await handleLifecycle(request(),env,ctx)).status,201);
});
