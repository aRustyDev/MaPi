import { Client } from 'pg';
import compiled from './whoami.wasm';
import { decode_cookie, encode_cookie, evaluate_session, initSync, sign_cookie, verify_cookie } from './whoami-bindgen.mjs';
import sessionQuery from './session.sql';

const { memory } = initSync({ module: compiled });
const cookieName = 'ory_kratos_session';
let calibrationWasm;
let calibrationBuffer;

function memoryProbe(action) {
  if (action === 'wasm') calibrationWasm = new WebAssembly.Memory({ initial: 256 });
  if (action === 'buffer') calibrationBuffer = new ArrayBuffer(4 * 1024 * 1024);
  if (action === 'release') calibrationBuffer = calibrationWasm = undefined;
  return Response.json({
    trackedInstances: 1 + Number(Boolean(calibrationWasm)),
    trackedLinearBytes: memory.buffer.byteLength + (calibrationWasm?.buffer.byteLength ?? 0),
    calibrationBufferBytes: calibrationBuffer?.byteLength ?? 0,
  });
}

function unauthorized() {
  return Response.json({
    error: { code: 401, status: 'Unauthorized', reason: 'No valid session credentials found in the request.',
      message: 'The request could not be authorized' },
  }, { status: 401 });
}

function requireHigherAssurance(base) {
  const redirect = new URL('/self-service/login/browser?aal=aal2', base).href;
  return Response.json({
    error: {
      id: 'session_aal2_required', code: 403, status: 'Forbidden',
      message: 'Session does not fulfill the requested Authenticator Assurance Level',
      reason: 'An active session was found but it does not fulfill the requested Authenticator Assurance Level. Please verify yourself with a second factor to resolve this issue.',
      details: { redirect_browser_to: redirect },
    },
    redirect_browser_to: redirect,
  }, { status: 403 });
}

async function cipher(operation, secret, counter, value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  const key = await crypto.subtle.importKey('raw', digest, 'AES-CTR', false, [operation]);
  return new Uint8Array(await crypto.subtle[operation]({ name: 'AES-CTR', counter, length: 128 }, key, value));
}

async function resolveCookie(header, secret) {
  const value = header?.split(';').map(pair => pair.trim())
    .find(pair => pair.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  if (value === undefined) return { present: false };
  const encrypted = verify_cookie(value, secret, Date.now());
  if (!encrypted) return { present: true };
  const plain = await cipher('decrypt', secret, encrypted.subarray(0, 16), encrypted.subarray(16));
  const decoded = decode_cookie(plain);
  return { present: true, ...(decoded ? JSON.parse(decoded) : {}) };
}

export async function renewedCookie(secret, token, expiry) {
  const counter = crypto.getRandomValues(new Uint8Array(16));
  const input = encode_cookie(token, expiry, crypto.randomUUID().slice(0, 8));
  const encrypted = await cipher('encrypt', secret, counter, input);
  const message = new Uint8Array(16 + encrypted.length);
  message.set(counter);
  message.set(encrypted, 16);
  const now = Date.now();
  const maxAge = Math.floor((Date.parse(expiry) - now) / 1000);
  return `${cookieName}=${sign_cookie(message, secret, now)}; Path=/; Expires=${new Date(now + maxAge * 1000).toUTCString()}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;
}

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    if (env.KRATOS_FIXTURE !== 'true') return new Response(null, { status: 404 });
    if (pathname === '/__local_benchmark_memory' && request.method === 'POST'
      && env.KRATOS_BENCHMARK_MEMORY === 'true') return memoryProbe(await request.text());
    if (pathname !== '/sessions/whoami' || !['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 404 });
    }
    if (searchParams.get('tokenize_as')) return new Response(null, { status: 501 });

    try {
      const cookie = await resolveCookie(request.headers.get('cookie'), env.KRATOS_SECRET);
      const auth = /^bearer ([^ ]+)$/i.exec(request.headers.get('authorization') ?? '');
      const token = request.headers.get('x-session-token') || cookie.token || auth?.[1];
      if (!token) return unauthorized();
      const client = new Client({
        connectionString: env.KRATOS_POSTGRES.connectionString, connectionTimeoutMillis: 2500, query_timeout: 2500,
      });
      let row;
      try {
        await client.connect();
        ({ rows: [row] } = await client.query(sessionQuery, [
          token, env.KRATOS_NETWORK_ID, new URL('/schemas/ZGVmYXVsdA', env.KRATOS_PUBLIC_URL).href,
        ]));
      } finally {
        await client.end();
      }
      if (!row) return unauthorized();
      const result = JSON.parse(evaluate_session(row.payload, cookie.expiry ?? '', Date.now()));
      if (result.status === 403) return requireHigherAssurance(env.KRATOS_PUBLIC_URL);
      if (result.status !== 200) return unauthorized();
      if (cookie.present && !cookie.token) return unauthorized();
      const headers = { 'x-kratos-authenticated-identity-id': result.session.identity.id };
      if (result.refresh) headers['set-cookie'] = await renewedCookie(env.KRATOS_SECRET, token, result.session.expires_at);
      return Response.json(result.session, { headers });
    } catch {
      return unauthorized();
    }
  },
};
