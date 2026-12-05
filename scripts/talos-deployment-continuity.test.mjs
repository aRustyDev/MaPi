import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {captureFilteredContinuity, captureContinuitySnapshot} from './talos-deployment-continuity.mjs';
const roles=['app','hold','talos','talosControl','keto','tenant','outage'];
const names=['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
const id='00000000-0000-4000-8000-000000000000';
const deployment={accountId:'a'.repeat(32),projects:['proj_a','proj_b'],workers:roles.map((role,i)=>({role,name:names[i],deploymentId:id,versionId:id,etag:'tag',traffic:100})),namespaces:{appOwner:'1'.repeat(32),appRegistry:'2'.repeat(32),githubPing:'6'.repeat(32),hold:'3'.repeat(32),keto:'4'.repeat(32),talos:'5'.repeat(32),outage:'7'.repeat(32)},bindingsSha256:'c'.repeat(64),scopeSha256:'d'.repeat(64)};
const qualified={issue:198,passed:true,evidenceSha256:'e'.repeat(64),deployment};
const stamp=n=>`2026-12-04T00:00:${String(n).padStart(2,'0')}.000Z`;
const pinned={id,created_on:stamp(0),versions:[{version_id:id,percentage:100}]};
const evidence=()=>({qualified,pre:{startedAt:stamp(1),endedAt:stamp(2),deployment:structuredClone(deployment)},operation:{startedAt:stamp(3),endedAt:stamp(7)},post:{startedAt:stamp(8),endedAt:stamp(9),deployment:structuredClone(deployment)}});
test('filtered capture checks seven roles, active allocations and read ordering',async()=>{
 const calls=[];
 const get=async path=>{calls.push(path);return path.includes('since=')?{success:true,result:{deployments:[]}}:{success:true,result:{deployments:[pinned]}};};
 const result=await captureFilteredContinuity({...evidence(),get,now:()=>stamp(10)});
 assert.equal(result.passed,true);assert.equal(calls.length,14);assert.equal(calls.filter(x=>x.includes('since=')).length,7);
 await assert.rejects(captureFilteredContinuity({...evidence(),get,now:()=>stamp(7)}));
});
test('filtered capture fails on drift, contradictory responses, metadata and wrong active pin',async()=>{

 for(const response of [{success:true,errors:[{}],result:{deployments:[]}},{success:true,result:{deployments:[]},result_info:{page:2}},{success:true,result:{deployments:[{...pinned,created_on:stamp(5)}]}}]) await assert.rejects(captureFilteredContinuity({...evidence(),get:async()=>response,now:()=>stamp(10)}));
 await assert.rejects(captureFilteredContinuity({...evidence(),get:async path=>path.includes('since=')?{success:true,result:{deployments:[]}}:{success:true,result:{deployments:[{...pinned,id:'10000000-0000-4000-8000-000000000000'}]}},now:()=>stamp(10)}));
});

test('rejects missing or overlapping operation boundaries before reads',async()=>{
 for(const change of [x=>delete x.operation.endedAt,x=>x.pre.endedAt=stamp(3),x=>x.post.startedAt=stamp(6),x=>x.post.deployment.workers[0].role='hold']){const x=evidence();change(x);await assert.rejects(captureFilteredContinuity({...x,get:async()=>{throw Error('unexpected read');},now:()=>stamp(10)}));}
});
test('rejects contradictory metadata and malformed or duplicate active history',async()=>{
 const empty={success:true,result:{deployments:[]}}; const active={success:true,result:{deployments:[pinned]}};
 for(const bad of [{...empty,result_info:{total_pages:2}},{...empty,result_info:{count:1}},{...active,result_info:[]},{...active,result_info:{total_count:0}},{...active,result_info:{count:1,total_pages:0}},{...active,result_info:{count:1,total_count:101,total_pages:2}},{...active,result:{deployments:[pinned,pinned]}},{...active,result:{deployments:[pinned,{...pinned,id:'10000000-0000-4000-8000-000000000000',versions:[]}]}}]) {
   await assert.rejects(captureFilteredContinuity({...evidence(),get:async path=>path.includes('since=')?(bad.result.deployments.length?empty:bad):(bad.result.deployments.length?bad:active),now:()=>stamp(10)}));
 }
});
test('snapshot rejects account mismatch and contradictory envelopes before collector accepts them',async()=>{
 let calls=0; const get=async()=>{calls++;return {success:true,errors:[{}]};};
 await assert.rejects(captureContinuitySnapshot({qualified,provenance:{accountId:'b'.repeat(32)},get,now:()=>stamp(1)}));assert.equal(calls,0);
 const provenance={accountId:deployment.accountId,projects:deployment.projects,scopeSha256:deployment.scopeSha256,versions:Object.fromEntries(roles.map(role=>[role,id]))};
 await assert.rejects(captureContinuitySnapshot({qualified,provenance,get,now:()=>stamp(1)}));assert.equal(calls,1);
});

test('snapshot wraps the real collector with capture timestamps',async()=>{
const roles=['app','hold','talos','talosControl','keto','tenant','outage'],names=['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
const uuid='00000000-0000-4000-8000-000000000000',account='a'.repeat(32), ids=['1','2','3','4','5','6','7'].map(x=>x.repeat(32));
const ns=[{id:ids[0],script:names[0],class:'NextgenApplication',use_sqlite:true},{id:ids[1],script:names[0],class:'ProjectRegistry',use_sqlite:true},{id:ids[2],script:names[1],class:'HoldCoordinator',use_sqlite:true},{id:ids[3],script:names[4],class:'MachineGraph',use_sqlite:true},{id:ids[4],script:names[2],class:'TalosProject',use_sqlite:true},{id:ids[5],script:names[0],class:'GithubPing',use_sqlite:true},{id:ids[6],script:names[6],class:'OutageState',use_sqlite:true}];
const ob=(name,klass,id,script_name)=>({type:'durable_object_namespace',name,class_name:klass,namespace_id:id,...(script_name?{script_name}:{})});
const svc=(name,service,entrypoint)=>({type:'service',name,service,...(entrypoint?{entrypoint}:{})});
const bindings=[[ob('NEXTGEN_APPLICATION','NextgenApplication',ids[0]),ob('PROJECT_REGISTRY','ProjectRegistry',ids[1]),ob('GITHUB_PING','GithubPing',ids[5]),svc('TALOS_MACHINE',names[6],'OutageTalos'),svc('MAPI_MACHINE_PERMISSION',names[6],'OutagePermission'),svc('MAPI_MACHINE_TENANTS',names[5])],[ob('HOLD','HoldCoordinator',ids[2]),svc('TALOS_MACHINE',names[2],'TalosMachine')],[ob('PROJECTS','TalosProject',ids[4])],[ob('PROJECTS','TalosProject',ids[4],names[2])],[ob('GRAPH','MachineGraph',ids[3])],[],[ob('OUTAGES','OutageState',ids[6]),svc('TALOS_MACHINE',names[1],'HeldTalosMachine'),svc('KETO_PERMISSION',names[4],'MachinePermission')]];
const required=[['MAPI_MASTER_KEY','MAPI_OPERATOR_TOKEN','MAPI_MACHINE_EVIDENCE_SCOPE','MAPI_GITHUB_PING_SECRET','MAPI_GITHUB_PING_HOOK_ID'],['SYNTHETIC_PROJECTS'],['TALOS_HMAC','PROJECT_A_TOKEN','PROJECT_B_TOKEN'],['TALOS_MACHINE_FIXTURES'],['MAPI_KETO_FIXTURES'],['MAPI_MACHINE_TENANT_MAP'],['SYNTHETIC_PROJECTS']];
required.forEach((list,i)=>list.forEach(name=>bindings[i].push({name,type:'secret_text'})));
for(const [name,text] of Object.entries({MAPI_APP_ORIGIN:'https://a.machine-stage.invalid',MAPI_SCHEMA_TARGET:'2',MAPI_MACHINE_ENABLED:'1',MAPI_MACHINE_EVIDENCE:'1',MAPI_OFFICIAL_LOGIN:'1',MAPI_OIDC_EXPERIMENTAL:'1'})) bindings[0].push({name,type:'plain_text',text});
bindings[0].push({name:'ASSETS',type:'assets'});
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?`[${x.map(canon).join(',')}]`:`{${Object.keys(x).sort().map(k=>`${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}`;
const digest=x=>createHash('sha256').update(canon(x)).digest('hex');
const graph=roles.map((role,i)=>({role,bindings:[...bindings[i]].sort((a,b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : 0)}));
const live={accountId:account,projects:['proj_a','proj_b'],workers:roles.map((role,i)=>({role,name:names[i],deploymentId:uuid,versionId:uuid,etag:'etag',traffic:100})),namespaces:{appOwner:ids[0],appRegistry:ids[1],githubPing:ids[5],hold:ids[2],keto:ids[3],talos:ids[4],outage:ids[6]},bindingsSha256:digest(graph),scopeSha256:'b'.repeat(64)};
const provenance={accountId:account,projects:live.projects,scopeSha256:live.scopeSha256,versions:Object.fromEntries(roles.map(x=>[x,uuid]))},qualified={issue:198,passed:true,evidenceSha256:'c'.repeat(64),deployment:live};
function api({alter=()=>{},drift=false,order=false,tie=false,namespaceAlter=()=>{}}={}) {let count=0;return async path=>{
 if(path.startsWith('/workers/durable_objects/namespaces')){const rows=structuredClone(ns);namespaceAlter(rows);return {result:rows,result_info:{page:1,count:7,total_count:7,per_page:1000,total_pages:1}};}
 const i=names.findIndex(n=>path.includes(`/scripts/${n}/`));assert.ok(i>=0);
 if(path.endsWith('/deployments')){count++;return {result:{deployments:[...(order||tie?[{created_on:tie?'2026-12-01T00:00:00.000Z':'2026-11-01T00:00:00.000Z',id:'20000000-0000-4000-8000-000000000000',versions:[{version_id:uuid,percentage:100}]}]:[]),{created_on:'2026-12-01T00:00:00.000Z',id:drift&&count>7?'10000000-0000-4000-8000-000000000000':uuid,versions:[{version_id:uuid,percentage:100}]}]}};}
 const value={id:uuid,resources:{script:{etag:'etag'},bindings:structuredClone(bindings[i])}};alter(value,i);return {result:value};
};}

const raw=api();let n=0; const result=await captureContinuitySnapshot({qualified,provenance,get:async path=>({...await raw(path),success:true}),now:()=>stamp(++n)});assert.equal(result.startedAt,stamp(1));assert.equal(result.endedAt,stamp(2));assert.deepEqual(result.deployment,live);
});
