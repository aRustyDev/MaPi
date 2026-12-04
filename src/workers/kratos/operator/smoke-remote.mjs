// Local-only runner. Fixture JSON is read from stdin, never argv or logs.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkOperatorFixture } from './smoke-check.mjs';
import { localOperatorChannel } from './smoke-channel.mjs';

const [phase, wrangler] = process.argv.slice(2);
if (!['before','after'].includes(phase) || !wrangler || process.argv.length !== 4) throw Error('usage: smoke-remote.mjs <before|after> <wrangler-path> < fixture.json');
let input='';
for await (const part of process.stdin) { input += part; if (input.length > 32768) throw Error('Invalid fixture input'); }
let fixture; try { fixture=JSON.parse(input); } catch { throw Error('Invalid fixture input'); }
if (!/^[a-f0-9]{32}$/.test(fixture?.account ?? '')) throw Error('Invalid fixture input');
const gate=randomBytes(32).toString('base64url');
const temp=await mkdtemp(join(tmpdir(),'mapi-operator-proxy-'));
let processHandle;
let interrupted=false;
let spawnFailed=false;
const interrupt=()=>{ interrupted=true; if(processHandle?.exitCode===null) processHandle.kill('SIGTERM'); };
process.once('SIGINT',interrupt); process.once('SIGTERM',interrupt);
try {
  let port;
  do {
    const server=createServer(); await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
    port=server.address().port; await new Promise(resolve=>server.close(resolve));
  } while (port===18476 || port===18477 || (port>=18788 && port<=18797));
  const config={name:'mapi-operator-loopback-smoke',account_id:fixture.account,main:fileURLToPath(new URL('./smoke-proxy.mjs',import.meta.url)),compatibility_date:'2026-11-25',workers_dev:false,preview_urls:false,vars:{GATE:gate},services:[
    {binding:'PRIMARY',service:'mapi-kratos-operator-primary-staging-engine',entrypoint:'KratosOperator',remote:true},
    {binding:'SECONDARY',service:'mapi-kratos-operator-secondary-staging-engine',entrypoint:'KratosOperator',remote:true},
  ]};
  const path=join(temp,'wrangler.json'); await writeFile(path,JSON.stringify(config),{mode:0o600,flag:'wx'});
  processHandle=spawn(resolve(wrangler),['dev','--config',path,'--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--log-level','error'],{stdio:'ignore',env:{...process.env,XDG_CONFIG_HOME:join(temp,'config')}});
  processHandle.once('error',()=>{ spawnFailed=true; });
  const endpoint=`http://127.0.0.1:${port}/operator`;
  const channel=localOperatorChannel(endpoint,gate,()=>!interrupted && !spawnFailed && processHandle.exitCode===null && processHandle.signalCode===null);
  let ready=false;
  for(let i=0;i<120;i++) { try { if(await channel.probe()){ready=true;break;} } catch {} if(spawnFailed || processHandle.exitCode!==null) break; await new Promise(resolve=>setTimeout(resolve,250)); }
  if(!ready || interrupted) throw Error('Local operator proxy unavailable');
  const call=async (lane,read)=>{ const response=await channel.post({lane,read}); if(!response.ok) throw Error('Private operator unavailable'); return response.json(); };
  await checkOperatorFixture(call,fixture,phase);
  if (interrupted) throw Error('Interrupted');
  console.log(`PASS private operator ${phase} fixture (two tenants)`);
} catch { console.error('Private operator smoke failed'); process.exitCode=1; }
finally {
  if (processHandle && processHandle.exitCode===null && processHandle.signalCode===null) { const done=new Promise(resolve=>processHandle.once('exit',resolve)); processHandle.kill('SIGTERM'); const exited=await Promise.race([done.then(()=>true),new Promise(resolve=>setTimeout(()=>resolve(false),5000))]); if(!exited) { processHandle.kill('SIGKILL'); await done; } }
  process.removeListener('SIGINT',interrupt); process.removeListener('SIGTERM',interrupt);
  await rm(temp,{recursive:true,force:true});
}
