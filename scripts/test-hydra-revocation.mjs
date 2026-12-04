import test from "node:test";
import assert from "node:assert/strict";
import { revokeHydraSession } from "../worker/hydra-revocation.js";

const route = { projectId: "proj_one", origin: "https://issuer.example", objectName: "owner", generation: 1 };
const issuer = `${route.origin}/oauth/${route.projectId}`;
const identity = { projectId: route.projectId, issuer, userId: "user_one", sessionId: "sess_one" };
function fixture() {
  const calls = [];
  const owner = { async session(cookie, op, csrf, actualRoute) {
    calls.push([op, cookie, csrf, actualRoute]);
    if (op === "read") return { status: 200, data: { project_id: route.projectId, user_id: identity.userId, session_id: identity.sessionId } };
    if (op === "csrf") return { status: 200, data: { csrf_token: "valid-csrf" } };
    return { status: 204, headers: { "Set-Cookie": ["removed"] } };
  } };
  const env = { HYDRA_ISSUER: issuer, HYDRA_ISSUER_WORKER: { async closeSession(value) { calls.push(["close", value]); return 2; } } };
  return { owner, env, calls };
}

test("verified self revocation closes fence before deleting session", async () => {
  const f = fixture();
  assert.equal((await revokeHydraSession(f.env, f.owner, route, "private-cookie", "valid-csrf")).status, 204);
  assert.deepEqual(f.calls.map(call => call[0]), ["read", "csrf", "close", "logout"]);
  assert.deepEqual(f.calls[2], ["close", identity]);
});

test("incorrect CSRF and wrong project cannot close the fence", async () => {
  const f = fixture();
  assert.equal((await revokeHydraSession(f.env, f.owner, route, "private-cookie", "invalid")).status, 403);
  assert.equal(f.calls.some(call => call[0] === "close"), false);
  const g = fixture();
  const read = g.owner.session;
  g.owner.session = async (...args) => args[1] === "read" ? { status: 200, data: { project_id: "proj_other", user_id: identity.userId, session_id: identity.sessionId } } : read(...args);
  assert.equal((await revokeHydraSession(g.env, g.owner, route, "private-cookie", "valid-csrf")).status, 403);
  assert.equal(g.calls.some(call => call[0] === "close"), false);
});

test("unavailable or malformed fence result leaves the session untouched", async () => {
  for (const closeSession of [async () => { throw new Error("unavailable"); }, async () => false]) {
    const f = fixture(); f.env.HYDRA_ISSUER_WORKER.closeSession = closeSession;
    assert.equal((await revokeHydraSession(f.env, f.owner, route, "private-cookie", "valid-csrf")).status, 503);
    assert.equal(f.calls.some(call => call[0] === "logout"), false);
  }
});
