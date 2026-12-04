// Disposable loopback stock Kratos admin for an explicitly guarded staging DB.
import { randomBytes } from 'node:crypto';
import { execFileSync,spawn } from 'node:child_process';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stageAGuard } from './stage-a-synthetic.mjs';
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';
import { validateDsn,minimalEnvironment } from './stage-db-dsn.mjs';
const env=process.env;
stageAGuard(env);
const dsn=env.KRATOS_STOCK_DSN,binary=env.KRATOS_BINARY;
if(!binary || !dsn) throw Error('Stage A stock admin configuration missing');
validateDsn(dsn,{origin:env.KRATOS_DB_ORIGIN,database:env.KRATOS_DB_NAME,role:env.KRATOS_RUNTIME_ROLE});
let version;try{version=execFileSync(binary,['version'],{env:minimalEnvironment(dsn),encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{throw Error('Stock binary unavailable');}
if(!/\b(?:v)?26\.2\.0\b/.test(version) || !version.includes('9d7085948039ffb8960160d4979f71527b5cf4d5')) throw Error('Unexpected stock Kratos version');
const dir=await mkdtemp(join(tmpdir(),'mapi-stage-a-admin-'));
const { ports } = stageALane(env.SYNTHETIC_STAGE_LANE);
const base = loopbackOrigin(ports.stockPublic);
const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:ports.stockPublic,base_url:base+'/'},admin:{host:'127.0.0.1',port:ports.stockAdmin,base_url:loopbackOrigin(ports.stockAdmin)+'/'}},selfservice:{default_browser_return_url:base+'/',allowed_return_urls:[base],methods:{password:{enabled:true}},flows:{login:{ui_url:base+'/login'},error:{ui_url:base+'/error'},registration:{ui_url:base+'/registration'},settings:{ui_url:base+'/settings'},recovery:{ui_url:base+'/recovery'},verification:{ui_url:base+'/verification'},logout:{after:{default_browser_return_url:base+'/login'}}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:pathToFileURL(resolve('src/experiments/kratos-workers-poc/identity.schema.json')).href}]},hashers:{algorithm:'argon2'},secrets:{cookie:[randomBytes(32).toString('hex')],cipher:[randomBytes(16).toString('hex')]},log:{level:'error',leak_sensitive_values:false}};
try {
  const file=join(dir,'config.json');await writeFile(file,JSON.stringify(config),{mode:0o600});
  const child=spawn(binary,['serve','-c',file,'--dev'],{env:{...minimalEnvironment(dsn),SERVE_PUBLIC_HOST:'127.0.0.1',SERVE_PUBLIC_PORT:String(ports.stockPublic),SERVE_ADMIN_HOST:'127.0.0.1',SERVE_ADMIN_PORT:String(ports.stockAdmin)},stdio:'ignore'});
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
  console.log('Synthetic stock admin starting on 127.0.0.1:' + ports.stockAdmin + '.');
  const code=await new Promise(done=>{child.on('error',()=>done(1));child.on('exit',code=>done(code??1));});if(code){console.error('Synthetic stock admin exited.');process.exitCode=1;}
} finally {await rm(dir,{recursive:true,force:true});}
