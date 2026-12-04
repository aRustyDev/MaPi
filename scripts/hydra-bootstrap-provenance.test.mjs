import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { bootstrapTarget } from './hydra-bootstrap-provenance.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = value => Buffer.from(JSON.stringify(value));

function fixture() {
  const identity = { account: 'a'.repeat(32), worker: 'bootstrap' }, pair = '/candidate';
  const original = { account_id: identity.account, main: 'app.js', assets: { directory: 'assets' },
    env: { staging: { name: identity.worker, workers_dev: true, assets: { directory: 'assets' },
      vars: { MAPI_APP_ORIGIN: 'https://stage.example', MAPI_HYDRA_ENABLED: '0' } } } };
  const prebuilt = structuredClone(original); prebuilt.main = `${pair}/bundle-app-bootstrap/app.js`;
  prebuilt.no_bundle = true; prebuilt.assets.directory = `${pair}/worker/assets`; prebuilt.env.staging.assets.directory = `${pair}/worker/assets`;
  const originalBytes = bytes(original), configBytes = bytes(prebuilt);
  return { identity, pair, originalBytes, configBytes, manifest: { artifacts: { 'Bootstrap config': hash(originalBytes) }, inputs: { qualificationOrigin: 'https://stage.example' } },
    receipt: { configs: { 'app-bootstrap': hash(configBytes) } } };
}

test('bootstrap target binds original and prebuilt configs and forbids enabling Hydra', () => {
  const f = fixture();
  assert.equal(bootstrapTarget(f.manifest, f.receipt, f.configBytes, f.originalBytes, f.pair, f.identity).vars.MAPI_HYDRA_ENABLED, '0');
  const altered = JSON.parse(f.configBytes); altered.env.staging.vars.MAPI_HYDRA_ENABLED = '1';
  const alteredBytes = bytes(altered), forgedReceipt = { configs: { 'app-bootstrap': hash(alteredBytes) } };
  assert.throws(() => bootstrapTarget(f.manifest, forgedReceipt, alteredBytes, f.originalBytes, f.pair, f.identity));
  assert.throws(() => bootstrapTarget(f.manifest, f.receipt, f.configBytes, f.originalBytes, f.pair, { ...f.identity, worker: 'other' }));
  assert.throws(() => bootstrapTarget(f.manifest, f.receipt, f.configBytes, bytes({}), f.pair, f.identity));
});
