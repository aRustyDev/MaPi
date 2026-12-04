import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
const paths = ['race-package.mjs','race-package-fixture.mjs','race-case-register.mjs','race-case.mjs','race-observer.mjs','session-authority.mjs','telemetry.mjs'];
const modules = await Promise.all(paths.map(async path => ({type:'ESModule',path,contents:await readFile(new URL(path,import.meta.url),'utf8')})));
// Module order makes each Worker's first module its entrypoint.
const order = first => [...modules.filter(x => x.path === first), ...modules.filter(x => x.path !== first)];
const tokenA = 'a'.repeat(64), tokenB = 'b'.repeat(64);
const options = convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[
  {name:'driver',compatibilityDate:'2026-11-25',modules:order('race-package-fixture.mjs'),durableObjects:{SESSIONS:{className:'SessionStore',useSQLite:true}},serviceBindings:{PACKAGE:'package',REGISTER:{name:'package',entrypoint:'QualificationRegistration'},OBSERVER:{name:'package',entrypoint:'KratosRaceObserver'},DISABLED:{name:'disabled',entrypoint:'QualificationRegistration'},AUTH:{name:'package',entrypoint:'QualificationAuth'},BAD_AUTH:{name:'bad-auth',entrypoint:'QualificationAuth'}}},
  {name:'package',compatibilityDate:'2026-11-25',modules:order('race-package.mjs'),bindings:{CASE_MODE:'synthetic',CASE_REGISTER_TOKEN:tokenA,CASE_MATCH_TOKEN:tokenB,CASE_PROOF:tokenB},durableObjects:{SESSIONS:{className:'SessionStore',scriptName:'driver'},CASE_STORE:{className:'SyntheticRaceCaseStore',useSQLite:true}},serviceBindings:{CASE_REGISTER_AUTH:{name:'package',entrypoint:'QualificationAuth'},CASE_AUTH:{name:'package',entrypoint:'QualificationAuth'},CASE_RECEIPT:{name:'package',entrypoint:'QualificationReceipt'},CASE_RECORD:{name:'package',entrypoint:'QualificationRecord'},CASE_BINDING:{name:'package',entrypoint:'KratosRaceCase'},CASE_INPUT:{name:'driver',entrypoint:'FixedInput'},CASE_SCOPE:{name:'driver',entrypoint:'FixedScope'},KRATOS:{name:'driver',entrypoint:'KratosService'}}},
  {name:'disabled',compatibilityDate:'2026-11-25',modules:order('race-package.mjs'),durableObjects:{CASE_STORE:{className:'SyntheticRaceCaseStore',useSQLite:true}}},
  {name:'bad-auth',compatibilityDate:'2026-11-25',modules:order('race-package.mjs'),bindings:{CASE_MODE:'synthetic',CASE_REGISTER_TOKEN:tokenA,CASE_MATCH_TOKEN:tokenA}},
]});
const runtime = new Miniflare(options);
const call = async body => (await runtime.dispatchFetch('http://localhost/',{method:'POST',body:JSON.stringify(body)})).json();
try {
  assert.deepEqual(await call({action:'setup'}),{ok:true});
  assert.deepEqual(await call({action:'route'}),{status:404});
  assert.deepEqual(await call({action:'disabled',proof:tokenA}),{registered:false});
  assert.deepEqual(await call({action:'auth',proof:tokenA,operation:'register'}),{allowed:true});
  assert.deepEqual(await call({action:'auth',proof:tokenA,operation:'match'}),{allowed:false});
  assert.deepEqual(await call({action:'auth',proof:tokenB,operation:'match'}),{allowed:true});
  assert.deepEqual(await call({action:'bad-auth',proof:tokenA,operation:'register'}),{allowed:false});
  assert.deepEqual(await call({action:'register',proof:'0'.repeat(64)}),{registered:false});
  assert.deepEqual(await call({action:'register',proof:tokenB}),{registered:false});
  assert.deepEqual(await call({action:'nonsynthetic',proof:tokenA}),{registered:false});
  assert.deepEqual(await call({action:'register',proof:tokenA}),{registered:true});
  assert.deepEqual(await call({action:'register',proof:tokenA}),{registered:true});
  assert.deepEqual(await call({action:'active'}),{status:'active'});
  assert.deepEqual(await call({action:'active',foreign:true}),{status:'unavailable'});
  assert.deepEqual(await call({action:'outage'}),{status:'unavailable'});
  assert.deepEqual(await call({action:'revoked'}),{status:'unauthenticated'});
  console.log('PASS route-free synthetic package and shared private session namespace');
} finally { await runtime.dispose(); }
