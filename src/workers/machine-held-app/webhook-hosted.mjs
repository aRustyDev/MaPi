import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { request } from 'node:http';
import { resolve } from 'node:path';

async function protectedJson(name) {
  const file = await open(resolve('.mapi/machine-held-private', name), constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const info = await file.stat();
    if (!info.isFile() || (info.mode & 0o777) !== 0o600 || info.size > 16_384) throw Error('Invalid private configuration');
    return JSON.parse(await file.readFile('utf8'));
  } finally { await file.close(); }
}

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== '--private-integrated-staging') throw Error('Explicit staging required');
  const [config, relay] = await Promise.all([protectedJson('app-integrated.json'), protectedJson('relay-token.json')]);
  const secret = config.MAPI_GITHUB_PING_SECRET, hookId = Number(config.MAPI_GITHUB_PING_HOOK_ID);
  if (!/^[a-f0-9]{64}$/.test(secret ?? '') || !/^[a-f0-9]{64}$/.test(relay.token ?? '') || !Number.isSafeInteger(hookId) || hookId < 2) throw Error('Invalid fixture scope');
  function call(path, headers = {}, body) {
    return new Promise((accept, reject) => {
      const req = request({ hostname: '127.0.0.1', port: 8788, path, method: body === undefined ? 'GET' : 'POST', agent: false,
        signal: AbortSignal.timeout(20_000), headers: { ...headers, 'x-fixture-gate': relay.token } }, async res => {
        try {
          let text = '';
          for await (const chunk of res) { text += chunk; if (text.length > 8192) throw Error('Evidence too large'); }
          accept({ status: res.statusCode, text });
        } catch { reject(Error('Private relay response failed')); }
      });
      req.on('error', () => reject(Error('Private relay unavailable')));
      req.end(body);
    });
  }
  async function evidence() {
    const items = await Promise.all(['/a/webhook-evidence', '/a/evidence', '/b/evidence'].map(path => call(path)));
    assert.ok(items.every(item => item.status === 200));
    const [receipt, ...owners] = items.map(item => JSON.parse(item.text));
    assert.ok(Number.isSafeInteger(receipt.count) && Number.isSafeInteger(receipt.changes));
    return { receipt, owners };
  }
  const sign = payload => `sha256=${createHmac('sha256', secret).update(payload).digest('hex')}`;
  const payload = JSON.stringify({ hook_id: hookId, zen: randomUUID() });
  const headers = { 'content-type': 'application/json', 'x-github-event': 'ping', 'x-github-delivery': randomUUID(), 'x-hub-signature-256': sign(payload) };
  async function webhook(status, args = headers, body = payload, route = 'a') {
    const response = await call(`/${route}/webhooks/github/ping`, args, body);
    assert.equal(response.status, status);
    assert.equal(response.text, '');
  }
  const before = await evidence();
  const { 'x-hub-signature-256': _signature, ...unsigned } = headers;
  const wrongHook = JSON.stringify({ hook_id: hookId - 1, zen: randomUUID() });
  for (const [status, args, body, route] of [
    [403, unsigned], [403, { ...headers, 'x-hub-signature-256': `sha256=${'0'.repeat(64)}` }],
    [403, { ...headers, 'x-github-event': 'push' }], [403, { ...headers, 'x-hub-signature-256': sign(wrongHook) }, wrongHook],
    [403, { ...headers, authorization: 'Bearer synthetic-wrong', cookie: 'synthetic=marker' }], [404, headers, payload, 'b'],
  ]) { await webhook(status, args, body, route); assert.deepEqual(await evidence(), before); }
  await webhook(204);
  const committed = await evidence();
  assert.equal(committed.receipt.bootId, before.receipt.bootId);
  assert.equal(committed.receipt.count, before.receipt.count + 1);
  assert.equal(committed.receipt.changes, before.receipt.changes + 1);
  assert.deepEqual(committed.owners, before.owners);
  await webhook(204);
  await webhook(204, { ...headers, 'x-github-delivery': randomUUID() });
  const changed = JSON.stringify({ hook_id: hookId, zen: randomUUID() });
  await webhook(409, { ...headers, 'x-hub-signature-256': sign(changed) }, changed);
  assert.deepEqual(await evidence(), committed);
  console.log(JSON.stringify({ webhookProjects: 2, accepted: 1, denied: 6, duplicateDeliveries: 2, conflicts: 1, receiptChanges: 1 }));
}
try { await main(); } catch { console.error('Private signed delivery matrix failed. Check protected fixture diagnostics.'); process.exitCode = 1; }
