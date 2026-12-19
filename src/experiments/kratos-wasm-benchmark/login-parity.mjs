import assert from 'node:assert/strict';
import { request } from 'playwright';
import { normalizeResponse } from './stock-contract.mjs';

const path = '/self-service/login';
const whoami = '/sessions/whoami';
const mail = 'fixture@example.invalid';
const csrfID = 'security_csrf_violation';
const expiredID = 'self_service_flow_expired';
const noRedirect = { maxRedirects: 0, timeout: 10_000 };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const jsonHeaders = { accept: 'application/json' };

async function withJar(work) {
  const jar = await request.newContext();
  try {
    return await work(jar);
  } finally {
    await jar.dispose();
  }
}

async function flow(jar, base) {
  const init = await jar.get(base + path + '/browser', noRedirect);
  assert.equal(init.status(), 303, 'browser initialization redirects');
  const login = new URL(init.headers().location, base);
  assert.equal(login.origin, 'http://127.0.0.1:4455', 'stock fixture login UI origin');
  const id = login.searchParams.get('flow');
  assert.match(id ?? '', uuid);
  const read = await jar.get(base + path + '/flows?id=' + id, { ...noRedirect, headers: jsonHeaders });
  assert.equal(read.status(), 200, 'read same-browser flow');
  const body = await read.json();
  const action = new URL(body.ui.action, base);
  assert.ok(action.origin === base && action.pathname === path && action.searchParams.get('flow') === id, 'form action stays on this public flow');
  assert.equal(Date.parse(body.expires_at) - Date.parse(body.issued_at), 30_000, 'flow lifespan');
  const csrf = body.ui.nodes.find(node => node.attributes.name === 'csrf_token')?.attributes.value;
  assert.ok(csrf, 'browser flow contains a CSRF proof');
  return { id, body, action: action.href, init, read, csrf };
}

async function submit(jar, current, password, { identifier = mail, csrf = current.csrf, form = false, headers = {} } = {}) {
  const payload = { method: 'password', identifier, password, csrf_token: csrf };
  return jar.post(current.action, {
    ...noRedirect,
    headers: { accept: form ? 'text/html' : 'application/json', origin: new URL(current.action).origin, ...headers },
    ...(form ? { form: payload } : { data: payload }),
  });
}

function contractResponse(record) {
  // Stock HTTP disables Secure. Both Go builds enforce it in their local adapter.
  return { ...record, ...(record.cookies ? { cookies: record.cookies.map(cookie => ({
    ...cookie, attributes: cookie.attributes.filter(attr => attr !== 'secure'),
  })) } : {}) };
}

function flowShape(body) {
  return {
    type: body.type, state: body.state, refresh: body.refresh, requestedAal: body.requested_aal,
    keys: Object.keys(body).sort(), method: body.ui.method,
    nodes: body.ui.nodes.map(({ attributes, ...node }) => ({
      ...node, attributes: { ...attributes, ...(attributes.name === 'csrf_token' ? { value: '<proof>' } : {}) },
    })),
  };
}

function completed(body) {
  const { session } = body;
  assert.ok(session?.active && uuid.test(session.id) && uuid.test(session.identity.id), 'login returns an active scoped session');
  assert.ok(!('session_token' in body) && !('credentials' in session.identity) && !('metadata_admin' in session.identity),
    'browser response excludes raw token, password and admin metadata');
  assert.equal(session.devices?.length, 1, 'exactly one device in response');
  assert.equal(Date.parse(session.expires_at) - Date.parse(session.issued_at), 86400000, 'session lifespan');
  return {
    keys: Object.keys(body).sort(), sessionKeys: Object.keys(session).sort(),
    active: session.active, identityKeys: Object.keys(session.identity).sort(),
    traits: session.identity.traits, identityState: session.identity.state,
    schemaId: session.identity.schema_id, schemaPath: new URL(session.identity.schema_url).pathname,
    assurance: session.authenticator_assurance_level,
    methods: session.authentication_methods.map(({ method, aal }) => ({ method, aal })),
    deviceKeys: Object.keys(session.devices[0]).sort(),
    userAgentPresent: Boolean(session.devices[0].user_agent), continueWith: body.continue_with,
  };
}

export async function runLoginParity({ browser, base, stockBase, password, admin, query, readback, restartRuntime, removeSessions, createIsolationIdentity }) {
  const sessions = [];
  const counts = () => query('SELECT count(*)::text FROM sessions UNION ALL SELECT count(*)::text FROM session_devices');
  async function active(jar, origin, id) {
    const response = await jar.get(origin + whoami, noRedirect);
    assert.equal(response.status(), 200, 'fresh WhoAmI accepts the browser session');
    const session = await response.json();
    if (id) assert.ok(session.id === id, 'WhoAmI returns the issued session');
    assert.ok(uuid.test(session.id), 'session id is a fixture UUID');
    return session;
  }
  async function denied(jar, origin) {
    assert.equal((await jar.get(origin + whoami, noRedirect)).status(), 401, 'denial leaves no active browser session');
  }
  async function success(origin, form) {
    return withJar(async jar => {
      const fresh = await flow(jar, origin);
      const response = await submit(jar, fresh, password, { form });
      assert.equal(response.status(), form ? 303 : 200, 'browser submission succeeds');
      const body = form ? undefined : await response.json();
      const live = await active(jar, origin, body?.session.id);
      sessions.push(live.id);
      const observedCookie = (await jar.storageState()).cookies.find(cookie => cookie.name === 'ory_kratos_session');
      assert.ok(observedCookie?.value, 'browser stores the session cookie');
      const oracle = await fetch(stockBase + whoami, {
        headers: { cookie: observedCookie.name + '=' + observedCookie.value }, signal: AbortSignal.timeout(10_000),
      });
      assert.equal(oracle.status, 200, 'stock accepts the issued cookie');
      assert.ok((await oracle.json()).id === live.id, 'stock cookie read returns the same session');
      if (origin === stockBase) {
        const candidateRead = await fetch(base + whoami, {
          headers: { cookie: observedCookie.name + '=' + observedCookie.value },
          signal: AbortSignal.timeout(10_000),
        });
        assert.equal(candidateRead.status, 200, 'candidate accepts the stock-issued cookie');
        assert.equal((await candidateRead.json()).id, live.id, 'candidate reads the same stock session');
      }
      const readDevice = query(`SELECT count(*) FROM session_devices d JOIN sessions s
        ON s.id=d.session_id AND s.nid=d.nid AND s.identity_id=d.identity_id WHERE s.id='${live.id}' AND s.active`);
      assert.equal(readDevice, '1', 'session and its device share one committed scope');
      return {
        init: await normalizeResponse(fresh.init), read: await normalizeResponse(fresh.read),
        submit: await normalizeResponse(response), flow: flowShape(fresh.body),
        ...(body ? { success: completed(body) } : {}),
      };
    });
  }

  const stock = await success(stockBase, false);
  const candidate = await success(base, false);
  for (const key of ['init','read','submit']) {
    assert.deepEqual(contractResponse(candidate[key]), contractResponse(stock[key]), key + ' stock contract');
  }
  assert.deepEqual(candidate.flow, stock.flow, 'browser flow and input nodes');
  assert.deepEqual(candidate.success, stock.success, 'session response contract');
  const stockForm = await success(stockBase, true);
  const workerForm = await success(base, true);
  assert.deepEqual(contractResponse(workerForm.submit), contractResponse(stockForm.submit), 'form submission contract');

  async function checkDenials(origin) {
    const before = counts();
    const statuses = {};
    for (const [label, secret, input] of [
      ['wrong-password', 'incorrect-password', {}],
      ['unknown-identity', password, { identifier: 'unissued@example.invalid' }],
      ['missing-csrf', password, { csrf: '' }],
      ['mismatched-csrf', password, { csrf: 'incorrect-proof' }],
    ]) {
      await withJar(async jar => {
        const fresh = await flow(jar, origin);
        const response = await submit(jar, fresh, secret, input);
        const result = await response.json();
        const isCsrf = label.includes('csrf');
        assert.equal(response.status(), isCsrf ? 403 : 400, label);
        assert.equal(isCsrf ? result.error?.id : result.ui?.messages?.[0]?.id, isCsrf ? csrfID : 4000006, label + ' error');
        assert.ok(!response.headers()['set-cookie']?.includes('ory_kratos_session='), label + ' avoids setting a session cookie');
        await denied(jar, origin);
        statuses[label] = response.status();
      });
    }
    await withJar(async jar => {
      const fresh = await flow(jar, origin);
      await withJar(async other => {
        assert.equal((await other.get(origin + path + '/flows?id=' + fresh.id, { headers: jsonHeaders })).status(), 403, 'another browser cannot read this flow');
        statuses.foreignBrowser = 403;
      });
      query(`UPDATE selfservice_login_flows SET expires_at=now()-interval '2 seconds' WHERE id='${fresh.id}'`);
      const expired = await jar.get(origin + path + '/flows?id=' + fresh.id, { headers: jsonHeaders });
      assert.equal(expired.status(), 410, 'expired flow read');
      const submitted = await submit(jar, fresh, password);
      assert.equal(submitted.status(), 410, 'expired flow submit');
      const outcome = await submitted.json();
      assert.equal(outcome.error?.id, expiredID, 'stock typed expiry error');
      assert.ok(uuid.test(outcome.use_flow_id ?? ''), 'expired submit includes a fresh flow id');
      await denied(jar, origin);
      statuses.expiry = 410;
    });
    assert.equal(counts(), before, 'denials leave both database counts unchanged');
    return statuses;
  }
  const denials = await checkDenials(stockBase);
  assert.deepEqual(await checkDenials(base), denials, 'stock denial classes');

  const other = await createIsolationIdentity();
  const credentialSnapshot = () => query('SELECT md5(json_agg(c ORDER BY id)::text) FROM identity_credentials c');
  const credentialsBefore = credentialSnapshot();
  await withJar(first => withJar(async second => {
    const firstFlow = await flow(first, base);
    const secondFlow = await flow(second, base);
    const pair = await Promise.all([
      submit(first, firstFlow, password), submit(second, secondFlow, other.password, { identifier: other.email }),
    ]);
    assert.deepEqual(pair.map(response => response.status()), [200, 200], 'overlapping logins succeed');
    const [firstId, secondId] = await Promise.all(pair.map(async result => (await result.json()).session.id));
    const [target, neighbor] = await Promise.all([active(first, base, firstId), active(second, base, secondId)]);
    assert.ok(target.identity.traits.email === mail && neighbor.identity.id === other.id && firstId !== secondId, 'separate accounts and sessions');
    sessions.push(firstId, secondId);
    const revoke = await fetch(admin + '/sessions/' + firstId, { method: 'DELETE', signal: AbortSignal.timeout(10000) });
    assert.equal(revoke.status, 204, 'stock admin revokes one session');
    await denied(first, base);
    await active(second, base, secondId);
    assert.deepEqual(await readback([firstId, secondId]), [false, true], 'independent PostgreSQL readback');
  }));

  const checkpoint = counts();
  for (const fault of ['x-mapi-fixture-device-fault', 'x-mapi-fixture-abort-before-device']) {
    await withJar(async jar => {
      const response = await submit(jar, await flow(jar, base), password, { headers: { [fault]: '1' } });
      assert.ok(response.status() >= 400, 'fault injected before commit denies submission');
      assert.ok(!response.headers()['set-cookie']?.includes('ory_kratos_session='), 'fault issues no session cookie');
      await denied(jar, base);
    });
    assert.equal(counts(), checkpoint, 'fault rolls back both writes');
  }

  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const navigation = await page.goto(base + path + '/browser');
    assert.equal(navigation.status(), 200, 'fixture Chromium UI');
    await page.locator('input[name=identifier]').fill(mail);
    await page.locator('input[name=password]').fill(password);
    const [posted] = await Promise.all([
      page.waitForResponse(value => value.request().method() === 'POST' && new URL(value.url()).pathname === path),
      page.locator('button').click(),
    ]);
    assert.equal(posted.status(), 303, 'real browser form redirects');
    const { id } = await active(context.request, base);
    sessions.push(id);
    await restartRuntime();
    await active(context.request, base, id);
  } finally {
    await context.close();
  }
  assert.equal(credentialSnapshot(), credentialsBefore, 'login and cancellation preserve stored password credentials');
  await removeSessions(sessions);
  return {
    ...denials, flowShape: true, jsonSubmit: 200, formSubmit: 303, chromium: true,
    stockCookieInterop: true, stockCookieReadByCandidate: true, independentSessions: true, scopedRevocation: true, deviceRollback: true,
    preCommitCancellation: true, retryAfterFault: true, restart: true, committedDeviceReadback: true, credentialsUnchanged: true,
    secureSessionCookie: {
      stock: stock.submit.cookies.some(item => item.name === 'ory_kratos_session' && item.attributes.includes('secure')),
      candidate: candidate.submit.cookies.some(item => item.name === 'ory_kratos_session' && item.attributes.includes('secure')),
    },
  };
}
