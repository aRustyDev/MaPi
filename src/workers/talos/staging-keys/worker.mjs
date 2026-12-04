import { WorkerEntrypoint } from 'cloudflare:workers';
import { changeFixtureKey } from './control.mjs';

export class FixtureKeys extends WorkerEntrypoint {
  issue(input) { return changeFixtureKey(this.env, 'issue', input); }
  rotate(input) { return changeFixtureKey(this.env, 'rotate', input); }
  revoke(input) { return changeFixtureKey(this.env, 'revoke', input); }
}

export default { fetch() { return new Response(null, { status: 404 }); } };
