import { DurableObject } from 'cloudflare:workers';
import { verifierObservation, verifierSnapshot } from './verifier-queue.mjs';

export class VerifierContainer extends DurableObject {
  async fetch(request) {
    this.starting ??= this.startContainer().finally(() => { this.starting = undefined; });
    await this.starting;
    const target = new URL(request.url);
    target.protocol = 'http:';
    target.host = 'container';
    const forwarded = new Request(target, request);
    forwarded.headers.delete('host');
    const response = await this.ctx.container.getTcpPort(8080).fetch(forwarded);
    if (target.pathname === '/telemetry') {
      if (this.env.KRATOS_TIMINGS !== 'true' || !response.ok) return new Response(null, {status:503});
      let snapshot;
      try { snapshot = verifierSnapshot(await response.json()); } catch {}
      return snapshot ? Response.json(snapshot, {headers:{'cache-control':'no-store'}}) : new Response(null, {status:503});
    }
    const headers = new Headers(response.headers);
    if (this.env.KRATOS_TIMINGS === 'true' && target.pathname === '/compare') {
      try { console.log(JSON.stringify(verifierObservation(headers))); } catch {}
    }
    headers.delete('x-mapi-verifier-wait-ns');
    headers.delete('x-mapi-verifier-peak');
    return new Response(response.body, {status:response.status, headers});
  }

  async startContainer() {
    const container = this.ctx.container;
    if (!container.running) container.start({ image: container.images.base, instance: 'basic', enableInternet: false, env: { VERIFIER_TIMINGS: this.env.KRATOS_TIMINGS === 'true' ? 'true' : 'false' } });
    await container.setInactivityTimeout(120000);
    const port = container.getTcpPort(8080);
    for (let i = 0; i < 100; i++) {
      try {
        const response = await port.fetch('http://container/health', { signal: AbortSignal.timeout(1000) });
        if (response.ok) return;
      } catch {}
      await scheduler.wait(200);
    }
    throw new Error('verifier container unavailable');
  }
}

// Bind this entry point privately from the Kratos Worker.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const telemetry = env.KRATOS_TIMINGS === 'true' && request.method === 'GET' && url.pathname === '/telemetry';
    if (url.search || (!telemetry && (request.method !== 'POST' || (url.pathname !== '/compare' && url.pathname !== '/generate')))) return new Response(null, { status: 404 });
    return env.VERIFIER_CONTAINER.getByName('kratos-verifier').fetch(request);
  },
};
