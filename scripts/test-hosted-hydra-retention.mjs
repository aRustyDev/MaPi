import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = process.argv[2];
assert(root, 'usage: node scripts/test-hosted-hydra-retention.mjs <private staging fixture>');
const config = JSON.parse(await readFile(`${root}/app/wrangler.json`, 'utf8'));
const origin = new URL(config.vars.MAPI_APP_ORIGIN).origin;
const secret = JSON.parse(await readFile(`${root}/app/.mapi/app-staging-secrets.json`, 'utf8')).MAPI_OPERATOR_TOKEN;
async function call(path, method, token) {
  return fetch(origin + path, { method, headers: { authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(15000) });
}
const path = '/_mapi/admin/hydra/prune';
assert.equal((await call(path, 'POST', 'invalid')).status, 404, 'unauthorized retention');
const status = await call('/_mapi/admin/hydra/delete', 'GET', secret);
assert.equal(status.status, 200, 'administrative job status');
assert.equal((await status.json()).active, false, 'test must not run during a deletion');
const response = await call(path, 'POST', secret);
assert.equal(response.status, 200, 'retention page');
const result = await response.json();
assert(Number.isInteger(result.scanned) && result.scanned >= 0 && result.scanned <= 64, 'bounded page');
assert.equal(result.deleted, 0, 'staging current-epoch markers must not be deleted');
assert.equal(typeof result.done, 'boolean');
console.log(`Hosted retention authorization and bounded current-epoch preservation passed (scanned ${result.scanned}).`);
