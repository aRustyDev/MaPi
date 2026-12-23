import assert from "node:assert/strict";
import test from "node:test";
import { instrument, unattended, verifySettlement } from "./h13-automatic-recovery.mjs";

test("automatic wiring rejects missing, ambiguous and non-empty fixture overrides", () => {
  const empty = "  async alarm() {}";
  assert.equal(instrument(empty, true), "");
  for (const source of ["", empty + "\n" + empty, "  async alarm() { drain(); }"]) {
    assert.throws(() => instrument(source, true), /drift/);
  }
  const source = "  async alarm() {\n    await commit();\n  }";
  assert.throws(() => instrument(source + "\n" + source, false), /drift/);
  assert.match(instrument(source, false), /await commit\(\)/);
});

function sample() {
  const queued = { pending: 1, done: 0, closed: 1, rows: [1, 0, 0, 1, 1], others: [1, 0, 0, 1, 1] };
  const settled = { ...queued, pending: 0, done: 1, rows: [0, 0, 0, 0, 0] };
  const first = { trace: "opaque", scenario: "rollback", sequence: 1, retry: 0, isRetry: false, due: 2, started: 1, at: 3, finished: 4,
    outcome: "rollback", before: queued, after: structuredClone(queued) };
  const second = { ...first, sequence: 2, outcome: "settled", at: 2100, finished: 2101, after: settled };
  return { ...settled, events: [first, second] };
}

test("a terminal count cannot mask partial rollback, crossed traces, early alarms or neighbor loss", () => {
  verifySettlement(sample(), 1);
  for (const corrupt of [
    s => s.events[0].after.rows.pop(),
    s => s.events[1].trace = "different",
    s => s.events[0].at = 1,
    s => s.events[0].after.others[3] = 0,
    s => s.events.shift(),
    s => s.rows = [0, 0, 0, 0, 1],
  ]) {
    const s = sample();
    corrupt(s);
    assert.throws(() => verifySettlement(s, 1));
  }
});

test("a single oversized commit cannot qualify a bounded drain", () => {
  const s = sample();
  const last = s.events[1];
  s.events = [{ ...last, sequence: 1, before: { ...last.before, pending: 33, closed: 33 }, after: { ...last.after, done: 33, closed: 33 } }];
  s.done = 33;
  assert.throws(() => verifySettlement(s, 33));
});

test("a read, a replacement schedule or a partial drain cannot prove unattended restart", () => {
  const events = [
    { after: { pending: 96 }, finished: 10 },
    { retry: 0, due: 50, at: 51, after: { pending: 64 }, finished: 52 },
    { after: { pending: 0 }, finished: 70 },
  ];
  assert.equal(unattended(events, 50, 20, 80), true);
  assert.equal(unattended(events, 49, 20, 80), false);
  assert.equal(unattended(events, 50, 20, 51), false);
  assert.equal(unattended(events, 50, 20, 60), false);
  assert.equal(unattended(events, 50, 51, 80), false);
});

import {verifyRediscovery} from "./h13-automatic-recovery.mjs";
test("rediscovery requires an independent wake and one settlement before observation", () => {
  const data = sample();
  data.alarm = null;
  data.events = [{ ...data.events[1], at: 5, finished: 6, sequence: 1, scenario: "missing-wakeup" }];
  const watch = {next:null, event:{due:3, at:4, finished:5, backlog:1}};
  verifyRediscovery(data, watch, 3, 1, 7);
  for (const change of [
    (s,w) => w.event = null, (s,w) => w.event.due++, (s,w) => w.next = 9,
    (s,w) => w.event.at = 2, (s,w) => w.event.finished = 7, s => s.alarm = 9,
    s => s.events[0].at = 3, s => s.events[0].finished = 7,
    s => s.events[0].scenario = "ordinary", s => s.events.push(s.events[0]),
  ]) {
    const [s,w] = structuredClone([data,watch]);
    change(s,w);
    assert.throws(() => verifyRediscovery(s,w,3,1,7));
  }
});
