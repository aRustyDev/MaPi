import { WorkerEntrypoint } from 'cloudflare:workers';
import { changeFixtureKey, readFixtureAudit, readFixtureRotationReceipt } from './control.mjs';

export class FixtureKeys extends WorkerEntrypoint {
  issue(input) { return changeFixtureKey(this.env, 'issue', input); }
  rotate(input) { return changeFixtureKey(this.env, 'rotate', input); }
  revoke(input) { return changeFixtureKey(this.env, 'revoke', input); }
  audit(input) { return readFixtureAudit(this.env, input); }
  rotationReceipt(input) { return readFixtureRotationReceipt(this.env, input); }
}

export default { fetch() { return new Response(null, { status: 404 }); } };
