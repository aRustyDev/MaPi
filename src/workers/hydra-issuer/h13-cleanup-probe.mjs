// Local composition of the pinned private token method with the collision
// fence. The serving entrypoint is absent from main. Never deploy this fixture.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

async function pinned(file, digest) {
  const contents = await readFile(join(process.argv[2], "src/workers/hydra-issuer", file), "utf8");
  assert.equal(createHash("sha256").update(contents).digest("hex"), digest, "unreviewed " + file);
  return contents;
}
const source = await pinned("worker.js", "4d338a51849323e7236cbeb3fd40021de0c3e02387e8ad7350a02c9674da77d8");
const cleanup = await pinned("grant-cleanup.js", "36a9d3f13470ddd4f6617847bc7ca9c7e69d6c61eca06900c51efad417ff6a6f");
const token = source.match(/^  async token\(issuer, request\) \{[\s\S]*?^  \}$/m)[0];
const schedule = source.match(/^async function scheduleCleanup\(storage\) \{[\s\S]*?^\}$/m)[0];
const alarm = source.match(/^  async alarm\(\) \{[\s\S]*?^  \}$/m)[0];
const startup = source.match(/^      const barrier = initializeMintSettlementBarrier[\s\S]*?^      if \(batch\.processed .*?;$/m)[0];
const fixture = `
import { DurableObject } from "cloudflare:workers";
import { initializeFence, bindGrant, reserveAttemptInTransaction, commitAttempt, grantIdentity,
  releaseAttemptDecision, attemptStatus, claimRefreshReuse, confirmRefreshClosure, pendingCleanup } from "./issuer-fence.js";
import { captureMintRecoveryCutoff, reconcileMintRecoveryBatch } from "./mint-recovery-cutoff.js";
import { initializeMintSettlementBarrier, settleFencedMintRecoveryBatch } from "./mint-settlement-barrier.js";
import { drainGrantCleanup } from "./grant-cleanup.js";
import { orchestrateToken as orchestrate } from "./token-orchestration.js";
const encoder = new TextEncoder();
// A reused credential must stop before the mutation or release path.
const tokenResponseDigest = () => { throw Error("unexpected response digest"); };
const identity = { issuer:"https://issuer.example.test/oauth/project", projectId:"project", clientId:"client",
  subject:"user", sessionId:"session", routeGeneration:1 };
const tables = ["pkce","oidc","code","access","refresh"].map(name => "hydra_oauth2_" + name);
${schedule}
class Adapter extends DurableObject {
  ${alarm}
  ${token}
}
export class Probe extends Adapter {
  constructor(ctx, env) {
    super(ctx, env);
    // Keep the private adapter's recovery cutoff and pending-job wakeup.
    // The synthetic schema and preflight replace the actual Hydra guest.
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.transactionSync(() => initializeFence(ctx.storage));
      ${startup}
    });
  }
  initialize() {}
  verifyAuthority() { throw Error("unexpected Session check"); }
  invoke(_issuer, _, preflight) {
    if (!preflight) throw Error("unexpected mint");
    return {...identity, grantId:"g", ok:true, inactive:true, grantType:"refresh_token"};
  }
  async seed() {
    const s = this.ctx.storage;
    s.transactionSync(() => {
      for (const id of ["g","neighbor"]) if (!bindGrant(s,identity,id)) throw Error("binding");
      for (const table of tables) {
        s.sql.exec("CREATE TABLE " + table + " (request_id TEXT PRIMARY KEY)");
        s.sql.exec("INSERT INTO " + table + " VALUES ('g'), ('neighbor')");
      }
      s.sql.exec("CREATE TABLE probe(failures INTEGER, drains INTEGER)");
      s.sql.exec("INSERT INTO probe VALUES (0,0)");
      // One opaque fixture reference crosses alarm retries and eviction.
      s.sql.exec("CREATE TABLE sample (trace TEXT, step TEXT, elapsedMs REAL)");
      s.sql.exec("INSERT INTO sample VALUES (?, 'seed', 0)", crypto.randomUUID());
      s.sql.exec("CREATE TRIGGER fail_last BEFORE DELETE ON hydra_oauth2_refresh BEGIN SELECT RAISE(ABORT,'cleanup fault'); END");
      if (!reserveAttemptInTransaction(s,"g","a","refresh",1) || !commitAttempt(s,"a","g",1)) throw Error("mint");
    });
    const replies = await this.replay();
    const late = releaseAttemptDecision(s, "a", "g", 1, () => true);
    return {replies,late};
  }
  async replay() {
    const s = this.ctx.storage;
    const wake = async () => { await scheduleCleanup(s); return true; };
    // Supply the candidate hooks at the same private orchestration boundary.
    const options = {
      claimRefreshReuse: key => claimRefreshReuse(s, key, wake),
      confirmRefreshClosure: key => confirmRefreshClosure(s, key, wake),
    };
    this.hooks = options;
    return Promise.all(Array.from({length:7},async () => {
      const r = await super.token(identity.issuer,{method:"POST",path:"/oauth2/token",headers:{},body:"grant_type=refresh_token"});
      if (r.body !== JSON.stringify({error:"invalid_grant"})) throw Error("unexpected response");
      return r.status;
    }));
  }
  async alarm() {
    const sql = this.ctx.storage.sql;
    const start = performance.now();
    const record = step => sql.exec("INSERT INTO sample SELECT trace, ?, ? FROM sample WHERE step='seed'",
      step, performance.now() - start);
    try {
      await super.alarm();
      sql.exec("UPDATE probe SET drains=drains+1");
      record("drained");
    } catch (error) {
      if (!error.message.includes("cleanup fault")) throw error;
      sql.exec("UPDATE probe SET failures=failures+1");
      record("rollback");
      // Simulate losing the retry wakeup. Only the next cold constructor
      // should see the pending job and schedule the recovery alarm.
    }
  }
  samples() {
    return this.ctx.storage.sql.exec("SELECT trace,step,elapsedMs FROM sample ORDER BY rowid").toArray();
  }
  repair() { this.ctx.storage.sql.exec("DROP TRIGGER fail_last"); }
  snapshot() {
    const s = this.ctx.storage;
    return { ...s.sql.exec("SELECT * FROM probe").one(),
      state:attemptStatus(s,"a").state, open:!!grantIdentity(s,"g"), neighbor:!!grantIdentity(s,"neighbor"),
      jobs:s.sql.exec("SELECT done FROM mapi_grant_cleanup").toArray(),
      rows:tables.map(table=>s.sql.exec("SELECT request_id FROM "+table+" ORDER BY request_id").toArray().map(r=>r.request_id)) };
  }
}
export default {async fetch(req,env) {
  const stub = env.TEST.getByName("local");
  const op = new URL(req.url).pathname;
  if (op === "/seed") return Response.json(await stub.seed());
  if (op === "/samples") return Response.json(await stub.samples());
  if (op === "/repair") {await stub.repair(); return Response.json(true);}
  if (op === "/replay") return Response.json(await stub.replay());
  return Response.json(await stub.snapshot());
}};
`.replace("return orchestrateToken({ issuer, request }, {", "return orchestrate({ issuer, request }, { ...this.hooks,");
const modules = [{path:"fixture.mjs",contents:fixture},{path:"grant-cleanup.js",contents:cleanup}];
for (const path of ["issuer-fence.js","token-orchestration.js","mint-recovery-cutoff.js","mint-settlement-barrier.js"]) {
  modules.push({path,contents:await readFile(new URL(path,import.meta.url),"utf8")});
}
const dir = await mkdtemp(join(tmpdir(),"h13-alarm-"));
const start = () => new Miniflare(convertV4MiniflareOptions({
  host:"127.0.0.1", port:0, telemetry:{enabled:false},resourcePersistencePath:dir,
  workers:[{name:"h13-cleanup",compatibilityDate:"2026-11-18",modules:modules.map(m=>({...m,type:"ESModule"})),
    durableObjects:{TEST:{className:"Probe",useSQLite:true}}}],
}));
let runtime;
async function read(op) {
  const res = await runtime.dispatchFetch("http://localhost/"+op);
  assert.equal(res.status,200,await res.clone().text());
  return res.json();
}
async function until(key) {
  for (let i=0; i<200; i++) {
    const state = await read("snapshot");
    if (state[key] > 0) return state;
    await wait(25);
  }
  throw Error("missing alarm " + key);
}
const denied = Array(7).fill(400);
const expected = {state:"denied",open:false,neighbor:true};
try {
  runtime = start();
  assert.deepEqual(await read("seed"),{replies:denied,late:"closed"});
  const failed = await until("failures");
  assert.ok(failed.failures >= 1);
  assert.deepEqual(failed,{...expected,failures:failed.failures,drains:0,jobs:[{done:0}],rows:Array(5).fill(["g","neighbor"])});
  assert.equal(await read("repair"),true);
  assert.deepEqual(await read("snapshot"),failed);
  await runtime.dispose();
  runtime = start();
  // Snapshot polling activates the object, but never writes or issues a token.
  const done = await until("drains");
  assert.deepEqual(done,{...expected,failures:failed.failures,drains:done.drains,jobs:[{done:1}],rows:Array(5).fill(["neighbor"])});
  assert.deepEqual(await read("replay"),denied);
  assert.deepEqual(await read("snapshot"),done);
  const samples = await read("samples");
  assert.deepEqual(samples.map(row=>row.step),
    ["seed", ...Array(done.failures).fill("rollback"), ...Array(done.drains).fill("drained")]);
  assert.equal(new Set(samples.map(row=>row.trace)).size, 1);
  for (const [i, {trace,step,elapsedMs}] of samples.entries()) {
    assert.match(trace, /^[0-9a-f-]{36}$/);
    assert.ok(Number.isFinite(elapsedMs) && elapsedMs >= 0);
    console.log(JSON.stringify({event:"hydra.local.cleanup",trace,sequence:i+1,step,elapsedMs}));
  }
  console.log(JSON.stringify({scope:"local-private-method",failures:failed.failures,drains:done.drains,
    denied:14,coldWakeup:true,lateRelease:false,neighborTables:5,hostedQualified:false}));
} finally {
  await runtime?.dispose();
  await rm(dir,{recursive:true,force:true});
}
