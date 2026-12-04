// Hydra-specific synthetic RP. This creates a client on the selected issuer;
// its secret stays in memory and the current operator API cannot delete it.
// Run remotely only against an explicitly selected, isolated test project.
import assert from 'node:assert/strict';
import { createHash, createPublicKey, randomBytes, randomUUID, verify } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { isAbsolute } from 'node:path';
import { assertMatchingCandidate, sha256, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { writeClientIntent } from './hydra-qualification-client-intent.mjs';

const require = createRequire(import.meta.url);
const { chromium, request: playwrightRequest } = require('playwright');
const fail = message => { throw new Error(message); };
let browser, api, rp;
let phase = 'configuration';
try {
  const rawOrigin = process.env.MAPI_HYDRA_ORIGIN, userPath = process.env.MAPI_HYDRA_TEST_USER_FILE;
  const operator = process.env.MAPI_OPERATOR_TOKEN, manifestPath = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
  if (!rawOrigin || !userPath || !operator || !manifestPath) fail('missing qualification inputs');
  const largeGrantMode = process.env.MAPI_HYDRA_LARGE_GRANT_TEST;
  if (largeGrantMode !== undefined && largeGrantMode !== '1') fail('invalid large-grant mode');
  const target = new URL(rawOrigin);
  if (target.protocol !== 'https:' || target.origin !== rawOrigin || target.username || target.password || target.pathname !== '/' || target.search || target.hash) fail('issuer origin must be canonical HTTPS');
  const local = target.hostname === '127.0.0.1';
  if (local ? process.env.MAPI_HYDRA_ALLOW_LOOPBACK !== '1' : process.env.MAPI_HYDRA_REMOTE_TEST !== '1') fail('target mode was not explicitly selected');
  if (!local && ['localhost', '[::1]'].includes(target.hostname)) fail('unsupported loopback target');
  const clientIntentPath = process.env.MAPI_HYDRA_CLIENT_INTENT_PATH;
  if (!local && (!clientIntentPath || !isAbsolute(clientIntentPath))) fail('hosted client intent path required');
  const user = JSON.parse(await readFile(userPath, 'utf8'));
  if (!/^proj_[A-Za-z0-9_-]+$/.test(user.projectId ?? '') || typeof user.email !== 'string' || !user.email || typeof user.password !== 'string' || !user.password) fail('invalid synthetic user input');
  const manifestBytes = await readFile(manifestPath), manifest = JSON.parse(manifestBytes);
  assertMatchingCandidate(manifest, manifest);
  if (!manifest.artifacts['Login asset'] || !manifest.inputs.servicePairBuildScriptSha256) fail('candidate does not include browser package provenance');
  if (!local && (!manifest.inputs.qualificationPreparationSha256 || manifest.inputs.qualificationOrigin !== rawOrigin)) fail('hosted target does not match prepared qualification candidate');
  async function matchesWorkspace() {
    if (manifest.inputs.issuerTreeSha256 !== await treeDigest(process.cwd(), ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']) ||
        manifest.inputs.ingressTreeSha256 !== await treeDigest(process.cwd(), ['worker']) ||
        manifest.inputs.nextgenOverlaySha256 !== await treeDigest(process.cwd(), ['upstream/overlay'])) return false;
    for (const [field, path] of [['nextgenPatchSha256', 'upstream/audit-tracing.patch'], ['nextgenBuildScriptSha256', 'scripts/build-nextgen-hydra-test.sh'],
      ['loginAssetBuildScriptSha256', 'scripts/build-login-assets.mjs'], ['packageLockSha256', 'package-lock.json'], ['servicePairBuildScriptSha256', 'scripts/build-hydra-service-pair.mjs']]) {
      if (manifest.inputs[field] !== await sha256(path)) return false;
    }
    if (manifest.inputs.pairSizeScriptSha256 !== undefined && manifest.inputs.pairSizeScriptSha256 !== await sha256('scripts/hydra-pair-size.mjs')) return false;
    if (manifest.inputs.qualificationPreparationSha256 !== undefined && manifest.inputs.qualificationPreparationSha256 !== await sha256('scripts/prepare-hydra-qualification.mjs')) return false;
    return true;
  }
  if (!(await matchesWorkspace())) fail('candidate source fingerprint does not match the workspace');
  const manifestHash = createHash('sha256').update(manifestBytes).digest('hex');
  const testHash = createHash('sha256').update(await readFile('scripts/test-hydra-hosted-rp.mjs')).digest('hex');
  const prefix = `/oauth/${user.projectId}`;
  api = await playwrightRequest.newContext({ ignoreHTTPSErrors: local, timeout: 180000, maxRedirects: 0 });
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: local });
  const page = await context.newPage(); page.setDefaultTimeout(60000); page.setDefaultNavigationTimeout(60000);
  let callback;
  rp = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/callback' || req.method !== 'GET') { res.writeHead(404); res.end(); return; }
    callback = url; res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }); res.end('<h1>Hydra qualification RP</h1>');
  });
  rp.listen(0, '127.0.0.1'); await once(rp, 'listening');
  const redirect = `http://127.0.0.1:${rp.address().port}/callback`, rpOrigin = new URL(redirect).origin;
  const unexpected = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== rawOrigin && url.origin !== rpOrigin) { unexpected.push(url.origin); await route.abort(); }
    else await route.continue();
  });
  phase = 'client provisioning';
  const clientId = `qualification-${randomUUID()}`;
  if (clientIntentPath) await writeClientIntent(clientIntentPath, { candidateManifestSha256: manifestHash, clientId, redirectUri: redirect });
  const registration = await api.post(`${rawOrigin}/_mapi/admin/hydra/clients`, {
    headers: { authorization: `Bearer ${operator}` }, data: { clientId, clientName: 'Synthetic Hydra qualification RP', redirectUris: [redirect] },
  });
  assert.equal(registration.status(), 201, 'client registration failed');
  const client = await registration.json();
  assert.equal(client.clientId, clientId); assert.ok(typeof client.clientSecret === 'string' && client.clientSecret.length >= 24);
  const auth = `Basic ${Buffer.from(`${encodeURIComponent(clientId)}:${encodeURIComponent(client.clientSecret)}`).toString('base64')}`;
  async function post(path, form) { return api.post(`${rawOrigin}${prefix}${path}`, { headers: { authorization: auth }, form }); }
  async function invalidGrant(response) {
    assert.equal(response.status(), 400, 'expected invalid_grant');
    const body = await response.json(); assert.equal(body.error, 'invalid_grant');
    assert.equal(body.access_token, undefined); assert.equal(body.refresh_token, undefined); assert.equal(body.id_token, undefined);
  }
  async function sessionCookie() {
    return (await context.cookies(rawOrigin)).find(cookie => cookie.name === '__Host-zitadel_session')?.value;
  }
  async function issue(existingSession, invalidProof = false) {
    const state = randomBytes(24).toString('base64url'), nonce = randomBytes(24).toString('base64url'), verifier = randomBytes(32).toString('base64url');
    const query = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirect, scope: 'openid offline_access', state, nonce,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' });
    callback = null;
    await page.goto(`${rawOrigin}${prefix}/authorize?${query}`);
    const current = new URL(page.url());
    if (current.pathname === `${prefix}/phase0/login`) {
      if (existingSession) {
        const challenge = current.searchParams.get('login_challenge'); assert.ok(challenge);
        await page.goto(`${rawOrigin}${prefix}/phase0/continue?challenge=${encodeURIComponent(challenge)}`);
      } else {
        await page.getByLabel('Email').fill(user.email);
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
        await page.getByTestId('zitadel-input-password').fill(user.password);
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
        await page.waitForURL(`**${prefix}/phase0/continue?challenge=*`);
      }
    }
    if (new URL(page.url()).pathname === `${prefix}/phase0/continue`) await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForURL(`**${prefix}/phase0/consent?consent_challenge=*`);
    await page.getByRole('button', { name: /^Allow / }).click();
    await page.waitForURL(`${redirect}**`); await page.getByRole('heading', { name: 'Hydra qualification RP' }).waitFor();
    assert.ok(callback); assert.equal(callback.searchParams.get('state'), state);
    const code = callback.searchParams.get('code'); assert.ok(code);
    const wrongVerifier = `${verifier[0] === 'A' ? 'B' : 'A'}${verifier.slice(1)}`;
    const response = await post('/token', { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: invalidProof ? wrongVerifier : verifier });
    if (invalidProof) { await invalidGrant(response); return null; }
    assert.equal(response.status(), 200, 'S256 code exchange failed');
    const value = await response.json(); assert.ok(value.access_token && value.refresh_token && value.id_token);
    const parts = value.id_token.split('.'); assert.equal(parts.length, 3);
    const [header, claims] = parts.slice(0, 2).map(part => JSON.parse(Buffer.from(part, 'base64url')));
    assert.equal(header.alg, 'RS256');
    const jwks = await api.get(`${rawOrigin}${prefix}/jwks`); assert.equal(jwks.status(), 200);
    const key = (await jwks.json()).keys.find(item => item.kid === header.kid);
    assert.ok(key && verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key, format: 'jwk' }), Buffer.from(parts[2], 'base64url')));
    assert.equal(claims.iss, `${rawOrigin}${prefix}`); assert.equal(claims.nonce, nonce);
    assert.ok((Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(clientId)); assert.ok(claims.sub && claims.exp > Date.now() / 1000);
    return value;
  }
  phase = 'login and consent';
  const targetGrant = await issue(false);
  const originalSession = await sessionCookie(); assert.ok(originalSession, 'Nextgen session cookie missing');
  const neighbor = await issue(true);
  assert.equal(await sessionCookie(), originalSession, 'neighbor does not use the original session');
  await issue(true, true);
  assert.equal(await sessionCookie(), originalSession, 'invalid S256 proof changed the browser session');
  const additionalGrants = [];
  if (largeGrantMode === '1') {
    phase = 'large-grant issuance';
    for (let i = 0; i < 126; i++) {
      additionalGrants.push(await issue(true));
      assert.equal(await sessionCookie(), originalSession, 'large-grant issuance changed the browser session');
      if ((i + 1) % 25 === 0) console.log(`Created ${i + 3} of 128 synthetic grants.`);
    }
    const refreshTokens = [targetGrant, neighbor, ...additionalGrants].map(grant => grant.refresh_token);
    assert.equal(new Set(refreshTokens).size, 128, 'large-grant refresh tokens are not distinct');
  }
  phase = 'scoped revocation';
  let response = await post('/revoke', { token: targetGrant.refresh_token });
  assert.equal(response.status(), 200); assert.equal(await response.text(), ''); assert.match(response.headers()['cache-control'] ?? '', /no-store/i);
  response = await post('/token', { grant_type: 'refresh_token', refresh_token: targetGrant.refresh_token }); await invalidGrant(response);
  response = await post('/token', { grant_type: 'refresh_token', refresh_token: neighbor.refresh_token }); assert.equal(response.status(), 200);
  const rotated = await response.json(); assert.ok(rotated.refresh_token);
  for (const grant of additionalGrants) {
    response = await post('/token', { grant_type: 'refresh_token', refresh_token: grant.refresh_token });
    assert.equal(response.status(), 200, 'neighboring grant failed after scoped revocation');
    const value = await response.json(); assert.ok(value.access_token && value.refresh_token);
  }
  phase = 'concurrent refresh';
  const races = await Promise.all(Array.from({ length: 8 }, () => post('/token', { grant_type: 'refresh_token', refresh_token: rotated.refresh_token })));
  const outcomes = await Promise.all(races.map(async result => ({ status: result.status(), body: await result.json() })));
  const winners = outcomes.filter(result => result.status === 200);
  assert.ok(winners.length <= 1, 'concurrent refresh released more than one response');
  if (winners.length) assert.ok(winners[0].body.access_token && winners[0].body.refresh_token);
  for (const failure of outcomes.filter(result => result.status !== 200)) {
    assert.ok([400, 503].includes(failure.status));
    assert.equal(failure.body.error, failure.status === 400 ? 'invalid_grant' : 'temporarily_unavailable');
    assert.equal(failure.body.access_token, undefined); assert.equal(failure.body.refresh_token, undefined); assert.equal(failure.body.id_token, undefined);
  }
  const replay = await post('/token', { grant_type: 'refresh_token', refresh_token: winners[0]?.body.refresh_token ?? rotated.refresh_token });
  await invalidGrant(replay);
  phase = 'managed logout';
  const logoutGrant = await issue(true);
  assert.equal(await sessionCookie(), originalSession, 'logout grant does not use the original session');
  await page.goto(`${rawOrigin}/app`); await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.waitForURL(`${rawOrigin}/login`); await page.goto(`${rawOrigin}/app`); await page.waitForURL(`${rawOrigin}/login`);
  response = await post('/token', { grant_type: 'refresh_token', refresh_token: logoutGrant.refresh_token });
  await invalidGrant(response);
  assert.deepEqual(unexpected, []);
  assert.ok(await matchesWorkspace(), 'candidate inputs changed during qualification');
  assert.equal(await sha256('scripts/test-hydra-hosted-rp.mjs'), testHash, 'qualification runner changed during execution');
  console.log(JSON.stringify({ result: 'passed', environment: local ? 'local-workerd' : 'hosted', candidateManifestSha256: manifestHash, runnerSha256: testHash,
    clientProvisioning: 'created synthetic client; no deletion API', loginConsent: true, s256: true, idToken: 'RS256 verified', scopedRevocation: true,
    largeGrantRevocation: largeGrantMode === '1' ? { grants: 128, revoked: 1, neighboringRefreshes: 127 } : null,
    concurrentRefresh: { requests: 8, released: winners.length }, managedLogout: true, deployedVersionProvenance: 'not verified by this runner' }));
} catch {
  // Playwright errors can contain authorization headers, URLs and cookies.
  console.error(`Hydra qualification failed during ${phase}; sensitive diagnostics suppressed.`);
  process.exitCode = 1;
} finally {
  if (api) await api.dispose();
  if (browser) await browser.close();
  if (rp) { rp.closeAllConnections(); await new Promise(done => rp.close(done)); }
}
