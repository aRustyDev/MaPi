// Operator-only preparation for a fresh dedicated synthetic profile; never deploy.
import { constants } from 'node:fs';
import { mkdir, open, stat, writeFile } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
const directory=resolve('.mapi/talos-admin-private'), root='http://127.0.0.1:8789';
const ensure=(value,label)=>{if(!value)throw Error(label);return value;};
async function readProtected(name,json=true){
  const file=await open(resolve(directory,name),constants.O_RDONLY|constants.O_NOFOLLOW);
  try{const st=await file.stat();ensure(st.isFile()&&(st.mode&0o777)===0o600&&st.size<=16384,'Unprotected input');const text=await file.readFile('utf8');try{return json?JSON.parse(text):parseEnv(text);}catch{throw Error('Invalid protected input');}}finally{await file.close();}
}
async function exclusive(name,text){await writeFile(resolve(directory,name),text,{flag:'wx',mode:0o600});}
function send(path,gate,authorization,payload){
  return new Promise((accept,reject)=>{const req=request(root+path,{method:'POST',agent:false,signal:AbortSignal.timeout(30000),headers:{'x-relay-gate':gate,'content-type':'application/json',...(authorization?{authorization:`Bearer ${authorization}`}:{})}},res=>{const chunks=[];let n=0;res.on('data',chunk=>{n+=chunk.length;if(n>16384)res.destroy();else chunks.push(chunk);});res.on('error',reject);res.on('end',()=>{try{accept({status:res.statusCode,body:JSON.parse(Buffer.concat(chunks).toString('utf8'))});}catch{reject(Error('Invalid response'));}});});req.on('error',reject);req.end(JSON.stringify(payload));});
}
async function prepare(){
  await mkdir(directory,{recursive:true,mode:0o700});
  const info=await stat(directory);ensure((info.mode&0o077)===0,'Unprotected directory');
  await exclusive('relay.env',`TALOS_ADMIN_RELAY_GATE=${randomBytes(32).toString('hex')}\n`);
}
async function bootstrap(){
  const gate=(await readProtected('relay.env',false)).TALOS_ADMIN_RELAY_GATE;
  ensure(/^[a-f0-9]{64}$/.test(gate??''),'Invalid relay input');
  const owner=await readProtected('owner.json'),control=await readProtected('bootstrap.json');
  ensure(typeof owner.MAPI_OPERATOR_TOKEN==='string'&&typeof control.MAPI_OPERATOR_TOKEN==='string','Missing operator input');
  const log=await open(resolve(directory,'bootstrap-recovery.jsonl'),'wx',0o600);
  const record=async entry=>{await log.write(JSON.stringify(entry)+'\n');await log.sync();};
  try{
    const projects=[];
    for(let p=0;p<2;p++){
      const origin=`https://${'ab'[p]}.talos-admin.invalid`;
      await record({event:'project-pending',fixture:p,origin});
      const r=await send('/a/_mapi/admin/projects',gate,owner.MAPI_OPERATOR_TOKEN,{name:`Talos replay fixture ${p}`,origin});
      ensure(r.status===200&&/^proj_[A-Za-z0-9_-]+$/.test(r.body?.projectId??''),'Project provisioning failed');
      projects.push({projectId:r.body.projectId,origin});await record({event:'project-created',fixture:p,...projects[p]});
    }
    const sessions=[];
    for(const [index,p] of [0,0,1].entries()){
      const email=`talos-admin-${randomUUID()}@example.test`,password=`Example-${randomUUID()}!`;
      await record({event:'user-pending',index,project:p,email,password});
      const result=await send(`/${'ab'[p]}/_mapi/admin/users`,gate,owner.MAPI_OPERATOR_TOKEN,{email,password});
      ensure(result.status===200&&/^user_[A-Za-z0-9_-]+$/.test(result.body?.userId??''),'User provisioning failed');
      const user={project:p,email,password,principal:result.body.userId};sessions.push(user);await record({event:'user-created',index,...user});
      const token=await send('/bootstrap-control',gate,control.MAPI_OPERATOR_TOKEN,{action:'project-token',origin:projects[p].origin});
      ensure(token.status===200&&typeof token.body?.result==='string'&&token.body.result,'Project credential unavailable');
      await record({event:'admin-grant-pending',index,project:p,principal:user.principal});
      const granted=await send(`/${'ab'[p]}/api/v1/grants?project_id=${encodeURIComponent(projects[p].projectId)}`,gate,token.body.result,{relation:'admin',user:{user_id:user.principal}});
      ensure(granted.status===201&&typeof granted.body?.id==='string','Native Admin grant failed');
      await record({event:'admin-granted',index,project:p,principal:user.principal,grantId:granted.body.id});
    }
    await exclusive('fixtures.json',JSON.stringify(projects.map(({projectId})=>({projectId})))+'\n');
    await exclusive('issue-runner.json',JSON.stringify({relayGate:gate,sessions})+'\n');
    await record({event:'bootstrap-complete'});
  }finally{await log.close();}
}
async function grant(){
  const fixture=await readProtected('issue-runner.json'),owner=await readProtected('owner.json');
  const token=ensure(owner.MAPI_TALOS_ADMIN_CONTROL_TOKEN,'Control token unavailable'),gate=fixture.relayGate;
  ensure(/^[a-f0-9]{64}$/.test(gate??'')&&Array.isArray(fixture.sessions)&&fixture.sessions.length===3,'Invalid fixture');
  const log=await open(resolve(directory,'grant-recovery.jsonl'),'wx',0o600);
  const record=async entry=>{await log.write(JSON.stringify(entry)+'\n');await log.sync();};
  try{
    for(const [index,user] of fixture.sessions.entries()){
      ensure(user.project===(index===2?1:0)&&/^user_[A-Za-z0-9_-]+$/.test(user.principal??''),'Invalid fixture principal');
      for(const action of index===0?['issue','rotate','revoke','rotationReceipt']:['issue','revoke']){
        const fields={index,fixture:user.project,principal:user.principal,action};await record({event:'grant-pending',...fields});
        const result=await send('/talos-control',gate,null,{operation:'grant',fixture:user.project,token,principal:user.principal,action,allowed:true});
        ensure(result.status===200&&result.body===true,'Lifecycle grant failed');await record({event:'grant-applied',...fields});
      }
    }
    for(const fixture of [0,1]){const r=await send('/talos-control',gate,null,{operation:'reconcile',fixture,token});ensure(r.status===200&&r.body===true,'Lifecycle reconciliation failed');await record({event:'reconciled',fixture});}
  }finally{await log.close();}
}
async function retire(){
  const fixture=await readProtected('issue-runner.json'),owner=await readProtected('owner.json');
  const token=ensure(owner.MAPI_TALOS_ADMIN_CONTROL_TOKEN,'Control token unavailable'),gate=fixture.relayGate;
  ensure(/^[a-f0-9]{64}$/.test(gate??'')&&Array.isArray(fixture.sessions)&&fixture.sessions.length===3,'Invalid fixture');
  const input=await open(resolve(directory,'grant-recovery.jsonl'),constants.O_RDONLY|constants.O_NOFOLLOW);
  let entries;
  try {const st=await input.stat();ensure(st.isFile()&&(st.mode&0o777)===0o600&&st.size<=65536,'Unprotected journal');entries=(await input.readFile('utf8')).trim().split('\n').map(line=>JSON.parse(line));} finally {await input.close();}
  const operations=[];
  for(const row of entries){
    if(row.event!=='grant-pending')continue;
    const user=fixture.sessions[row.index],allowed=row.index===0?['issue','rotate','revoke','rotationReceipt']:['issue','revoke'];
    ensure(user&&row.fixture===user.project&&row.principal===user.principal&&allowed.includes(row.action),'Invalid grant journal');
    if(!operations.some(x=>x.index===row.index&&x.action===row.action))operations.push(row);
  }
  const log=await open(resolve(directory,'retire-recovery.jsonl'),constants.O_WRONLY|constants.O_APPEND|constants.O_CREAT|constants.O_NOFOLLOW,0o600);
  const record=async entry=>{await log.write(JSON.stringify(entry)+'\n');await log.sync();};
  try {
    const st=await log.stat();ensure(st.isFile()&&(st.mode&0o777)===0o600,'Unprotected retirement journal');
    for(const p of [0,1]){const r=await send('/talos-control',gate,null,{operation:'reconcile',fixture:p,token});ensure(r.status===200&&r.body===true,'Lifecycle reconciliation failed');}
    for(const row of operations){
      const fields={index:row.index,fixture:row.fixture,principal:row.principal,action:row.action};await record({event:'retire-pending',...fields});
      const result=await send('/talos-control',gate,null,{operation:'grant',fixture:row.fixture,token,principal:row.principal,action:row.action,allowed:false});
      ensure(result.status===200&&result.body===true,'Lifecycle retirement failed');await record({event:'retired',...fields});
    }
  } finally {await log.close();}
}
const mode=process.argv[2];
if(process.argv.length!==3||!['prepare','bootstrap','grant','retire'].includes(mode)){console.error('Select prepare, bootstrap, grant, or retire.');process.exitCode=1;}
else try{await ({prepare,bootstrap,grant,retire})[mode]();console.log(`Private ${mode} completed.`);}catch{console.error(`Private ${mode} failed; reconcile protected state before retrying.`);process.exitCode=1;}
