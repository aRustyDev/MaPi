// Local protocol experiment only. Each stream gets its own upstream TCP
// connection. There is no Worker control binding or browser abort header.
import { createSecureServer, constants } from 'node:http2';
import { request } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';

const hop = new Set(['connection','keep-alive','transfer-encoding','upgrade','proxy-connection','http2-settings']);
function endToEnd(headers) {
  return Object.fromEntries(Object.entries(headers).filter(([key]) =>
    !key.startsWith(':') && !hop.has(key) && !key.startsWith('x-mapi-fixture-') && key !== 'x-local-disconnect'));
}

export function cancellationIngress(tls, observe) {
  let target;
  const sockets = new Set();
  const server = createSecureServer({ ...tls, allowHTTP1: true }, (req, res) => {
    const login = req.method === 'POST' && req.url.split('?')[0] === '/self-service/login';
    const stream = req.stream;
    if (login && (!stream || req.socket.alpnProtocol !== 'h2')) {
      res.writeHead(421).end();
      return;
    }
    const headers = endToEnd(req.headers);
    headers.host = '127.0.0.1:4456';
    const upstream = request({host:'127.0.0.1', port:target.port, method:req.method,
      path:req.url, headers, agent:false}, reply => {
      if (res.destroyed) { reply.resume(); return; }
      res.writeHead(reply.statusCode, endToEnd(reply.headers));
      reply.on('error', () => res.destroy());
      reply.pipe(res);
    });
    let localError = false;
    upstream.on('error', () => { localError = true; res.destroy(); });
    upstream.setTimeout(22000, () => { localError = true; upstream.destroy(); });
    if (login) {
      observe('h2-stream');
      let handled = false;
      const clientCancel = () => {
        if (handled || localError || res.writableFinished || stream.rstCode !== constants.NGHTTP2_CANCEL) return;
        handled = true;
        observe('h2-cancel');
        const socket = upstream.socket;
        if (socket && !socket.destroyed && !socket.connecting) {
          socket.resetAndDestroy();
          observe('upstream-reset');
        } else {
          // Do not let a queued request start after a canceled stream.
          upstream.destroy();
        }
      };
      stream.on('aborted', clientCancel);
      stream.on('close', clientCancel);
      stream.on('error', () => {});
    }
    req.on('error', () => { if (!login) upstream.destroy(); });
    req.pipe(upstream);
  });
  server.on('connection', socket => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });
  return {
    async listen(url) {
      assert.equal(url.hostname, '127.0.0.1');
      target = url;
      if (!server.listening) {
        server.listen(4456, '127.0.0.1');
        await once(server, 'listening');
      }
    },
    async close() {
      if (!server.listening) return;
      const done = new Promise(resolve => server.close(resolve));
      for (const socket of sockets) socket.destroy();
      await done;
    }
  };
}
