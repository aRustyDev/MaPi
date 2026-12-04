import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const origin = 'http://127.0.0.1:4456';
const mail = 'fixture@example.invalid';
const json = { accept: 'application/json' };
const get = (context, path) => context.request.get(origin + path, { headers: json, maxRedirects: 0 });

async function flow(context, kind, location) {
  if (!location) {
    const start = await context.request.get(`${origin}/self-service/${kind}/browser`, { maxRedirects: 0 });
    assert.equal(start.status(), 303, `initialize ${kind} browser flow`);
    location = start.headers().location;
  }
  const url = new URL(location);
  assert.equal(url.origin, 'http://127.0.0.1:4455', 'keep test UI on loopback');
  assert.equal(url.pathname, `/${kind}`);
  const id = url.searchParams.get('flow');
  assert.ok(/^[0-9a-f-]{36}$/.test(id ?? ''), `missing ${kind} flow`);
  const response = await get(context, `/self-service/${kind}/flows?id=${id}`);
  assert.equal(response.status(), 200, `read ${kind} browser flow`);
  const result = await response.json();
  assert.equal(result.type, 'browser');
  return result;
}

async function submit(context, input, payload, kind) {
  const action = new URL(input.ui.action);
  assert.equal(action.origin, origin, `keep ${kind} action on the fixture engine`);
  assert.equal(action.pathname, `/self-service/${kind}`);
  const csrf = input.ui.nodes.find(node => node.attributes.name === 'csrf_token')?.attributes.value;
  assert.ok(csrf, `missing ${kind} CSRF token`);
  return context.request.post(action.href, {
    headers: { ...json, referer: `${origin}/` },
    data: { csrf_token: csrf, ...payload },
    maxRedirects: 0,
  });
}

function codeFromSubject(query, type) {
  const subject = query(`SELECT subject FROM courier_messages WHERE recipient='${mail}' ORDER BY created_at DESC, id DESC LIMIT 1`);
  const parsed = /^Use code (\d{6}) to (verify|recover) /.exec(subject);
  assert.ok(parsed?.[2] === type, `missing synthetic ${type} mail`);
  return parsed[1];
}

export async function testEmailFlows({ browser, login, password, query, readHash, stockHash, restartRuntime }) {
  const contexts = [];
  const newContext = async () => {
    const context = await browser.newContext();
    contexts.push(context);
    return context;
  };
  const queued = () => Number(query('SELECT count(*) FROM courier_messages'));
  try {
    const prior = await login(password);
    contexts.push(prior);
    assert.equal((await get(prior, '/sessions/whoami')).status(), 200, 'prior password session works');
    const verify = await newContext();
    for (const kind of ['registration', 'recovery', 'verification', 'settings']) {
      assert.equal((await get(verify, `/self-service/${kind}/api`)).status(), 404, 'native flow blocked');
    }
    assert.equal((await get(verify, '/self-service/registration/browser')).status(), 404, 'registration blocked');
    const first = await flow(verify, 'verification');
    const sendVerification = await submit(verify, first, { method: 'code', email: mail }, 'verification');
    assert.equal(sendVerification.status(), 200, 'queue verification code');
    const sentVerification = await sendVerification.json();
    const verificationCode = codeFromSubject(query, 'verify');
    const redeemed = await submit(verify, sentVerification, { method: 'code', code: verificationCode }, 'verification');
    assert.equal(redeemed.status(), 200, 'redeem verification code');
    assert.equal(query('SELECT count(*) FROM identity_verifiable_addresses WHERE verified = true'), '1', 'one verified address committed');
    const verifiedAt = query('SELECT verified_at FROM identity_verifiable_addresses WHERE verified = true');
    assert.ok(verifiedAt);
    await submit(verify, sentVerification, { method: 'code', code: verificationCode }, 'verification');
    assert.ok(query('SELECT verified_at FROM identity_verifiable_addresses WHERE verified = true') === verifiedAt, 'replay does not verify a second time');

    const expired = await newContext();
    const expirationPrompt = await flow(expired, 'recovery');
    const pendingRecovery = await submit(expired, expirationPrompt, { method: 'code', email: mail }, 'recovery');
    assert.equal(pendingRecovery.status(), 200, 'queue a recovery code for expiry test');
    // Only the selected synthetic code row is expired, while its flow stays live.
    assert.match(expirationPrompt.id, /^[0-9a-f-]{36}$/);
    query(`UPDATE identity_recovery_codes SET expires_at = now() - interval '1 minute' WHERE selfservice_recovery_flow_id = '${expirationPrompt.id}'`);
    const expiredCode = codeFromSubject(query, 'recover');
    await submit(expired, await pendingRecovery.json(), { method: 'code', code: expiredCode }, 'recovery');
    assert.equal((await get(expired, '/sessions/whoami')).status(), 401, 'expired code grants no app session');
    assert.equal((await get(prior, '/sessions/whoami')).status(), 200, 'expired code does not revoke the existing session');
    assert.ok((await readHash()) === stockHash, 'expired recovery preserves the credential');

    const unknown = await newContext();
    const unrecognized = await flow(unknown, 'recovery');
    const pending = queued();
    const unknownReply = await submit(unknown, unrecognized, { method: 'code', email: 'unknown@example.invalid' }, 'recovery');
    assert.equal(unknownReply.status(), 200, 'unknown address has neutral response');
    assert.equal(queued(), pending, 'unknown address sends no mail');

    const recover = await newContext();
    const prompt = await flow(recover, 'recovery');
    const known = await submit(recover, prompt, { method: 'code', email: mail }, 'recovery');
    assert.equal(known.status(), unknownReply.status(), 'known and unknown HTTP status match');
    assert.equal(queued(), pending + 1, 'one known-address recovery mail');
    const sentRecovery = await known.json();
    assert.equal(sentRecovery.state, (await unknownReply.json()).state, 'known and unknown flow states match');
    const recoveryCode = codeFromSubject(query, 'recover');
    const replay = await browser.newContext({ storageState: await recover.storageState() });
    contexts.push(replay);
    const submitters = [recover, replay];
    const responses = await Promise.all(submitters.map(context => submit(context, sentRecovery, { method: 'code', code: recoveryCode }, 'recovery')));
    const accepted = responses.map((response, index) => ({ response, context: submitters[index] }))
      .filter(({ response }) => response.headers()['set-cookie']?.includes('ory_kratos_session='));
    assert.equal(accepted.length, 1, 'two submits of one code issue only one recovery cookie');
    const [{ response: completed, context: reset }] = accepted;
    assert.equal(completed.status(), 422, 'browser JSON returns the settings continuation');
    assert.equal((await get(reset, '/sessions/whoami')).status(), 401, 'recovery cookie is restricted to settings');
    assert.equal((await get(prior, '/sessions/whoami')).status(), 401, 'prior password session revoked on recovery');
    await restartRuntime(false);
    assert.equal((await get(reset, '/sessions/whoami')).status(), 401, 'disabling the profile does not admit recovery sessions');
    assert.equal((await get(reset, '/self-service/settings/browser')).status(), 404, 'profile rollback closes the settings routes');
    const passwordDuringReset = await login(password);
    contexts.push(passwordDuringReset);
    assert.equal((await get(passwordDuringReset, '/sessions/whoami')).status(), 200, 'password sessions still work with the profile disabled');
    await restartRuntime(true);
    const usedAt = query(`SELECT used_at FROM identity_recovery_codes WHERE selfservice_recovery_flow_id = '${prompt.id}'`);
    assert.ok(usedAt);
    const repeated = await submit(reset === recover ? replay : recover, sentRecovery, { method: 'code', code: recoveryCode }, 'recovery');
    assert.ok(!repeated.headers()['set-cookie']?.includes('ory_kratos_session'), 'replay does not issue a recovery session');
    assert.ok(query(`SELECT used_at FROM identity_recovery_codes WHERE selfservice_recovery_flow_id = '${prompt.id}'`) === usedAt, 'replay does not consume the code again');

    const { redirect_browser_to: settingsURL } = await completed.json();
    const form = await flow(reset, 'settings', settingsURL);
    const replacement = randomBytes(24).toString('hex');
    const changed = await submit(reset, form, { method: 'password', password: replacement }, 'settings');
    assert.equal(changed.status(), 200, 'stock settings installs replacement password');
    const updatedHash = await readHash();
    const parameters = hash => {
      const [, algorithm, version, costs, salt, key] = hash.split('$');
      return [algorithm, version, costs, Buffer.from(salt, 'base64').length, Buffer.from(key, 'base64').length].join('$');
    };
    assert.ok(updatedHash !== stockHash && parameters(updatedHash) === parameters(stockHash), 'replacement uses the stock encoded Argon2 parameters');
    assert.equal((await get(reset, '/sessions/whoami')).status(), 401, 'reset still requires fresh password login');
    assert.equal((await get(passwordDuringReset, '/sessions/whoami')).status(), 401, 'password change revokes sessions created during reset');
    const oldLogin = await login(password);
    contexts.push(oldLogin);
    assert.equal((await get(oldLogin, '/sessions/whoami')).status(), 401, 'old password denied');
    const fresh = await login(replacement);
    contexts.push(fresh);
    assert.equal((await get(fresh, '/sessions/whoami')).status(), 200, 'replacement password creates an application session');
    console.log('PASS local browser verification and recovery with restricted settings, old session revocation and stock Argon2');
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
}
