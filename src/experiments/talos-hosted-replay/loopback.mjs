// Local-only authenticated fixture relay. Never deploy.
import { readBoundedText } from '../../../worker/request-body.js';
const enc = new TextEncoder();
function gate(expected, supplied) {
  if (!/^[a-f0-9]{64}$/.test(expected ?? '') || !/^[a-f0-9]{64}$/.test(supplied ?? '')) return false;
  return crypto.subtle.timingSafeEqual(enc.encode(expected), enc.encode(supplied));
}
export default { async fetch(request, env) {
  const url = new URL(request.url);
  if (url.hostname !== '127.0.0.1' || url.search && !/^\?project_id=proj_[A-Za-z0-9_-]+$/.test(url.search) || !gate(env.TALOS_ADMIN_RELAY_GATE,request.headers.get('x-relay-gate'))) return new Response(null,{status:404});
  if (request.method === 'POST' && url.pathname === '/evidence') {
    try {
      const body = JSON.parse(await readBoundedText(request,8192));
      if (!body || ![0,1].includes(body.fixture) || typeof body.token !== 'string' || !body.token || body.token.length > 512) return new Response(null,{status:400});
      if (body.operation === 'verify' && Object.keys(body).sort().join(',') === 'credential,fixture,operation,token' && typeof body.credential === 'string' && body.credential.length <= 4096) return Response.json(await env.EVIDENCE.verify(body.fixture,body.token,body.credential));
      if (['detail','audit'].includes(body.operation) && Object.keys(body).sort().join(',') === 'fixture,keyId,operation,token' && typeof body.keyId === 'string' && /^[a-f0-9-]{36}$/.test(body.keyId)) return Response.json(await env.EVIDENCE[body.operation](body.fixture,body.token,body.keyId));
      return new Response(null,{status:400});
    } catch { return new Response(null,{status:503}); }
  }
  if (request.method === 'POST' && url.pathname === '/talos-control') {
    try {
      const body = JSON.parse(await readBoundedText(request,2048));
      if (!body || ![0,1].includes(body.fixture) || typeof body.token !== 'string' || !body.token || body.token.length > 512) return new Response(null,{status:400});
      if (body.operation === 'grant' && Object.keys(body).sort().join(',') === 'action,allowed,fixture,operation,principal,token' && typeof body.principal === 'string' && typeof body.action === 'string' && typeof body.allowed === 'boolean') return Response.json(await env.TALOS_CONTROL.grant(body.fixture,body.token,body.principal,body.action,body.allowed));
      if (body.operation === 'reconcile' && Object.keys(body).sort().join(',') === 'fixture,operation,token') return Response.json(await env.TALOS_CONTROL.reconcile(body.fixture,body.token));
      return new Response(null,{status:400});
    } catch { return new Response(null,{status:503}); }
  }
  if (request.method === 'POST' && url.pathname === '/bootstrap-control') return env.BOOTSTRAP.fetch(new Request('https://control.invalid/', request), {redirect:'manual'});
  const match = /^\/([ab])(\/.*)$/.exec(url.pathname);
  if (!match) return new Response(null,{status:404});
  const path = match[2];
  const allowed = (request.method === 'POST' && ['/login','/logout','/_mapi/admin/projects','/_mapi/admin/users','/api/v1/grants','/v2alpha1/admin/issuedApiKeys'].includes(path)) ||
    (request.method === 'GET' && (path === '/app' || /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]{36}:rotationReceipt$/.test(path))) ||
    (request.method === 'POST' && /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]{36}:(?:rotate|revoke)$/.test(path));
  if (!allowed) return new Response(null,{status:404});
  const target = new URL(`https://${match[1]}.talos-admin.invalid`); target.pathname = path; target.search = url.search;
  const forwarded = new Request(target,request); forwarded.headers.delete('host'); forwarded.headers.delete('x-relay-gate');
  return env.APP.fetch(forwarded,{redirect:'manual'});
} };
