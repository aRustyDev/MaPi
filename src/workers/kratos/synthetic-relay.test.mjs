import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {request} from 'node:https';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const temp=await mkdtemp(join(tmpdir(),'mapi-relay-test-'));let relay,upstream;
try {
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'key'),'-out',join(temp,'cert'),'-days','1','-subj','/CN=localhost'],{stdio:'ignore'});
  upstream=createServer((req,res)=>{assert.equal(req.headers.host,'127.0.0.1:18788');assert.equal(req.headers.origin,'https://localhost:18476');res.writeHead(200,{'set-cookie':'test=synthetic; Secure; HttpOnly'});res.end(req.url);});
  await new Promise((resolve,reject)=>upstream.once('error',reject).listen(18788,'127.0.0.1',resolve));
  relay=spawn(process.execPath,['src/workers/kratos/synthetic-https-relay.mjs',join(temp,'key'),join(temp,'cert')],{stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{relay.stdout.once('data',resolve);relay.once('exit',()=>reject(Error('relay exited')));});
  const call=path=>new Promise((resolve,reject)=>{const req=request('https://localhost:18476',{path,rejectUnauthorized:false,headers:{origin:'https://localhost:18476'}},res=>{let body='';res.on('data',v=>body+=v);res.on('end',()=>resolve({status:res.statusCode,body,cookie:res.headers['set-cookie']}));});req.on('error',reject);req.end();});
  const good=await call('/login?flow=example');assert.equal(good.status,200);assert.equal(good.body,'/login?flow=example');assert.equal(good.cookie[0],'test=synthetic; Secure; HttpOnly');
  assert.equal((await call('http://private-browser-fixture.test/seed')).status,400);assert.equal((await call('//private-browser-fixture.test/seed')).status,400);
  console.log('PASS synthetic HTTPS relay: loopback forwarding and non-origin-form denial');
} finally {if(relay&&relay.exitCode===null){const exited=new Promise(r=>relay.once('exit',r));relay.kill('SIGTERM');await exited;}if(upstream)await new Promise(r=>upstream.close(r));await rm(temp,{recursive:true,force:true});}
