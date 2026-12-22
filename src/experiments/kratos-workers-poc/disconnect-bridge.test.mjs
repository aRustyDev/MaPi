import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import test from 'node:test';
import { disconnectBridge } from './disconnect-bridge.mjs';

test('a lost HTTP client cancels only its own login watcher', { timeout: 5000 }, async t => {
  const bridge = disconnectBridge();
  const watch = id => bridge.watch(new Request('http://probe/', {headers:{'x-local-disconnect':id}}));
  const waiting = [Promise.withResolvers(), Promise.withResolvers()];
  const upstream = createServer((req, res) => {
    req.resume();
    const id = req.headers['x-local-disconnect'];
    waiting[Number(req.url.at(-1))].resolve({id, wait:watch(id), res});
  });
  upstream.listen(0,'127.0.0.1');
  await once(upstream, 'listening');
  t.after(async () => {
    upstream.closeAllConnections();
    upstream.close();
    await bridge.close();
  });
  const port = await bridge.listen(new URL('http://127.0.0.1:' + upstream.address().port),0);
  const clients = waiting.map((_, i) => {
    const req = request({host:'127.0.0.1',port,method:'POST',path:'/self-service/login?case=' + i,
      headers:{'x-local-disconnect':'foreign'},agent:false}, res => res.resume());
    req.on('error', () => {});
    req.end();
    return req;
  });
  const [a,b] = await Promise.all(waiting.map(item=>item.promise));
  assert.notEqual(a.id,b.id);
  assert.notEqual(a.id,'foreign');
  assert.equal((await watch('foreign')).status,409);
  assert.equal((await watch(b.id)).status,409);
  clients[0].destroy();
  assert.equal((await a.wait).status,409);
  a.res.end();
  b.res.end();
  assert.equal((await b.wait).status,204);
  assert.equal((await watch(a.id)).status,409);
  assert.equal((await watch(b.id)).status,409);
});
