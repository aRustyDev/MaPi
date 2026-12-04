import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';

const runFile = promisify(execFile);
const randomProof = () => randomBytes(32).toString('base64url');
const challenge = verifier => createHash('sha256').update(verifier).digest('base64url');
const basic = ({ ClientID, ClientSecret }) => 'Basic ' + Buffer.from(
  [ClientID, ClientSecret].map(encodeURIComponent).join(':'),
).toString('base64');

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function startIssuer(t, marker) {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = 'synthetic-' + marker;
  const codes = new Map();
  const localAccess = new Set();
  const project = {
    ClientID: 'same-fixture-client', ClientSecret: randomProof(), Subject: 'same-fixture-subject', UserInfoMarker: marker,
  };
  let issuer;
  let callback;
  let metadata;
  function signed(claims) {
    const now = Math.floor(Date.now() / 1000);
    const payload = [
      { alg: 'RS256', kid },
      { iss: issuer, sub: project.Subject, iat: now, exp: now + 60, ...claims },
    ].map(value => Buffer.from(JSON.stringify(value)).toString('base64url')).join('.');
    return payload + '.' + sign('RSA-SHA256', Buffer.from(payload), privateKey).toString('base64url');
  }

  async function handle(req, res) {
    const url = new URL(req.url, issuer);
    if (req.method === 'GET' && url.href === issuer + '/.well-known/openid-configuration') {
      return json(res, 200, metadata);
    }
    if (req.method === 'GET' && url.href === metadata.jwks_uri) {
      return json(res, 200, { keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', use: 'sig', kid }] });
    }
    if (req.method === 'GET' && url.origin + url.pathname === metadata.authorization_endpoint) {
      const q = url.searchParams;
      if (q.get('client_id') !== project.ClientID || q.get('redirect_uri') !== callback ||
          q.get('response_type') !== 'code' || q.get('scope') !== 'openid' ||
          q.get('code_challenge_method') !== 'S256' || !q.get('state') || !q.get('nonce') ||
          !/^[A-Za-z0-9_-]{43}$/.test(q.get('code_challenge') ?? '')) {
        return json(res, 400, { error: 'invalid_request' });
      }
      const code = randomProof();
      codes.set(code, { challenge: q.get('code_challenge'), nonce: q.get('nonce') });
      const target = new URL(callback);
      target.search = new URLSearchParams({ code, state: q.get('state') }).toString();
      res.writeHead(302, { location: target.href });
      return res.end();
    }
    if (req.method === 'POST' && url.href === metadata.token_endpoint) {
      if (req.headers.authorization !== basic(project)) return json(res, 401, { error: 'invalid_client' });
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return json(res, 400, { error: 'invalid_request' });
      }
      const fields = new URLSearchParams(body);
      const code = fields.get('code');
      const grant = codes.get(code);
      if (!grant || fields.get('grant_type') !== 'authorization_code' || fields.get('redirect_uri') !== callback ||
          grant.challenge !== challenge(fields.get('code_verifier') ?? '')) {
        return json(res, 400, { error: 'invalid_grant' });
      }
      codes.delete(code);
      const access = signed({ aud: project.Resource, jti: randomProof() });
      localAccess.add(access);
      return json(res, 200, {
        access_token: access, token_type: 'Bearer', expires_in: 60,
        id_token: signed({ aud: project.ClientID, nonce: grant.nonce }),
      });
    }
    if (req.method === 'GET' && url.href === metadata.userinfo_endpoint) {
      if (!localAccess.has(req.headers.authorization?.slice(7)) || !req.headers.authorization.startsWith('Bearer ')) {
        return json(res, 401, { error: 'invalid_token' });
      }
      return json(res, 200, { sub: project.Subject, fixture_marker: project.UserInfoMarker });
    }
    return json(res, 404, { error: 'fixture_route_not_found' });
  }

  const server = createServer((req, res) => {
    handle(req, res).catch(() => {
      if (res.headersSent) res.destroy();
      else json(res, 500, { error: 'fixture_error' });
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    return new Promise((done, fail) => server.close(err => err ? fail(err) : done()));
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  callback = origin + '/callback';
  issuer = project.Issuer = origin + '/oauth/fixture-project';
  project.Resource = issuer + '/fixture-resource';
  metadata = {
    issuer, authorization_endpoint: issuer + '/authorize', token_endpoint: issuer + '/token',
    jwks_uri: issuer + '/jwks', userinfo_endpoint: issuer + '/userinfo',
    id_token_signing_alg_values_supported: ['RS256'],
  };
  return project;
}

function request(url, options = {}) {
  return fetch(url, { ...options, redirect: 'manual', signal: AbortSignal.timeout(5000) });
}

function verifiedJWT(token, keys, expected) {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [header, body, signature] = parts;
  const decode = part => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  const { alg, kid } = decode(header);
  const matching = keys.filter(key => key.kid === kid && key.alg === 'RS256' && key.kty === 'RSA');
  if (alg !== 'RS256' || matching.length !== 1) return false;
  const key = createPublicKey({ key: matching[0], format: 'jwk' });
  if (!verify('RSA-SHA256', Buffer.from(header + '.' + body), key, Buffer.from(signature, 'base64url'))) return false;
  const claims = decode(body);
  return Number.isInteger(claims.exp) && claims.exp > Math.floor(Date.now() / 1000) &&
    Object.entries(expected).every(([name, value]) => claims[name] === value);
}

async function jsJourney(project) {
  const issuer = project.Issuer;
  const metadataResponse = await request(issuer + '/.well-known/openid-configuration');
  assert.equal(metadataResponse.status, 200);
  const metadata = await metadataResponse.json();
  assert.equal(metadata.issuer, issuer);
  for (const [field, path] of [
    ['authorization_endpoint', '/authorize'], ['token_endpoint', '/token'],
    ['jwks_uri', '/jwks'], ['userinfo_endpoint', '/userinfo'],
  ]) {
    assert.ok(metadata[field] === issuer + path, 'fixture discovery endpoint mismatch');
  }

  const state = randomProof(), nonce = randomProof(), verifier = randomProof();
  const callback = new URL(issuer).origin + '/callback';
  const auth = new URL(metadata.authorization_endpoint);
  auth.search = new URLSearchParams({
    client_id: project.ClientID, redirect_uri: callback, response_type: 'code', scope: 'openid',
    state, nonce, code_challenge_method: 'S256', code_challenge: challenge(verifier),
  });
  const authorization = await request(auth);
  assert.equal(authorization.status, 302);
  const target = new URL(authorization.headers.get('location'));
  assert.ok(target.origin + target.pathname === callback && !target.username && !target.password && !target.hash);
  const codes = target.searchParams.getAll('code'), states = target.searchParams.getAll('state');
  assert.ok(states.length === 1 && states[0] === state && codes.length === 1 && codes[0] && !target.searchParams.has('error'));
  const exchange = await request(metadata.token_endpoint, {
    method: 'POST', headers: { authorization: basic(project) },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: codes[0], redirect_uri: callback, code_verifier: verifier }),
  });
  assert.equal(exchange.status, 200);
  const tokens = await exchange.json();
  assert.equal(tokens.token_type, 'Bearer');
  const jwks = await request(metadata.jwks_uri);
  assert.equal(jwks.status, 200);
  const { keys } = await jwks.json();
  const id = { iss: issuer, sub: project.Subject, aud: project.ClientID, nonce };
  const access = { iss: issuer, sub: project.Subject, aud: project.Resource };
  assert.ok(verifiedJWT(tokens.id_token, keys, id), 'fixture ID token validation failed');
  assert.ok(verifiedJWT(tokens.access_token, keys, access), 'fixture signed access token validation failed');
  const userinfo = await request(metadata.userinfo_endpoint, { headers: { authorization: 'Bearer ' + tokens.access_token } });
  assert.equal(userinfo.status, 200);
  const claims = await userinfo.json();
  assert.ok(claims.sub === project.Subject && claims.fixture_marker === project.UserInfoMarker);
  return { tokens, metadata, keys, id };
}

async function rejectForeign(local, foreign) {
  assert.ok(!verifiedJWT(foreign.tokens.id_token, local.keys, local.id), 'foreign ID token accepted');
  const info = await request(local.metadata.userinfo_endpoint, {
    headers: { authorization: 'Bearer ' + foreign.tokens.access_token },
  });
  assert.equal(info.status, 401);
  const body = await info.json();
  assert.deepEqual(Object.keys(body), ['error']);
  assert.equal(body.error, 'invalid_token');
}

test('independent local RPs on two synthetic issuer origins', async t => {
  const [first, second] = await Promise.all([startIssuer(t, 'A'), startIssuer(t, 'B')]);
  await t.test('JavaScript basic code journey and bidirectional cross-project denial', async () => {
    const a = await jsJourney(first);
    const b = await jsJourney(second);
    await rejectForeign(a, b);
    await rejectForeign(b, a);
  });
  await t.test('independent Go basic code journey and bidirectional cross-project denial', async () => {
    assert.ok(process.env.HYDRA_RP_GO_BIN, 'build the pinned Go fixture before running this test');
    const exec = runFile(resolve(process.env.HYDRA_RP_GO_BIN), [], { timeout: 15000, maxBuffer: 4096 });
    // execFile does not provide an input option. Its child receives local synthetic inputs via stdin.
    exec.child.stdin.end(JSON.stringify([first, second]));
    let stdout;
    try {
      ({ stdout } = await exec);
    } catch {
      assert.fail('Go RP fixture failed');
    }
    assert.deepEqual(JSON.parse(stdout), { goProjectA: true, goProjectB: true });
  });
});
