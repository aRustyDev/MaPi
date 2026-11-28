import test from "node:test";
import assert from "node:assert/strict";
import { guardGoCallbacks } from "../experiments/hydra-phase0/runtime.mjs";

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
