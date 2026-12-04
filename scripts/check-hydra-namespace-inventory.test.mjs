import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { inventoryNamespaces } from './check-hydra-namespace-inventory.mjs';

const account = 'a'.repeat(32), token = 'synthetic-token', worker = 'issuer-staging';
const item = (id, script = worker) => ({ id: id.repeat(32), script, class: 'Issuer', use_sqlite: true });
const envelope = (page, total, result, count = result.length) => ({ success: true, result, result_info: { page, total_pages: total, total_count: count, per_page: total > 1 ? 1 : 100, count: result.length } });
const response = data => new Response(JSON.stringify(data), { status: 200 });

test('inventory follows every page and reports only matching namespace hashes', async () => {
  const seen = [];
  const result = await inventoryNamespaces({ account, token, worker, fetchPage: async (url, options) => {
    seen.push(new URL(url).searchParams.get('page'));
    assert.equal(options.redirect, 'error');
    return response(seen.length === 1 ? envelope(1, 2, [item('1', 'other')], 2) : envelope(2, 2, [item('2')], 2));
  } });
  assert.deepEqual(seen, ['1', '2']);
  assert.equal(result.accountNamespaceCount, 2);
  assert.equal(result.matchingNamespaces.length, 1);
  assert.equal(result.matchingNamespaces[0].sqlite, true);
  assert.doesNotMatch(JSON.stringify(result), /22222222222222222222222222222222|synthetic-token/);
  assert.match(result.scope, /does not prove namespace freshness/);
});

test('empty inventory is an observation, never a freshness assertion', async () => {
  const result = await inventoryNamespaces({ account, token, worker, fetchPage: async () => response(envelope(1, 0, [])) });
  assert.deepEqual(result.matchingNamespaces, []);
  assert.match(result.scope, /does not prove namespace freshness/);
});

test('accepts provider pagination without the optional total_pages field', async () => {
  let page = 0;
  const result = await inventoryNamespaces({ account, token, worker, fetchPage: async () => {
    page++;
    const data = envelope(page, 2, [item(page === 1 ? '1' : '2')], 2);
    delete data.result_info.total_pages;
    return response(data);
  } });
  assert.equal(result.matchingNamespaces.length, 2);
});

test('incomplete, duplicated, and inconsistent inventories fail closed', async () => {
  for (const data of [envelope(1, 1, [{ ...item('1'), script: undefined }]), envelope(1, 1, [item('1'), item('1')]), envelope(2, 1, [])]) {
    await assert.rejects(inventoryNamespaces({ account, token, worker, fetchPage: async () => response(data) }));
  }
  let page = 0;
  await assert.rejects(inventoryNamespaces({ account, token, worker, fetchPage: async () => response(++page === 1 ? envelope(1, 2, []) : envelope(2, 3, [])) }));
  await assert.rejects(inventoryNamespaces({ account, token, worker, fetchPage: async () => response(envelope(1, 1, [item('1')], 2)) }));
});

test('CLI suppresses sensitive inputs on invalid configuration', () => {
  const run = spawnSync(process.execPath, ['scripts/check-hydra-namespace-inventory.mjs'], {
    encoding: 'utf8', env: { ...process.env, CLOUDFLARE_API_TOKEN: token,
      CLOUDFLARE_ACCOUNT_ID: 'invalid-account', MAPI_HYDRA_ISSUER_WORKER: worker },
  });
  assert.equal(run.status, 1);
  assert.doesNotMatch(run.stdout + run.stderr, /synthetic-token|invalid-account/);
});
