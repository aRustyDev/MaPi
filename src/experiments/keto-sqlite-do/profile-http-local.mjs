import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
async function port() { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const p = s.address().port; await new Promise(r => s.close(r)); return p; }
const p = await port(), inspector = await port(), state = mkdtempSync(resolve(tmpdir(), 'keto-profile-'));
const child = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', resolve(root, 'src/experiments/keto-sqlite-do/wrangler.jsonc'), '--ip', '127.0.0.1', '--port', String(p), '--inspector-port', String(inspector), '--persist-to', state], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, stdio: 'ignore' });
const url = `http://127.0.0.1:${p}`;
const tuple = (namespace,object,relation,subject_set) => ({namespace,object,relation,subject_set});
const alice = {namespace:'User',object:'alice'};
const rows = [tuple('File','design','parents',{namespace:'Folder',object:'root'}), tuple('Folder','root','viewers',{namespace:'Group',object:'staff',relation:'members'}), tuple('Group','staff','members',alice)];
const check = tuple('File','design','view',alice);
async function req(path,method,body) { const t = performance.now(); const r = await fetch(url + path, { method, headers: {'content-type':'application/json','x-test-graph':'alpha'}, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }); const text = await r.text(); return { status:r.status, body:text, ms:performance.now()-t }; }
function summary(a) { const v=a.map(x=>x.ms).sort((x,y)=>x-y); return {n:v.length,p50:+v[Math.ceil(v.length*.5)-1].toFixed(2),p95:+v[Math.ceil(v.length*.95)-1].toFixed(2),max:+v.at(-1).toFixed(2)}; }
try {
 let ready=false; for(let i=0;i<300;i++) { if(child.exitCode!==null) throw new Error('worker exited'); try { if((await fetch(url+'/health',{signal:AbortSignal.timeout(1000)})).ok) { ready=true; break; } } catch {} await delay(100); }
 if(!ready) throw new Error('worker not ready');
 const seed=await req('/admin/relation-tuples','PATCH',rows.map(relation_tuple=>({action:'insert',relation_tuple}))); if(seed.status!==204) throw new Error('seed failed');
 const run=async()=>{const r=await req('/relation-tuples/check/openapi','POST',check); if(r.status!==200 || JSON.parse(r.body).allowed!==true) throw new Error('check failed');return r;};
 await run(); const serial=[]; for(let i=0;i<10;i++) serial.push(await run());
 const batchStart=performance.now(); const parallel=await Promise.all(Array.from({length:8},run));
 console.log(JSON.stringify({serial:summary(serial),parallel:summary(parallel),parallelBatchMs:+(performance.now()-batchStart).toFixed(2)}));
} finally { if(child.exitCode===null&&child.signalCode===null) {const exit=once(child,'exit');child.kill('SIGTERM');await exit;} rmSync(state,{recursive:true,force:true}); }
