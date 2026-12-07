import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './admin-diagnostics-tail.mjs';

const owner = 'mapi-nextgen-keto-admin-private-staging';
const ownerVersion = 'c7e92c52-6ab6-4292-a854-9fcde1a04c35';
const sourceTimestamp = 1796509800000;
const canary = { event: 'mapi.admin.unavailable', operation: 'list', phase: 'evaluator_binding', reason: 'http_status' };
const contention = { ...canary, phase: 'owner_replay', reason: 'contention' };

test('retains only a validated diagnostic marker and its exact producer version', t => {
  const log = t.mock.method(console, 'log', () => {});
  const event = {
    scriptName: owner,
    scriptVersion: { id: ownerVersion, tag: 'excluded-version-tag' },
    exceptions: [{ message: 'excluded-exception' }],
    logs: [{
      timestamp: sourceTimestamp,
      message: [
        JSON.stringify({ ...canary, project: 'excluded-project', error: 'excluded-error' }),
        JSON.stringify({ ...contention, project: 'excluded-project', error: 'excluded-error' }),
        JSON.stringify({ ...canary, reason: 'excluded-reason' }),
        JSON.stringify({ ...canary, operation: 'excluded-operation' }),
        'mapi.admin.unavailable excluded-console-text',
      ],
    }],
  };
  worker.tail([
    event,
    { ...event, scriptName: 'unrelated-worker' },
    { ...event, scriptVersion: undefined },
    { ...event, scriptVersion: { id: 'excluded-invalid-version' } },
  ]);
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [
    [{ ...canary, ownerVersion, sourceTimestamp }],
    [{ ...contention, ownerVersion, sourceTimestamp }],
  ]);
});

test('retains a revoke 503 outcome without the request or exception', t => {
  const log = t.mock.method(console, 'log', () => {});
  const request = {
    method: 'DELETE',
    url: 'https://excluded-project.invalid/api/v1/grants/asgn_excluded-grant?token=excluded',
    headers: { cookie: 'excluded-cookie' },
  };
  const event = {
    scriptName: owner,
    scriptVersion: { id: ownerVersion },
    eventTimestamp: sourceTimestamp,
    outcome: 'ok',
    event: { request, response: { status: 503 } },
    logs: [],
  };
  worker.tail([
    event,
    { ...event, event: { request, response: { status: 204 } } },
    { ...event, event: { request: { ...request, method: 'GET' }, response: { status: 503 } } },
    { ...event, event: { request: { ...request, url: 'https://excluded-project.invalid/unrelated' }, response: { status: 503 } } },
  ]);
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [[{
    event: 'mapi.admin.owner_response', ownerVersion, operation: 'delete', status: 503, outcome: 'ok', sourceTimestamp,
  }]]);
});
