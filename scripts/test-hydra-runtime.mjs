import test from "node:test";
import assert from "node:assert/strict";
import { guardGoCallbacks, runHydra } from "../experiments/hydra-phase0/runtime.mjs";

test("late promise callbacks do not resume an exited Go instance", async () => {
  let calls = 0;
  const go = { exited: false, _makeFuncWrapper(id) { return function (value) { calls++; return [id, this.name, value]; }; } };
  guardGoCallbacks(go);
  const callback = go._makeFuncWrapper(7);
  assert.deepEqual(callback.call({ name: "socket" }, "ready"), [7, "socket", "ready"]);
  let resolve;
  const pending = new Promise(done => { resolve = done; }).then(callback);
  go.exited = true;
  resolve("closed");
  assert.equal(await pending, undefined);
  assert.equal(calls, 1);
});

test("runtime diagnostics distinguish completion and failure without logging host errors", async () => {
  const originalGo = globalThis.Go;
  const instantiate = WebAssembly.instantiate;
  const log = console.log;
  const events = [];
  let outcome;
  try {
    console.log = value => events.push(JSON.parse(value));
    WebAssembly.instantiate = async () => ({ exports: { mem: { buffer: new ArrayBuffer(65536) } } });
    globalThis.Go = class {
      constructor() { this._scheduledTimeouts = new Map(); this.importObject = {}; }
      _makeFuncWrapper() { return () => {}; }
      async run() {
        const host = globalThis.mapiHydraRequests.get(this.env.MAPI_HYDRA_REQUEST);
        if (outcome === "host_failure") host.failure = "sensitive-host-error";
        if (outcome === "go_exit") this.exit(2);
        if (outcome === "parse_response") host.response = "not-json-sensitive";
        if (outcome === "complete") host.response = '{"status":200}';
      }
    };
    for (outcome of ["host_failure", "go_exit", "missing_response", "parse_response", "complete"]) {
      const run = runHydra({ module: {}, input: { path: "/discovery", body: "" }, dsn: "postgres://example.invalid/db", issuer: "issuer", systemSecret: "secret", dial() {}, build: { wasmSha256: "a".repeat(64), compact: true } });
      if (outcome === "complete") assert.deepEqual(await run, { status: 200 });
      else await assert.rejects(run);
      const event = events.at(-1);
      assert.equal(event.phase, outcome);
      assert.equal(event.completed, outcome === "complete");
      assert.equal(event.responseStatus, outcome === "complete" ? 200 : null);
      assert.equal(event.wasmSha256, "a".repeat(64));
      assert.equal(event.compact, true);
      assert(!JSON.stringify(event).includes("sensitive"));
    }
  } finally {
    globalThis.Go = originalGo;
    WebAssembly.instantiate = instantiate;
    console.log = log;
  }
});
