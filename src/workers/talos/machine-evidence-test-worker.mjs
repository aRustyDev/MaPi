// Local-only harness. Never deploy.
import { TalosProject as Runtime } from './runtime.mjs';
import { changeFixtureKey, readFixtureAudit, readFixtureRotationReceipt } from './staging-keys/control.mjs';
import keyLoopback from './staging-keys/loopback.mjs';
export class TalosProject extends Runtime {
  async snapshot() {
    this.initialize();
    const sql = this.ctx.storage.sql;
    const tables = sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").toArray();
    const state = tables.map(({name}) => [name, sql.exec(`SELECT * FROM "${name.replaceAll('"', '""')}"`).toArray()]);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(state)));
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  setEvidence(value) { this.env.TALOS_MACHINE_EVIDENCE = value; }
}
export default { async fetch(req, env) {
  if (new URL(req.url).pathname !== '/') return keyLoopback.fetch(req, {
    ...env,
    FIXTURE_KEYS: {
      issue: input => changeFixtureKey(env, 'issue', input),
      rotate: input => changeFixtureKey(env, 'rotate', input),
      revoke: input => changeFixtureKey(env, 'revoke', input),
      audit: input => readFixtureAudit(env, input),
      rotationReceipt: input => readFixtureRotationReceipt(env, input),
    },
  });
  if (req.headers.get('authorization') !== 'Bearer local-harness-only') return new Response(null, {status:401});
  const input = await req.json(), obj = env.PROJECTS.getByName(input.object ?? 'proj_a');
  try {
    if (input.op === 'audit') return Response.json(await obj.machineFixtureAudit(input.project, input.token, input.id));
    if (input.op === 'adminAudit') return Response.json(await obj.fixtureAudit(input.project, input.token, input.id));
    if (input.op === 'issue') return Response.json(await obj.handleAuthorizedIssue(input.request, 'local-principal'));
    if (input.op === 'rotate') return Response.json(await obj.handleAuthorizedRotation(input.request, 'local-principal'));
    if (input.op === 'revoke') return Response.json(await obj.handleAuthorizedRevoke(input.request, 'local-principal'));
    if (input.op === 'snapshot') return Response.json(await obj.snapshot());
    if (input.op === 'toggle') { await obj.setEvidence(input.value); return Response.json(true); }
  } catch { return Response.json({error:'rejected'}, {status:400}); }
  return new Response(null,{status:404});
} };
