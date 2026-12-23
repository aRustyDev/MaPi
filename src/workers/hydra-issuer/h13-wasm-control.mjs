// Exercise the exact same issuer and guest twice in disposable local copies.
// The optional wiring belongs only to this fixture. The serving adapter is
// unchanged. Reject source drift before enabling either comparison.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

// The merged checkout omits private reference modules. Only load the
// allowlisted, byte-pinned dependencies into the throwaway fixture directory.
export async function prepareReference(root, directory) {
  const hashes = JSON.parse(await readFile(new URL('./h13-reference.json', import.meta.url)));
  for (const [path, expected] of Object.entries(hashes)) {
    const bytes = await readFile(join(root, path));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, 'reference drift: ' + path);
    const destination = join(directory, path);
    await mkdir(dirname(destination), {recursive:true});
    await writeFile(destination, bytes, {flag:'wx',mode:0o600});
  }
  return hashes['.mapi/hydra-issuer/issuer.wasm'];
}

export async function wireIssuer(directory, mode) {
  assert.ok(['reference','candidate'].includes(mode));
  const file = join(directory, 'worker.js');
  const source = await readFile(file, 'utf8');
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '4d338a51849323e7236cbeb3fd40021de0c3e02387e8ad7350a02c9674da77d8');
  if (mode === 'candidate') {
    const hook = 'lookupGrant: (grantId) => grantIdentity(storage, grantId),';
    assert.equal(source.split(hook).length, 2);
    // The private issuer's scheduler returns void. A fulfilled call alone
    // cannot satisfy the claim's boolean wakeup contract.
    await writeFile(file, 'import { claimRefreshReuse, confirmRefreshClosure } from "./issuer-fence.js";\n' +
      source.replace('return orchestrateToken({ issuer, request }, {', `
      const wake = async () => {
        await scheduleCleanup(storage);
        return Number.isSafeInteger(await storage.getAlarm());
      };
      return orchestrateToken({ issuer, request }, {`).replace(hook, hook + `
      claimRefreshReuse: key => claimRefreshReuse(storage, key, wake),
      confirmRefreshClosure: key => confirmRefreshClosure(storage, key, wake),`));
  }
}

export async function wireCollision(directory, mode) {
  await wireIssuer(directory, mode);
  // Exercise both calls within one DO, holding only the final authority
  // decision. Never log the refresh credential, code, response or grant.
  await writeFile(join(directory, 'collision-worker.mjs'), `
    import { Issuer } from './worker.js';
    import { AccessReceiptHydraIssuer } from './access-receipt-hydra-worker.mjs';
    import original from './access-receipt-hydra-worker.mjs';
    const issuer = 'https://issuer.example/oauth/example';
    export class CollisionIssuer extends AccessReceiptHydraIssuer {
      // The base fixture suppresses automatic alarms. Drive the pinned
      // issuer's real handler explicitly and inspect only aggregate state.
      async drain(id, fault) {
        const sql = this.ctx.storage.sql;
        const read = () => ({
          ...this.grantAudit(id),
          tokens: ['access','refresh'].reduce((n, suffix) => n + sql.exec(
            'SELECT COUNT(*) AS n FROM hydra_oauth2_' + suffix + ' WHERE request_id = ?', id).one().n, 0),
          done: sql.exec('SELECT COUNT(*) AS n FROM mapi_grant_cleanup WHERE grant_id = ? AND done = 1', id).one().n,
        });
        const before = read();
        // Abort after deleting credential rows but before marking this job.
        if (fault) sql.exec("CREATE TRIGGER reject_done BEFORE UPDATE OF done ON mapi_grant_cleanup WHEN NEW.done = 1 BEGIN SELECT RAISE(ABORT, 'fixture cleanup rollback'); END");
        let failed = false;
        try { await Issuer.prototype.alarm.call(this); }
        catch (e) {
          if (!fault || !String(e).includes('fixture cleanup rollback')) throw e;
          failed = true;
        } finally { if (fault) sql.exec('DROP TRIGGER reject_done'); }
        return {before, after:read(), failed};
      }
      async collide(req) {
        let calls = 0, release;
        const paused = new Promise(resolve => { release = resolve; });
        let entered;
        const ready = new Promise(resolve => { entered = resolve; });
        this.env.HYDRA_SESSION_AUTHORITY = {verify: async () => {
          calls++;
          if (calls === 1) return 'active';
          if (calls === 2) { entered(); await paused; }
          return 'unavailable';
        }};
        const pending = this.token(issuer, req);
        let timer;
        try {
          await Promise.race([ready, pending.then(() => { throw Error('barrier not reached'); }),
            new Promise((_, reject) => { timer = setTimeout(() => reject(Error('barrier timeout')), 5000); })]);
          const reuse = await this.token(issuer, req);
          release();
          const original = await pending;
          return { calls, statuses:[original.status, reuse.status],
            disclosed:[original,reuse].some(r => r.status === 200 || /"(access_token|refresh_token|id_token)"/.test(r.body)) };
        } finally { clearTimeout(timer); release(); await pending; }
      }
    }
    export default { async fetch(req, env) {
      const {op,args} = await req.clone().json();
      if (op === 'drain') return Response.json(await env.ISSUER.getByName(issuer).drain(...args));
      if (op !== 'collide') return original.fetch(req, env);
      return Response.json(await env.ISSUER.getByName(issuer).collide(args[0]));
    }};
  `);
}

export async function verifyCollision({mode, rpc, authorize, identity, restart, checkNeighbor}) {
  const trace = crypto.randomUUID();
  const start = performance.now();
  const bad = await authorize({...identity, sessionId:'bad-verifier'});
  const body = new URLSearchParams(bad.body);
  body.set('code_verifier', 'x'.repeat(43));
  const rejected = await rpc('orchestrate', {...bad,body:body.toString()}, ['active','active']);
  assert.equal(rejected.status, 400);
  assert.doesNotMatch(rejected.body, /"(access_token|refresh_token|id_token)"/);
  const code = await authorize({...identity,sessionId:'rotation'});
  const grant = await rpc('run', code, true);
  assert.equal(grant.ok, true);
  const issued = await rpc('orchestrate', code, ['active','active']);
  assert.equal(issued.status, 200);
  const token = JSON.parse(issued.body).refresh_token;
  assert.ok(token);
  const refresh = {...code,body:new URLSearchParams({
    grant_type:'refresh_token',refresh_token:token,client_id:'fixture-client'}).toString()};
  const result = await rpc('collide', refresh);
  assert.equal(result.disclosed, false);
  assert.deepEqual(result.statuses, mode === 'candidate' ? [503,400] : [503,503]);
  assert.equal(result.calls, mode === 'candidate' ? 2 : 3);
  const audit = await rpc('grantAudit', grant.grantId);
  assert.equal(audit.closed, 1);
  assert.equal(audit.pending, 1);
  assert.deepEqual(audit.attempts.at(-1), {kind:'refresh',state:'denied'});
  await restart();
  assert.deepEqual(await rpc('grantAudit', grant.grantId), audit);
  await checkNeighbor();
  if (mode === 'candidate') {
    const failed = await rpc('drain', grant.grantId, true);
    assert.ok(failed.failed && failed.before.tokens > 0);
    assert.deepEqual(failed.before, {...audit, tokens:failed.before.tokens, done:0});
    assert.deepEqual(failed.after, failed.before, 'cleanup failure leaked partial deletion');
    await checkNeighbor();
    await restart();
    const repaired = await rpc('drain', grant.grantId, false);
    assert.equal(repaired.failed, false);
    assert.deepEqual(repaired.before, failed.before);
    assert.deepEqual(repaired.after, {...audit, pending:0, done:1, tokens:0});
    await restart();
    const duplicate = await rpc('drain', grant.grantId, false);
    assert.deepEqual(duplicate, {before:repaired.after, after:repaired.after, failed:false});
    await checkNeighbor();
    console.log(JSON.stringify({event:'hydra.local.cleanup',trace,rolledBack:failed.failed,
      pendingBefore:failed.before.pending, pendingAfter:repaired.after.pending,
      completed:duplicate.after.done, remaining:duplicate.after.tokens, neighbor:true}));
  }
  const retry = await rpc('orchestrate',refresh,['active','active']);
  assert.equal(retry.status,400);
  assert.doesNotMatch(retry.body, /"(access_token|refresh_token|id_token)"/);
  await checkNeighbor();
  console.log(JSON.stringify({event:'hydra.local.collision',trace,mode,...result,
    rejectedVerifier:rejected.status,afterRestart:retry.status,neighbor:true,elapsedMs:performance.now()-start}));
}
