import { SessionAuthority, SessionStore } from './session-authority.mjs';
import { checkReleaseAuthority } from './release-authority.mjs';
export { SessionStore };

function check(condition, label) {
  if (!condition) throw new Error(label);
}

async function verifyIdentityFence(namespace) {
  const run = crypto.randomUUID();
  const a = { projectId: `fence-a-${run}`, orgId: 'org-a', generation: 1, origin: 'https://a.example' };
  const b = { projectId: `fence-b-${run}`, orgId: 'org-b', generation: 1, origin: 'https://b.example' };
  const identity = 'subject';
  const reads = new Map();
  const gates = new Map();
  const fenceTimings = [];
  const authority = new SessionAuthority(namespace, async (_scope, credential) => {
    reads.set(credential, (reads.get(credential) || 0) + 1);
    const gate = gates.get(credential);
    if (gate) {
      gate.entered.resolve();
      await gate.resume.promise;
    }
    return Response.json({ active: true, id: credential,
      identity: { id: credential === 'neighbor' ? 'neighbor-identity' : identity, state: 'active' },
      expires_at: '2099-01-01T00:00:00Z' });
  }, {timings:true,timingSink: record => fenceTimings.push(record)});
  const bind = async (scope, credential, admission) => authority.consume(scope, await authority.issue(scope, credential, admission));
  const old = await bind(a, 'old');
  const neighbor = await bind(a, 'neighbor');
  const foreign = await bind(b, 'foreign');
  const unconsumed = await authority.issue(a, 'unconsumed');
  check((await authority.authenticate(a, old)).status === 'active', 'historical allow');
  check(reads.get('old') === 2, 'live read on issue and authentication');
  check(await authority.setIdentityEnabled(a, identity, true) === false, 'initial enable is idempotent');
  const admitted = await authority.admitIdentity(a, identity);
  const hold = (credential, operation) => {
    const entered = Promise.withResolvers();
    const resume = Promise.withResolvers();
    gates.set(credential, { entered, resume });
    const result = operation();
    const waiting = Promise.race([entered.promise, result.then(() => { throw new Error('operation never reached live WhoAmI'); })]);
    return { waiting, resume, result };
  };
  const validating = hold('old', () => authority.authenticate(a, old));
  const submitting = hold('admitted', () => authority.issue(a, 'admitted', admitted).then(() => 'released', error => error.message));
  await Promise.all([validating.waiting, submitting.waiting]);
  try {
    check(await authority.setIdentityEnabled(a, identity, false) === true, 'disable committed');
    check(await authority.setIdentityEnabled(a, identity, false) === false, 'repeat disable is idempotent');
    check(await authority.admitIdentity(a, identity) === null, 'new admission while disabled');
    check(await authority.consume(a, unconsumed) === null, 'old continuation while disabled');
    check((await authority.authenticate(a, old)).status === 'unauthenticated', 'old handle while disabled');
    check((await authority.authenticate(a, neighbor)).status === 'active', 'same-project neighbor remains active');
    check((await authority.authenticate(b, foreign)).status === 'active', 'other project with same identity ID remains active');
    check(await authority.setIdentityEnabled(a, identity, true) === true, 're-enable committed');
    check(await authority.setIdentityEnabled(a, identity, true) === false, 'repeat re-enable is idempotent');
  } finally {
    validating.resume.resolve();
    submitting.resume.resolve();
  }
  check((await validating.result).status === 'unauthenticated', 'stale live read denied after re-enable');
  check(fenceTimings.some(row => row.boundary === 14 && row.rejected === 1), 'held release denial counted');
  check(!JSON.stringify(fenceTimings).includes('subject'), 'session identifier leaked into timing');
  check(await submitting.result === 'session admission changed', 'held admission denied after re-enable');
  check((await authority.authenticate(a, old)).status === 'unauthenticated', 'old handle remains denied');
  check(await authority.consume(a, unconsumed) === null, 'old continuation remains denied');
  const fresh = await bind(a, 'fresh', await authority.admitIdentity(a, identity));
  check((await authority.authenticate(a, fresh)).status === 'active', 'fresh login works');
  const inventory = await authority.listIdentity(a, identity);
  check(inventory.status === 'ok' && inventory.sessions.length === 1 && inventory.sessions[0].id === 'fresh', 'exact fresh inventory');
  const listingHandle = await bind(a, 'listing', await authority.admitIdentity(a, identity));
  const listing = hold('fresh', () => authority.listSelf(a, listingHandle));
  await listing.waiting;
  try { check(await authority.revoke(a, listingHandle), 'self-list handle revoked'); }
  finally { listing.resume.resolve(); }
  check((await listing.result).status === 'unauthenticated', 'revoked handle cannot finish self-list');
  const privateListing = hold('fresh', () => authority.listIdentity(a, identity));
  await privateListing.waiting;
  try { check(await authority.revoke(a, fresh), 'inventory candidate revoked'); }
  finally { privateListing.resume.resolve(); }
  const remaining = await privateListing.result;
  check(remaining.status === 'ok' && remaining.sessions.length === 0, 'private list omits candidate revoked during WhoAmI');
  check((await authority.authenticate(a, neighbor)).status === 'active', 'neighbor remains active after re-enable');
  check((await authority.authenticate(b, foreign)).status === 'active', 'other project remains active after re-enable');
  return { status: 'ok' };
}

async function verifyBrowserProjectionFence(namespace) {
  const scope = {projectId:crypto.randomUUID(), orgId:'org', origin:'https://example.invalid', generation:1};
  const stockReads = [];
  const entered = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const records = [];
  let proofReads = 0;
  const authority = new SessionAuthority(namespace, async (_scope, cookie) => {
    stockReads.push(cookie);
    return Response.json({
      active:true, id:cookie, identity:{id:'subject',state:'active'},
      expires_at:'2099-01-01T00:00:00Z',
    });
  }, {
    timings:true, timingSink: record => records.push(record),
    browserProof: async (_scope, binding) => {
      proofReads++;
      if (binding.sessionId === 'fallback') return {status:'fallback'};
      entered.resolve();
      await resume.promise;
      return {status:'active', expiresAtMs:Date.parse('2099-01-01T00:00:00Z')};
    },
  });
  const held = await authority.consume(scope, await authority.issue(scope, 'held'));
  const fallback = await authority.consume(scope, await authority.issue(scope, 'fallback'));
  const ordinary = await authority.authenticate(scope, held);
  check(ordinary.status === 'active' && ordinary.session.id === 'held' && proofReads === 0, 'ordinary caller retains stock result');
  const withFallback = await authority.authenticateBrowser(scope, fallback);
  check(withFallback.status === 'active' && Object.keys(withFallback).length === 1 && stockReads.at(-1) === 'fallback', 'browser stock fallback only returns status');
  const browser = authority.authenticateBrowser(scope, held);
  await Promise.race([entered.promise, browser.then(() => { throw Error('proof was skipped'); })]);
  try { check(await authority.revoke(scope, held), 'held handle revocation'); }
  finally { resume.resolve(); }
  check((await browser).status === 'unauthenticated', 'active proof cannot release a revoked local handle');
  check(stockReads.length === 4 && proofReads === 2, 'projection and stock paths stay distinct');
  check(records.some(record => record.boundary === 15 && record.observed === 1), 'private proof measured');
  check(records.some(record => record.boundary === 14 && record.rejected === 1), 'final projection fence rejection measured');
  return {status:'ok'};
}

async function verifyBrowserTiming(namespace) {
  const scope={projectId:crypto.randomUUID(),orgId:'org',origin:'https://example.invalid',generation:1};
  const records=[];let stockReads=0,stockMode='active';
  const authority=new SessionAuthority(namespace,async(_scope,cookie)=>{
    stockReads++;
    if(cookie==='fallback' && stockMode==='denied')return new Response(null,{status:401});
    if(cookie==='fallback' && stockMode==='failed')return new Response(null,{status:503});
    return Response.json({active:true,id:cookie,identity:{id:'identity',state:'active'},expires_at:'2099-01-01T00:00:00Z'});
  },{timings:true,timingSink:record=>records.push(record),browserProof:async(_scope,binding)=>{
    if(binding.sessionId.startsWith('fallback'))return {status:'fallback'};
    if(binding.sessionId==='denied')return {status:'unauthenticated'};
    if(binding.sessionId==='failed')return {status:'unavailable'};
    return {status:'active',expiresAtMs:Date.parse('2099-01-01T00:00:00Z')};
  }});
  // Issue with the normal stock path; override its status only after binding.
  const bind=async cookie=>authority.consume(scope,await authority.issue(scope,cookie));
  const active=await bind('active'),fallback=await bind('fallback'),denied=await bind('denied'),failed=await bind('failed');
  records.length=0;stockReads=0;
  async function run(handle,expected,proofRejected,fallbackCount,fallbackRejected=0,fallbackFailed=0,proofFailed=0) {
    const before=records.length;const result=await authority.authenticateBrowser(scope,handle);check(result.status===expected,'browser timing status');
    const rows=records.slice(before),proof=rows.find(row=>row.boundary===15),stock=rows.find(row=>row.boundary===16);
    check(proof?.count===1 && proof.rejected===proofRejected && proof.failed===proofFailed,'proof timing classification');
    check(stock?.count===fallbackCount && stock.rejected===fallbackRejected && stock.failed===fallbackFailed,'fallback timing classification');
  }
  await run(active,'active',0,0);await run(fallback,'active',0,1);await run(denied,'unauthenticated',1,0);await run(failed,'unavailable',0,0,0,0,1);
  stockMode='denied';await run(fallback,'unauthenticated',0,1,1);stockMode='failed';await run(fallback,'unavailable',0,1,0,1);
  check(stockReads===3,'only fallback consulted stock');
  const before=records.length;await authority.authenticate(scope,active);
  const stock=records.slice(before).find(row=>row.boundary===16);
  check(stock?.count===1 && stock.failed===0 && stock.rejected===0,'default stock read timing');
  const deniedBefore=records.length;stockMode='denied';
  check((await authority.authenticate(scope,fallback)).status==='unauthenticated','stock denial');
  check(records.slice(deniedBefore).find(row=>row.boundary===16)?.rejected===1,'stock denial counted');
  const failedBefore=records.length;stockMode='failed';
  check((await authority.authenticate(scope,fallback)).status==='unavailable','stock failure');
  check(records.slice(failedBefore).find(row=>row.boundary===16)?.failed===1,'stock failure counted');
  stockMode='active';check((await authority.authenticate(scope,fallback)).status==='active','stock recovery');
  const silent=[];const disabled=new SessionAuthority(namespace,async(_scope,cookie)=>Response.json({active:true,id:cookie,identity:{id:'identity',state:'active'},expires_at:'2099-01-01T00:00:00Z'}),{timings:false,timingSink:row=>silent.push(row),browserProof:async()=>({status:'fallback'})});
  const silentHandle=await disabled.consume(scope,await disabled.issue(scope,'silent'));check((await disabled.authenticateBrowser(scope,silentHandle)).status==='active' && silent.length===0,'disabled timings emit no records');
  for(const row of records) {
    check(JSON.stringify(Object.keys(row).sort())===JSON.stringify(['boundary','count','duration_ms','event','failed','observed','rejected','supported']),'numeric record fields');
    for(const [key,value] of Object.entries(row))if(key!=='event')check(Number.isFinite(value),'non-numeric timing value');
  }
  check(!JSON.stringify(records).includes('fallback') && !JSON.stringify(records).includes('identity'),'timing input leaked');
  return {status:'ok'};
}

export default { async fetch(request, env) {
  const body = await request.json();
  const authority = new SessionAuthority(env.SESSIONS, async (_scope, cookie) => {
    if (body.failure) return new Response(null, {status: body.failure});
    return Response.json({active: body.active !== false, id: cookie, identity: {id: 'identity-1', state: body.identityState ?? 'active'}, expires_at: body.expiresAt ?? '2099-01-01T00:00:00Z'});
  });
  try {
    if (body.action === 'timingCheck') {
      const records = [];
      const timed = new SessionAuthority(env.SESSIONS, async (_scope, cookie) => Response.json({active:true, id:cookie, identity:{id:'identity-1',state:'active'}, expires_at:'2099-01-01T00:00:00Z'}), {timings:true,timingSink: record => records.push(record)});
      const active = (await timed.authenticate(body.scope, body.token)).status;
      const missing = (await timed.authenticate(body.scope, '0'.repeat(64))).status;
      const unavailable = new SessionAuthority({idFromName: () => 'ignored', get: () => ({lookup: async () => {throw Error('synthetic-sensitive-error');}})}, () => {}, {timings:true,timingSink: record => records.push(record)});
      const failed = (await unavailable.authenticate(body.scope, body.token)).status;
      return Response.json({active,missing,failed,records});
    }
    if (body.action === 'verifyIdentityFence') return Response.json(await verifyIdentityFence(env.SESSIONS));
    if (body.action === 'verifyBrowserProjectionFence') return Response.json(await verifyBrowserProjectionFence(env.SESSIONS));
    if (body.action === 'verifyBrowserTiming') return Response.json(await verifyBrowserTiming(env.SESSIONS));
    if (body.action === 'issue') return Response.json(await authority.issue(body.scope, body.credential || 'synthetic-session-1'));
    if (body.action === 'consume') return Response.json(await authority.consume(body.scope, body.token));
    if (body.action === 'listSelf') return Response.json(await authority.listSelf(body.scope, body.token, body.options));
    if (body.action === 'listIdentity') return Response.json(await authority.listIdentity(body.scope, body.identityId, body.options));
    if (body.action === 'authenticate') return Response.json(await authority.authenticate(body.scope, body.token));
    if (body.action === 'releaseCheck') return Response.json(await checkReleaseAuthority(authority, { scope: body.scope, handle: body.token, sessionId: body.sessionId, identityId: body.identityId }));
    if (body.action === 'revoke') return Response.json(await authority.revoke(body.scope, body.token));
  } catch (error) { return Response.json({ error: error.message }, {status: 500}); }
  return new Response(null, {status: 400});
}};
