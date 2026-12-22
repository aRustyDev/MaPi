// Local alternative to the direct workerd listener. A request-specific wait
// follows the actual HTTP connection. The test driver has no abort capability.
import { createServer, request } from 'node:http';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import assert from 'node:assert/strict';

export function disconnectBridge() {
  const active = new Map();
  let origin;
  const server = createServer((req, res) => {
    const headers = { ...req.headers };
    delete headers['x-local-disconnect'];
    const watched = req.method === 'POST' && req.url.split('?')[0] === '/self-service/login';
    const id = randomUUID();
    const completion = Promise.withResolvers();
    if (watched) {
      headers['x-local-disconnect'] = id;
      active.set(id, completion);
    }
    function finish(closed) {
      if (!active.delete(id)) return;
      completion.resolve(closed);
    }
    res.once('close', () => finish(!res.writableFinished));
    const upstream = request({ host: '127.0.0.1', port: origin.port, path: req.url,
      method: req.method, headers, agent: false }, reply => {
      finish(false);
      if (res.destroyed) { reply.resume(); return; }
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    upstream.on('error', () => { finish(true); res.destroy(); });
    upstream.setTimeout(60000, () => upstream.destroy());
    req.on('error', () => upstream.destroy());
    req.pipe(upstream);
  });
  return {
    async listen(target, port = 4456) {
      assert.equal(target.hostname, '127.0.0.1');
      origin = target;
      if (server.listening) return;
      server.listen(port, '127.0.0.1');
      await once(server, 'listening');
      return server.address().port;
    },
    async watch(request) {
      const entry = active.get(request.headers.get('x-local-disconnect'));
      if (!entry || entry.used) return new Response(null, {status:409});
      entry.used = true;
      return new Response(null, {status: await entry.promise ? 409 : 204});
    },
    async close() {
      const done = new Promise(resolve => server.close(resolve));
      server.closeAllConnections();
      await done;
      assert.equal(active.size, 0, 'orphaned local disconnect watchers');
    },
  };
}
