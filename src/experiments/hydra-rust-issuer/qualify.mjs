import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, createPublicKey, generateKeyPairSync, randomBytes, verify } from "node:crypto";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";

const here = fileURLToPath(new URL(".", import.meta.url));
const repo = resolve(here, "../../..");
const dependencies = resolve(process.env.MAPI_HYDRA_NODE_MODULES ?? join(repo, "node_modules"));
const require = createRequire(join(dependencies, "qualification.cjs"));
const { Miniflare, convertV4MiniflareOptions } = require("miniflare");
const lock = JSON.parse(await readFile(join(repo, "package-lock.json"), "utf8"));
function pinned(name) {
  const version = JSON.parse(require("node:fs").readFileSync(join(dependencies, name, "package.json"))).version;
  assert.equal(version, lock.packages["node_modules/" + name].version);
  return version;
}
const miniflare = pinned("miniflare");
const workerd = pinned("workerd");
const scratch = await mkdtemp(join(tmpdir(), "mapi-hydra-rust-issuer-"));
const issuerA = "https://issuer-a.example/oauth/project-a";
const issuerB = "https://issuer-b.example/oauth/project-b";
const redirect = "https://rp.example/callback";
const userAgent = "hydra-rust-qualification";
const keys = Object.fromEntries([issuerA, issuerB].map((issuer, index) => [issuer,
  Object.fromEntries(["access", "id"].map(purpose => {
    const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
    return [purpose, { kid: "fixture-" + index + "-" + purpose, sign: pair.privateKey.export({ format: "jwk" }),
      verify: pair.publicKey.export({ format: "jwk" }) }];
  }))]));
const labels = [];
let runtime;

function run(program, args, options) {
  return execFileSync(program, args, { encoding: "utf8", ...options }).trim();
}

async function call(issuer, path, options = {}) {
  return runtime.dispatchFetch(issuer + path, { ...options, headers: { "user-agent": userAgent, ...options.headers }, signal: AbortSignal.timeout(15000) });
}

async function fixture(issuer, op, fields = {}) {
  const response = await call(issuer, "/fixtures", { method: "POST", body: JSON.stringify({ op, ...fields }) });
  assert.equal(response.status, 200, "synthetic fixture " + op);
  return response.json();
}

async function seed(issuer = issuerA, fields = {}) {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { issuer, verifier, nonce: "fixture-nonce", client: "client-a", ...fields,
    ...await fixture(issuer, "seed", { redirect, challenge, nonce: "fixture-nonce", ...fields }) };
}

function token(grant, refresh, { change = {}, secret, path = "/oauth2/token" } = {}) {
  const form = refresh
    ? { grant_type: "refresh_token", refresh_token: refresh }
    : { grant_type: "authorization_code", code: grant.code, code_verifier: grant.verifier, redirect_uri: redirect };
  secret ??= "secret-for-synthetic-" + grant.client;
  const authorization = "Basic " + Buffer.from(grant.client + ":" + secret).toString("base64");
  return call(grant.issuer, path, { method: "POST", headers: { authorization, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...form, ...change }) });
}

function userinfo(issuer, accessToken, path = "/userinfo") {
  return call(issuer, path, { headers: { authorization: "Bearer " + accessToken } });
}

function signedClaims(compact, expected) {
  const components = compact.split(".");
  assert.equal(components.length, 3);
  const [header, payload, signature] = components;
  const decodedHeader = JSON.parse(Buffer.from(header, "base64url"));
  assert.deepEqual(decodedHeader, { alg: "RS256", kid: expected.key.kid, typ: expected.type });
  const publicKey = createPublicKey({ key: expected.key.verify, format: "jwk" });
  assert.equal(publicKey.asymmetricKeyDetails.modulusLength, 2048);
  assert.equal(verify("RSA-SHA256", Buffer.from(header + "." + payload), publicKey, Buffer.from(signature, "base64url")), true);
  const claims = JSON.parse(Buffer.from(payload, "base64url"));
  assert.deepEqual(Object.keys(claims).sort(), [...expected.fields].sort());
  assert.deepEqual([claims.iss, claims.sub, claims.aud], [expected.issuer, "synthetic-subject", [expected.audience]]);
  assert.ok(Number.isInteger(claims.iat) && Number.isInteger(claims.exp) && claims.exp > claims.iat && claims.exp - claims.iat <= 300);
  assert.ok(claims.jti);
  return claims;
}

function noStore(response) {
  assert.equal(response.headers.get("cache-control"), "no-store");
}

async function verifyToken(response, grant, { refreshed = false } = {}) {
  noStore(response);
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.status, 200);
  const issued = await response.json();
  const scopes = grant.scopes ?? "offline_access openid";
  const hasRefresh = scopes.split(" ").includes("offline_access");
  assert.deepEqual(Object.keys(issued).sort(),
    ["access_token", "expires_in", "id_token", "scope", "token_type", ...(hasRefresh ? ["refresh_token"] : [])].sort());
  assert.equal(issued.token_type, "Bearer");
  assert.equal(issued.scope, scopes);
  assert.equal(issued.expires_in, 300);
  const access = signedClaims(issued.access_token, {
    issuer: grant.issuer, key: keys[grant.issuer].access, type: "at+jwt", audience: grant.issuer + "/userinfo",
    fields: ["iss", "sub", "aud", "client_id", "scope", "iat", "exp", "jti"],
  });
  const id = signedClaims(issued.id_token, {
    issuer: grant.issuer, key: keys[grant.issuer].id, type: "JWT", audience: grant.client,
    fields: ["iss", "sub", "aud", "auth_time", "at_hash", "iat", "exp", "jti", ...(refreshed ? [] : ["nonce"])],
  });
  assert.notEqual(access.jti, id.jti);
  assert.equal(access.client_id, grant.client);
  assert.equal(access.scope, scopes);
  assert.equal(id.auth_time, grant.authTime);
  assert.equal(id.nonce, refreshed ? undefined : grant.nonce);
  assert.equal(id.at_hash, createHash("sha256").update(issued.access_token, "ascii").digest().subarray(0, 16).toString("base64url"));
  if (hasRefresh) assert.match(issued.refresh_token, /^[0-9a-f-]{36}$/);
  return issued;
}

async function tokenError(response, status, error) {
  noStore(response);
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.status, status);
  if (status === 401) assert.equal(response.headers.get("www-authenticate"), 'Basic realm="hydra"');
  else assert.equal(response.headers.has("www-authenticate"), false);
  assert.deepEqual(await response.json(), { error });
}

async function userinfoAllowed(response) {
  noStore(response);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sub: "synthetic-subject" });
}

async function userinfoDenied(response, status = 401, challenge = 'Bearer error="invalid_token"') {
  noStore(response);
  assert.equal(response.status, status);
  assert.equal(response.headers.get("www-authenticate"), challenge);
  assert.equal(await response.text(), "");
}

async function state(grant) {
  return fixture(grant.issuer, "state", { id: grant.id });
}

async function waitBarrier(grant) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const observation = await state(grant);
    if (observation.waiting) return observation;
    await setTimeout(15);
  }
  assert.fail("barrier missing");
}

async function reEnroll(issuer) {
  await fixture(issuer, "clear");
  await fixture(issuer, "enroll");
}

async function race(operation, clearFirst) {
  const grant = await seed();
  const first = operation === "code" ? null : await verifyToken(await token(grant), grant);
  const before = await state(grant);
  const isUserinfo = operation === "userinfo";
  const lastPhase = isUserinfo ? "U05" : "T08";
  const preDecision = isUserinfo ? "before-userinfo-decision" : "before-token-decision";
  const barrier = clearFirst ? preDecision : lastPhase + "=allowed";
  await fixture(issuerA, "pause", { event: barrier });
  const pending = isUserinfo ? userinfo(issuerA, first.access_token) : token(grant, first?.refresh_token);
  // Always settle this promise before disposing the owned workerd isolate.
  try {
    const paused = await waitBarrier(grant);
    assert.ok(paused.events.includes(isUserinfo ? "U04=active" : "T07=active"));
    assert.equal(paused.events.includes(lastPhase + "=allowed"), !clearFirst);
    if (!isUserinfo) {
      assert.ok(paused.events.includes("T04=active") && paused.events.includes("T05=committed"));
      assert.equal(paused.spent, before.spent + 1);
      assert.equal(paused.attempts.filter(row => row.state === (clearFirst ? "committed" : "released")).length,
        clearFirst ? 1 : before.attempts.length + 1);
    }
    await reEnroll(issuerA);
  } finally {
    await fixture(issuerA, "resume");
  }
  const delivered = await pending;
  const after = await state(grant);
  if (isUserinfo) {
    if (clearFirst) await userinfoDenied(delivered);
    else await userinfoAllowed(delivered);
    assert.deepEqual(after.attempts, before.attempts);
    assert.equal(after.spent, before.spent);
    await userinfoDenied(await userinfo(issuerA, first.access_token));
  } else {
    if (clearFirst) await tokenError(delivered, 400, "invalid_grant");
    else {
      const result = await verifyToken(delivered, grant, { refreshed: operation === "refresh" });
      await userinfoDenied(await userinfo(issuerA, result.access_token));
    }
    assert.equal(after.attempts.filter(row => row.state === (clearFirst ? "denied" : "released")).length,
      clearFirst ? 1 : before.attempts.length + 1);
  }
  assert.ok(after.events.includes(lastPhase + (clearFirst ? "=denied" : "=allowed")));
  labels.push("fixture ENROLL-04 " + operation + (clearFirst ? " clear-first" : " decision-first"));
}

try {
  const rustc = process.env.RUSTC ?? run("rustup", ["which", "rustc"]);
  const toolchain = run(rustc, ["--version"]);
  assert.equal(run("wasm-bindgen", ["--version"]), "wasm-bindgen 0.2.129");
  run("cargo", ["build", "--offline", "--locked", "--release", "--target", "wasm32-unknown-unknown",
    "--manifest-path", join(here, "Cargo.toml"), "--target-dir", scratch], { env: { ...process.env, RUSTC: rustc } });
  run("wasm-bindgen", ["--target", "web", "--out-dir", scratch, "--out-name", "issuer-bindgen",
    join(scratch, "wasm32-unknown-unknown/release/hydra_rust_issuer.wasm")]);
  const wasm = await readFile(join(scratch, "issuer-bindgen_bg.wasm"));
  const worker = await readFile(join(here, "worker.mjs"));
  const glue = await readFile(join(scratch, "issuer-bindgen.js"));
  function start() {
    runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, telemetry: { enabled: false },
      resourcePersistencePath: join(scratch, "persist"), workers: [{
        name: "hydra-rust-issuer-fixture", compatibilityDate: "2026-11-18",
        modules: [
          { path: "worker.mjs", type: "ESModule", contents: worker.toString() },
          { path: "issuer-bindgen.mjs", type: "ESModule", contents: glue.toString() },
          { path: "issuer.wasm", type: "CompiledWasm", contents: wasm },
        ],
        bindings: { FIXTURE_KEYS: JSON.stringify(keys) },
        durableObjects: {
          ISSUER: { className: "IssuerFixture", useSQLite: true },
          SESSION: { className: "SessionFixture", useSQLite: true },
        },
      }] }));
  }
  start();

  const original = await seed();
  const checked = await verifyToken(await token(original), original);
  await userinfoAllowed(await userinfo(issuerA, checked.access_token));
  const rotated = await verifyToken(await token(original, checked.refresh_token), original, { refreshed: true });
  assert.notEqual(rotated.refresh_token, checked.refresh_token);
  assert.notEqual(rotated.access_token, checked.access_token);
  assert.notEqual(rotated.id_token, checked.id_token);
  await tokenError(await token(original), 400, "invalid_grant");
  await tokenError(await token(original, checked.refresh_token), 400, "invalid_grant");
  await userinfoDenied(await userinfo(issuerA, rotated.access_token));
  labels.push("signed code, refresh, purposes, nonce, at_hash, code replay, refresh replay and scoped closure");

  const sameIssuer = await seed(issuerA, { client: "client-b", scopes: "openid" });
  const otherIssuer = await seed(issuerB);
  const neighbor = await verifyToken(await token(sameIssuer, null, { path: "/token" }), sameIssuer);
  const foreign = await verifyToken(await token(otherIssuer), otherIssuer);
  await userinfoDenied(await userinfo(issuerA, foreign.access_token));
  await userinfoDenied(await userinfo(issuerA, neighbor.id_token));
  await userinfoDenied(await userinfo(issuerA, neighbor.access_token, "/userinfo?access_token=fixture"),
    400, 'Bearer error="invalid_request"');
  labels.push("second issuer, same-issuer neighbor, ID-purpose bearer and query credential denied where applicable");

  const rolledBack = await seed();
  await fixture(issuerA, "commit-fault", { enabled: true });
  await tokenError(await token(rolledBack), 503, "temporarily_unavailable");
  await fixture(issuerA, "commit-fault", { enabled: false });
  const rolledBackState = await state(rolledBack);
  assert.equal(rolledBackState.spent, 0);
  assert.equal(rolledBackState.credentials, 1);
  assert.deepEqual(rolledBackState.attempts, []);
  await verifyToken(await token(rolledBack), rolledBack);
  labels.push("transaction rollback preserved original code and discarded partial issuance");

  const expiry = await seed(issuerA, { expired: true });
  await tokenError(await token(expiry), 400, "invalid_grant");
  const invalid = await seed();
  await tokenError(await token(invalid, null, { change: { code_verifier: "x".repeat(43) } }), 400, "invalid_grant");
  await tokenError(await token(invalid, null, { secret: "wrong" }), 401, "invalid_client");
  await tokenError(await token(invalid, null, { change: { audience: "" } }), 400, "invalid_request");
  assert.deepEqual((await state(invalid)).attempts, []);
  await verifyToken(await token(invalid), invalid);
  labels.push("expired credential, PKCE, client authentication, explicit audience and matching healthy control");

  for (const operation of ["code", "refresh", "userinfo"]) {
    for (const clearFirst of [true, false]) await race(operation, clearFirst);
  }
  await userinfoAllowed(await userinfo(issuerA, neighbor.access_token));
  await userinfoAllowed(await userinfo(issuerB, foreign.access_token));
  const stale = await seed();
  const staleTokens = await verifyToken(await token(stale), stale);
  await reEnroll(issuerA);
  await runtime.dispose();
  start();
  await userinfoDenied(await userinfo(issuerA, staleTokens.access_token));
  await userinfoAllowed(await userinfo(issuerA, neighbor.access_token));
  await userinfoAllowed(await userinfo(issuerB, foreign.access_token));
  labels.push("stale enrollment and both unaffected neighboring scopes after workerd restart");

  const firstSession = await seed();
  await fixture(issuerA, "session", { id: firstSession.id, status: "unavailable" });
  await tokenError(await token(firstSession), 503, "temporarily_unavailable");
  assert.deepEqual((await state(firstSession)).attempts, []);
  await fixture(issuerA, "session", { id: firstSession.id, status: "active" });
  await verifyToken(await token(firstSession), firstSession);

  const finalSession = await seed();
  await fixture(issuerA, "pause", { event: "T05=committed" });
  const finalSessionPending = token(finalSession);
  try {
    await waitBarrier(finalSession);
    await fixture(issuerA, "session", { id: finalSession.id, status: "inactive" });
  } finally {
    await fixture(issuerA, "resume");
  }
  await tokenError(await finalSessionPending, 400, "invalid_grant");
  const finalSessionState = await state(finalSession);
  assert.ok(finalSessionState.events.includes("T04=active") && finalSessionState.events.includes("T07=inactive"));
  assert.deepEqual(finalSessionState.attempts, [{ state: "denied", kind: "authorization_code" }]);
  labels.push("B05 unavailable before commit and inactive after commit fail closed");

  const outage = await seed();
  await fixture(issuerA, "pause", { event: "before-token-decision" });
  const pending = token(outage);
  try {
    await waitBarrier(outage);
    await fixture(issuerA, "outage", { enabled: true });
  } finally {
    await fixture(issuerA, "resume");
  }
  await tokenError(await pending, 503, "temporarily_unavailable");
  assert.deepEqual((await state(outage)).attempts, [{ state: "denied", kind: "authorization_code" }]);
  await userinfoDenied(await userinfo(issuerA, neighbor.access_token), 503, null);
  await fixture(issuerA, "outage", { enabled: false });
  await userinfoAllowed(await userinfo(issuerA, neighbor.access_token));
  labels.push("postcommit owner outage withheld all credentials and healthy scope recovered");

  const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
  console.log(JSON.stringify({ classification: "local correctness, no performance or original H16 verdict",
    base: run("git", ["-C", repo, "rev-parse", "HEAD"]), compatibilityDate: "2026-11-18", toolchain,
    cargo: run("cargo", ["--version"]), node: process.version, miniflare, workerd, labels,
    modules: { wasm: { bytes: wasm.length, sha256: sha256(wasm) }, host: { bytes: worker.length, sha256: sha256(worker) },
      glue: { bytes: glue.length, sha256: sha256(glue) } },
  }));
} finally {
  await runtime?.dispose();
  await rm(scratch, { recursive: true, force: true });
  await assert.rejects(access(scratch), { code: "ENOENT" });
  console.log("Owned workerd stopped and disposable local state removed.");
}
