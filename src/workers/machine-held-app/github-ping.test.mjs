import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const code=await readFile('src/workers/machine-held-app/github-ping.js','utf8'), scopeCode=await readFile('src/workers/machine-held-app/evidence.js','utf8'), body=await readFile('worker/request-body.js','utf8');
const caller=`import {GithubPing as Base} from './github-ping.js';
export class GithubPing extends Base { stats() {const s=this.ctx.storage.sql;return {tables:s.exec("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='github_ping_receipts'").one().n,changes:s.exec('SELECT total_changes() AS n').one().n};} }
export default { async fetch(r,e) { const u=new URL(r.url), obj=e.GITHUB_PING.getByName(u.searchParams.get('project')||'proj_a'); const op=r.headers.get('x-test-op'); if(op==='stats')return Response.json(await obj.stats()); if(op==='count'){try{return Response.json(await obj.count(u.searchParams.get('project')||'proj_a'));}catch{return new Response(null,{status:403});}} const dest=new URL(r.url);dest.search='';return obj.fetch(new Request(dest,r));} };`;
const rows=[{projectId:'proj_a',origin:'https://a.machine-stage.invalid'},{projectId:'proj_b',origin:'https://b.machine-stage.invalid'}],secret='synthetic-secret-at-least-32-bytes',origin='https://a.machine-stage.invalid';
let mf;
function signed(data,overrides={}) {const text=typeof data==='string'?data:JSON.stringify(data), headers={'x-github-event':'ping','x-github-delivery':randomUUID(),'x-hub-signature-256':'sha256='+createHmac('sha256',secret).update(text).digest('hex'),...overrides};return new Request(origin+'/webhooks/github/ping',{method:'POST',headers,body:text});}
test('authenticates raw GitHub ping and writes only one deduplicated receipt',async()=>{
 try {
  mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'ping',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'src/workers/machine-held-app/test-caller.js',contents:caller},{type:'ESModule',path:'src/workers/machine-held-app/github-ping.js',contents:code},{type:'ESModule',path:'src/workers/machine-held-app/evidence.js',contents:scopeCode},{type:'ESModule',path:'worker/request-body.js',contents:body}],bindings:{MAPI_MACHINE_EVIDENCE_SCOPE:JSON.stringify(rows),MAPI_GITHUB_PING_SECRET:secret,MAPI_GITHUB_PING_HOOK_ID:'42'},durableObjects:{GITHUB_PING:{className:'GithubPing',useSQLite:true}}}]}));
  const send=async r=>mf.dispatchFetch(r.url,{method:r.method,headers:Object.fromEntries(r.headers),...(r.method==='POST'?{body:await r.arrayBuffer()}:{})}), stats=async()=> (await send(new Request(origin+'/',{headers:{'x-test-op':'stats'}}))).json(),count=async()=> (await send(new Request(origin+'/',{headers:{'x-test-op':'count'}}))).json();
  assert.deepEqual(await count(),{count:0});assert.deepEqual(await stats(),{tables:0,changes:0});
  const invalid=[signed({hook_id:42},{authorization:'Bearer bad'}),signed({hook_id:42},{cookie:'session=bad'}),signed({hook_id:42},{'x-api-key':'bad'}),signed({hook_id:42},{'x-hub-signature-256':'sha256='+'0'.repeat(64)}),signed({hook_id:42},{'x-github-event':'push'}),signed({hook_id:42},{'x-github-delivery':'bad'}),signed({hook_id:43}),signed('{bad'),signed({hook_id:42,data:'x'.repeat(17000)})];
  for(const r of invalid) assert.notEqual((await send(r)).status,204);
  assert.equal((await send(new Request(origin+'/wrong',{method:'POST'}))).status,404);
  assert.equal((await send(new Request('https://b.machine-stage.invalid/webhooks/github/ping',{method:'POST'}))).status,404);
  assert.equal((await send(new Request(origin+'/webhooks/github/ping'))).status,404);
  assert.deepEqual(await stats(),{tables:0,changes:0});
  const valid=signed({hook_id:42,zen:'synthetic'}), replay=valid.clone(), headers=Object.fromEntries(valid.headers), samePayload=signed({hook_id:42,zen:'synthetic'}), different=signed({hook_id:42,zen:'other'},{'x-github-delivery':headers['x-github-delivery']});
  assert.equal((await send(valid)).status,204);const after=await stats();assert.equal(after.tables,1);assert.equal(after.changes,1);assert.deepEqual(await count(),{count:1});
  assert.equal((await send(replay)).status,204);assert.equal((await send(samePayload)).status,204);assert.equal((await send(different)).status,409);assert.deepEqual(await stats(),after);
  const foreign=signed({hook_id:42});assert.notEqual((await send(new Request(origin+'/webhooks/github/ping?project=proj_b',foreign))).status,204);
 } finally {await mf?.dispose();}
});
