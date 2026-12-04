// Local-only control relay. The hosted gate has no control HTTP routes.
import smoke from './smoke-proxy.js';
import { readBoundedText } from '../../../worker/request-body.js';

const encoder = new TextEncoder();
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hidden = () => new Response(null, { status: 404 });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/race/')) return smoke.fetch(request, env);
    const action = url.pathname.slice('/race/'.length);
    if (url.hostname !== '127.0.0.1' || request.method !== 'POST' || url.search ||
        !['arm', 'state', 'release'].includes(action)) return hidden();
    const token = env.MAPI_ADMIN_RACE_TOKEN;
    if (!/^[a-f0-9]{64}$/.test(token ?? '')) return hidden();
    const actual = encoder.encode(request.headers.get('authorization') ?? '');
    const expected = encoder.encode(`Bearer ${token}`);
    if (actual.length !== expected.length || !crypto.subtle.timingSafeEqual(actual, expected)) return hidden();
    try {
      if (action === 'arm') {
        const { phase, ticket } = await env.RACE.arm();
        if (phase !== 'armed' || !uuid.test(ticket)) throw Error('Invalid race state');
        return Response.json({ phase, ticket }, { headers: { 'cache-control': 'no-store' } });
      }
      const { ticket } = JSON.parse(await readBoundedText(request, 128));
      if (!uuid.test(ticket ?? '')) return new Response(null, { status: 400 });
      const { phase } = await env.RACE[action](ticket);
      if (!['armed', 'held', 'released', 'done', 'expired'].includes(phase)) throw Error('Invalid race state');
      return Response.json({ phase }, { headers: { 'cache-control': 'no-store' } });
    } catch { return new Response(null, { status: 503 }); }
  },
};
