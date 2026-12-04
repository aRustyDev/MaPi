import { createServer, request as httpRequest } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';

// One request only. This is an in-process fixture, never a deployable Worker.
export async function armTransportLoss({ target, expectedStatus, captureLocation = false }) {
  const url = new URL(target);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.username || url.password || url.hash || url.search || !url.port) throw Error('Target must be an exact loopback HTTP URL');
  if (!Number.isInteger(expectedStatus) || expectedStatus < 200 || expectedStatus >= 300) throw Error('Expected status must be successful');
  const gate = randomBytes(32).toString('hex');
  let claimed = false;
  let settle;
  const outcome = new Promise(resolve => { settle = resolve; });
  const server = createServer(async (req, res) => {
    const supplied = req.headers['x-loss-gate'];
    const valid = typeof supplied === 'string' && /^[a-f0-9]{64}$/.test(supplied) && timingSafeEqual(Buffer.from(supplied), Buffer.from(gate));
    if (req.method !== 'POST' || req.url !== url.pathname || !valid || claimed) { res.writeHead(404).end(); return; }
    claimed = true;
    let downstreamClosed = false;
    res.once('close', () => { downstreamClosed = true; });
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) { size += chunk.length; if (size > 65536) throw Error('Request too large'); chunks.push(chunk); }
      const headers = {};
      for (const name of ['content-type', 'authorization', 'cookie', 'origin', 'x-csrf-token', 'x-zitadel-csrf', 'sec-fetch-site', 'x-fixture-token', 'x-relay-gate']) if (typeof req.headers[name] === 'string') headers[name] = req.headers[name];
      const upstreamResult = await new Promise((resolve, reject) => {
        const upstream = httpRequest(url, { method: 'POST', headers, agent: false, timeout: 30000 }, response => {
          response.on('error', reject);
          response.resume();
          response.once('end', () => resolve({ status: response.statusCode, location: captureLocation ? response.headers.location : undefined }));
        });
        upstream.once('timeout', () => upstream.destroy());
        upstream.once('error', reject);
        upstream.end(Buffer.concat(chunks));
      });
      const { status, location } = upstreamResult;
      if (downstreamClosed || res.destroyed) { settle({ state: 'downstream-closed' }); return; }
      if (status !== expectedStatus) { settle({ state: 'unexpected-status', status }); res.writeHead(502).end(); return; }
      res.socket.destroy();
      settle(captureLocation ? { state: 'dropped', status, location } : { state: 'dropped', status });
    } catch { settle({ state: downstreamClosed ? 'downstream-closed' : 'upstream-failed' }); res.socket?.destroy(); }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}${url.pathname}`, gate, outcome, close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())) };
}
