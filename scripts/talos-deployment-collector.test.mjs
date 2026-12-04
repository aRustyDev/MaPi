import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,stat,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {collectHeldDeployment,protectedJson,writePrivateInventory} from './talos-deployment-collector.mjs';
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
test('collects seven authoritative versions and complete scoped binding graph',async()=>{assert.deepEqual(await collectHeldDeployment({accountId:account,provenance,qualified,get:api()}),live);});
test('rejects changed service, namespace, secret metadata, scope provenance and deployment drift',async()=>{
 for(const alter of [(v,i)=>{if(i===0)v.resources.bindings.find(b=>b.name==='TALOS_MACHINE').service='wrong';},(v,i)=>{if(i===3)v.resources.bindings[0].namespace_id=ids[3];},(v,i)=>{if(i===5)v.resources.bindings.push({name:'secret',type:'secret_text',text:'do-not-log'});},(v,i)=>{if(i===5)v.resources.bindings.push({name:'extra',type:'queue'});},(v,i)=>{if(i===1)v.resources.bindings=v.resources.bindings.filter(b=>b.name!=='SYNTHETIC_PROJECTS');},(v,i)=>{if(i===0)v.resources.bindings=v.resources.bindings.filter(b=>b.name!=='ASSETS');},(v,i)=>{if(i===0)v.resources.bindings.find(b=>b.name==='MAPI_OFFICIAL_LOGIN').text='0';},(v,i)=>{if(i===6)v.resources.bindings.find(b=>b.name==='KETO_PERMISSION').entrypoint='Other';},(v,i)=>{if(i===0)v.resources.bindings=v.resources.bindings.filter(b=>b.name!=='MAPI_GITHUB_PING_SECRET');},(v,i)=>{if(i===6)v.resources.bindings=v.resources.bindings.filter(b=>b.name!=='SYNTHETIC_PROJECTS');},(v,i)=>{if(i===1)v.resources.bindings.push({name:'ASSETS',type:'assets'});}]) await assert.rejects(collectHeldDeployment({accountId:account,provenance,qualified,get:api({alter})}));
 await assert.rejects(collectHeldDeployment({accountId:account,provenance:{...provenance,versions:{...provenance.versions,keto:'wrong'}},qualified,get:api()}));
 await assert.rejects(collectHeldDeployment({accountId:account,provenance,qualified,get:api({drift:true})}));
 await assert.rejects(collectHeldDeployment({accountId:account,provenance,qualified,get:api({namespaceAlter: rows=>{rows[0].use_sqlite=false;}})}));
 await assert.rejects(collectHeldDeployment({accountId:account,provenance,qualified,get:api({namespaceAlter: rows=>{delete rows[0].use_sqlite;}})}));
 await assert.rejects(collectHeldDeployment({accountId:account,provenance:{...provenance,versions:{...provenance.versions,oauth:uuid}},qualified,get:api()}));
});

test('selects newest deployment independent of list order and rejects timestamp ties',async()=>{assert.deepEqual(await collectHeldDeployment({accountId:account,provenance,qualified,get:api({order:true})}),live);await assert.rejects(collectHeldDeployment({accountId:account,provenance,qualified,get:api({tie:true})}));});

test('protected inputs and output refuse unsafe permissions, links and overwrite',async()=>{
 const dir=await mkdtemp(resolve(tmpdir(),'held-inventory-'));
 try {
  const input=resolve(dir,'input'),link=resolve(dir,'link'),output=resolve(dir,'output');
  await writeFile(input,JSON.stringify({secret:'synthetic'}),{mode:0o644});await assert.rejects(protectedJson(input));
  await rm(input);await writeFile(input,JSON.stringify({secret:'synthetic'}),{mode:0o600});assert.deepEqual(await protectedJson(input),{secret:'synthetic'});
  await symlink(input,link);await assert.rejects(protectedJson(link));
  await writePrivateInventory(output,{ok:true});assert.equal((await stat(output)).mode&0o777,0o600);const before=await readFile(output,'utf8');await assert.rejects(writePrivateInventory(output,{ok:false}));assert.equal(await readFile(output,'utf8'),before);
 } finally {await rm(dir,{recursive:true,force:true});}
});
