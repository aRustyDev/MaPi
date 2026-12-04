import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// Authenticate the local listener without disclosing the per-run gate. The
// challenge is repeated immediately before each credential-bearing request.
export function localOperatorChannel(endpoint, gate, alive, send = fetch) {
  const url = new URL(endpoint);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.pathname !== '/operator' || url.search || url.username || url.password || !/^[A-Za-z0-9_-]{43}$/.test(gate)) throw Error('Invalid local operator channel');
  const ready = new URL('/ready',url);
  async function probe() {
    if (!alive()) return false;
    const challenge = randomBytes(32).toString('base64url');
    const expected = createHmac('sha256',gate).update(challenge).digest();
    try {
      const response = await send(ready,{method:'GET',headers:{'x-mapi-challenge':challenge},redirect:'error',signal:AbortSignal.timeout(2000)});
      const proof = response.headers.get('x-mapi-ready');
      if (response.status !== 204 || typeof proof !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(proof) || !alive()) return false;
      const actual=Buffer.from(proof,'base64url');
      return actual.length === expected.length && timingSafeEqual(actual,expected);
    } catch { return false; }
  }
  return {
    probe,
    async post(body) {
      if (!await probe() || !alive()) throw Error('Local operator proxy unavailable');
      return send(url,{method:'POST',headers:{'content-type':'application/json','x-mapi-local-gate':gate},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(8000)});
    },
  };
}
