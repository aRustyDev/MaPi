import { strict as assert } from 'node:assert';
import { createServer, request } from 'node:http';
import { test } from 'node:test';
import { armTransportLoss } from './transport-loss.mjs';

const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const stop = server => new Promise(resolve => server.close(resolve));
function send(url, gate, body = '{}') {
  return new Promise(resolve => {
    const req = request(url, { method:'POST', headers: { 'x-loss-gate':gate, 'content-type':'application/json' } });
    let headers = false;
    req.on('response', res => { headers = true; res.resume(); res.on('end', () => resolve({headers, status:res.statusCode})); });
    req.on('error', () => resolve({headers}));
    req.end(body);
  });
}
test('committed reply is dropped before headers and scope is single-use', async () => {
  let commits = 0;
  const upstream = createServer((req, res) => { req.resume(); req.on('end', () => { commits++; res.writeHead(201); res.end('{"secret":"must-not-escape"}'); }); });
  await listen(upstream);
  const proxy = await armTransportLoss({ target:`http://127.0.0.1:${upstream.address().port}/issue`, expectedStatus:201 });
  try {
    assert.equal((await send(proxy.url, '0'.repeat(64))).status, 404);
    assert.equal((await send(proxy.url.replace('/issue','/other'), proxy.gate)).status, 404);
    assert.deepEqual(await send(proxy.url, proxy.gate), {headers:false});
    assert.deepEqual(await proxy.outcome, {state:'dropped', status:201});
    assert.equal(commits, 1);
    assert.equal((await send(proxy.url, proxy.gate)).status, 404);
    assert.equal(commits, 1);
  } finally { await proxy.close(); await stop(upstream); }
});
test('an unexpected upstream status is never reported as committed success', async () => {
  const upstream = createServer((_req, res) => res.writeHead(409).end());
  await listen(upstream);
  const proxy = await armTransportLoss({ target:`http://127.0.0.1:${upstream.address().port}/rotate`, expectedStatus:201 });
  try { assert.equal((await send(proxy.url, proxy.gate)).status, 502); assert.deepEqual(await proxy.outcome, {state:'unexpected-status',status:409}); }
  finally { await proxy.close(); await stop(upstream); }
});
test('rejects remote targets', async () => { await assert.rejects(armTransportLoss({target:'https://example.com/issue', expectedStatus:201})); });

test('direct upstream connection ignores proxy environment', async () => {
  const prior = process.env.HTTP_PROXY;
  process.env.HTTP_PROXY = 'http://127.0.0.1:1';
  const upstream = createServer((_req, res) => res.writeHead(204).end());
  await listen(upstream);
  const proxy = await armTransportLoss({ target:`http://127.0.0.1:${upstream.address().port}/revoke`, expectedStatus:204 });
  try { assert.deepEqual(await send(proxy.url, proxy.gate), {headers:false}); assert.deepEqual(await proxy.outcome, {state:'dropped',status:204}); }
  finally { await proxy.close(); await stop(upstream); if (prior === undefined) delete process.env.HTTP_PROXY; else process.env.HTTP_PROXY = prior; }
});
test('early client disconnect is not counted as deliberate loss', async () => {
  let reply;
  const upstream = createServer((_req, res) => { reply = () => res.writeHead(201).end(); });
  await listen(upstream);
  const proxy = await armTransportLoss({ target:`http://127.0.0.1:${upstream.address().port}/issue`, expectedStatus:201 });
  try {
    const req = request(proxy.url, { method:'POST', headers: { 'x-loss-gate':proxy.gate } });
    req.on('error', () => {}); req.end('{}');
    while (!reply) await new Promise(resolve => setTimeout(resolve, 5));
    req.destroy();
    await new Promise(resolve => setTimeout(resolve, 30));
    reply();
    assert.deepEqual(await proxy.outcome, {state:'downstream-closed'});
  } finally { await proxy.close(); await stop(upstream); }
});


test('captures only the original Location in memory when explicitly enabled', async () => {
  const upstream = createServer((_req, res) => res.writeHead(201, {location:'/fixture/key'}).end('{"secret":"never-returned"}'));
  await listen(upstream);
  const proxy = await armTransportLoss({target:`http://127.0.0.1:${upstream.address().port}/issue`, expectedStatus:201, captureLocation:true});
  try { assert.deepEqual(await send(proxy.url, proxy.gate), {headers:false}); assert.deepEqual(await proxy.outcome, {state:'dropped',status:201,location:'/fixture/key'}); }
  finally { await proxy.close(); await stop(upstream); }
});
