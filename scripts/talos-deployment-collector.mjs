// Read-only Cloudflare inventory for the fixed held qualification profile.
import {createHash} from 'node:crypto';
import {constants} from 'node:fs';
import {open,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {allPages} from './phase1-benchmark-page-inventory.mjs';
import {readBenchmarkJsonResponse} from './phase1-benchmark-inventory.mjs';
import {namespaceOwnerRoles,verifyDeploymentPin} from './talos-deployment-pin.mjs';

const roles=['app','hold','talos','talosControl','keto','tenant','outage'];
const names=['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
const objectSpecs={app:[['NEXTGEN_APPLICATION','NextgenApplication','appOwner'],['PROJECT_REGISTRY','ProjectRegistry','appRegistry'],['GITHUB_PING','GithubPing','githubPing']],hold:[['HOLD','HoldCoordinator','hold']],talos:[['PROJECTS','TalosProject','talos']],talosControl:[['PROJECTS','TalosProject','talos']],keto:[['GRAPH','MachineGraph','keto']],tenant:[],outage:[['OUTAGES','OutageState','outage']]};
const serviceSpecs={app:[['TALOS_MACHINE',names[6],'OutageTalos'],['MAPI_MACHINE_PERMISSION',names[6],'OutagePermission'],['MAPI_MACHINE_TENANTS',names[5],null]],hold:[['TALOS_MACHINE',names[2],'TalosMachine']],talos:[],talosControl:[],keto:[],tenant:[],outage:[['TALOS_MACHINE',names[1],'HeldTalosMachine'],['KETO_PERMISSION',names[4],'MachinePermission']]};
const requiredSecrets={app:['MAPI_MASTER_KEY','MAPI_OPERATOR_TOKEN','MAPI_MACHINE_EVIDENCE_SCOPE','MAPI_GITHUB_PING_SECRET','MAPI_GITHUB_PING_HOOK_ID'],hold:['SYNTHETIC_PROJECTS'],talos:['TALOS_HMAC','PROJECT_A_TOKEN','PROJECT_B_TOKEN'],talosControl:['TALOS_MACHINE_FIXTURES'],keto:['MAPI_KETO_FIXTURES'],tenant:['MAPI_MACHINE_TENANT_MAP'],outage:['SYNTHETIC_PROJECTS']};
const appVars={MAPI_APP_ORIGIN:'https://a.machine-stage.invalid',MAPI_SCHEMA_TARGET:'2',MAPI_MACHINE_ENABLED:'1',MAPI_MACHINE_EVIDENCE:'1',MAPI_OFFICIAL_LOGIN:'1',MAPI_OIDC_EXPERIMENTAL:'1'};
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, hex32=/^[0-9a-f]{32}$/i, hash=/^[0-9a-f]{64}$/i;
function canonical(value) {
 if (value===null || typeof value==='string' || typeof value==='boolean' || (typeof value==='number' && Number.isFinite(value))) return JSON.stringify(value);
 if (Array.isArray(value)) {if (Array.from({length:value.length},(_,i)=>Object.hasOwn(value,i)).some(x=>!x)) throw Error('Invalid binding metadata');return `[${value.map(canonical).join(',')}]`;}
 if (value && typeof value==='object') return `{${Object.keys(value).sort().map(k=>`${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
 throw Error('Invalid binding metadata');
}
const digest=value=>createHash('sha256').update(canonical(value)).digest('hex');
function active(result) {
 const list=result?.result?.deployments;
 if (!Array.isArray(list) || !list.length || list.length>1000 || list.some(d=>!d || typeof d.created_on!=='string' || !Number.isFinite(Date.parse(d.created_on)))) throw Error('Active deployment unavailable');
 const sorted=[...list].sort((a,b)=>Date.parse(b.created_on)-Date.parse(a.created_on));
 if (sorted.length>1 && Date.parse(sorted[0].created_on)===Date.parse(sorted[1].created_on)) throw Error('Ambiguous latest deployment');
 const d=sorted[0];
 if (!d || !uuid.test(d.id??'') || !Array.isArray(d.versions) || d.versions.length!==1 || !Object.hasOwn(d.versions,0) || d.versions[0]?.percentage!==100 || !uuid.test(d.versions[0]?.version_id??'')) throw Error('Active deployment unavailable');
 return d;
}
export async function inventoryHeldDeployment({accountId,provenance,get}) {
 if (!hex32.test(accountId??'') || !provenance || provenance.accountId!==accountId || !Array.isArray(provenance.projects) || provenance.projects.length!==2 || !hash.test(provenance.scopeSha256??'') || !provenance.versions || typeof provenance.versions!=='object' || Array.isArray(provenance.versions) || Object.keys(provenance.versions).sort().join(',')!==[...roles].sort().join(',') || typeof get!=='function') throw Error('Invalid protected scope provenance');
 const namespaces=await allPages(get,'/workers/durable_objects/namespaces',1000,row=>{if (!hex32.test(row?.id??'') || typeof row.script!=='string' || typeof row.class!=='string') throw Error('Invalid namespace inventory');},row=>row.id.toLowerCase());
 const workers=[], graph=[], named={};
 for (let i=0;i<roles.length;i++) {
  const role=roles[i], name=names[i], path=`/workers/scripts/${encodeURIComponent(name)}`;
  const deployment=active(await get(`${path}/deployments`));
  const versionId=deployment.versions[0].version_id;
  if (provenance.versions[role]!==versionId) throw Error('Scope provenance version mismatch');
  const version=(await get(`${path}/versions/${encodeURIComponent(versionId)}`)).result;
  const bindings=version?.resources?.bindings, etag=version?.resources?.script?.etag;
  if (version?.id!==versionId || typeof etag!=='string' || !/^[\x21-\x7e]{1,256}$/.test(etag) || !Array.isArray(bindings) || bindings.some(b=>!b || typeof b.name!=='string' || typeof b.type!=='string') || new Set(bindings.map(b=>b.name)).size!==bindings.length) throw Error('Version metadata unavailable');
  if (bindings.some(b=>!['durable_object_namespace','service','plain_text','secret_text','assets'].includes(b.type))) throw Error('Unexpected binding type');
  // Secret values are never expected in version metadata, and never retained.
  if (bindings.some(b=>b.type==='secret_text' && Object.keys(b).some(k=>!['name','type'].includes(k)))) throw Error('Unexpected secret metadata');
  for(const name of requiredSecrets[role]) if(!bindings.some(b=>b.name===name && b.type==='secret_text')) throw Error('Required secret binding missing');
  if(role==='app' && Object.entries(appVars).some(([name,text])=>!bindings.some(b=>b.name===name && b.type==='plain_text' && b.text===text))) throw Error('Application settings mismatch');
  const assets=bindings.filter(b=>b.type==='assets');
  if (role==='app' ? assets.length!==1 || assets[0].name!=='ASSETS' : assets.length!==0) throw Error('Assets binding mismatch');
  const objects=bindings.filter(b=>b.type==='durable_object_namespace'), services=bindings.filter(b=>b.type==='service');
  if (objects.length!==objectSpecs[role].length || services.length!==serviceSpecs[role].length) throw Error('Binding topology mismatch');
  for(const [binding,klass,key] of objectSpecs[role]) {
   const b=objects.find(x=>x.name===binding), owner=names[roles.indexOf(namespaceOwnerRoles[key])];
   if (!b || b.class_name!==klass || !hex32.test(b.namespace_id??'') || (b.script_name && b.script_name!==owner) || b.environment || b.dispatch_namespace) throw Error('Object binding mismatch');
   const matches=namespaces.filter(n=>n.id===b.namespace_id && n.script===owner && n.class===klass && n.use_sqlite===true);
   if(matches.length!==1 || (named[key] && named[key]!==b.namespace_id)) throw Error('Namespace ownership mismatch');
   named[key]=b.namespace_id;
  }
  for(const [binding,target,entrypoint] of serviceSpecs[role]) {
   const b=services.find(x=>x.name===binding);
   if (!b || b.service!==target || (b.entrypoint??null)!==entrypoint || (b.environment && b.environment!=='production') || b.dispatch_namespace) throw Error('Service binding mismatch');
  }
  graph.push({role,bindings:[...bindings].sort((a,b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : 0)});
  workers.push({role,name,deploymentId:deployment.id,versionId,etag,traffic:100});
 }
 for(let i=0;i<roles.length;i++) {
  const again=active(await get(`/workers/scripts/${encodeURIComponent(names[i])}/deployments`));
  if(again.id!==workers[i].deploymentId || again.versions[0].version_id!==workers[i].versionId) throw Error('Deployment changed during collection');
 }
 const live={accountId,projects:provenance.projects,workers,namespaces:named,bindingsSha256:digest(graph),scopeSha256:provenance.scopeSha256};
 return live;
}
export async function collectHeldDeployment({accountId,provenance,qualified,get}) {
 const live=await inventoryHeldDeployment({accountId,provenance,get});
 verifyDeploymentPin(qualified,live);
 return live;
}
export async function protectedJson(path) {
 let f;
 try { f=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW);const st=await f.stat();if(!st.isFile() || (st.mode&0o777)!==0o600 || st.size>262144)throw Error('invalid');return JSON.parse(await f.readFile('utf8')); }
 catch {throw Error('Protected input unavailable');} finally {await f?.close();}
}
export async function writePrivateInventory(path,live) {
 await writeFile(path,JSON.stringify(live)+'\n',{mode:0o600,flag:'wx'});
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
 try {
  if(process.argv.length!==5) throw Error('Expected provenance, qualified evidence and output files');
  const inventoryOnly=process.argv[2]==='--inventory';
  const [provenance,qualified]=inventoryOnly ? [await protectedJson(process.argv[3]),null] : await Promise.all([protectedJson(process.argv[2]),protectedJson(process.argv[3])]);
  const token=process.env.CLOUDFLARE_API_TOKEN, accountId=provenance.accountId;
  if(typeof token!=='string'||!token||!hex32.test(accountId??'')) throw Error('Missing inventory credentials');
  const root=`https://api.cloudflare.com/client/v4/accounts/${accountId}`;
  const get=async path=>{let response;try{response=await fetch(root+path,{headers:{authorization:`Bearer ${token}`},redirect:'error',signal:AbortSignal.timeout(30000)});}catch{throw Error('Inventory unavailable');}if(!response.ok)throw Error('Inventory unavailable');const data=await readBenchmarkJsonResponse(response);if(data.success!==true)throw Error('Inventory unavailable');return data;};
  const live=inventoryOnly ? await inventoryHeldDeployment({accountId,provenance,get}) : await collectHeldDeployment({accountId,provenance,qualified,get});
  await writePrivateInventory(process.argv[4],live);
  console.log(inventoryOnly ? 'Stored private deployment inventory.' : 'Stored verified private deployment inventory.');
 } catch {console.error('Deployment inventory unavailable; inspect protected inputs and account permissions privately.');process.exitCode=1;}
}
