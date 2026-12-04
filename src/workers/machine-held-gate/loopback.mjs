// Local-only control relay. Never deploy this Worker.
import { readBoundedText } from '../../../worker/request-body.js';

const encoder = new TextEncoder();
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function projects(raw) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) && value.length === 2 && value.every(p => typeof p === 'string' && p.length > 0 && p.length <= 512) && value[0] !== value[1] ? value : null;
  } catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const operation = url.pathname.slice(1);
    if (url.hostname !== '127.0.0.1' || request.method !== 'POST' || url.search || !['arm', 'observe', 'release'].includes(operation)) return new Response(null, {status:404});
    const token = env.HOLD_LOOPBACK_TOKEN;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return new Response(null, {status:404});
    const supplied = encoder.encode(request.headers.get('authorization') ?? ''), expected = encoder.encode(`Bearer ${token}`);
    if (supplied.length !== expected.length || !crypto.subtle.timingSafeEqual(supplied, expected)) return new Response(null, {status:404});
    const scope = projects(env.HOLD_LOOPBACK_PROJECTS);
    if (!scope) return new Response(null, {status:503});
    let input;
    try { input = JSON.parse(await readBoundedText(request, 2048)); } catch { return new Response(null, {status:400}); }
    const field = operation === 'arm' ? 'keyId' : 'receipt';
    if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).sort().join(',') !== `fixture,${field}` || ![0,1].includes(input.fixture) || typeof input[field] !== 'string' || !input[field] || input[field].length > 512 || (field === 'receipt' && !uuid.test(input.receipt))) return new Response(null, {status:400});
    try {
      const result = await env.HOLD_CONTROL[operation](scope[input.fixture], input[field]);
      if (operation === 'arm') {
        if (result?.state !== 'armed' || typeof result.receipt !== 'string' || !uuid.test(result.receipt)) throw Error('Invalid control response');
        return Response.json({state:'armed',receipt:result.receipt}, {headers:{'cache-control':'no-store'}});
      }
      if (!['armed','held','released','done'].includes(result?.state) || (operation === 'release' && result.state !== 'released')) throw Error('Invalid control response');
      return Response.json({state:result.state}, {headers:{'cache-control':'no-store'}});
    } catch { return new Response(null, {status:503, headers:{'cache-control':'no-store'}}); }
  },
};
