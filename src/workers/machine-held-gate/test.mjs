import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const proxy = await readFile('src/workers/machine-held-gate/worker.mjs', 'utf8');
const relay = await readFile('src/workers/machine-held-gate/loopback.mjs', 'utf8');
const body = await readFile('worker/request-body.js', 'utf8');
const caller = `export default { async fetch(req, env) { const { op, input } = await req.json(); try {
  const value = op === 'arm' ? await env.CONTROL.arm(input.project, input.keyId) : op === 'observe' ? await env.CONTROL.observe(input.project, input.receipt) : op === 'release' ? await env.CONTROL.release(input.project, input.receipt) : op === 'revoke' ? await env.BACKEND.revoke() : op === 'badverify' ? await env.BAD.verifyMachine(input) : op === 'badcheck' ? await env.BAD.checkMachineGeneration(input) : op === 'verify' ? await env.PROXY.verifyMachine(input) : await env.PROXY.checkMachineGeneration(input);
  return Response.json(value);
} catch { return new Response(null, {status: 400}); } } };`;
const backend = `import { WorkerEntrypoint, DurableObject } from 'cloudflare:workers';
export class State extends DurableObject { revoke() { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS revoked (id INTEGER)'); this.ctx.storage.sql.exec('INSERT INTO revoked VALUES (1)'); } check() { return this.ctx.storage.sql.exec("SELECT name FROM sqlite_master WHERE name='revoked'").toArray().length ? {decision:'deny'} : {decision:'allow'}; } }
export class Backend extends WorkerEntrypoint { verifyMachine(input) { return {decision:'allow', ...input}; } checkMachineGeneration() { return this.env.STATE.getByName('fixture').check(); } revoke() { return this.env.STATE.getByName('fixture').revoke(); } }`;
let mf;
try {
  mf = new Miniflare(convertV4MiniflareOptions({ host:'127.0.0.1', port:0, telemetry:{enabled:false}, workers:[
    {name:'caller', compatibilityDate:'2026-11-18', modules:[{type:'ESModule',path:'caller.js',contents:caller}], serviceBindings:{PROXY:{name:'proxy',entrypoint:'HeldTalosMachine'}, CONTROL:{name:'proxy',entrypoint:'HoldControl'}, BACKEND:{name:'backend',entrypoint:'Backend'}, BAD:{name:'bad-proxy',entrypoint:'HeldTalosMachine'}}},
    {name:'proxy', compatibilityDate:'2026-11-18', modules:[{type:'ESModule',path:'proxy.mjs',contents:proxy}], bindings:{SYNTHETIC_PROJECTS:JSON.stringify(['fixture-project','fixture-project-b'])}, durableObjects:{HOLD:{className:'HoldCoordinator',useSQLite:true}}, serviceBindings:{TALOS_MACHINE:{name:'backend',entrypoint:'Backend'}}},
    {name:'bad-proxy', compatibilityDate:'2026-11-18', modules:[{type:'ESModule',path:'bad.mjs',contents:proxy}], durableObjects:{HOLD:{className:'HoldCoordinator',useSQLite:true}}, serviceBindings:{TALOS_MACHINE:{name:'backend',entrypoint:'Backend'}}},
    {name:'relay', compatibilityDate:'2026-11-18', modules:[{type:'ESModule',path:'src/workers/machine-held-gate/loopback.mjs',contents:relay},{type:'ESModule',path:'worker/request-body.js',contents:body}], bindings:{HOLD_LOOPBACK_TOKEN:'a'.repeat(64),HOLD_LOOPBACK_PROJECTS:JSON.stringify(['fixture-project','fixture-project-b'])}, serviceBindings:{HOLD_CONTROL:{name:'proxy',entrypoint:'HoldControl'}}},
    {name:'backend', compatibilityDate:'2026-11-18', modules:[{type:'ESModule',path:'backend.mjs',contents:backend}], durableObjects:{STATE:{className:'State',useSQLite:true}}},
  ]}));
  const call = async (op, input = {}) => mf.dispatchFetch('http://localhost/', {method:'POST',body:JSON.stringify({op,input})});
  const json = async (op,input) => (await call(op,input)).json();
  const wrapper = await mf.getWorker('proxy');
  assert.equal((await wrapper.fetch('http://localhost/anything')).status,404);
  const relayWorker = await mf.getWorker('relay');
  const relayCall = async (op,input) => relayWorker.fetch('http://127.0.0.1/'+op, {method:'POST', headers:{authorization:'Bearer '+'a'.repeat(64)}, body:JSON.stringify(input)});
  const key = {project:'fixture-project',keyId:'disposable',generation:'old'};
  assert.equal((await call('arm',{...key,project:'other'})).status,400);
  assert.equal((await json('verify',key)).generation,'old');
  const first = await (await relayCall('arm',{fixture:0,keyId:key.keyId})).json();
  const control = {project:key.project, receipt:first.receipt};
  assert.equal((await json('check',{...key,keyId:'other'})).decision,'allow');
  const held = json('check',key);
  for (let n=0; n<100 && (await json('observe',control)).state !== 'held'; n++) await new Promise(r=>setTimeout(r,20));
  assert.equal((await json('observe',control)).state,'held');
  await call('revoke');
  assert.equal((await json('check',key)).decision,'deny');
  assert.deepEqual(await (await relayCall('release',{fixture:0,receipt:first.receipt})).json(),{state:'released'});
  assert.equal((await held).decision,'deny');
  assert.equal((await json('observe',control)).state,'done');
  const old = await json('arm',key);
  const expired = json('check',key);
  assert.equal((await expired).decision,'unavailable');
  const next = await json('arm',key);
  const nextControl = {project:key.project, receipt:next.receipt};
  const nextHeld = json('check',key);
  for (let n=0; n<100 && (await json('observe',nextControl)).state !== 'held'; n++) await new Promise(r=>setTimeout(r,20));
  assert.equal((await call('release',{project:key.project,receipt:old.receipt})).status,400);
  assert.equal((await call('observe',{project:key.project,receipt:old.receipt})).status,400);
  assert.equal((await call('release',{project:'fixture-project-b',receipt:next.receipt})).status,400);
  assert.equal((await json('observe',nextControl)).state,'held');
  await json('release',nextControl);
  assert.equal((await nextHeld).decision,'deny');
  assert.equal((await json('badverify',key)).decision,'unavailable');
  assert.equal((await json('badcheck',key)).decision,'unavailable');
  assert.equal((await json('verify',{...key,project:'outside'})).decision,'unavailable');
  assert.equal((await json('check',{...key,project:'outside'})).decision,'unavailable');
  assert.equal((await json('verify',{...key,project:'fixture-project-b'})).decision,'allow');
  console.log('Private workerd RPC hold, isolation, fresh denial, release and timeout passed.');
} finally { if (mf) await mf.dispose(); }
