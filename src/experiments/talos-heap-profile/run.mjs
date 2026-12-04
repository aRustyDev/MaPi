import assert from 'node:assert/strict';
import { spawn,execFileSync } from 'node:child_process';
import { randomUUID,createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { request } from 'node:http';
import { once } from 'node:events';
import { mkdtemp,rm,readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';

const config='src/experiments/talos-heap-profile/wrangler.jsonc';
async function freePort(){const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');const n=s.address().port;await new Promise(r=>s.close(r));return n;}
function send(port,body){return new Promise((done,reject)=>{const req=request({hostname:'127.0.0.1',port,method:'POST',path:'/',agent:false,signal:AbortSignal.timeout(30000)},res=>{const chunks=[];res.on('data',b=>chunks.push(b));res.on('error',reject);res.on('end',()=>{try{if(res.statusCode!==200)throw Error('Fixture request failed');done(JSON.parse(Buffer.concat(chunks).toString()));}catch(error){reject(error);}});});req.on('error',reject);req.end(JSON.stringify(body));});}
function processTreeRss(rootPid){
 const rows=execFileSync('ps',['-axo','pid=,ppid=,rss='],{encoding:'utf8'}).trim().split('\n').map(line=>line.trim().split(/\s+/).map(Number)).filter(row=>row.length===3&&row.every(Number.isFinite));
 const pids=new Set([rootPid]);let previous;
 do{previous=pids.size;for(const [pid,ppid] of rows)if(pids.has(ppid))pids.add(pid);}while(pids.size!==previous);
 return rows.filter(([pid])=>pids.has(pid)).reduce((sum,row)=>sum+row[2]*1024,0);
}
const body=data=>Buffer.from(JSON.stringify(data)).toString('base64');
const parse=r=>JSON.parse(Buffer.from(r.body,'base64').toString());
async function trial(recycle){
 const dir=await mkdtemp(resolve(tmpdir(),'talos-memory-')),port=await freePort(), inspector=await freePort();
 const child=spawn(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),'dev','--local','--config',config,'--ip','127.0.0.1','--port',String(port),'--inspector-port',String(inspector),'--persist-to',dir],{stdio:['ignore','ignore','ignore'],env:{...process.env,WRANGLER_SEND_METRICS:'false',XDG_CONFIG_HOME:dir}});
 const call=(project,op,input={})=>send(port,{project,op,input,recycle});
 try{
  for(let i=0;;i++){try{await call(0,'snapshot');break;}catch{if(i>=150||child.exitCode!==null)throw Error('Local worker unavailable');await delay(100);}}
  const samples=[];const sample=async label=>{const values=await Promise.all([call(0,'snapshot'),call(1,'snapshot')]);samples.push({label,linearBytes:values.map(x=>x.linearBytes),calls:values.map(x=>x.calls),heap:values.map(x=>x.heap),processTreeRssBytes:processTreeRss(child.pid)});};
  await sample('cold');
  await call(0,'boot'); await sample('first-project-initialized');
  await call(1,'boot'); await sample('two-projects-initialized');
  const keys=[];
  for(const project of [0,1]){
    const issued=await call(project,'issue',{method:'POST',url:'/v2alpha1/admin/issuedApiKeys',body:body({name:'local-profile',actor_id:'synthetic',scopes:['project:read'],ttl:'3600s',request_id:randomUUID()})});
    assert.equal(issued.status,201);const data=parse(issued);assert.ok(data.secret&&data.issued_api_key?.key_id);keys.push({id:data.issued_api_key.key_id,secret:data.secret});
    await sample(project===0?'first-project-warm':'two-projects-warm');
  }
  const start=performance.now();
  for(let n=1;n<=200;n++){
    for(const project of [0,1]){const result=await call(project,'verify',{credential:keys[project].secret});assert.equal(result.decision,'allow');}
    if([10,50,100,200].includes(n))await sample(`verify-${n}`);
  }
  for(const project of [0,1]){
    const key=keys[project];const rotated=await call(project,'rotate',{method:'POST',url:`/v2alpha1/admin/issuedApiKeys/${key.id}:rotate`,body:body({})});assert.equal(rotated.status,201);const replacement=parse(rotated);assert.ok(replacement.secret&&replacement.issued_api_key?.key_id);
    assert.equal((await call(project,'verify',{credential:key.secret})).decision,'deny');assert.equal((await call(project,'verify',{credential:replacement.secret})).decision,'allow');
    const revoked=await call(project,'revoke',{method:'POST',url:`/v2alpha1/admin/issuedApiKeys/${replacement.issued_api_key.key_id}:revoke`,body:body({})});assert.equal(revoked.status,204);
    assert.equal((await call(project,'verify',{credential:replacement.secret})).decision,'deny');
  }
  await sample('after-rotation-revocation');
  return {recycleEveryCalls:recycle,verifyPerProject:200,elapsedMs:Math.round(performance.now()-start),samples};
 }finally{if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended;}await rm(dir,{recursive:true,force:true});}
}
try{
 const bytes=await readFile('.mapi/talos-heap-profile/tree/.mapi/talos-poc/talos.wasm'),hash=createHash('sha256').update(bytes).digest('hex');
 const manifest=JSON.parse(await readFile('.mapi/talos-heap-profile/heap-profile.json','utf8'));
 if(manifest.diagnosticOnly!==true || !/^[0-9a-f]{64}$/.test(manifest.rawSha256) || hash!==manifest.wasmSha256 || bytes.length!==manifest.wasmBytes)throw Error('Expected local instrumented profile artifact');
 const summary={rawSha256:manifest.rawSha256,wasmSha256:hash,wasmBytes:bytes.length,diagnosticOnly:true};
 const stable=await trial(0);
 console.log(JSON.stringify({manifest:summary,trials:[stable]}));
}catch{console.error('Local profile failed; no private values are logged.');process.exitCode=1;}
