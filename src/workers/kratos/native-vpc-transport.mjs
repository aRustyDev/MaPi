// Named, route-free transport for a private stock Kratos gateway.
import { WorkerEntrypoint } from 'cloudflare:workers';

const protectedOrigin = /^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.a3\.invalid$/;
const gatewayKey = /^[A-Za-z0-9_-]{43}$/;
const closed = () => new Response(null, {status:503, headers:{'cache-control':'no-store'}});

async function forward(request, internalOrigin, origin, token, vpc) {
  const source = new URL(request.url);
  if (source.origin !== internalOrigin || !protectedOrigin.test(origin) || !gatewayKey.test(token) || !vpc) return closed();
  const target = new URL(source.pathname + source.search, origin);
  if (target.origin !== origin) return closed();
  try {
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.set('x-mapi-native-gateway', token);
    headers.set('cache-control', 'no-store');
    return await vpc.fetch(new Request(new Request(target, request), {headers, redirect:'manual'}));
  } catch {
    return closed();
  }
}

export class KratosNativePublicTransport extends WorkerEntrypoint {
  fetch(request) {
    const env = this.env;
    return forward(request, 'http://127.0.0.1:8788', env.KRATOS_BROWSER_ORIGIN, env.KRATOS_BROWSER_GATE, env.KRATOS_BROWSER_VPC);
  }
}

export class KratosNativeAdminTransport extends WorkerEntrypoint {
  fetch(request) {
    const env = this.env;
    return forward(request, 'http://127.0.0.1:8789', env.KRATOS_REVOKE_ORIGIN, env.KRATOS_REVOKE_GATE, env.KRATOS_REVOKE_VPC);
  }
}

export default {fetch:()=>new Response(null,{status:404})};
