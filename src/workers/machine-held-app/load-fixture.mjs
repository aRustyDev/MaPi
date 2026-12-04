// Private #199 fixture. Module initialization performs no I/O.
import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { request } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';
import { resolve } from 'node:path';
import { parseEnv, promisify } from 'node:util';
import { collectHeldDeployment, protectedJson } from '../../../scripts/talos-deployment-collector.mjs';
import { readBenchmarkJsonResponse } from '../../../scripts/phase1-benchmark-inventory.mjs';
const execFileAsync=promisify(execFile), directory=resolve('.mapi/machine-held-private');
const ensure=(ok)=>{if(!ok)throw Error('Private load fixture unavailable');};
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i, hex=/^[a-f0-9]{64}$/;
async function protectedText(path){const file=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{const st=await file.stat();ensure(st.isFile()&&(st.mode&0o777)===0o600&&st.size<=262144);return await file.readFile('utf8');}finally{await file.close();}}
async function token(name,key){const parsed=parseEnv(await protectedText(resolve(directory,name)));ensure(hex.test(parsed[key]??''));return parsed[key];}
async function gh(args,signal){const {stdout}=await execFileAsync('gh',args,{signal,maxBuffer:2*1024*1024,timeout:30000});return JSON.parse(stdout);}
export async function verifyQualification(raw,issue,comments){
 const qualified=JSON.parse(raw);ensure(qualified?.issue===198&&qualified.passed===true&&issue?.state==='closed'&&issue?.state_reason==='completed');
 const digest=createHash('sha256').update(raw).digest('hex');
 const matches=comments.flat().filter(x=>x?.author_association==='OWNER'&&typeof x.body==='string').flatMap(x=>[...x.body.matchAll(/^Talos #198 qualification SHA-256: ([a-f0-9]{64})$/gm)].map(m=>m[1]));
 ensure(matches.length===1&&matches[0]===digest);return qualified;
}
function loopback(port,path,headers,body,signal){const payload=body===undefined?undefined:JSON.stringify(body);return new Promise((done,fail)=>{const req=request({hostname:'127.0.0.1',port,path,method:body===undefined?'GET':'POST',headers:{...headers,...(payload===undefined?{}:{'content-type':'application/json'})},agent:false,signal},res=>{let size=0;const chunks=[];res.on('data',c=>{size+=c.length;if(size>8192)res.destroy();else chunks.push(c);});res.on('error',()=>fail(Error('Relay unavailable')));res.on('end',()=>{try{done({status:res.statusCode,body:size?JSON.parse(Buffer.concat(chunks).toString('utf8')):null});}catch{fail(Error('Invalid relay response'));}});});req.on('error',()=>fail(Error('Relay unavailable')));req.end(payload);});}
async function bounded(items,limit,fn,signal){let next=0,failed;await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(!failed && next<items.length){if(signal.aborted){failed=Error('Aborted');break;}const item=items[next++];try{await fn(item);}catch(e){failed=e;}}}));if(failed)throw failed;}
// Only lifecycle setup and cleanup retry. Each scheduled verification is sent once.
async function retryLifecycle(operation, signal) {
 for(let attempt=0;attempt<6;attempt++) {
  if(signal.aborted) throw Error('Lifecycle operation aborted');
  try {
   const response=await operation(AbortSignal.any([signal,AbortSignal.timeout(20_000)]));
   if(response.status<500 && response.status!==429) return response;
  } catch { if(signal.aborted) throw Error('Lifecycle operation aborted'); }
  await wait(Math.min(2000,200 * (2 ** attempt)),undefined,{signal});
 }
 throw Error('Lifecycle relay unavailable');
}
export function createLoadFixture({ configuredKeyCount = 10000 } = {}) {
 ensure([1000,10000].includes(configuredKeyCount));
 const targetCounts=[configuredKeyCount*0.7,configuredKeyCount*0.3];
 let qualified,qualificationRaw,provenance,app,talos,keto,journal,preparing,serial=Promise.resolve(),keys=[[],[]],unresolved=new Map(),issued=new Map(),grants=new Set();
 const record=entry=>{serial=serial.then(async()=>{await journal.write(JSON.stringify(entry)+'\n');await journal.sync();});return serial;};
 const api=async(path,signal)=>{const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${provenance.accountId}${path}`,{headers:{authorization:`Bearer ${process.env.CLOUDFLARE_API_TOKEN}`},redirect:'error',signal});ensure(response.ok);const value=await readBenchmarkJsonResponse(response);ensure(value.success===true);return value;};
 const key=(op,input,signal)=>retryLifecycle(attempt=>loopback(8795,'/'+op,{authorization:`Bearer ${talos}`},input,attempt),signal);
 const grant=(i,on,signal)=>retryLifecycle(attempt=>loopback(8796,'/fixture/grant',{'x-fixture-gate':keto},{index:i,grant:on},attempt),signal);
 const issue=async(fixture,signal)=>{
  for(let replacement=0;replacement<4;replacement++) {
   const requestId=randomUUID(),input={fixture,kind:'allowed',requestId};
   await record({event:'issue-request',...input});unresolved.set(requestId,input);
   const result=await key('issue',input,signal);
   ensure(result.status===201&&uuid.test(result.body?.keyId??''));
   const keyId=result.body.keyId, slot=`${fixture}:${keyId}`;
   issued.set(slot,{fixture,keyId});await record({event:'issued',fixture,requestId,keyId});unresolved.delete(requestId);
   if(typeof result.body.secret==='string'&&/^[A-Za-z0-9_-]{1,4096}$/.test(result.body.secret)) {
    keys[fixture].push(result.body.secret);return;
   }
   // A lost original reply replays only metadata. Retire that disposable
   // key before replacing it, so the load cohort counts known credentials.
   ensure(result.body.secret===undefined);
   const revoked=await key('revoke',{fixture,keyId},signal);ensure([204,409].includes(revoked.status));
   await record({event:'revoked',fixture,keyId});issued.delete(slot);
  }
  throw Error('Could not obtain a fresh synthetic credential');
 };
 return {
  target:'held-private',revision:process.env.MAPI_TALOS_LOAD_FIXTURE_REVISION,observationMode:'aggregate-read-only',
  async preflight(signal){
   const [raw,p,fixtures,a,t,k,issueInfo,comments]=await Promise.all([protectedText(resolve(directory,'qualification.json')),protectedJson(resolve(directory,'load-provenance.json')),protectedJson(resolve(directory,'fixtures.json')),token('relay.env','HELD_APP_LOOPBACK_TOKEN'),token('talos-loopback.env','TALOS_FIXTURE_LOOPBACK_TOKEN'),token('keto-loopback.env','KETO_FIXTURE_GATE'),gh(['api','repos/aRustyDev/MaPi/issues/198'],signal),gh(['api','repos/aRustyDev/MaPi/issues/198/comments','--paginate','--slurp'],signal)]);
   qualified=await verifyQualification(raw,issueInfo,comments);qualificationRaw=raw;provenance=p;app=a;talos=t;keto=k;ensure(process.env.CLOUDFLARE_API_TOKEN&&Array.isArray(fixtures)&&fixtures.length===2&&fixtures.every((x,i)=>x.projectId===qualified.deployment?.projects?.[i]));
   const live=await collectHeldDeployment({accountId:provenance.accountId,provenance,qualified,get:path=>api(path,signal)});
   const identity=await loopback(8788,'/identity',{'x-fixture-gate':app},undefined,signal);ensure(identity.status===200&&identity.body?.service==='mapi-machine-held-private-staging');
   const samples=await this.observe(signal);ensure(samples.registry&&samples.owners.length===2);return {verified:true,qualified,live};
  },
  async postflight(signal){const [issueInfo,comments,live]=await Promise.all([gh(['api','repos/aRustyDev/MaPi/issues/198'],signal),gh(['api','repos/aRustyDev/MaPi/issues/198/comments','--paginate','--slurp'],signal),collectHeldDeployment({accountId:provenance.accountId,provenance,qualified,get:path=>api(path,signal)})]);await verifyQualification(qualificationRaw,issueInfo,comments);return live;},
  async prepare({keyCount,projectKeys},signal){
   preparing=(async()=>{ensure(keyCount===configuredKeyCount&&projectKeys[0]===targetCounts[0]&&projectKeys[1]===targetCounts[1]);journal=await open(resolve(directory,`load-recovery-${randomUUID()}.jsonl`),'wx',0o600);
   await record({event:'profile',qualificationSha256:createHash('sha256').update(qualificationRaw).digest('hex')});
   for(const i of [0,1]){await record({event:'grant-pending',fixture:i});grants.add(i);ensure((await grant(i,true,signal)).status===204);await record({event:'grant-set',fixture:i});}
   const tasks=Array.from({length:configuredKeyCount},(_,index)=>index%10<7?0:1);
   try { await bounded(tasks,4,i=>issue(i,signal),signal); }
   catch(error) { console.error(`Synthetic provisioning stopped at ${keys[0].length}/${keys[1].length}; retiring journaled keys.`); throw error; }
   ensure(keys[0].length===targetCounts[0]&&keys[1].length===targetCounts[1]);
   console.error(`Synthetic ${targetCounts.join('/')} key preparation finished at ${new Date().toISOString()}`);return {projectKeys:targetCounts,isolated:true};})();
   return preparing;
  },
  async verify({project,keyIndex},signal){const secret=keys[project]?.[keyIndex];ensure(secret);const result=await loopback(8788,`/${'ab'[project]}/_mapi/machine/project/status`,{'x-fixture-gate':app,authorization:`Bearer ${secret}`},undefined,signal);return {expected:'allow',decision:result.status===200?'allow':'unavailable',status:result.status,body:result.body};},
  async observe(signal){const samples=await Promise.all([0,1].map(i=>loopback(8788,`/${'ab'[i]}/evidence`,{'x-fixture-gate':app},undefined,signal)));ensure(samples.every(x=>x.status===200));ensure(JSON.stringify(samples[0].body.registry)===JSON.stringify(samples[1].body.registry));return {registry:samples[0].body.registry,owners:samples.map(x=>x.body.owner)};},
  async cleanup(signal){await preparing?.catch(()=>{});if(!journal)return;let failed=false;
   for(const i of grants){try{ensure((await grant(i,false,signal)).status===204);await record({event:'grant-cleared',fixture:i});}catch{failed=true;}}
   for(const input of unresolved.values()){try{const r=await key('issue',input,signal);ensure(r.status===201&&uuid.test(r.body?.keyId??''));issued.set(`${input.fixture}:${r.body.keyId}`,{fixture:input.fixture,keyId:r.body.keyId});await record({event:'issued',fixture:input.fixture,requestId:input.requestId,keyId:r.body.keyId});}catch{failed=true;}}
   await bounded([...issued.values()],8,async input=>{try{const r=await key('revoke',input,signal);ensure([204,409].includes(r.status));await record({event:'revoked',...input});}catch{failed=true;}},signal).catch(()=>{failed=true;});
   keys=[[],[]];await serial.catch(()=>{failed=true;});await journal.close();journal=null;if(failed)throw Error('Fixture cleanup incomplete');
  },
 };
}
export default createLoadFixture();
