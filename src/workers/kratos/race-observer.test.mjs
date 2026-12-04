import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
const paths = ['race-observer-fixture.mjs', 'race-observer.mjs', 'race-case.mjs', 'session-authority.mjs', 'telemetry.mjs'];
const modules = await Promise.all(paths.map(async path => ({ path, type: 'ESModule', contents: await readFile(new URL(path, import.meta.url), 'utf8') })));
const runtime = new Miniflare(convertV4MiniflareOptions({ host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [
  { name: 'race-observer-fixture', compatibilityDate: '2026-11-25', modules, bindings: { CASE_MODE: 'synthetic', CASE_PROOF: 'synthetic-proof' }, durableObjects: { SESSIONS: { className: 'SessionStore', useSQLite: true }, CASE_DB: { className: 'SyntheticCaseStore', useSQLite: true } }, serviceBindings: { OBSERVER: { name: 'race-observer-fixture', entrypoint: 'KratosRaceObserver' }, CASE_BINDING: { name: 'race-observer-fixture', entrypoint: 'KratosRaceCase' }, CASE_RECORD: { name: 'race-observer-fixture', entrypoint: 'CaseRecord' }, CASE_AUTH: { name: 'race-observer-fixture', entrypoint: 'CaseAuth' }, KRATOS: { name: 'race-observer-fixture', entrypoint: 'KratosService' }, DISABLED: { name: 'race-case-disabled', entrypoint: 'KratosRaceCase' } } },
  { name: 'race-case-disabled', compatibilityDate: '2026-11-25', modules, bindings: { CASE_MODE: 'off' }, serviceBindings: { CASE_RECORD: { name: 'race-observer-fixture', entrypoint: 'CaseRecord' }, CASE_AUTH: { name: 'race-observer-fixture', entrypoint: 'CaseAuth' } } },
] }));
const call = async body => (await runtime.dispatchFetch('http://localhost/', { method: 'POST', body: JSON.stringify(body) })).json();
try {
  assert.deepEqual(await call({ action: 'setup' }), { ok: true });
  const direct = await call({ action: 'direct' });
  assert.deepEqual(Object.keys(direct.value).sort(), ['identityId', 'scope', 'sessionId']);
  assert.equal('handle' in direct.value, false);
  assert.equal('handleDigest' in direct.value, false);
  assert.deepEqual(await call({ action: 'direct', badProof: true }), { value: null, recordRead: false });
  assert.deepEqual(await call({ action: 'disabled' }), { value: null });
  assert.equal((await call({ action: 'auth-outage' })).status, 'unavailable');
  assert.equal((await call({ action: 'active' })).status, 'active');
  assert.equal((await call({ action: 'active', foreign: true })).status, 'unavailable');
  assert.equal((await call({ action: 'active', badHandle: true })).status, 'unavailable');
  assert.equal((await call({ action: 'case-outage' })).status, 'unavailable');
  assert.equal((await call({ action: 'case-missing' })).status, 'unavailable');
  assert.equal((await call({ action: 'nonsynthetic' })).status, 'unavailable');
  assert.equal((await call({ action: 'outage' })).status, 'unavailable');
  assert.equal((await call({ action: 'revoked' })).status, 'unauthenticated');
  assert.equal((await call({ action: 'changed' })).status, 'unavailable');
  console.log('PASS fixed-case private observer with live session authority');
} finally { await runtime.dispose(); }
