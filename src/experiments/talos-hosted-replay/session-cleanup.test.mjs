import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp,mkdir,writeFile,rm,readdir,readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const script=resolve('src/experiments/talos-hosted-replay/run-issue.mjs');
test('login cookie is retired even when first CSRF fetch fails',async()=>{
 const cwd=await mkdtemp(resolve(tmpdir(),'talos-session-cleanup-')),dir=resolve(cwd,'.mapi/talos-admin-private');let apps=0,logout=0;
 const server=createServer((req,res)=>{req.resume();req.on('end',()=>{
  if(req.url==='/a/login'){res.writeHead(303,{'set-cookie':'__Host-zitadel_session=synthetic; Secure; HttpOnly'}).end();}
  else if(req.url==='/a/app'){apps++;if(apps===1)res.writeHead(503).end();else res.writeHead(200).end('<input name="csrf" value="synthetic">');}
  else if(req.url==='/a/logout'){logout++;res.writeHead(303).end();}
  else res.writeHead(404).end();
 });});
 try{
  await mkdir(dir,{recursive:true,mode:0o700});
  await writeFile(resolve(dir,'issue-runner.json'),JSON.stringify({relayGate:'a'.repeat(64),sessions:[{project:0,email:'a@example.test',password:'a'},{project:0,email:'b@example.test',password:'b'},{project:1,email:'c@example.test',password:'c'}]}),{mode:0o600});
  await writeFile(resolve(dir,'talos.json'),JSON.stringify({TALOS_ADMIN_EVIDENCE_TOKEN:'synthetic'}),{mode:0o600});
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  const local=resolve(cwd,'runner-test.mjs');let code=await readFile(script,'utf8');code=code.replace('127.0.0.1:8789',`127.0.0.1:${server.address().port}`).replace('../talos-poc/transport-loss.mjs',pathToFileURL(resolve('src/experiments/talos-poc/transport-loss.mjs')).href).replace('./issue-matrix.mjs',pathToFileURL(resolve('src/experiments/talos-hosted-replay/issue-matrix.mjs')).href).replace('./lifecycle-matrix.mjs',pathToFileURL(resolve('src/experiments/talos-hosted-replay/lifecycle-matrix.mjs')).href);await writeFile(local,code);
  const exit=await new Promise((done,reject)=>{const child=spawn(process.execPath,[local,'--private-held-staging'],{cwd,stdio:'ignore'});child.on('error',reject);child.on('exit',done);});
  assert.equal(exit,1);assert.equal(apps,2);assert.equal(logout,1);
  const journal=(await readdir(dir)).find(x=>x.startsWith('issue-recovery-'));const content=await readFile(resolve(dir,journal),'utf8');assert.match(content,/"event":"logout"/);assert.doesNotMatch(content,/synthetic/);
 }finally{await new Promise(done=>server.close(done));await rm(cwd,{recursive:true,force:true});}
});
