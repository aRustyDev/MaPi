import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAnalyticsQueries, summarizeStartupMinutes, collectAnalyticsGroups } from './talos-hosted-analytics.mjs';

const roles = ['app','hold','talos','talosControl','keto','tenant','outage'];
const names = ['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
const version = '00000000-0000-4000-8000-000000000000';
const deployment = { accountId: 'a'.repeat(32), projects: ['proj_a','proj_b'], workers: roles.map((role, i) => ({ role, name: names[i], deploymentId: version, versionId: version, etag: 'b'.repeat(64), traffic: 100 })), namespaces: { appOwner:'1'.repeat(32), appRegistry:'2'.repeat(32), githubPing:'6'.repeat(32), hold:'3'.repeat(32), keto:'4'.repeat(32), talos:'5'.repeat(32), outage:'7'.repeat(32) }, bindingsSha256:'c'.repeat(64), scopeSha256:'d'.repeat(64) };
const start = '2026-12-04T17:00:30.000Z', end = '2026-12-04T17:02:15.000Z';
const row = (minute, startup = 0, id = version) => ({ dimensions: { scriptVersion: id, datetimeMinute: minute }, sum: { requests: 10, startupCpuTimeUs: startup }, max: { startupCpuTimeUs: startup } });

test('optional startup query is independently version- and window-scoped for all roles', () => {
  const result = buildAnalyticsQueries(deployment, start, end);
  for (const worker of deployment.workers) {
    assert.ok(result.startupMinutes.includes(`${worker.role}:workersInvocationsAdaptive(limit:61,orderBy:[datetimeMinute_ASC],filter:{datetime_geq:"${start}",datetime_lt:"${end}",scriptName:"${worker.name}",scriptVersion:"${worker.versionId}"}`));
  }
  assert.match(result.startupMinutes, /dimensions \{ scriptVersion datetimeMinute \}/);
  assert.match(result.startupMinutes, /sum \{ requests startupCpuTimeUs \}/);
  assert.doesNotMatch(result.workers, /datetimeMinute/);
});

test('counts only observed positive buckets including partial edge minutes', () => {
  const values = { app: [row('2026-12-04T17:02:00Z', 2), row('2026-12-04T17:00:00.000Z', 0), row('2026-12-04T17:01:00Z', 4)], hold: [] };
  const result = summarizeStartupMinutes(values, { app: version, hold: version, talos: version }, start, end);
  assert.equal(result.sampling, 'aggregate-sampled');
  assert.equal(result.roles.app.status, 'observed');
  assert.equal(result.roles.app.observedBuckets, 3);
  assert.equal(result.roles.app.positiveStartupCpuBuckets, 2);
  assert.deepEqual(result.roles.app.minutes.map(x => x.minute), ['2026-12-04T17:00:00.000Z','2026-12-04T17:01:00.000Z','2026-12-04T17:02:00.000Z']);
  assert.deepEqual(result.roles.hold, { status: 'no-observations' });
  assert.deepEqual(result.roles.talos, { status: 'unavailable' });
});

test('version mismatch, duplicate or invalid minute and bad metrics are explicit gaps', () => {
  for (const rows of [
    [row('2026-12-04T17:01:00Z', 1, '11111111-1111-4111-8111-111111111111')],
    [row('2026-12-04T17:01:00Z'), row('2026-12-04T17:01:00.000Z')],
    [row('2026-12-04T17:03:00Z')], [row('2026-12-04T16:59:00Z')],
    [row('2026-12-04T17:01:00+00:00')], [row('2026-12-04T17:01:01Z')], [row('2026-02-30T17:01:00Z')],
    [row('2026-12-04T17:01:00Z', -1)], [row('2026-12-04T17:01:00Z', NaN)],
    [{ ...row('2026-12-04T17:01:00Z'), sum: { requests: '10', startupCpuTimeUs: 0 } }],
  ]) assert.deepEqual(summarizeStartupMinutes({ app: rows }, { app: version }, start, end).roles.app, { status: 'invalid' });
  assert.deepEqual(summarizeStartupMinutes(null, { app: version }, start, end).roles.app, { status: 'unavailable' });
  assert.throws(() => summarizeStartupMinutes({}, { app: version }, end, start), /Invalid analytics window/);
});


test('both analytics paths reject impossible calendar dates in either bound', () => {
  const bad = '2026-02-30T17:00:00.000Z';
  for (const [from, to] of [
    [bad, '2026-03-02T17:30:00.000Z'],
    ['2026-03-02T16:30:00.000Z', bad],
  ]) {
    assert.throws(() => buildAnalyticsQueries(deployment, from, to), /Invalid analytics window/);
    assert.throws(() => summarizeStartupMinutes({}, { app: version }, from, to), /Invalid analytics window/);
  }
});

test('optional query starts only after all primary queries settle', async () => {
  const started = [], resolvers = {};
  const collect = key => {
    started.push(key);
    return new Promise(resolve => { resolvers[key] = resolve; });
  };
  const promise = collectAnalyticsGroups({ workers:'workers', objects:'objects', storage:'storage', startupMinutes:'optional' }, collect);
  assert.deepEqual(started, ['workers', 'objects', 'storage']);
  resolvers.workers('w'); resolvers.objects('o');
  await Promise.resolve();
  assert.deepEqual(started, ['workers', 'objects', 'storage']);
  resolvers.storage('s');
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(started, ['workers', 'objects', 'storage', 'optional']);
  resolvers.optional(null);
  assert.deepEqual(await promise, { workers:'w', objects:'o', storage:'s', startupMinutes:null });
});
