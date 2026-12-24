// Loopback-only synthetic fixture. Never deploy this Worker.
import app from '../../../worker/app.js';
import { capacityNoop } from './capacity-noop.mjs';
import { changeFixtureKey } from '../../workers/talos/staging-keys/control.mjs';
import { authorityScope } from './authority-scope.mjs';
import { ProjectRegistry as Registry, NextgenApplication as Owner } from '../../../worker/app.js';

export class NextgenApplication extends Owner {
  async machineEvidence(project, origin) {
    const value = await super.machineEvidence(project, origin);
    if (this.env.MAPI_LOCAL_CONTINUITY !== '1') return value;
    return { ...value, fixtureAlarm: await this.ctx.storage.getAlarm() };
  }
}

// The two projects address one named registry. Compare an independent
// constructor marker on the existing evidence reads, never via a keepalive.
export class ProjectRegistry extends Registry {
  #constructed = this.env.MAPI_LOCAL_TEST === '1' ? crypto.randomUUID() : null;
  injectFixtureRouteDrift(origin) {
    if (this.env.MAPI_LOCAL_TEST !== '1' || this.env.MAPI_CAPACITY_INJECT_ROUTE_DRIFT !== '1') throw Error('Disabled');
    const row = this.ctx.storage.sql.exec(
      "UPDATE project_routes SET generation = generation + 1 WHERE origin = ? AND state = 'active' RETURNING generation", origin
    ).toArray();
    if (row.length !== 1) throw Error('Missing active route');
  }
  async machineEvidence() {
    const row = await super.machineEvidence();
    return { ...row, fixtureConstruction: this.#constructed,
      ...(this.env.MAPI_LOCAL_CONTINUITY === '1' ? { fixtureAlarm: await this.ctx.storage.getAlarm() } : {}) };
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.headers.has('x-capacity-noop')) return capacityNoop(request, env);
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/__fixture/')) return app.fetch(request, env, ctx);
    if (env.MAPI_LOCAL_TEST !== '1' || !env.MAPI_OPERATOR_TOKEN ||
        request.headers.get('x-fixture-token') !== env.MAPI_OPERATOR_TOKEN) {
      return new Response(null, { status: 404 });
    }
    if (request.method === 'GET' && url.pathname === '/__fixture/health') return new Response('ok');
    try {
      if (request.method === 'GET' && url.pathname === '/__fixture/evidence') {
        const registry = env.PROJECT_REGISTRY.getByName('projects');
        const route = await registry.resolveMachine(url.origin);
        const owner = env.NEXTGEN_APPLICATION.getByName(route.object_name);
        const { fixtureAlarm: registryAlarm, ...registryRow } = await registry.machineEvidence();
        const { fixtureAlarm: ownerAlarm, ...ownerRow } = await owner.machineEvidence(route.project_id, url.origin);
        const result = { registry: registryRow, owner: ownerRow, fixtureRoute: route };
        if (env.MAPI_LOCAL_CONTINUITY === '1' && request.headers.get('x-continuity-boundary') === '1') {
          const scope = JSON.parse(env.MAPI_CAPACITY_ORIGINS).find(item => item.origin === url.origin);
          if (!scope || scope.projectId !== route.project_id) throw Error('Wrong project');
          const { alarm, ...talos } = await env.PROJECTS.getByName(scope.projectId).continuityEvidence();
          result.boundary = { talos, alarms: {registry: registryAlarm, owner: ownerAlarm, talos: alarm} };
        }
        return Response.json(result);
      }
      if (request.method !== 'POST') return new Response(null, { status: 404 });
      const { operation, input } = await request.json();
      switch (url.pathname) {
        case '/__fixture/registry-drift': {
          if (env.MAPI_CAPACITY_INJECT_ROUTE_DRIFT !== '1' || input?.fixture !== 0) return new Response(null, { status: 404 });
          const scopes = JSON.parse(env.MAPI_CAPACITY_ORIGINS ?? '[]');
          const origin = scopes[0]?.origin;
          if (typeof origin !== 'string') return new Response(null, { status: 404 });
          await env.PROJECT_REGISTRY.getByName('projects').injectFixtureRouteDrift(origin);
          return new Response(null, { status: 204 });
        }
        case '/__fixture/authority-evidence': {
          const scope = authorityScope(env.MAPI_CAPACITY_AUTHORITY_EVIDENCE, env.TALOS_MACHINE_FIXTURES, input);
          if (!scope) return new Response(null, { status: 404 });
          const [talos, keto] = await Promise.all([env.PROJECTS.getByName(scope.project).evidence(), env.AUTHORITY_GRAPHS.getByName(scope.graph).evidence()]);
          return Response.json({ talos, keto });
        }
        case '/__fixture/key': {
          const result = await changeFixtureKey(env, operation, input);
          return result.status === 204 ? new Response(null, { status: 204 }) : Response.json(result, { status: result.status });
        }
        case '/__fixture/grant': {
          const result = await env.GRANTS.setGrant(input.fixture, input.grant);
          return new Response(null, { status: result === 'ok' ? 204 : 503 });
        }
        case '/__fixture/outage': {
          if (operation === 'arm') return Response.json(await env.OUTAGE_CONTROL.arm(input.projectId, input.kind));
          if (operation === 'observe') return Response.json(await env.OUTAGE_CONTROL.observe(input.projectId, input.receipt));
          if (operation === 'clear') return Response.json(await env.OUTAGE_CONTROL.clear(input.projectId, input.receipt));
          break;
        }
        case '/__fixture/hold': {
          if (operation === 'arm') return Response.json(await env.HOLD_CONTROL.arm(input.projectId, input.keyId));
          if (operation === 'observe') return Response.json(await env.HOLD_CONTROL.observe(input.projectId, input.receipt));
          if (operation === 'release') return Response.json(await env.HOLD_CONTROL.release(input.projectId, input.receipt));
          break;
        }
      }
      return new Response(null, { status: 404 });
    } catch {
      return new Response(null, { status: 503 });
    }
  },
};
