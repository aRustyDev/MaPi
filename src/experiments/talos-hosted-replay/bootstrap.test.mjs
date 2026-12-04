import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
const original=resolve('src/experiments/talos-hosted-replay/bootstrap.mjs');
let script;
const run=(cwd,mode)=>new Promise((done,reject)=>{const child=spawn(process.execPath,[script,mode],{cwd,stdio:'ignore'});child.on('error',reject);child.on('exit',done);});
test('fresh protected bootstrap and scoped grants record every operation without overwriting',async()=>{
 const cwd=await mkdtemp(resolve(tmpdir(),'talos-admin-bootstrap-')),dir=resolve(cwd,'.mapi/talos-admin-private');let projects=0,users=0,grantCalls=0;
 const server=createServer((req,res)=>{let text='';req.on('data',x=>text+=x);req.on('end',()=>{const input=JSON.parse(text);let value;
  if(req.url==='/a/_mapi/admin/projects')value={projectId:`proj_${++projects}`};
  else if(req.url.includes('/_mapi/admin/users'))value={userId:`user_${++users}`};
  else if(req.url==='/bootstrap-control')value={result:'synthetic-token'};
  else if(req.url.includes('/api/v1/grants')){res.statusCode=201;value={id:`grant_${users}`};}
  else if(req.url==='/talos-control'){grantCalls++;value=true;}
  else {res.statusCode=404;value={};}
  res.setHeader('content-type','application/json');res.end(JSON.stringify(value));});});
 try{
  await mkdir(dir,{recursive:true,mode:0o700});
  await writeFile(resolve(dir,'owner.json'),JSON.stringify({MAPI_OPERATOR_TOKEN:'synthetic',MAPI_TALOS_ADMIN_CONTROL_TOKEN:'synthetic'}),{mode:0o600});
  await writeFile(resolve(dir,'bootstrap.json'),JSON.stringify({MAPI_OPERATOR_TOKEN:'synthetic'}),{mode:0o600});
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  script=resolve(cwd,'bootstrap-test.mjs');await writeFile(script,(await readFile(original,'utf8')).replace('127.0.0.1:8789',`127.0.0.1:${server.address().port}`));
  assert.equal(await run(cwd,'prepare'),0);assert.equal((await stat(resolve(dir,'relay.env'))).mode&0o777,0o600);
  assert.equal(await run(cwd,'prepare'),1);
  assert.equal(await run(cwd,'bootstrap'),0);assert.equal(projects,2);assert.equal(users,3);
  const runner=JSON.parse(await readFile(resolve(dir,'issue-runner.json'),'utf8'));
  assert.deepEqual(runner.sessions.map(x=>x.project),[0,0,1]);assert.equal(new Set(runner.sessions.map(x=>x.principal)).size,3);
  assert.equal((await stat(resolve(dir,'bootstrap-recovery.jsonl'))).mode&0o777,0o600);
  assert.equal(await run(cwd,'bootstrap'),1);assert.equal(projects,2);
  assert.equal(await run(cwd,'grant'),0);assert.equal(grantCalls,10);
  assert.equal(await run(cwd,'grant'),1);assert.equal(grantCalls,10);
  assert.equal(await run(cwd,'retire'),0);assert.equal(grantCalls,20);
  assert.equal(await run(cwd,'retire'),0);assert.equal(grantCalls,30);
  assert.equal((await stat(resolve(dir,'retire-recovery.jsonl'))).mode&0o777,0o600);
 }finally{await new Promise(done=>server.close(done));await rm(cwd,{recursive:true,force:true});}
});
