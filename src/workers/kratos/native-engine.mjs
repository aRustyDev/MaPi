// Worker entrypoints for a private, long-lived stock Kratos runtime.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { readBoundedBody } from '../../../worker/request-body.js';

const publicOrigin = 'http://127.0.0.1:8788';
const adminOrigin = 'http://127.0.0.1:8789';
const browserRoutes = new Set([
  'GET /self-service/login/browser',
  'GET /self-service/login/flows',
  'POST /self-service/login',
  'GET /sessions/whoami',
  'GET /self-service/logout/browser',
  'GET /self-service/logout',
]);
const sessionPath = /^\/sessions\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const deny = (status = 404) => new Response(null, {status, headers: {'cache-control':'no-store'}});

async function forward(request, transport, bodyLimit) {
  if (!transport) return deny(503);
  try {
    const headers = new Headers(request.headers);
    headers.set('cache-control', 'no-store');
    const options = {method:request.method, headers, redirect:'manual', signal:request.signal};
    if (request.body) {
      const bytes = await readBoundedBody(request, bodyLimit);
      if (bytes === null) return deny(bodyLimit ? 413 : 404);
      if (bodyLimit) options.body = bytes;
      headers.delete('content-length');
    }
    const result = await transport.fetch(new Request(request.url, options));
    if (result.status >= 500) {
      void result.body?.cancel().catch(() => {});
      return deny(503);
    }
    const response = new Response(result.body, result);
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch {
    return deny(503);
  }
}

export class KratosPublic extends WorkerEntrypoint {
  fetch(request) {
    const url = new URL(request.url);
    if (url.origin !== publicOrigin || !browserRoutes.has(`${request.method} ${url.pathname}`)) return deny();
    return forward(request, this.env.KRATOS_NATIVE_PUBLIC, 65536);
  }
}

export class KratosAdmin extends WorkerEntrypoint {
  fetch(request) {
    const url = new URL(request.url);
    if (url.origin !== adminOrigin || request.method !== 'DELETE' || !sessionPath.test(url.pathname) || url.search) return deny();
    return forward(request, this.env.KRATOS_NATIVE_ADMIN, 0);
  }
}

export default { fetch: () => deny() };
