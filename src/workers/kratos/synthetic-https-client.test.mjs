import assert from 'node:assert/strict';
import {lookup} from 'node:dns/promises';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {contextSessionHandle,syntheticHTTPS} from './synthetic-https-client.mjs';
import {stageASession} from './stage-a-synthetic.mjs';
const temp=await mkdtemp(join(tmpdir(),'mapi-https-client-')),servers=[];
const origins=['https://localhost:18476','https://kratos-secondary.localhost:18477'],handle='a'.repeat(64),calls=[];
try {
  let dnsError,dnsAddress;try{dnsAddress=(await lookup('kratos-secondary.localhost')).address;}catch(error){dnsError=error.code;}
  if(process.env.MAPI_EXPECT_SECONDARY_NON_IPV4==='1')assert.notEqual(dnsAddress,'127.0.0.1');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'key'),'-out',join(temp,'cert'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,DNS:kratos-secondary.localhost'],{stdio:'ignore'});
  const key=await readFile(join(temp,'key')),cert=await readFile(join(temp,'cert'));
  for(let i=0;i<2;i++){
    const server=createServer({key,cert},(req,res)=>{
      assert.equal(req.socket.remoteAddress,'127.0.0.1');assert.equal(req.headers.host,new URL(origins[i]).host);
      if(req.headers.cookie==='__Host-mapi_session='+'b'.repeat(64)) {
        res.writeHead(200);res.write('x');const timer=setInterval(()=>res.write('x'),100);res.on('close',()=>clearInterval(timer));return;
      }
      assert.equal(req.headers.cookie,'__Host-mapi_session='+handle);
      calls.push([i,req.method,req.url,req.headers.origin||'']);
      if(req.url==='/app/session' && req.method==='GET')return res.writeHead(200).end();
      if(req.url==='/app/logout' && req.method==='POST' && req.headers.origin===origins[i])return res.writeHead(303,{location:'https://unreachable.example.invalid/'}).end();
      if(req.url==='/app/logout' && req.method==='POST' && req.headers.origin==='https://foreign.invalid')return res.writeHead(403).end();
      res.writeHead(500).end();
    });
    await new Promise((resolve,reject)=>server.once('error',reject).listen(18476+i,'127.0.0.1',resolve));servers.push(server);
  }
  const context={async cookies(origin){assert.ok(origins.includes(origin));return [{name:'__Host-mapi_session',value:handle}];}};
  assert.equal(await contextSessionHandle(context,origins[1]),handle);
  assert.equal(await stageASession(context,'primary'),200);assert.equal(await stageASession(context,'secondary'),200);
  assert.equal(await syntheticHTTPS({origin:origins[0],operation:'logout',handle}),303);
  assert.equal(await syntheticHTTPS({origin:origins[1],operation:'logout',handle}),303);
  assert.equal(await syntheticHTTPS({origin:origins[1],operation:'foreignLogout',handle}),403);
  for(const opts of [{origin:'https://example.invalid',operation:'session',handle},{origin:origins[0],operation:'delete',handle},{origin:origins[0],operation:'session',handle:'bad'}])assert.throws(()=>syntheticHTTPS(opts));
  await assert.rejects(contextSessionHandle({cookies:async()=>[{name:'__Host-mapi_session',value:handle},{name:'__Host-mapi_session',value:handle}]},origins[0]));
  const stop=new AbortController();stop.abort();await assert.rejects(syntheticHTTPS({origin:origins[1],operation:'session',handle,signal:stop.signal}));
  assert.deepEqual(calls.map(([i,m,p])=>[i,m,p]),[[0,'GET','/app/session'],[1,'GET','/app/session'],[0,'POST','/app/logout'],[1,'POST','/app/logout'],[1,'POST','/app/logout']]);
  const started=performance.now();await assert.rejects(syntheticHTTPS({origin:origins[0],operation:'session',handle:'b'.repeat(64)}));
  assert.ok(performance.now()-started<18000,'slow response exceeded total deadline');
  console.log('PASS scoped HTTPS session/logout via literal loopback; secondary DNS '+(dnsError||dnsAddress));
} finally {for(const server of servers)await new Promise(resolve=>server.close(resolve));await rm(temp,{recursive:true,force:true});}
