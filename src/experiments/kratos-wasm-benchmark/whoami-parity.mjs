import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

function sameJson(actual, expected, label) {
  if (isDeepStrictEqual(actual, expected)) return;
  function differences(left, right, path) {
    if (isDeepStrictEqual(left, right)) return [];
    if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return [path];
    return [...new Set([...Object.keys(left), ...Object.keys(right)])].flatMap(key =>
      differences(left[key], right[key], path + '.' + key));
  }
  assert.fail(label + ' differs at ' + differences(actual, expected, 'json').join(', '));
}

function normalize(body, origin) {
  function local(url) {
    if (typeof url !== 'string') return url;
    assert.equal(new URL(url).origin, origin, 'fixture URL stays on its own public origin');
    return url.replace(origin, 'http://fixture.invalid');
  }
  if (body.identity?.schema_url) body.identity.schema_url = local(body.identity.schema_url);
  if (body.redirect_browser_to) body.redirect_browser_to = local(body.redirect_browser_to);
  if (body.error?.details?.redirect_browser_to) {
    body.error.details.redirect_browser_to = local(body.error.details.redirect_browser_to);
  }
  return body;
}

export async function runWhoAmIParity({ base, stockBase, admin, stockLogin, createIsolationIdentity, query, readback }) {
  const results = {};
  async function read(origin, headers) {
    const response = await fetch(origin + '/sessions/whoami', {
      headers, redirect: 'manual', signal: AbortSignal.timeout(10000),
    });
    const body = normalize(await response.json(), origin);
    const identity = response.headers.get('x-kratos-authenticated-identity-id');
    const cookie = response.headers.getSetCookie().find(value => value.startsWith('ory_kratos_session='));
    return { status: response.status, body, identity, cookie, cache: response.headers.get('ory-session-cache-for') };
  }
  async function compare(label, headers, expectedStatus, expectedId, refresh = false) {
    const stock = await read(stockBase, headers);
    const actual = await read(base, headers);
    assert.equal(stock.status, expectedStatus, label + ' stock status');
    assert.equal(actual.status, expectedStatus, label + ' candidate status');
    sameJson(actual.body, stock.body, label);
    assert.ok(actual.identity === stock.identity, label + ' authenticated identity header');
    assert.equal(actual.cache, stock.cache, label + ' session cache policy');
    assert.equal(Boolean(actual.cookie), Boolean(stock.cookie), label + ' refresh presence');
    if (expectedId) {
      assert.ok(actual.body.id === expectedId, label + ' scoped session');
      assert.ok(!('credentials' in actual.body.identity) && !('metadata_admin' in actual.body.identity), label + ' excludes private identity data');
    } else {
      assert.ok(!actual.identity && !actual.body.identity, label + ' excludes identity on denial');
    }
    if (refresh) {
      assert.ok(actual.cookie, label + ' returns renewed cookie');
      const attributes = value => Object.fromEntries(value.split(';').slice(1)
        .map(part => part.trim().toLowerCase().split('=', 2)));
      const actualAttributes = attributes(actual.cookie);
      const stockAttributes = attributes(stock.cookie);
      const expectedKeys = Object.keys(stockAttributes).sort();
      const actualKeys = Object.keys(actualAttributes).sort();
      // The Go fixture accepts HTTPS at its public boundary and forces Secure locally.
      const normalized = keys => keys.filter(key => key !== 'secure' || process.env.MAPI_RUST_WHOAMI);
      assert.deepEqual(normalized(actualKeys), normalized(expectedKeys), label + ' refreshed cookie attributes');
      assert.equal(actualAttributes.path, stockAttributes.path, label + ' cookie path');
      assert.equal(actualAttributes.samesite, stockAttributes.samesite, label + ' cookie SameSite');
      assert.ok(Math.abs(Number(actualAttributes['max-age']) - Number(stockAttributes['max-age'])) <= 2, label + ' cookie max age');
      results.refreshSecure = { stock: expectedKeys.includes('secure'), candidate: actualKeys.includes('secure') };
      const renewed = await read(stockBase, { cookie: actual.cookie.split(';')[0] });
      assert.ok(renewed.status === 200 && renewed.body.id === expectedId && !renewed.cookie, label + ' stock accepts renewed cookie');
    }
    results[label] = actual.status;
  }

  const other = await createIsolationIdentity();
  const target = await stockLogin();
  const neighbor = await stockLogin(other.password, other.email);
  const literals = [target.id, neighbor.id, target.identity, neighbor.identity];
  assert.ok(literals.every(id => /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(id)), 'fixture UUIDs');
  const resource = "'" + target.id + "'";
  const identity = "'" + target.identity + "'";
  const header = { cookie: target.cookie };
  const nextHeader = { cookie: neighbor.cookie };
  const targetToken = query('SELECT token FROM sessions WHERE id = ' + resource);
  assert.ok(targetToken.length > 0, 'stock fixture issues a token');
  const original = query("SELECT format('%L', expires_at) FROM sessions WHERE id = " + resource);
  const snapshot = () => query(`SELECT md5(concat(
    (SELECT row_to_json(s)::text FROM sessions s WHERE id = ${resource}),
    (SELECT row_to_json(i)::text FROM identities i WHERE id = ${identity}),
    (SELECT json_agg(d ORDER BY id)::text FROM session_devices d WHERE session_id = ${resource})
  ))`);

  const before = snapshot();
  await compare('signed-browser-cookie', header, 200, target.id);
  await compare('token-header', { 'x-session-token': targetToken }, 200, target.id);
  await compare('bearer-token', { authorization: 'Bearer ' + targetToken }, 200, target.id);
  await compare('credential-precedence', { ...nextHeader, 'x-session-token': targetToken }, 200, target.id);
  await compare('missing', {}, 401);
  const index = target.cookie.indexOf('=') + 12;
  const altered = target.cookie.slice(0, index) + (target.cookie[index] === 'A' ? 'B' : 'A') + target.cookie.slice(index + 1);
  await compare('tampered-cookie', { cookie: altered }, 401);
  await compare('unknown-token', { 'x-session-token': 'fixture-unissued-session' }, 401);
  await Promise.all([
    compare('overlapping-target', header, 200, target.id),
    compare('overlapping-neighbor', nextHeader, 200, neighbor.id),
  ]);
  assert.equal(snapshot(), before, 'WhoAmI reads leave session, identity and device records unchanged');
  results.readOnly = true;

  const network = query('SELECT nid FROM sessions WHERE id = ' + resource);
  assert.match(network, /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/);
  const foreignNetwork = query('INSERT INTO networks (id, created_at, updated_at) VALUES (gen_random_uuid(), now(), now()) RETURNING id');
  assert.match(foreignNetwork, /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/);
  query(`UPDATE sessions SET nid = '${foreignNetwork}' WHERE id = ${resource}`);
  await compare('foreign-network', header, 401);
  query(`UPDATE sessions SET nid = '${network}' WHERE id = ${resource}`);
  query(`UPDATE sessions SET expires_at = now() - interval '1 hour' WHERE id = ${resource}`);
  await compare('expired', header, 401);
  query(`UPDATE sessions SET expires_at = ${original} WHERE id = ${resource}`);
  query(`UPDATE identities SET state = 'inactive' WHERE id = ${identity}`);
  await compare('inactive-identity', header, 401);
  query(`UPDATE identities SET state = 'active', available_aal = 'aal2' WHERE id = ${identity}`);
  await compare('higher-assurance-required', header, 403);
  query(`UPDATE sessions SET authentication_methods = authentication_methods::jsonb
    || '[{"method":"totp","aal":"aal2","completed_at":"2025-01-02T03:04:05Z"}]'::jsonb WHERE id = ${resource}`);
  await compare('higher-assurance-present', header, 200, target.id);
  query(`UPDATE sessions SET expires_at = expires_at + interval '5 minutes' WHERE id = ${resource}`);
  await compare('cookie-renewal', header, 200, target.id, true);

  const revoked = await fetch(admin + '/sessions/' + target.id, {
    method: 'DELETE', signal: AbortSignal.timeout(10000),
  });
  assert.equal(revoked.status, 204, 'stock admin revoke');
  await compare('immediate-revoke', header, 401);
  await compare('neighbor-after-revoke', nextHeader, 200, neighbor.id);
  assert.deepEqual(await readback([target.id, neighbor.id]), [false, true], 'scoped revocation PostgreSQL readback');
  results.revocationReadback = true;
  return results;
}
