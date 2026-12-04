// Disposable local integration: stock-migrated PG, workerd, private bindings.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkOperatorFixture } from './smoke-check.mjs';
import { localOperatorChannel } from './smoke-channel.mjs';
const [binary,wrangler]=process.argv.slice(2); if (!binary || !wrangler || process.argv.length!==4) throw Error('usage: smoke-local.test.mjs <stock-kratos> <wrangler>');
assert.match(execFileSync(binary,['version'],{encoding:'utf8'}),/v26\.2\.0/);
const dir=await mkdtemp(join(tmpdir(),'mapi-operator-two-')); let container='', worker;
const run=(args,options={})=>execFileSync('docker',args,{...options,encoding:'utf8'}).trim();
try {
 container=run(['run','-d','--rm','--tmpfs','/var/lib/postgresql/data:rw,size=512m','-e','POSTGRES_PASSWORD=synthetic','-p','127.0.0.1::5432','postgres:17-alpine']);
 for(let i=0;i<60;i++){try {run(['exec',container,'pg_isready','-U','postgres']);break;}catch{await new Promise(r=>setTimeout(r,1000));}}
 const pgPort=Number(run(['port',container,'5432/tcp']).split(':').at(-1));
 for(const db of ['mapi_a','mapi_b']) run(['exec',container,'createdb','-U','postgres',db]);
 const seed=await readFile(new URL('./fixture.sql',import.meta.url),'utf8');
 for(const [index,db] of ['mapi_a','mapi_b'].entries()) {
  const dsn=`postgres://postgres:synthetic@127.0.0.1:${pgPort}/${db}?sslmode=disable`;
  execFileSync(binary,['migrate','sql','-e','--yes'],{env:{PATH:process.env.PATH,DSN:dsn},stdio:'ignore'});
  let sql=seed.replace('DATABASE postgres',`DATABASE ${db}`);
  if(index) sql=sql.replaceAll('10000000','20000000').replaceAll('org-a','org-b').replaceAll('project-a','project-b').replace("CREATE ROLE mapi_operator LOGIN PASSWORD 'synthetic-reader';",'');
  run(['exec','-i',container,'psql','-q','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1'],{input:sql});
  assert.equal(run(['exec',container,'psql','-qAt','-U','postgres','-d',db,'-c','SELECT count(*) FROM sessions']), '0');
 }
 let port; do {const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));port=s.address().port;await new Promise(r=>s.close(r));} while(port===18476 || port===18477 || (port>=18788 && port<=18797));
 const gate=randomBytes(32).toString('base64url');
 const here=fileURLToPath(new URL('.',import.meta.url)); const files=[];
 const shared={compatibility_date:'2026-11-25',compatibility_flags:['nodejs_compat'],workers_dev:false};
 const proxy={...shared,name:'operator-two-proxy',main:join(here,'smoke-proxy.mjs'),vars:{GATE:gate},services:[{binding:'PRIMARY',service:'operator-two-engine-a',entrypoint:'KratosOperator'},{binding:'SECONDARY',service:'operator-two-engine-b',entrypoint:'KratosOperator'}]};
 async function config(name,obj){const path=join(dir,name+'.json');await writeFile(path,JSON.stringify(obj),{mode:0o600});files.push(path);}
 await config('proxy',proxy);
 const tenants=[];
 for(const [index,label] of ['a','b'].entries()) {
  const credential=(index?'b':'a').repeat(43); const projectId=`project-${label}`;
  const scope={projectId,orgId:`org-${label}`,database:`db-${label}`,origin:`https://${label}.example.invalid`,objectName:label,generation:1,schemaId:'default',schemaVersion:1};
  await config('auth-'+label,{...shared,name:`operator-two-auth-${label}`,main:join(here,'smoke-fixture-authority.mjs'),vars:{OPERATOR_SCOPE:scope,OPERATOR_KEY_SHA256:createHash('sha256').update(credential).digest('hex')}});
  await config('engine-'+label,{...shared,name:`operator-two-engine-${label}`,main:join(here,'worker.mjs'),vars:{DATABASE_ID:scope.database},services:[{binding:'ROUTES',service:`operator-two-auth-${label}`,entrypoint:'Route'},{binding:'AUTH',service:`operator-two-auth-${label}`,entrypoint:'StageOperatorAuth'}],hyperdrive:[{binding:'KRATOS_POSTGRES',id:'00000000000000000000000000000000',localConnectionString:`postgres://mapi_operator:synthetic-reader@127.0.0.1:${pgPort}/mapi_${label}?sslmode=disable`}]});
  const prefix=index?'20000000':'10000000'; const id=n=>`${prefix}-0000-0000-0000-${String(n).padStart(12,'0')}`;
  tenants.push({projectId,operator:credential,schemaId:'default',identities:[id(1),id(2),id(3)],zeroSessionId:id(1),otherSchemaId:id(5),missingId:id(6)});
 }
 const configArgs=files.flatMap(path=>['--config',path]);
 worker=spawn(resolve(wrangler),['dev',...configArgs,'--local','--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--persist-to',join(dir,'state'),'--log-level','error'],{env:{...process.env,XDG_CONFIG_HOME:join(dir,'config')},stdio:'ignore'});
 const url=`http://127.0.0.1:${port}/operator`;
 const channel=localOperatorChannel(url,gate,()=>worker.exitCode===null && worker.signalCode===null);
 let ready=false; for(let i=0;i<100;i++){try{if(await channel.probe()){ready=true;break;}}catch{} if(worker.exitCode!==null)break; await new Promise(r=>setTimeout(r,100));} assert(ready);
 const call=async(lane,read)=>{const response=await channel.post({lane,read});assert.equal(response.status,200);return response.json();};
 assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,404);
 assert.deepEqual(await checkOperatorFixture(call,{tenants}),{status:'ok',phase:'before',tenants:2});
 const leak=async(lane,read)=>{const result=await call(lane,read); if(lane==='primary' && read.action==='list' && !read.cursor && result.identities?.length) result.identities[0].credentials='synthetic-private'; return result;};
 await assert.rejects(checkOperatorFixture(leak,{tenants}),{message:'Private operator fixture assertion failed'});
 const wrongPage=async(lane,read)=>{const result=await call(lane,read); if(lane==='primary' && read.action==='list' && !read.cursor) result.identities.reverse(); return result;};
 await assert.rejects(checkOperatorFixture(wrongPage,{tenants}),{message:'Private operator fixture assertion failed'});
 for(const db of ['mapi_a','mapi_b']) run(['exec',container,'psql','-q','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1','-c','DELETE FROM mapi_identity_owner; DELETE FROM identities']);
 assert.deepEqual(await checkOperatorFixture(call,{tenants},'after'),{status:'ok',phase:'after',tenants:2});
 console.log('PASS two stock PostgreSQL tenants, private operator bindings, cleanup');
} finally {
 if(worker && worker.exitCode===null && worker.signalCode===null){const done=new Promise(r=>worker.once('exit',r));worker.kill('SIGTERM');await done;}
 if(container)try{run(['rm','-f',container]);}catch{}
 await rm(dir,{recursive:true,force:true});
}
