import assert from 'node:assert/strict';
import { request } from 'node:http';
import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

async function sample(base, mode, phase) {
  for (let i = 0; i < 150; i++) {
    const response = await fetch(base + '/native/status', { signal: AbortSignal.timeout(2000) });
    const row = await response.json();
    if (row.mode === mode && row[phase]) return row;
    await wait(20);
  }
  throw Error('missing ' + phase + ' observation for ' + mode);
}

async function exercise(base, mode, guarded) {
  const url = base + '/native/' + mode + (guarded ? '?guarded' : '');
  const native = ['close', 'reset', 'client'].includes(mode);
  const controller = new AbortController();
  let client, replied = false;
  try {
    let settled;
    if (mode === 'reset' || mode === 'close') {
      client = request(url, { method:'POST', agent:false }, response => {
        replied = true;
        response.resume();
      });
      client.on('error', error => { if (error.code !== 'ECONNRESET') throw error; });
      settled = new Promise(resolve => client.once('close', resolve));
      client.setTimeout(5000, () => client.destroy());
      client.end('synthetic');
    } else {
      settled = fetch(url, { method:'POST', body:'synthetic',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]) })
        .then(r => r.status, error => error.name);
    }
    const ready = await sample(base, mode, 'ready');
    assert.equal(ready.done, false);
    if (native) assert.equal(ready.joined, false);
    if (mode === 'reset') client.socket.resetAndDestroy();
    if (mode === 'close') client.destroy();
    if (mode === 'client') controller.abort();
    const result = await settled;
    if (client) assert.equal(replied, false);
    else assert.equal(result, native ? 'AbortError' : 204);
    const row = await sample(base, mode, 'done');
    assert.equal(row.native, row.nativeFinal);
    assert.equal(row.joined, row.joinedFinal);
    assert.equal((await fetch(base + '/native/clear', {method:'POST'})).status, 204);
    return { ...row, pass: native ? row.joined && (guarded
      ? row.guarded && ['native','deadline'].includes(row.cause) : row.native && !row.guarded) :
      !row.native && row.joined === (mode !== 'normal') };
  } finally {
    controller.abort();
    client?.destroy();
  }
}

export async function nativeMatrix(wrangler, guarded=false) {
  const source = await readFile(new URL('./native-probe.js', import.meta.url), 'utf8');
  const rows = [];
  for (const transport of ['wrangler', 'direct', 'direct-passthrough']) {
    let runtime;
    try {
      let base = wrangler;
      if (transport !== 'wrangler') {
        runtime = new Miniflare(convertV4MiniflareOptions({
          host:'127.0.0.1', port:0, telemetry:{enabled:false}, workers:[{
            name:'keto-control', unsafeDirectSockets:[{host:'127.0.0.1',port:0}],
            compatibilityDate:'2026-11-18',
            compatibilityFlags:transport === 'direct' ? [] : ['request_signal_passthrough'],
            modules:[{type:'ESModule',path:'probe.mjs',
              contents:source + '\nexport default { fetch(req, env, ctx) { return nativeProbe(req,ctx); } };'}],
          }],
        }));
        await runtime.ready;
        base = (await runtime.unsafeGetDirectURL('keto-control')).origin;
      }
      assert.equal(new URL(base).hostname, '127.0.0.1');
      for (const mode of ['normal','explicit','deadline','client','close','reset']) {
        const row = await exercise(base,mode,guarded);
        rows.push(row);
        console.log(JSON.stringify({event:'keto.local.ingress',transport,...row}));
      }
    } finally { await runtime?.dispose(); }
  }
  return rows.every(row => row.pass);
}
