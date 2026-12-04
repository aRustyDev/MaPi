import assert from 'node:assert/strict';
import { Client } from 'pg';

const fixturePort = Number(process.env.MAPI_OPERATOR_FIXTURE_PG_PORT);
assert(Number.isInteger(fixturePort) && fixturePort >= 1024 && fixturePort <= 65535, 'Expected a disposable loopback PostgreSQL fixture port');
const endpoint = 'http://127.0.0.1:18979/';
const call = async request => (await fetch(endpoint, {method:'POST', body:JSON.stringify(request)})).json();
const base = {projectId:'project-a',operator:'a'.repeat(43)};
const a = await call({...base,action:'list',limit:2,cursor:''});
assert.equal(a.status,'ok');
assert.deepEqual(a.identities.map(i=>i.id),['10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002']);
assert.equal(a.identities[0].created_at,'2026-01-01 00:00:00.123456');
assert(a.nextCursor);
const b = await call({...base,action:'list',limit:2,cursor:a.nextCursor});
assert.deepEqual(b.identities.map(i=>i.id),['10000000-0000-0000-0000-000000000003']);
assert.equal(b.nextCursor,null);
assert.deepEqual(Object.keys(a.identities[0]).sort(),['created_at','id','schema_id','state','updated_at']);
assert.equal((await call({...base,action:'detail',id:a.identities[0].id})).identity.id,a.identities[0].id);
assert.equal((await call({...base,action:'detail',id:'10000000-0000-0000-0000-000000000004'})).status,'not_found');
assert.equal((await call({...base,action:'detail',id:'10000000-0000-0000-0000-000000000005'})).status,'not_found');
assert.equal((await call({...base,operator:'b'.repeat(43),action:'list',limit:2,cursor:''})).status,'denied');
assert.equal((await call({...base,projectId:'project-unicode',action:'list',limit:2,cursor:''})).status,'denied');
assert.equal((await call({...base,projectId:'project-stale-schema',operator:'schema-test',action:'list',limit:2,cursor:''})).status,'unavailable');
assert.equal((await call({...base,projectId:'project-b',action:'list',limit:2,cursor:''})).status,'unavailable');
assert.equal((await call({...base,action:'list',limit:2,cursor:'bad'})).status,'invalid');
const unicodeScope = {...base,projectId:'project-unicode',operator:'unicode-test'};
const unicode = await call({...unicodeScope,action:'list',limit:2,cursor:''});
assert.equal(unicode.status,'ok');
assert(unicode.nextCursor.length < 512);
const decoded = JSON.parse(Buffer.from(unicode.nextCursor,'base64url').toString());
assert.deepEqual(Object.keys(decoded).sort(),['createdAt','id','scopeHash']);
assert.match(decoded.scopeHash,/^[0-9a-f]{64}$/);
assert.equal((await call({...unicodeScope,action:'list',limit:2,cursor:unicode.nextCursor})).identities.length,1);
assert.equal((await call({...base,action:'list',limit:2,cursor:unicode.nextCursor})).status,'invalid');
const start=Date.now();
assert.equal((await call({...base,operator:'delayed',action:'list',limit:2,cursor:''})).status,'unavailable');
assert(Date.now()-start < 1700, 'authority deadline did not fire');
const releaseStart=Date.now();
assert.equal((await call({...base,operator:'delayed-release',action:'list',limit:2,cursor:''})).status,'unavailable');
assert(Date.now()-releaseStart < 1700, 'post-read authority deadline did not fire');
assert.equal((await call({...base,action:'list',limit:2,cursor:''})).status,'ok');
const drill = new Client({
  host: '127.0.0.1', port: fixturePort, user: 'postgres', password: 'synthetic',
  database: 'postgres', connectionTimeoutMillis: 1000, statement_timeout: 1000,
});
const fixtureRole = 'mapi_operator';
let terminated = false;
await drill.connect();
const held = call({...base,operator:'terminate-backend',action:'list',limit:2,cursor:''});
try {
  for (let i = 0; i < 30 && !terminated; i++) {
    const { rows } = await drill.query(`SELECT pg_terminate_backend(pid) AS terminated
      FROM pg_stat_activity WHERE datname = current_database() AND usename = $1
      AND application_name = 'mapi_kratos_operator' AND state = 'idle in transaction'`, [fixtureRole]);
    terminated = rows.some(row => row.terminated === true);
    if (!terminated) await new Promise(resolve => setTimeout(resolve, 20));
  }
} finally {
  await drill.end();
}
assert(terminated, 'held operator backend not found');
assert.equal((await held).status,'unavailable', 'terminated transaction released a result');
assert.equal((await call({...base,action:'list',limit:2,cursor:''})).status,'ok');
console.log('PASS private operator binding, stock PostgreSQL, pagination and projection');
