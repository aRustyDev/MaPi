// Synthetic actual-owner logic with a fake reactor and storage; no workerd.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as diagnostics from '../worker/runtime-diagnostics.js';
const source = await readFile('worker/app.js', 'utf8');
const memory = new ArrayBuffer(65536), bytes = new Uint8Array(memory), encoder = new TextEncoder();
function instantiate(_wasm, host) {
  host(() => memory);
  return { mapi_alloc: () => 0, mapi_release: () => {}, mapi_init: () => { bytes.set(encoder.encode('true'), 2048); return (2048n << 32n) | 4n; } };
}
const noop=()=>{throw Error('Unexpected dependency');};
const modules={
  'cloudflare:workers':{DurableObject:class {constructor(ctx,env){this.ctx=ctx;this.env=env;}}},
  './generated/baseline.json':{default:{}},'./wasm-module.js':{default:{}},
  './wasi.js':{instantiateReactor:instantiate},'./sql.js':{execute:noop,sqliteError:noop,stringifySQLResponse:noop},
  './registry.js':{canonicalOrigin:noop,ProjectRegistry:class {}},'./login-ui.js':{renderLogin:noop},
  './flow-proxy.js':{handleFlowProxy:noop},'./oauth-ingress.js':{handleOAuthIngress:noop,isOAuthRoute:noop},
  './relocation-values.js': { RELOCATION_CHUNK_VERSION: 2, RELOCATION_RECONCILIATION_VERSION: 3 },
  './machine-ingress.js': { handleMachineIngress: noop },
  './machine-evidence.js': { machineStorageEvidence: (_sql, _id, extra) => extra },
  './talos-admin-intents.js': { lifecycleStorageReady: () => false, pendingLifecycleIntent: () => false },
  './runtime-diagnostics.js':diagnostics,'./flow-diagnostics.js':{classifyFlowSubmission:noop},
  './owner-fence.js':{assertOwnerFence:noop,createOwnerFenceTable:noop,freezeOwnerFence:noop,initializeOwnerFence:noop,reserveMoveDestination:noop,retireOwnerFence:noop,withOwnerFence:noop},
  './relocation-source-identity.js':{sourceIdentityMatches:noop},
  './relocation-manifest.js':{digestRelocationPage:noop,inspectRelocationDestination:noop,inspectRelocationSource:noop,prepareRelocationDestination:noop,restoreRelocationMetadata:noop,validateRelocationSourceSchema:noop},
  './relocation-chunks.js':{beginChunkExport:noop,beginChunkImport:noop,chunkImportStatus:noop,exportChunk:noop,importChunk:noop},
  './relocation-history.js':{destinationTransferHistory:noop,sourceTransferHistory:noop,transferHistoryStatus:noop},
  './recovery-scopes.js':{assertRecoveryEnvelope:noop,readOwnerRecoveryScopes:noop,recoveryPageDigest:noop,validRecoveryStamp:noop,validateRecoveryScope:noop},
  './recovery-epochs.js':{recoveryEpochConfiguration:()=>null},'./schema-migration.js':{authorizeSchemaMigration:noop},
  './login-throttle.js':{admitLogin:noop},'./request-body.js':{readBoundedText:noop},'./relocation-coordinator.js':{RelocationCoordinator:class {}},
};

// Workerd provides fromBase64; Node 24 does not. Keep the host fixture local.
class FixtureUint8Array extends Uint8Array {
  static fromBase64(value) { return new FixtureUint8Array(Buffer.from(value, 'base64')); }
}
const context = vm.createContext({ Request, Response, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, Uint8Array: FixtureUint8Array, crypto, console });
const app = new vm.SourceTextModule(source, { context, identifier: 'machine-status-owner.mjs' });
await app.link(specifier => { const values = modules[specifier]; if (!values) throw Error(`Unexpected import ${specifier}`); return new vm.SyntheticModule(Object.keys(values), function () { for (const [name, value] of Object.entries(values)) this.setExport(name, value); }, { context, identifier: specifier }); });
await app.evaluate();
let initialized = false, decision = 'allow', epoch = '0', failQuery = '', fenceMode = false;
const sql = { exec(query) {
  let rows = [];
  if (failQuery && query.includes(failQuery)) throw Error('private sql failure');
  if (fenceMode && query.includes('pragma_table_list')) rows = [{ name: 'mapi_schema_version' }, { name: 'mapi_owner_fence' }];
  else if (fenceMode && query === 'SELECT state, move_id FROM mapi_owner_fence WHERE singleton = 1') rows = [{ state: 'active', move_id: 'private-move' }];
  else if (initialized && query.includes('pragma_table_list')) rows = [{ name: 'mapi_schema_version' }];
  else if (initialized && query.includes("name = 'mapi_schema_version'")) rows = [{}];
  else if (initialized && query.includes("name = 'mapi_project'")) rows = [{}];
  else if (query === 'SELECT project_id FROM mapi_project') rows = [{ project_id: 'project' }];
  else if (query === 'SELECT origin FROM mapi_project_origin') rows = [{ origin: 'https://example.test' }];
  else if (query === 'SELECT epoch FROM mapi_recovery_epoch') rows = [{ epoch }];
  else if (query === 'SELECT version FROM mapi_schema_version') rows = [{ version: 1 }];
  else if (query === 'SELECT COUNT(*) AS count FROM events') rows = [{ count: 0 }];
  return { toArray: () => rows, one: () => rows[0] };
} };
const storage = { sql, transactionSync: fn => fn() };
class Owner extends app.namespace.NextgenApplication {
  calls = 0;
  projectId() { this.calls++; return super.projectId(); }
}
const env = { MAPI_MASTER_KEY: Buffer.from('{}').toString('base64'), MAPI_MACHINE_EVIDENCE: '1', TALOS_MACHINE: { checkMachineGeneration: async () => ({ decision }) } };
const route = { projectId: 'project', origin: 'https://example.test', objectName: 'owner', generation: 1 };
const eligibility = { project: 'project', keyId: 'key', generation: 'generation' };
function create(extra = {}) { initialized = false; const owner = new Owner({ storage, id: { toString: () => 'owner' } }, { ...env, ...extra }); initialized = true; return owner; }
const normal = create();
let result = await normal.machineProjectStatus(route, eligibility);
assert.equal(result.decision, 'allow'); assert.equal(result.ready, true); assert.equal(normal.calls, 1);
assert.equal(normal.machineEvidence('project', route.origin).handlerStarts, 1);
normal.calls = 0; decision = 'deny';
result = await normal.machineProjectStatus(route, eligibility);
assert.equal(result.decision, 'deny'); assert.equal(normal.calls, 0);
assert.equal(normal.machineEvidence('project', route.origin).handlerStarts, 1);
decision = 'allow'; normal.calls = 0; epoch = 'mismatch';
result = await normal.machineProjectStatus(route, eligibility);
assert.equal(result.decision, 'unavailable'); assert.equal(normal.calls, 1);
assert.equal(normal.machineEvidence('project', route.origin).handlerStarts, 1);
epoch = '0'; normal.calls = 0;
assert.equal(normal.status(false, route).ready, true); assert.equal(normal.calls, 1);
const custom = create({ MAPI_SESSION_DEFAULT_TTL: '1h' });
result = await custom.machineProjectStatus(route, eligibility);
assert.equal(result.decision, 'allow'); assert.equal(result.ready, true); assert.equal(custom.calls, 3);
console.log('Machine owner reuses checked identity only for default TTLs; denials, epoch and ordinary status preserved.');

const warnings = [], originalWarn = console.warn;
console.warn = value => warnings.push(JSON.parse(value));
try {
  const hidden = create(); decision = 'unavailable';
  assert.equal((await hidden.machineProjectStatus(route, eligibility)).decision, 'unavailable');
  assert.equal(warnings.length, 0);
  const diagnostic = create({ MAPI_MACHINE_DIAGNOSTICS: '1' });
  async function expect(phase, reason, operation) {
    const before = Date.now(), count = warnings.length;
    assert.equal((await operation()).decision, 'unavailable');
    assert.equal(warnings.length, count + 1);
    const event = warnings.at(-1);
    assert.deepEqual({ ...event, timestamp: 0 }, { event: 'mapi.machine.owner_unavailable', phase, reason, timestamp: 0 });
    assert.ok(Number.isSafeInteger(event.timestamp) && event.timestamp >= before && event.timestamp <= Date.now());
  }
  await expect('input', 'invalid_eligibility', () => diagnostic.machineProjectStatus(route, {}));
  await expect('credential', 'generation_unavailable', () => diagnostic.machineProjectStatus(route, eligibility));
  diagnostic.env.TALOS_MACHINE = { checkMachineGeneration: async () => { throw Error('private credential failure'); } };
  await expect('credential', 'exception', () => diagnostic.machineProjectStatus(route, eligibility));
  diagnostic.env.TALOS_MACHINE = { checkMachineGeneration: async () => ({ decision: 'allow' }) };
  failQuery = 'pragma_table_list';
  await expect('fence', 'exception', () => diagnostic.machineProjectStatus(route, eligibility));
  failQuery = 'SELECT project_id FROM mapi_project';
  await expect('read', 'exception', () => diagnostic.machineProjectStatus(route, eligibility));
  failQuery = ''; epoch = 'mismatch';
  await expect('read', 'route_not_admitted', () => diagnostic.machineProjectStatus(route, eligibility));
  epoch = '0'; fenceMode = true;
  diagnostic.env.PROJECT_REGISTRY = { getByName: () => ({ resolveMachine: async () => { throw Error('private registry failure'); } }) };
  await expect('registry', 'exception', () => diagnostic.machineProjectStatus(route, eligibility));
  diagnostic.env.PROJECT_REGISTRY = { getByName: () => ({ resolveMachine: async () => null }) };
  await expect('registry', 'route_changed', () => diagnostic.machineProjectStatus(route, eligibility));
  assert.doesNotMatch(JSON.stringify(warnings), /private|example\.test/);
  console.warn = () => { throw Error('sink failure'); };
  assert.equal((await diagnostic.machineProjectStatus(route, {})).decision, 'unavailable');
} finally { console.warn = originalWarn; failQuery = ''; fenceMode = false; epoch = '0'; decision = 'allow'; }
console.log('Machine owner diagnostics preserve decisions and redact fixed failure phases.');
