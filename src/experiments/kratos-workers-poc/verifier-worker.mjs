import { DurableObject } from 'cloudflare:workers';

export class VerifierContainer extends DurableObject {
  async fetch(request) {
    this.starting ??= this.startContainer().finally(() => { this.starting = undefined; });
    await this.starting;
    const target = new URL(request.url);
    target.protocol = 'http:';
    target.host = 'container';
    const forwarded = new Request(target, request);
    forwarded.headers.delete('host');
    return this.ctx.container.getTcpPort(8080).fetch(forwarded);
  }

  async startContainer() {
    const container = this.ctx.container;
    if (!container.running) container.start({ image: container.images.base, instance: 'basic', enableInternet: false });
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
    if (request.method !== 'POST' || url.search || (url.pathname !== '/compare' && url.pathname !== '/generate')) return new Response(null, { status: 404 });
    return env.VERIFIER_CONTAINER.getByName('kratos-verifier').fetch(request);
  },
};
