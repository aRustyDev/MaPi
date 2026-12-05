// Actual owner handleRequest and initialization logic with a fake reactor and
// synthetic storage. No real Go, cold restart, recovery, relocation, or cloud.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as diagnostics from '../worker/runtime-diagnostics.js';
import { isAdminManagementRoute } from '../worker/management-proxy.js';
import * as splitOwnerHost from '../src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs';

const split = process.argv.includes('--admin-preliminary');
const source = await readFile(split ? 'worker/generated/phase1-owner-app.js' : 'worker/app.js', 'utf8');
const route = { projectId:'proj_synthetic', origin:'https://owner.test', objectName:'owner', generation:1 };
let starts = 0, requests = 0, provisioned = split, failFirst = true;
let failRequest = false, requestStatus = 200;

const memory=new ArrayBuffer(65536), bytes=new Uint8Array(memory), enc=new TextEncoder();
const respond=value=>{ const body=enc.encode(JSON.stringify(value)); bytes.set(body,2048); return (2048n<<32n)|BigInt(body.length); };
function instantiate(_wasm, host) {
  starts++;
  if(failFirst) { failFirst=false; throw Error('private synthetic initialization error'); }
  host(()=>memory);
  return {
    mapi_alloc:()=>0,
    mapi_release:()=>{},
    mapi_init:()=>respond(true),
    mapi_request() {
      requests++;
      if (failRequest) throw Error('private synthetic request execution error');
      return respond({ status:requestStatus, headers:requestStatus===503 ? { 'Retry-After':['1'] } : {}, body:null });
    },
  };
}
const noop=()=>{throw Error('Unexpected dependency');};
const modules={
  'cloudflare:workers':{DurableObject:class {constructor(ctx,env){this.ctx=ctx;this.env=env;}}},
  './generated/baseline.json':{default:{}},'./wasm-module.js':{default:{}},
  './baseline.json':{default:{version:2}},'./phase1-owner.wasm':{default:{}},
  './management-proxy.js':{isAdminManagementRoute},'./admin-session-identity.js':{adminSessionIdentity:noop},
  '../../src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs':splitOwnerHost,
  '../../src/experiments/keto-sqlite-do/owner-snapshot/list-revision.mjs':{installListRevision:noop},
  '../../src/experiments/keto-sqlite-do/owner-snapshot/keto-policy.mjs':{listPolicyDigest:noop},
  './wasi.js':{instantiateReactor:instantiate},'./sql.js':{execute:noop,sqliteError:noop,stringifySQLResponse:noop},
  './registry.js':{canonicalOrigin:noop,ProjectRegistry:class {}},'./login-ui.js':{renderLogin:noop},
  './flow-proxy.js':{handleFlowProxy:noop},'./oauth-ingress.js':{handleOAuthIngress:noop,isOAuthRoute:noop},
  './relocation-values.js': { RELOCATION_CHUNK_VERSION: 2, RELOCATION_RECONCILIATION_VERSION: 3 },
  './machine-ingress.js': { handleMachineIngress: noop },
  './machine-evidence.js': { machineStorageEvidence: noop },
  './talos-admin-intents.js': { lifecycleStorageReady:()=>false, pendingLifecycleIntent:()=>false },
  './runtime-diagnostics.js':diagnostics,'./flow-diagnostics.js':{classifyFlowSubmission:noop},
  './owner-fence.js':{assertOwnerFence:noop,createOwnerFenceTable:noop,freezeOwnerFence:noop,initializeOwnerFence:noop,reserveMoveDestination:noop,retireOwnerFence:noop,withOwnerFence:(_storage,_route,callback)=>callback()},
  './relocation-source-identity.js':{sourceIdentityMatches:noop},
  './relocation-manifest.js':{digestRelocationPage:noop,inspectRelocationDestination:noop,inspectRelocationSource:noop,prepareRelocationDestination:noop,restoreRelocationMetadata:noop,validateRelocationSourceSchema:noop},
  './relocation-chunks.js':{beginChunkExport:noop,beginChunkImport:noop,chunkImportStatus:noop,exportChunk:noop,importChunk:noop},
  './relocation-history.js':{destinationTransferHistory:noop,sourceTransferHistory:noop,transferHistoryStatus:noop},
  './recovery-scopes.js':{assertRecoveryEnvelope:noop,readOwnerRecoveryScopes:noop,recoveryPageDigest:noop,validRecoveryStamp:noop,validateRecoveryScope:noop},
  './recovery-epochs.js':{recoveryEpochConfiguration:()=>null},'./schema-migration.js':{authorizeSchemaMigration:noop},
  './login-throttle.js':{admitLogin:noop},'./request-body.js':{readBoundedText:noop},'./relocation-coordinator.js':{RelocationCoordinator:class {}},
};
// The owner uses workerd's base64 helper on Node versions without it.
class FixtureUint8Array extends Uint8Array {
  static fromBase64(value) { return new FixtureUint8Array(Buffer.from(value, 'base64')); }
}
const context=vm.createContext({Request,Response,Headers,URL,URLSearchParams,TextEncoder,TextDecoder,Uint8Array:FixtureUint8Array,crypto,console});
const app=new vm.SourceTextModule(source,{context,identifier:'reactor-attempt-owner.mjs'});
await app.link(specifier=>{const exports=modules[specifier.startsWith('../') && !specifier.startsWith('../../') ? './'+specifier.slice(3) : specifier]; if(!exports) throw Error(`Unexpected import ${specifier}`); return new vm.SyntheticModule(Object.keys(exports),function(){for(const [name,value] of Object.entries(exports))this.setExport(name,value);},{context,identifier:specifier});});
await app.evaluate();
const storage={sql:{exec(query){
  let result = [];
  if (provisioned && query.includes('pragma_table_list')) {
    result = split ? [{name:'mapi_schema_version'},{name:'mapi_owner_fence'}] : [{name:'mapi_schema_version'}];
  } else if (provisioned && query.includes("name = 'mapi_schema_version'")) result = [{}];
  else if (split && query.includes("name = 'mapi_owner_fence'")) result = [{}];
  else if (split && query.includes("name = 'mapi_project'")) result = [{}];
  else if (split && query.includes('FROM mapi_owner_fence')) result = [{state:'active'}];
  else if (split && query === 'SELECT version FROM mapi_schema_version') result = [{version:2}];
  else if (split && query === 'SELECT project_id FROM mapi_project') result = [{project_id:route.projectId}];
  else if (split && query === 'SELECT origin FROM mapi_project_origin') result = [{origin:route.origin}];
  else if (split && query === 'SELECT epoch FROM mapi_recovery_epoch') result = [{epoch:'0'}];
  return {toArray:()=>result,one:()=>result[0]};
}},transactionSync:fn=>fn()};

async function verifyPreliminaryFailures() {
  const messages = [], originalError = console.error;
  const env = { MAPI_ADMIN_OWNER_ENABLED:'1', MAPI_ADMIN_FAILURE_DIAGNOSTICS:'1',
    MAPI_MASTER_KEY:Buffer.from('{}').toString('base64') };
  const owner = new app.namespace.NextgenApplication({ storage, id:{toString:()=>route.objectName} }, env);
  const request = { method:'DELETE', url:route.origin+'/api/v1/grants/asgn_synthetic?project_id='+route.projectId,
    headers:{Authorization:['Bearer private synthetic token']} };
  const run = async () => JSON.parse(JSON.stringify(await owner.handleRequest(request, route)));
  const empty503 = { status:503, headers:{}, body:null };
  try {
    console.error = value => messages.push(String(value));
    assert.deepEqual(await run(), empty503);
    assert.equal(starts, 1);
    assert.equal(requests, 0, 'initialization fails before the request export runs');
    assert.equal((await run()).status, 200);
    assert.equal(starts, 2);

    failRequest = true;
    assert.deepEqual(await run(), empty503);
    assert.equal(starts, 2, 'execution fails on the already initialized reactor');
    failRequest = false;
    assert.equal((await run()).status, 200);
    assert.equal(starts, 3, 'a request trap clears the reactor for the next request');

    requestStatus = 503;
    assert.deepEqual(await run(), { status:503, headers:{'Retry-After':['1']}, body:null });
    env.MAPI_ADMIN_FAILURE_DIAGNOSTICS = '0';
    assert.equal((await run()).status, 503);
    assert.deepEqual(messages.map(JSON.parse), ['reactor_initialization','request_execution','request_execution'].map(reason=>({
      event:'mapi.admin.unavailable', operation:'delete', phase:'owner_preliminary', reason,
    })));
  } finally {
    console.error = originalError;
  }
  console.log('Generated split owner distinguishes initialization, request traps, and returned 503s with redacted markers.');
}

if (split) {
  await verifyPreliminaryFailures();
  process.exit(0);
}
const logs=[], oldLog=console.log;
try {
  console.log=value=>logs.push(String(value));
  const owner=new app.namespace.NextgenApplication({storage,id:{toString:()=> 'synthetic-owner'}},{MAPI_RUNTIME_DIAGNOSTICS:'1',MAPI_MASTER_KEY:Buffer.from('{}').toString('base64')});
  provisioned=true;
  assert.equal(owner.handleRequest({}).status,503);
  assert.equal(owner.handleRequest({}).status,200);
  assert.equal(owner.handleRequest({}).status,200);
  const events=logs.map(JSON.parse).filter(item=>item.event.startsWith('mapi.reactor.'));
  assert.deepEqual(events.map(({event,attempt})=>({event,attempt})),[
    {event:'mapi.reactor.start',attempt:1},{event:'mapi.reactor.failure',attempt:1},
    {event:'mapi.reactor.start',attempt:2},{event:'mapi.reactor.ready',attempt:2},
  ]);
  assert.equal(starts,2);
  assert.ok(events.every(event=>event.bootId===events[0].bootId && event.objectId==='synthetic-owner'));
  assert.ok(logs.every(message=>!message.includes('private synthetic initialization error')));
  console.log=()=>{throw Error('log sink down');};
  provisioned=false;
  const owner2=new app.namespace.NextgenApplication({storage,id:{toString:()=> 'synthetic-owner-2'}},{MAPI_RUNTIME_DIAGNOSTICS:'0',MAPI_MASTER_KEY:Buffer.from('{}').toString('base64')});
  provisioned=true;
  owner2.env.MAPI_RUNTIME_DIAGNOSTICS='1';
  assert.equal(owner2.handleRequest({}).status,200);
  // Metadata is diagnostics-only and cannot turn an otherwise valid request
  // into an error when the identity source is temporarily unavailable.
  console.log=value=>logs.push(String(value));
  let failMetadata=false;
  const id={toString(){if(failMetadata) throw Error('synthetic metadata unavailable');return 'synthetic-owner-3';}};
  provisioned=false;
  const owner3=new app.namespace.NextgenApplication({storage,id},{MAPI_RUNTIME_DIAGNOSTICS:'1',MAPI_MASTER_KEY:Buffer.from('{}').toString('base64')});
  provisioned=true; failMetadata=true;
  assert.equal(owner3.handleRequest({}).status,200);
} finally {console.log=oldLog;}
console.log('Synthetic owner reactor attempt markers and retry passed');
