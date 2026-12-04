import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createConnection } from "node:net";
import { Readable, Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { runHydra } from "./runtime.mjs";

const [build, secrets, port] = process.argv.slice(2);
assert(build && secrets && /^\d+$/.test(port || ""));
await import(pathToFileURL(join(resolve(build), "wasm_exec.js")));
const module = await WebAssembly.compile(await readFile(join(build, "hydra-phase0.wasm")));
const entries = (await readFile(join(secrets, "local-postgres.env"), "utf8")).trim().split("\n").map(line => line.split("="));
const credentials = Object.fromEntries(entries);
const systemSecret = (await readFile(join(secrets, "local-hydra-system-secret"), "utf8")).trim();
const clientSecret = (await readFile(join(secrets, "local-hydra-client-secret"), "utf8")).trim();
const dsn = new URL("postgres://127.0.0.1/mapi_spike?sslmode=disable");
dsn.port = port; dsn.username = credentials.POSTGRES_USER; dsn.password = credentials.POSTGRES_PASSWORD;
const issuer = "https://hydra-phase0.invalid/oauth/project-1";
const identity = { issuer, projectId: "project-1", userId: "user-1", sessionId: "session-1" };
let linkedGrant, live = true, admits = 0, releases = 0;
const fence = {
  async admit(value, grant) {
    assert.deepEqual(value, identity);
    if (!live || grant !== linkedGrant) return null;
    admits++;
    return `attempt-${admits}`;
  },
  async release(value) { assert.deepEqual(value, identity); releases++; return live; },
};
function dial(host, socketPort) {
  assert.equal(host, "127.0.0.1");
  const socket = createConnection({ host, port: socketPort });
  socket.on("error", () => {});
  return { opened: new Promise((done, fail) => { socket.once("connect", done); socket.once("error", fail); }),
    readable: Readable.toWeb(socket), writable: Writable.toWeb(socket), close: () => socket.destroy() };
}
const cookies = new Map();
function header(response, name) {
  return Object.entries(response.headers || {}).find(([key]) => key.toLowerCase() === name)?.[1] || [];
}
async function call(method, path, body = "", headers = {}, recoveryStaging = false) {
  const cookie = [...cookies].map(([key, value]) => `${key}=${value}`).join("; ");
  const response = await runHydra({ module, dsn: dsn.href, issuer, systemSecret, dial, fence, verifiedBindings: true, recoveryStaging,
    input: { method, path, body, headers: { ...headers, ...(cookie ? { Cookie: [cookie] } : {}) } } });
  for (const value of header(response, "set-cookie")) {
    const [pair] = value.split(";");
    const pos = pair.indexOf("=");
    cookies.set(pair.slice(0, pos), pair.slice(pos + 1));
  }
  return response;
}
const location = response => {
  assert(response.status >= 300 && response.status < 400, "expected Hydra redirect");
  return new URL(header(response, "location")[0], issuer);
};
const discovery = await call("GET", "/.well-known/openid-configuration");
assert.equal(discovery.status, 200, "path-based issuer discovery");
assert.equal(JSON.parse(discovery.body).token_endpoint, `${issuer}/oauth2/token`);
async function admin(path, body) {
  const response = await call(body ? "PUT" : "GET", "/admin/oauth2/auth/requests/" + path,
    body ? JSON.stringify(body) : "", { "Content-Type": ["application/json"] });
  assert.equal(response.status, 200, "Hydra challenge request");
  return JSON.parse(response.body);
}
const verifier = randomBytes(48).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const redirect = "https://rp.example/callback";
const query = new URLSearchParams({ client_id: "mapi-bound-rp", redirect_uri: redirect, response_type: "code",
  scope: "openid offline_access", state: randomBytes(24).toString("base64url"), nonce: randomBytes(24).toString("base64url"), code_challenge: challenge, code_challenge_method: "S256" });
let next = location(await call("GET", "/oauth2/auth?" + query));
const login = next.searchParams.get("login_challenge");
assert(login, `expected login challenge; authorization error=${next.searchParams.get("error") || "none"}, description=${next.searchParams.get("error_description") || "none"}`);
await admin("login?login_challenge=" + login);
next = new URL((await admin("login/accept?login_challenge=" + login, { subject: identity.userId, remember: false })).redirect_to);
next = location(await call("GET", next.pathname.slice(new URL(issuer).pathname.length) + next.search));
const consent = next.searchParams.get("consent_challenge");
assert(consent);
const details = await admin("consent?consent_challenge=" + consent);
assert.equal(details.subject, identity.userId);
next = new URL((await admin("consent/accept?consent_challenge=" + consent, { grant_scope: details.requested_scope, remember: false })).redirect_to);
next = location(await call("GET", next.pathname.slice(new URL(issuer).pathname.length) + next.search));
assert.equal(next.origin, "https://rp.example");
const code = next.searchParams.get("code");
assert(code);
await assert.rejects(call("POST", "/mapi/bind-code", JSON.stringify({ ...identity, userId: "other", code })));
const bound = await call("POST", "/mapi/bind-code", JSON.stringify({ ...identity, code }));
assert.equal(bound.status, 200);
linkedGrant = bound.body;
const listSession = (userId, cursor = "") => call("POST", "/mapi/admin-session-next", JSON.stringify({ projectId: identity.projectId, userId, cursor }));
const firstSession = await listSession(identity.userId);
assert.equal(firstSession.status, 200, "historical session lookup");
assert.equal(firstSession.body, identity.sessionId, "historical session identity");
assert.equal((await listSession(identity.userId, identity.sessionId)).body, "", "historical session cursor end");
assert.equal((await listSession("user_other")).body, "", "historical session subject isolation");
assert.equal((await call("POST", "/mapi/admin-session-next", JSON.stringify({ projectId: "proj_other", userId: identity.userId, cursor: "" }))).body, "", "historical session project isolation");
const listPage = (projectId, userId, cursor = "") => call("POST", "/mapi/admin-session-page", JSON.stringify({ projectId, userId, cursor }));
const firstPage = await listPage(identity.projectId, identity.userId);
assert.equal(firstPage.status, 200, "historical session page");
assert.deepEqual(JSON.parse(firstPage.body), [identity.sessionId], "historical page identity");
assert.deepEqual(JSON.parse((await listPage(identity.projectId, identity.userId, identity.sessionId)).body), [], "historical page cursor end");
assert.deepEqual(JSON.parse((await listPage("proj_other", identity.userId)).body), [], "historical page project isolation");
assert.deepEqual(JSON.parse((await listPage(identity.projectId, "user_other")).body), [], "historical page subject isolation");
const recoveryPage = (projectId, userCursor = "", sessionCursor = "") => call("POST", "/mapi/recovery-session-page", JSON.stringify({projectId,userCursor,sessionCursor}));
assert.deepEqual(JSON.parse((await recoveryPage(identity.projectId)).body), [{userId:identity.userId,sessionId:identity.sessionId}], "project recovery finds bound identity");
assert.deepEqual(JSON.parse((await recoveryPage(identity.projectId,identity.userId,identity.sessionId)).body), [], "recovery cursor ends");
assert.deepEqual(JSON.parse((await recoveryPage("proj_other")).body), [], "recovery project isolation");
assert.equal((await recoveryPage(identity.projectId,identity.userId,"")).status,400,"partial recovery cursor denied");
const authorization = "Basic " + Buffer.from(`mapi-bound-rp:${clientSecret}`).toString("base64");
async function token(fields, credential = authorization) {
  return call("POST", "/oauth2/token", new URLSearchParams(fields).toString(),
    { Authorization: [credential], "Content-Type": ["application/x-www-form-urlencoded"] });
}
const exchanged = await token({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirect });
assert.equal(exchanged.status, 200, "bound authorization code exchange");
const tokens = JSON.parse(exchanged.body);
assert(tokens.access_token && tokens.refresh_token && tokens.id_token);
assert.equal(admits, 1); assert.equal(releases, 1);
const refresh = await token({ grant_type: "refresh_token", refresh_token: tokens.refresh_token });
assert.equal(refresh.status, 200, "bound refresh");
const rotatedSecret=randomBytes(48).toString('base64url'), reconcileBody=JSON.stringify({clientId:'mapi-bound-rp',secret:rotatedSecret});
assert.equal((await call('POST','/mapi/recovery-client-secret',reconcileBody)).status,404,'secret recovery disabled by default');
const concurrent=await Promise.all([call('POST','/mapi/recovery-client-secret',reconcileBody,{},true),call('POST','/mapi/recovery-client-secret',reconcileBody,{},true)]);
assert(concurrent.every(result=>result.status===200));assert.deepEqual(concurrent.map(result=>result.body).sort(),['matched','updated']);assert(!JSON.stringify(concurrent).includes(rotatedSecret),'reconciliation leaked secret');
const retry=await call('POST','/mapi/recovery-client-secret',reconcileBody,{},true);assert.equal(retry.status,200);assert.equal(retry.body,'matched');
const latest=JSON.parse(refresh.body).refresh_token;
const oldSecretAttempt=await token({grant_type:'refresh_token',refresh_token:latest});assert([400,401].includes(oldSecretAttempt.status));assert.equal(JSON.parse(oldSecretAttempt.body).error,'invalid_client','old client secret still accepted');
const updatedAuthorization='Basic '+Buffer.from(`mapi-bound-rp:${rotatedSecret}`).toString('base64');
const newRefresh=await token({grant_type:'refresh_token',refresh_token:latest},updatedAuthorization);assert.equal(newRefresh.status,200,'reconciled client secret rejected');
live = false;
assert((await token({ grant_type: "refresh_token", refresh_token: JSON.parse(newRefresh.body).refresh_token },updatedAuthorization)).status >= 400, "revoked session rejected");
assert((await token({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirect })).status >= 400, "code replay rejected");
const createdSecret=randomBytes(48).toString('base64url');
const createBody=JSON.stringify({clientId:'journal-created',secret:createdSecret,redirectUris:['https://rp.example/new-callback']});
assert.equal((await call('POST','/mapi/staging-client-create',createBody)).status,404,'client creation disabled by default');
const created=await call('POST','/mapi/staging-client-create',createBody,{},true);assert.equal(created.status,200);assert.equal(created.body,'created');assert(!JSON.stringify(created).includes(createdSecret),'creation leaked secret');
await assert.rejects(call('POST','/mapi/staging-client-create',createBody,{},true),'duplicate creation must not be silently accepted');
const createdQuery=new URLSearchParams({client_id:'journal-created',redirect_uri:'https://rp.example/new-callback',response_type:'code',scope:'openid',state:'synthetic-state',code_challenge:challenge,code_challenge_method:'S256'});
assert(location(await call('GET','/oauth2/auth?'+createdQuery)).searchParams.get('login_challenge'),'created client not usable');
const restoredSecret=randomBytes(48).toString('base64url'),restoredBody=JSON.stringify({clientId:'journal-created',secret:restoredSecret,redirectUris:['https://rp.example/restored-callback']});
assert.equal((await call('POST','/mapi/recovery-client-active',restoredBody)).status,404,'client recovery disabled by default');
assert.equal((await call('POST','/mapi/recovery-client-active',restoredBody,{},true)).body,'reconciled');
assert.equal((await call('POST','/mapi/recovery-client-active',restoredBody,{},true)).body,'reconciled','recovery retry');
const restoredQuery=new URLSearchParams({client_id:'journal-created',redirect_uri:'https://rp.example/restored-callback',response_type:'code',scope:'openid',state:'synthetic-state',code_challenge:challenge,code_challenge_method:'S256'});
assert(location(await call('GET','/oauth2/auth?'+restoredQuery)).searchParams.get('login_challenge'),'restored metadata rejected');
const staleRedirect=await call('GET','/oauth2/auth?'+createdQuery);assert(!header(staleRedirect,'location').some(v=>v.includes('login_challenge=')),'stale redirect accepted');
const obsoleteAuth='Basic '+Buffer.from(`journal-created:${createdSecret}`).toString('base64');
const oldCredential=await token({grant_type:'refresh_token',refresh_token:'synthetic'},obsoleteAuth);assert.equal(JSON.parse(oldCredential.body).error,'invalid_client','stale client secret accepted');
const restoredAuth='Basic '+Buffer.from(`journal-created:${restoredSecret}`).toString('base64');
const newCredential=await token({grant_type:'refresh_token',refresh_token:'synthetic'},restoredAuth);assert.notEqual(JSON.parse(newCredential.body).error,'invalid_client','restored client secret rejected');
const deleteBody=JSON.stringify({clientId:'journal-created'});
assert.equal((await call('POST','/mapi/staging-client-revoke',deleteBody)).status,404,'client revocation disabled by default');
assert.equal((await call('POST','/mapi/staging-client-revoke',deleteBody,{},true)).body,'deleted');
await assert.rejects(call('POST','/mapi/staging-client-revoke',deleteBody,{},true),'ambiguous deletion must not be silently retried');
assert.equal((await call('POST','/mapi/recovery-client-active',restoredBody,{},true)).body,'reconciled','missing client was not restored');
assert.equal((await call('POST','/mapi/recovery-client-revoked',deleteBody)).status,404,'revoked recovery disabled by default');
assert.equal((await call('POST','/mapi/recovery-client-revoked',deleteBody,{},true)).body,'absent');
assert.equal((await call('POST','/mapi/recovery-client-revoked',deleteBody,{},true)).body,'absent','revoked recovery retry');
const deletedAttempt=await token({grant_type:'refresh_token',refresh_token:'synthetic'},'Basic '+Buffer.from(`journal-created:${createdSecret}`).toString('base64'));
assert([400,401].includes(deletedAttempt.status));assert.equal(JSON.parse(deletedAttempt.body).error,'invalid_client');
console.log("Verified identity binding, code exchange, replay rejection, refresh, and revoked-session denial against local Postgres.");
