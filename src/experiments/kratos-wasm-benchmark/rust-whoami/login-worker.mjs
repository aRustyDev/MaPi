import { Client } from 'pg';
import whoami, { renewedCookie } from './worker.mjs';
import { invalid_credentials, login_decision, login_flow, login_success, open_login_browser, seal_login_browser } from './whoami-bindgen.mjs';
import sessionQuery from './session.sql';

const path = '/self-service/login';
const csrfName = 'csrf_token';
const sessionName = 'ory_kratos_session';
const sessionTTL = 24 * 60 * 60_000;
const flowTTL = 30_000;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const argon2 = /^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/;
const credentialQuery = `
SELECT i.id AS identity_id, c.id AS credential_id, c.config->>'hashed_password' AS hash
FROM identity_credential_identifiers ci
JOIN identity_credentials c ON c.id = ci.identity_credential_id AND c.nid = ci.nid
  AND c.identity_id = ci.identity_id AND c.identity_credential_type_id = ci.identity_credential_type_id
JOIN identity_credential_types ct ON ct.id = c.identity_credential_type_id
JOIN identities i ON i.id = c.identity_id AND i.nid = c.nid
WHERE ci.identifier = $1 AND ci.nid = $2 AND ct.name = 'password'
  AND i.state = 'active' AND i.schema_id = 'default' AND i.organization_id IS NULL
  AND i.available_aal IS DISTINCT FROM 'aal2'
`;
const flowQuery = `
SELECT json_build_object('id',id,'organization_id',organization_id,'type',type,'expires_at',expires_at,
  'issued_at',issued_at,'request_url',request_url,'ui',ui,'created_at',created_at,'updated_at',updated_at,
  'refresh',forced,'requested_aal',requested_aal,'state',state,'_proof',csrf_token)::text AS payload
FROM selfservice_login_flows WHERE id = $1 AND nid = $2 AND organization_id IS NULL
  AND oauth2_login_challenge_data IS NULL
`;

function getCookie(request, name) {
  return request.headers.get('cookie')?.split(';').map(pair => pair.trim())
    .find(pair => pair.startsWith(name + '='))?.slice(name.length + 1);
}

function browserNonce() {
  return (crypto.randomUUID() + crypto.randomUUID()).replaceAll('-', '');
}

function token(prefix) {
  const data = crypto.getRandomValues(new Uint8Array(24));
  return prefix + data.toBase64({ alphabet: 'base64url' });
}

function csrfCookie(value, secret) {
  return `${csrfName}=${seal_login_browser(value, secret)}; Path=/; HttpOnly; SameSite=Lax`;
}

function error(status, name, message, details = {}) {
  return Response.json({ error: { code: status, status: name, message, ...details } }, { status });
}

function csrfFailure() {
  return error(403, 'Forbidden', 'the request was rejected to protect you from Cross-Site-Request-Forgery', {
    id: 'security_csrf_violation',
    reason: 'Please retry the flow and optionally clear your cookies. The request was rejected to protect you from Cross-Site-Request-Forgery (CSRF) which could cause account takeover, leaking personal information, and other serious security issues.',
    details: {
      docs: 'https://www.ory.sh/kratos/docs/debug/csrf',
      hint: "We detected a regular browser or server-side call. To debug browser calls check your Browser's Network Tab to see what cookies are included or excluded. If you are calling from a server ensure that the appropriate cookies are being forwarded and that the SDK method is called correctly.",
      reject_reason: 'The HTTP Cookie Header was set and a CSRF token was sent but they do not match. We recommend deleting all cookies for this domain and retrying the flow.',
    },
  });
}

function redirect(location, cookie, media = false) {
  const headers = new Headers({ location });
  if (cookie) headers.append('set-cookie', cookie);
  if (media) headers.set('content-type', 'text/html; charset=utf-8');
  return new Response(null, { status: 303, headers });
}

async function withDatabase(env, work) {
  const client = new Client({
    connectionString: env.KRATOS_POSTGRES.connectionString, connectionTimeoutMillis: 2500, query_timeout: 8000,
  });
  try {
    await client.connect();
    return await work(client);
  } finally {
    await client.end();
  }
}

function timestamp(now) {
  return new Date(now).toISOString();
}

async function init(env, client, browser, query) {
  if ([...query.keys()].length) return error(400, 'Bad Request', 'Unsupported login options');
  const issued = Date.now();
  const cookie = browser || browserNonce();
  const id = crypto.randomUUID();
  const flow = JSON.parse(login_flow(id, env.KRATOS_PUBLIC_URL, timestamp(issued), timestamp(issued + flowTTL), cookie, env.KRATOS_SECRET));
  const csrf = flow.ui.nodes[0].attributes.value;
  await client.query(`
    INSERT INTO selfservice_login_flows
      (id,nid,request_url,issued_at,expires_at,created_at,updated_at,active_method,csrf_token,type,ui,state,internal_context)
    VALUES ($1,$2,$3,$4,$5,$4,$4,'',$6,'browser',$7,'choose_method','{}')
  `, [id, env.KRATOS_NETWORK_ID, flow.request_url, flow.issued_at, flow.expires_at, csrf, JSON.stringify(flow.ui)]);
  const destination = new URL('/login', env.KRATOS_UI_URL);
  destination.searchParams.set('flow', id);
  return redirect(destination.href, cookie !== browser ? csrfCookie(cookie, env.KRATOS_SECRET) : undefined, true);
}

async function verify(env, signal, password, hash) {
  const response = await env.KRATOS_VERIFIER.fetch('http://verifier.internal/compare', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password, hash }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  if (response.status !== 204 && response.status !== 401) throw new Error('Verifier unavailable');
  return response.status === 204;
}

function boundedUserAgent(request) {
  const agent = request.headers.get('user-agent');
  if (!agent) return null;
  return new TextDecoder().decode(new TextEncoder().encode(agent).subarray(0, 512));
}

async function createSession({ client, credential, decision, request, env, destination, id, now, signal }) {
  const nid = env.KRATOS_NETWORK_ID;
  // Recheck the same credential and identity under locks after the native verifier returns.
  const { rows: [locked] } = await client.query(credentialQuery + ' FOR SHARE OF i, c, ci', [decision.identifier, nid]);
  if (!locked || locked.credential_id !== credential.credential_id || locked.hash !== credential.hash) {
    throw new Error('Credential changed during verification');
  }
  const updated = await client.query(`
    UPDATE selfservice_login_flows SET active_method='password', updated_at=clock_timestamp() AT TIME ZONE 'UTC'
    WHERE id=$1 AND nid=$2 AND expires_at > clock_timestamp() AT TIME ZONE 'UTC'
  `, [id, nid]);
  if (updated.rowCount !== 1) throw new Error('Login flow expired before session write');
  const sessionId = crypto.randomUUID();
  const sessionToken = token('ory_st_');
  const expires = timestamp(now + sessionTTL);
  const at = timestamp(now);
  await client.query(`
    INSERT INTO sessions (id, nid, identity_id, issued_at, authenticated_at, expires_at, created_at, updated_at,
      token, logout_token, active, aal, authentication_methods)
    VALUES ($1,$2,$3,$4,$4,$5,$4,$4,$6,$7,true,'aal1',$8)
  `, [sessionId, nid, locked.identity_id, at, expires, sessionToken, token('ory_lo_'),
    JSON.stringify([{ method: 'password', aal: 'aal1', completed_at: at }])]);

  // These two fault controls run only on the loopback fixture.
  const abort = request.headers.get('x-mapi-fixture-abort-before-device') === '1' ? AbortSignal.abort() : signal;
  abort.throwIfAborted();
  const deviceId = request.headers.get('x-mapi-fixture-device-fault') === '1' ? null : crypto.randomUUID();
  await client.query(`
    INSERT INTO session_devices (id,nid,session_id,identity_id,created_at,updated_at,ip_address,user_agent,location)
    VALUES ($1,$2,$3,$4,$5,$5,$6,$7,'')
  `, [deviceId, nid, sessionId, locked.identity_id, at, '127.0.0.1', boundedUserAgent(request)]);
  const { rows: [row] } = await client.query(sessionQuery, [
    sessionToken, nid, new URL('/schemas/ZGVmYXVsdA', env.KRATOS_PUBLIC_URL).href,
  ]);
  const body = row && login_success(row.payload, destination, Date.now());
  if (!body) throw new Error('Session projection unavailable');
  const cookie = await renewedCookie(env.KRATOS_SECRET, sessionToken, expires);
  return { body, cookie };
}

async function flowExpired(decision, request, env, client, browser, html) {
  const next = env.KRATOS_PUBLIC_URL + path + '/browser';
  if (request.method === 'GET') {
    return error(410, 'Gone', 'self-service flow expired', {
      id: 'self_service_flow_expired',
      reason: 'The login flow has expired. Redirect the user to the login flow init endpoint to initialize a new login flow.',
      details: { redirect_to: next, return_to: '' },
    });
  }
  const replacement = await init(env, client, browser, new URLSearchParams());
  if (html) return replacement;
  const cookie = replacement.headers.get('set-cookie');
  return Response.json({
    error: { id: 'self_service_flow_expired', code: 410, status: 'Gone', message: 'self-service flow expired',
      reason: `The self-service flow expired ${(decision.sinceMs / 60_000).toFixed(2)} minutes ago, initialize a new one.` },
    expired_at: decision.expiredAt, since: Math.round(decision.sinceMs * 1e6),
    use_flow_id: new URL(replacement.headers.get('location')).searchParams.get('flow'),
  }, { status: 410, headers: cookie ? { 'set-cookie': cookie } : undefined });
}

async function submit(request, env, client, decision, id, html) {
  const { signal } = request;
  const { rows: [credential] } = await client.query(credentialQuery, [decision.identifier, env.KRATOS_NETWORK_ID]);
  const allowedHash = credential && argon2.test(credential.hash);
  const verified = await verify(env, signal, decision.password, allowedHash ? credential.hash : env.KRATOS_DUMMY_HASH);
  if (!allowedHash || !verified) {
    const response = invalid_credentials(JSON.stringify(decision.flow), decision.identifier);
    const body = JSON.parse(response);
    await client.query(`UPDATE selfservice_login_flows SET ui=$1 WHERE id=$2 AND nid=$3`,
      [JSON.stringify(body.ui), id, env.KRATOS_NETWORK_ID]);
    if (html) return redirect(new URL('/login?flow=' + id, env.KRATOS_UI_URL).href);
    return new Response(response, { status: 400, headers: { 'content-type': 'application/json' } });
  }

  signal.throwIfAborted();
  await client.query('BEGIN');
  try {
    const destination = new URL('/welcome', env.KRATOS_UI_URL).href;
    const { body, cookie } = await createSession({
      client, credential, decision, request, env, destination, id, now: Date.now(), signal,
    });
    signal.throwIfAborted();
    await client.query('COMMIT');
    const response = html ? redirect(destination) : new Response(body, { headers: { 'content-type': 'application/json' } });
    response.headers.append('set-cookie', cookie);
    response.headers.append('set-cookie', csrfCookie(browserNonce(), env.KRATOS_SECRET));
    return response;
  } catch (failure) {
    await client.query('ROLLBACK');
    throw failure;
  }
}

export default {
  async fetch(request, env) {
    if (env.KRATOS_FIXTURE !== 'true') return new Response(null, { status: 404 });
    const { pathname, searchParams } = new URL(request.url);
    const route = request.method + ' ' + pathname;
    if (!['GET ' + path + '/browser', 'GET ' + path + '/flows', 'POST ' + path].includes(route)) {
      return whoami.fetch(request, env);
    }
    const browser = open_login_browser(getCookie(request, csrfName) ?? '', env.KRATOS_SECRET) ?? '';
    const initialize = pathname === path + '/browser';
    const posting = request.method === 'POST';
    const html = request.headers.get('accept')?.includes('text/html') ?? false;
    const id = searchParams.get(posting ? 'flow' : 'id');
    if (!initialize && !uuid.test(id ?? '')) return error(404, 'Not Found', 'Login flow not found');

    try {
      if (initialize || posting) {
        if (getCookie(request, sessionName) || request.headers.has('x-session-token') || request.headers.has('authorization')) {
          const lookup = new Request(env.KRATOS_PUBLIC_URL + '/sessions/whoami', { headers: request.headers, signal: request.signal });
          const current = await whoami.fetch(lookup, env);
          if (current.status === 200 || current.status === 403) {
            if (html || (initialize && !request.headers.get('accept')?.includes('application/json'))) {
              return redirect(new URL('/welcome', env.KRATOS_UI_URL).href, undefined, initialize);
            }
            return error(400, 'Bad Request', 'you are already logged in', { id: 'session_already_available' });
          }
        }
      }
      let body = '';
      if (posting) {
        const origin = request.headers.get('origin');
        if (origin && origin !== env.KRATOS_PUBLIC_URL && origin !== env.KRATOS_UI_URL) return csrfFailure();
        body = await request.text();
        if (body.length > 65_536) return error(413, 'Content Too Large', 'Login request is too large');
        if (request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
          body = JSON.stringify(Object.fromEntries(new URLSearchParams(body)));
        }
      }
      return await withDatabase(env, async client => {
        if (initialize) return init(env, client, browser, searchParams);
        const { rows: [row] } = await client.query(flowQuery, [id, env.KRATOS_NETWORK_ID]);
        const result = JSON.parse(login_decision(row?.payload ?? '', body, browser, env.KRATOS_SECRET, Date.now(), posting));
        if (result.status === 403) return csrfFailure();
        if (result.status === 410) return flowExpired(result, request, env, client, browser, html);
        if (result.status !== 200) return result.status === 404 ? error(404, 'Not Found', 'Login flow not found')
          : error(400, 'Bad Request', 'Invalid password submission');
        if (!posting) return Response.json(result.flow);
        return submit(request, env, client, result, id, html);
      });
    } catch {
      return error(503, 'Service Unavailable', 'Login unavailable');
    }
  },
};
