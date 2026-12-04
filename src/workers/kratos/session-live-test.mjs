// Fixture only: starts with a separately provisioned stock Kratos server.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const publicURL='http://127.0.0.1:19333', admin='http://127.0.0.1:19334', worker='http://127.0.0.1:18978';
const scope={projectId:'fixture-a',orgId:'org-a',generation:1,origin:'https://a.example'};
const json=async (url,options={})=>{const r=await fetch(url,options); if(!r.ok) throw Error(`fixture HTTP ${r.status}`); return r.json()};
const post=(body)=>({method:'POST',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify(body)});
const call=(action,data={})=>json(worker,post({action,scope,...data}));
const password='fixture-Password-0987654321!';
async function identity(email) { return json(`${admin}/identities`,post({schema_id:'default',traits:{email},credentials:{password:{config:{password}}}})); }
async function login(email) {
  const flow=await json(`${publicURL}/self-service/login/api`);
  return json(`${publicURL}/self-service/login?flow=${flow.id}`,post({method:'password',identifier:email,password}));
}
if(process.argv[2]==='create'){
  const suffix=crypto.randomUUID();
  const email=`session-${suffix}@example.invalid`;
  const id=await identity(email); const empty=await identity(`empty-${suffix}@example.invalid`);
  const a=await login(email), b=await login(email), foreign=await login(email);
  const foreignScope={...scope,projectId:'foreign'};
  const foreignContinuation=await call('issue',{scope:foreignScope,credential:foreign.session_token});
  await call('consume',{scope:foreignScope,token:foreignContinuation});
  await writeFile('/private/tmp/kratos-session-live/identities.json',JSON.stringify({id:id.id,empty:empty.id,foreign:foreign.session.id}),{mode:0o600});
  for(const [name,session] of [['a',a],['b',b]]){
    const continuation=await call('issue',{credential:session.session_token});
    const handle=await call('consume',{token:continuation});
    const active=await call('authenticate',{token:handle});
    assert.equal(active.status,'active'); assert.equal(active.session.id,session.session.id);
    assert.equal((await call('authenticate',{scope:{...scope,projectId:'foreign'},token:handle})).status,'unauthenticated');
    assert.equal((await call('authenticate',{token:'0'.repeat(64)})).status,'unauthenticated');
    await writeFile(`/private/tmp/kratos-session-live/${name}.json`,JSON.stringify({handle,id:session.session.id,credential:session.session_token}),{mode:0o600});
  }
  const aRecord=JSON.parse(await readFile('/private/tmp/kratos-session-live/a.json'));
  const bRecord=JSON.parse(await readFile('/private/tmp/kratos-session-live/b.json'));
  const self=await call('listSelf',{token:aRecord.handle});
  assert.deepEqual(self.sessions.map(x=>x.id),[bRecord.id]);
  const full=await call('listIdentity',{identityId:id.id});
  assert.deepEqual(full.sessions.map(x=>x.id).sort(),[aRecord.id,bRecord.id].sort());
  assert.equal(full.sessions.some(x=>x.id===foreign.session.id),false);
  assert.deepEqual((await call('listIdentity',{identityId:empty.id})).sessions,[]);
  const first=await call('listIdentity',{identityId:id.id,options:{limit:1}});
  const second=await call('listIdentity',{identityId:id.id,options:{limit:1,cursor:first.nextCursor}});
  assert.deepEqual([...first.sessions,...second.sessions].map(x=>x.id).sort(),[aRecord.id,bRecord.id].sort());
  assert.equal(second.nextCursor,null);
  assert.equal(JSON.stringify(full).includes(aRecord.credential),false);
  assert.equal(JSON.stringify(full).includes(aRecord.handle),false);
  console.log('live Kratos sessions and scoped inventory bound to workerd SQLite');
}else{
  const a=JSON.parse(await readFile('/private/tmp/kratos-session-live/a.json')); const b=JSON.parse(await readFile('/private/tmp/kratos-session-live/b.json'));
  assert.equal((await call('authenticate',{token:a.handle})).status,'active');
  assert.equal((await fetch(`${admin}/sessions/${a.id}`,{method:'DELETE'})).status,204);
  assert.equal((await fetch(`${publicURL}/sessions/whoami`,{headers:{'x-session-token':a.credential}})).status,401);
  assert.equal((await call('authenticate',{token:a.handle})).status,'unauthenticated');
  assert.equal((await call('authenticate',{token:b.handle})).status,'active');
  const ids=JSON.parse(await readFile('/private/tmp/kratos-session-live/identities.json'));
  assert.deepEqual((await call('listSelf',{token:b.handle})).sessions,[]);
  assert.deepEqual((await call('listIdentity',{identityId:ids.id})).sessions.map(x=>x.id),[b.id]);
  assert.deepEqual((await call('listIdentity',{identityId:ids.empty})).sessions,[]);
  console.log('restart persistence, live revocation and neighbor passed');
}
