// Disposable local-only PostgreSQL TLS prerequisite; no tunnel or cloud I/O.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:net';
import pg from 'pg';
const root=await mkdtemp(join(tmpdir(),'mapi-outage-tls-')),run=randomBytes(12).toString('hex'),project='mapi-outage-test-'+run;
const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));
const hostname=`db-${run}.outage.invalid`,password=randomBytes(24).toString('hex'),compose=resolve('src/workers/kratos/outage-postgres.compose.yaml');
const env={PATH:process.env.PATH,HOME:process.env.HOME,MAPI_OUTAGE_RUN:run,MAPI_OUTAGE_PORT:String(port),MAPI_OUTAGE_DIR:root};
const docker=(...args)=>execFileSync('docker',['compose','-p',project,'-f',compose,...args],{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}).trim();
let created=false;
try {
  await mkdir(join(root,'tls'),{mode:0o700});await writeFile(join(root,'password'),password,{mode:0o600});
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(root,'tls/server.key'),'-out',join(root,'tls/server.crt'),'-days','1','-subj','/CN='+hostname,'-addext','subjectAltName=DNS:'+hostname],{stdio:'ignore'});
  created=true;docker('up','-d');const id=docker('ps','-q');assert.match(id,/^[a-f0-9]{64}$/);
  let ready=false;for(let i=0;i<100;i++){try{execFileSync('docker',['exec',id,'pg_isready','-U','kratos_migration'],{env,stdio:'ignore'});ready=true;break;}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const ca=await readFile(join(root,'tls/server.crt'),'utf8');
  const client=servername=>{const value=new pg.Client({host:'127.0.0.1',port,user:'kratos_migration',database:'kratos_outage',password,ssl:{ca,servername,rejectUnauthorized:true},connectionTimeoutMillis:3000});value.on('error',()=>{});return value;};
  let verified=false;for(let i=0;i<40;i++){const good=client(hostname);try{await good.connect();verified=(await good.query('SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()')).rows[0].ssl===true;if(verified)break;}catch{}finally{await good.end().catch(()=>{});}await new Promise(r=>setTimeout(r,150));}assert.equal(verified,true);
  const bad=client('foreign.outage.invalid');try{await assert.rejects(bad.connect(),error=>error.code==='ERR_TLS_CERT_ALTNAME_INVALID');}finally{await bad.end().catch(()=>{});}
  console.log('PASS disposable PostgreSQL TLS and hostname verification');
} finally {if(created)docker('down','--volumes','--remove-orphans');await rm(root,{recursive:true,force:true});}
