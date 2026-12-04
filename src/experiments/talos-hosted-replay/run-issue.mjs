import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { request } from 'node:http';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { armTransportLoss } from '../talos-poc/transport-loss.mjs';
import { issueMatrix } from './issue-matrix.mjs';
import { lifecycleMatrix } from './lifecycle-matrix.mjs';
const root='http://127.0.0.1:8789', dir=resolve('.mapi/talos-admin-private');
async function protectedInput(path) {
  const file=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try { const stat=await file.stat(); if(!stat.isFile()||(stat.mode&0o777)!==0o600||stat.size>16384) throw Error('Unprotected input'); try{return JSON.parse(await file.readFile('utf8'));}catch{throw Error('Invalid private input');} } finally {await file.close();}
}
function call(url,{method='GET',headers={},body}={}) {
  return new Promise((accept,reject)=>{const req=request(url,{method,headers,agent:false,signal:AbortSignal.timeout(30000)},res=>{const chunks=[];let size=0;res.on('data',chunk=>{size+=chunk.length;if(size>65536)res.destroy();else chunks.push(chunk);});res.on('error',reject);res.on('end',()=>accept({status:res.statusCode,headers:res.headers,text:Buffer.concat(chunks).toString('utf8')}));});req.on('error',reject);req.end(body);});
}
function body(result){try{return result.text?JSON.parse(result.text):undefined;}catch{throw Error('Invalid relay response');}}
async function main(){
  if(process.argv.length!==3||process.argv[2]!=='--private-held-staging')throw Error('Explicit target required');
  const input=await protectedInput(resolve(dir,'issue-runner.json'));
  if(!/^[a-f0-9]{64}$/.test(input.relayGate??'')||!Array.isArray(input.sessions)||input.sessions.length!==3||input.sessions.some((x,i)=>x?.project!==(i===2?1:0)||typeof x.email!=='string'||!x.email||typeof x.password!=='string'||!x.password))throw Error('Invalid private fixture');
  if(new Set(input.sessions.map(x=>x.email.toLowerCase())).size!==3)throw Error('Distinct fixture accounts required');
  const evidence = await protectedInput(resolve(dir,'talos.json'));
  if(typeof evidence.TALOS_ADMIN_EVIDENCE_TOKEN!=='string'||!evidence.TALOS_ADMIN_EVIDENCE_TOKEN)throw Error('Evidence token missing');
  const gate={'x-relay-gate':input.relayGate},sessions=[];
  const journal=await open(resolve(dir,`issue-recovery-${randomUUID()}.jsonl`),'wx',0o600);
  const record=async entry=>{await journal.write(JSON.stringify(entry)+'\n');await journal.sync();};
  const path=(project,suffix)=>`/${'ab'[project]}${suffix}`;
  let summary;
  try {
    for(const entry of input.sessions){
      const origin=`https://${'ab'[entry.project]}.talos-admin.invalid`;
      const login=await call(root+path(entry.project,'/login'),{method:'POST',headers:{...gate,origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email:entry.email,password:entry.password}).toString()});
      if(login.status!==303)throw Error('Synthetic login failed');
      const cookie=login.headers['set-cookie']?.find(x=>x.startsWith('__Host-zitadel_session='))?.split(';',1)[0];if(!cookie)throw Error('Session unavailable');
      const session={index:sessions.length,project:entry.project,cookie,origin,'sec-fetch-site':'same-origin'}; sessions.push(session);
      const app=await call(root+path(entry.project,'/app'),{headers:{...gate,cookie}});
      const csrf=app.text.match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];if(app.status!==200||!csrf)throw Error('Session unavailable');
      session['x-zitadel-csrf']=csrf;
    }
    const headers=i=>{const {project,index,...rest}=sessions[i];return {...gate,...rest,'content-type':'application/json'};};
    const issuePath=p=>path(p,'/v2alpha1/admin/issuedApiKeys');
    const issue=async(p,i,payload)=>{if(sessions[i]?.project!==p)throw Error('Session scope mismatch');const r=await call(root+issuePath(p),{method:'POST',headers:headers(i),body:JSON.stringify(payload)});return {status:r.status,location:r.headers.location,body:body(r)};};
    async function lose(p,i,target,payload,status,captureLocation=false){
      if(sessions[i]?.project!==p)throw Error('Session scope mismatch');
      const loss=await armTransportLoss({target:root+target,expectedStatus:status,captureLocation});
      try {let dropped=false;try{await call(loss.url,{method:'POST',headers:{...headers(i),'x-loss-gate':loss.gate},body:JSON.stringify(payload)});}catch{dropped=true;}
        const r=await Promise.race([loss.outcome,new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('Loss timed out')),30000);t.unref();})]);
        if(!dropped && r.state==='dropped')throw Error('Response was not lost'); return r;
      }finally{await loss.close();}
    }
    const opPath=(p,key,operation)=>issuePath(p)+'/'+key+':'+operation;
    const operation=async(p,i,key,operation)=>{const r=await call(root+opPath(p,key,operation),{method:operation==='rotationReceipt'?'GET':'POST',headers:headers(i),...(operation==='rotationReceipt'?{}:{body:'{}'})});return {status:r.status,body:body(r)};};
    const observation=async(p,operation,field,value)=>{const r=await call(root+'/evidence',{method:'POST',headers:{...gate,'content-type':'application/json'},body:JSON.stringify({fixture:p,token:evidence.TALOS_ADMIN_EVIDENCE_TOKEN,operation,[field]:value})});if(r.status!==200)throw Error('Evidence unavailable');return body(r);};
    const client={issue,
      loseIssue:(p,i,payload)=>lose(p,i,issuePath(p),payload,201,true),
      revoke:(p,i,key)=>operation(p,i,key,'revoke'),
      rotate:(p,i,key)=>operation(p,i,key,'rotate'),
      receipt:(p,i,key)=>operation(p,i,key,'rotationReceipt'),
      loseRotation:(p,i,key)=>lose(p,i,opPath(p,key,'rotate'),{},201),
      loseRevoke:(p,i,key)=>lose(p,i,opPath(p,key,'revoke'),{},204),
      verify:(p,credential)=>observation(p,'verify','credential',credential),
      detail:(p,key)=>observation(p,'detail','keyId',key),
      audit:(p,key)=>observation(p,'audit','keyId',key),
    };
    const issueResult=await issueMatrix(client,record);
    const lifecycleResult=await lifecycleMatrix(client,record);
    summary={ ...issueResult, ...lifecycleResult };
  }finally{
    let logoutFailed=false;
    for(const s of sessions) try {
      if(!s['x-zitadel-csrf']) {
        const app=await call(root+path(s.project,'/app'),{headers:{...gate,cookie:s.cookie}});
        s['x-zitadel-csrf']=app.status===200?app.text.match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1]:undefined;
      }
      if(!s['x-zitadel-csrf']) throw Error('Logout CSRF unavailable');
      const logout=await call(root+path(s.project,'/logout'),{method:'POST',headers:{...gate,cookie:s.cookie,origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrf:s['x-zitadel-csrf']}).toString()});
      if(logout.status!==303) throw Error('Logout failed');
      await record({event:'logout',project:s.project,session:s.index});
    }catch{logoutFailed=true;}

    await journal.close();
    if(logoutFailed)throw Error('Session cleanup incomplete');
  }
  console.log(JSON.stringify(summary));
}
main().catch(()=>{console.error('Private issue replay failed; reconcile protected journal and fixture state.');process.exitCode=1;});
