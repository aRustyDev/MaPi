import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { chromium } from 'playwright';
import { observeVersion, assertTransition } from './staging-smoke-deployment.mjs';
import { validateDsn, stagingTarget, psqlEnvironment } from './stage-db-dsn.mjs';
const base = process.env.KRATOS_BROWSER_URL || 'http://127.0.0.1:8788';
const admin = process.env.KRATOS_ADMIN_URL;
const provision = process.env.KRATOS_PROVISION_URL;
const dsn = process.env.KRATOS_READBACK_DSN;
const wrangler = process.env.KRATOS_WRANGLER;
const engineConfig = process.env.KRATOS_ENGINE_CONFIG;
if (!wrangler || !engineConfig) throw new Error('Set KRATOS_WRANGLER and KRATOS_ENGINE_CONFIG');
function loopback(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Invalid loopback endpoint'); }
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('Endpoints must be separate loopback HTTP origins');
  return url.origin;
}
const browserOrigin = loopback(base);
if (!admin || !provision || new Set([browserOrigin, loopback(admin), loopback(provision)]).size !== 3) throw new Error('Set distinct loopback KRATOS_ADMIN_URL and KRATOS_PROVISION_URL');
if (!dsn) throw new Error('Set KRATOS_READBACK_DSN');
const db = validateDsn(dsn, stagingTarget('KRATOS_READBACK_ROLE'));
const hooks = ['KRATOS_REDEPLOY_COMMAND', 'KRATOS_ROLLBACK_COMMAND'].map(name => {
  let args;
  try { args = JSON.parse(process.env[name]); } catch { throw new Error(`${name} must be a JSON command array`); }
  if (!Array.isArray(args) || !args.length || args.some(arg => typeof arg !== 'string' || !arg)) throw new Error(`${name} must be a nonempty JSON string array`);
  return args;
});
const password = randomBytes(24).toString('hex');
const email = `smoke-${randomBytes(12).toString('hex')}@example.invalid`;
const created = await fetch(`${loopback(provision)}/identities`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schema_id: 'default', traits: { email }, credentials: { password: { config: { password } } } }) }).catch(() => { throw new Error('Synthetic identity provisioning connection failed'); });
assert.equal(created.status, 201, 'Synthetic identity creation failed');
const identity = await created.json();
assert.ok(/^[0-9a-f-]{36}$/i.test(identity.id), 'Invalid synthetic identity');
let browser;
try {
  browser = await chromium.launch();
  const contexts = [];
  const ids = [];
  for (let i = 0; i < 2; i++) {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    const started = performance.now();
    const response = await page.goto(`${browserOrigin}/self-service/login/browser`);
    assert.equal(response.status(), 200, 'Login page unavailable');
    await page.locator('input[name=identifier]').fill(email);
    await page.locator('input[name=password]').fill(password);
    await Promise.all([page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/self-service/login'), page.locator('button').click()]);
    const who = await context.request.get(`${browserOrigin}/sessions/whoami`);
    assert.equal(who.status(), 200, 'Login did not establish a session');
    const session = await who.json();
    assert.ok(/^[0-9a-f-]{36}$/i.test(session.id), 'Invalid session identifier');
    assert.ok(session.identity.id === identity.id, 'Unexpected session identity');
    ids.push(session.id);
    console.log(`Observed login ${i + 1}: ${Math.round(performance.now() - started)} ms (isolate temperature unknown)`);
  }
  assert.ok(ids[0] !== ids[1], 'Expected distinct sessions');
  const readback = () => {
    const sql = `SELECT count(*) FROM sessions WHERE id IN ('${ids[0]}','${ids[1]}') AND identity_id = '${identity.id}' AND active = true;`;
    let result;
    try { result = execFileSync('psql', ['-X', '-w', '-A', '-t', '-v', 'ON_ERROR_STOP=1'], { env: psqlEnvironment(db), input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim(); } catch { throw new Error('PostgreSQL readback failed'); }
    assert.equal(result, '2', 'Both active sessions must exist in PostgreSQL');
  };
  const check = async label => {
    for (let i = 0; i < contexts.length; i++) {
      const response = await contexts[i].request.get(`${browserOrigin}/sessions/whoami`);
      assert.equal(response.status(), 200, `${label}: session unavailable`);
      assert.ok((await response.json()).id === ids[i], `${label}: session changed`);
    }
    readback();
    console.log(`PASS ${label}: both browser sessions and database readback`);
  };
  await check('before redeploy');
  const initialVersion = observeVersion(wrangler, engineConfig);
  for (let i = 0; i < hooks.length; i++) {
    const [command, ...args] = hooks[i];
    try { execFileSync(command, args, { stdio: ['ignore', 'ignore', 'pipe'], env: process.env }); } catch { throw new Error(i === 0 ? 'Redeploy command failed' : 'Rollback command failed'); }
    const observedVersion = observeVersion(wrangler, engineConfig);
    assertTransition(initialVersion, observedVersion, i === 0 ? 'redeploy' : 'rollback');
    await check(i === 0 ? 'after redeploy' : 'after schema-compatible rollback');
  }
  const revoked = await fetch(`${loopback(admin)}/sessions/${ids[0]}`, { method: 'DELETE' });
  assert.equal(revoked.status, 204, 'Session revocation failed');
  assert.equal((await contexts[0].request.get(`${browserOrigin}/sessions/whoami`)).status(), 401, 'Revoked session must be inactive');
  assert.equal((await contexts[1].request.get(`${browserOrigin}/sessions/whoami`)).status(), 200, 'Neighbor session must remain active');
  const sql = `SELECT count(*) FROM sessions WHERE identity_id = '${identity.id}' AND ((id = '${ids[0]}' AND active = false) OR (id = '${ids[1]}' AND active = true));`;
  let result;
  try { result = execFileSync('psql', ['-X', '-w', '-A', '-t', '-v', 'ON_ERROR_STOP=1'], { env: psqlEnvironment(db), input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim(); } catch { throw new Error('PostgreSQL revocation readback failed'); }
  assert.ok(result === '2', 'Expected inactive target and active neighbor in PostgreSQL');
  console.log('PASS post-rollback revocation and database readback');
} catch {
  console.error('Staging smoke failed; inspect services privately without recording credentials or session material');
  process.exitCode = 1;
} finally {
  await browser?.close();
  const deleted = await fetch(`${loopback(provision)}/identities/${identity.id}`, { method: 'DELETE' }).catch(() => null);
  if (!deleted || deleted.status !== 204) { console.error('Synthetic identity cleanup failed'); process.exitCode = 1; }
}
