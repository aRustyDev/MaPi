import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { collectHyperdrive } from './qualification-hyperdrive.mjs';

const window = {
  account: 'a'.repeat(32), configurations: ['b'.repeat(32), 'c'.repeat(32)],
  startedAt: '2026-12-04T12:00:00.000Z', finishedAt: '2026-12-04T12:30:00.000Z',
};
const token = 'synthetic credential';
const response = () => ({
  queryGroups: [
    { count: 18, dimensions: { eventStatus: 'complete', cacheStatus: 'disabled' } },
    { count: 2, dimensions: { eventStatus: 'error', cacheStatus: 'disabled' } },
    { count: 1, dimensions: { eventStatus: 'complete', cacheStatus: 'hit' } },
  ],
  successful: [{ count: 19, avg: { queryLatency: 7.1, connectionLatency: 3.4 } }],
  pool: [
    { dimensions: { coloCode: 'test-location' }, max: { currentPoolSize: 4, maxPoolSize: 7, waitingClients: 5 } },
    { dimensions: { coloCode: 'test-other-location' }, max: { currentPoolSize: 1, maxPoolSize: 6, waitingClients: 8 } },
  ],
});
const wrapped = account => Response.json({ data: { viewer: { accounts: [account] } } });

test('collects ordered, redacted measurements for both exact lanes and window', async () => {
  const observedConfigs = [];
  const result = await collectHyperdrive(window, { token, fetcher: async (url, init) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.authorization, 'Bearer ' + token);
    const { variables } = JSON.parse(init.body);
    observedConfigs.push(variables.config);
    assert.equal(variables.account, window.account);
    assert.equal(variables.from, window.startedAt);
    assert.equal(variables.to, window.finishedAt);
    return wrapped(response());
  } });
  assert.deepEqual(observedConfigs, window.configurations);
  for (const [index, lane] of result.lanes.entries()) {
    assert.deepEqual(lane, {
      configuration: createHash('sha256').update(window.configurations[index]).digest('hex'),
      queries: 21, errors: 2, cacheHits: 1, successfulQuerySamples: 19,
      averageQueryMs: 7.1, averageOriginConnectMs: 3.4,
      poolLocations: 2, openConnections: 4, maxPoolSize: 7, waitingClients: 8,
    });
  }
  const evidence = JSON.stringify(result);
  for (const secret of [token, window.account, ...window.configurations, 'test-location']) {
    assert(!evidence.includes(secret));
  }
});

test('rejects a missing or duplicate binding before network access', async () => {
  const duplicate = Array(2).fill(window.configurations[0]);
  const missing = Array(2);
  missing[0] = window.configurations[0];
  for (const configurations of [duplicate, missing]) {
    await assert.rejects(collectHyperdrive({ ...window, configurations },
      { token, fetcher: () => assert.fail('Requested analytics for the invalid input') }), /reviewed two-lane/);
  }
});

test('refuses a missing pool sample and suppresses GraphQL error data', async () => {
  for (const body of [wrapped({ ...response(), pool: [] }), Response.json({ errors: [{ message: token }] })]) {
    await assert.rejects(collectHyperdrive(window, { token, fetcher: () => body.clone() }),
      error => error.message === 'Missing or invalid Hyperdrive analytics for the pinned window');
  }
});
