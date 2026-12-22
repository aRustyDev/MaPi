// Minimal loopback workerd control for disconnect propagation after the
// request body is consumed. No browser, database, proxy or identity guest.
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const source = `export default {
  async fetch(req, env, ctx) {
    await req.text();
    const control = new AbortController();
    const joined = AbortSignal.any([req.signal, control.signal]);
    const report = name => env.OBS.fetch('http://fixture/' + name);
    req.signal.addEventListener('abort', () => ctx.waitUntil(report('native')), {once:true});
    joined.addEventListener('abort', () => ctx.waitUntil(report('joined')), {once:true});
    // Keep only the observation alive and sample both signals after the
    // client has closed. The native cases never invoke control.abort().
    const check = async () => {
      const ready = await report('ready');
      if (ready.status === 409) control.abort();
      await new Promise(resolve => setTimeout(resolve, 500));
      await report(req.signal.aborted ? 'aborted' : joined.aborted ? 'explicit' : 'live');
    };
    const observed = check();
    ctx.waitUntil(observed);
    await observed;
    return new Response(null, {status:204});
  }
}`;

async function within(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_,reject) => {
      timer = setTimeout(() => reject(Error('disconnect observation timed out')),5000);
    })]);
  } finally { clearTimeout(timer); }
}

async function probe(passthrough, mode) {
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  const seen = new Set(), final = Promise.withResolvers();
  const runtime = new Miniflare(convertV4MiniflareOptions({
    host:'127.0.0.1', port:0, telemetry:{enabled:false}, workers:[{
      name:'caller', unsafeDirectSockets:[{host:'127.0.0.1', port:0}],
      compatibilityDate:'2026-11-25', compatibilityFlags:passthrough ? ['request_signal_passthrough'] : [],
      modules:[{type:'ESModule', path:'caller.mjs', contents:source}],
      serviceBindings:{ OBS: async req => {
        const stage = new URL(req.url).pathname.slice(1);
        if (stage === 'ready') {
          entered.resolve();
          await release.promise;
          return new Response(null, {status:mode === 'explicit' ? 409 : 204});
        }
        if (['live','explicit','aborted'].includes(stage)) final.resolve(stage);
        else seen.add(stage);
        return new Response(null,{status:204});
      }},
    }],
  }));
  let client;
  try {
    await runtime.ready;
    const url = await runtime.unsafeGetDirectURL('caller');
    assert.equal(url.hostname,'127.0.0.1');
    const closed = Promise.withResolvers();
    let replied = false;
    client = request(url, {method:'POST',agent:false}, res => { replied = true; res.resume(); });
    client.on('error', err => {
      if (err.code !== 'ECONNRESET') entered.reject(err);
    });
    client.once('close',closed.resolve);
    client.end('fixture');
    await within(entered.promise);
    if (mode === 'reset') client.socket.resetAndDestroy();
    else client.destroy();
    await within(closed.promise);
    assert.equal(replied,false);
    release.resolve();
    const state = await within(final.promise);
    const direct = seen.has('native'), joined = seen.has('joined');
    console.log(JSON.stringify({event:'kratos.local.ingress',passthrough,mode,direct,joined,state}));
    if (mode === 'explicit') {
      assert.ok(joined && ['explicit','aborted'].includes(state));
      return true;
    }
    return direct && joined && state === 'aborted';
  } finally {
    release.resolve();
    client?.destroy();
    await runtime.dispose();
  }
}

for (const passthrough of [true,false]) {
  for (const mode of ['explicit','close','reset']) {
    if (!await probe(passthrough,mode)) process.exitCode = 1;
  }
}
