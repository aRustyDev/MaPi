import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { runHeldAdmission } from './run-admission.mjs';
const sample = () => ({ bootId: randomUUID(), changes: 0, schemaDigest: 'a'.repeat(64), alarmScheduled: false });
function fixture(inject = false) {
  const registry = { bootId: randomUUID(), changes: 0, schemaDigest: 'b'.repeat(64) };
  const owners = [0, 1].map(() => ({ bootId: randomUUID(), changes: 0, schemaDigest: 'c'.repeat(64), handlerStarts: 0, auditEvents: 0 }));
  const authorities = [0, 1].map(() => ({ talos: { ...sample(), revokeCheckpoint: null }, keto: sample() }));
  const keys = new Map(), events = [];
  let activeHold, outage, injected = false, sequence = 0;
  const client = {
    evidence: async index => ({ registry: structuredClone(registry), owner: structuredClone(owners[index]) }),
    grant: async (index, _grant) => { authorities[index].keto.changes++; return 204; },
    key: async (op, input) => {
      if (op === 'issue') {
        const keyId = randomUUID(), secret = `synthetic${sequence++}`;
        keys.set(keyId, { ...input, keyId, secret, revoked: false });
        authorities[input.fixture].talos.changes++;
        return { status: 201, body: { keyId, secret } };
      }
      const key = keys.get(input.keyId);
      if (key && !key.revoked) { key.revoked = true; const a = authorities[input.fixture].talos; a.changes++; a.revokeCheckpoint = a.changes; }
      events.push('revoke-ack'); return { status: 204 };
    },
    machine: async (index, secret, headers) => {
      events.push('machine');
      if (!secret) return 401;
      if (headers?.cookie) return 400;
      const key = [...keys.values()].find(item => item.secret === secret);
      if (!key || key.fixture !== index || key.revoked) return 401;
      if (outage) { outage.hits++; return 503; }
      if (key.kind !== 'allowed') {
        if (inject && !injected) { authorities[index].keto.changes++; injected = true; }
        return 403;
      }
      if (activeHold && activeHold.fixture === index && activeHold.keyId === key.keyId && !activeHold.held) {
        activeHold.held = true; return new Promise(resolve => { activeHold.resolve = resolve; });
      }
      owners[index].handlerStarts++; return 200;
    },
    hold: async (op, input) => {
      if (op === 'arm') { activeHold = { ...input, receipt: randomUUID(), held: false }; return { status: 200, body: { state: 'armed', receipt: activeHold.receipt } }; }
      if (op === 'observe') return { status: 200, body: { state: activeHold.done ? 'done' : activeHold.held ? 'held' : 'armed' } };
      activeHold.done = true; activeHold.resolve(401); return { status: 200, body: { state: 'released' } };
    },
    outage: async (op, input) => {
      if (op === 'arm') { outage = { receipt: randomUUID(), hits: 0 }; return { status: 200, body: { receipt: outage.receipt } }; }
      if (op === 'observe') return { status: 200, body: { hits: outage.hits } };
      outage = undefined; return { status: 200, body: { state: 'cleared' } };
    },
  };
  return { client, events, observe: async index => { events.push('authority-observe'); return structuredClone(authorities[index]); } };
}

test('matrix observes both authorities and sends fresh request immediately after revoke', async () => {
  const f = fixture();
  const result = await runHeldAdmission(f.client, async () => {}, async () => {}, f.observe);
  assert.equal(result.authorityEvidence.projects, 2);
  assert.deepEqual(result.measuredStores, ['mapi-owners', 'mapi-registry', 'talos-projects', 'keto-graphs']);
  const first = f.events.indexOf('revoke-ack');
  assert.equal(f.events[first + 1], 'machine');
});

test('an authority write during a denied request fails the matrix', async () => {
  const f = fixture(true);
  await assert.rejects(runHeldAdmission(f.client, async () => {}, async () => {}, f.observe), /Unexpected handler starts or SQLite effects/);
});
