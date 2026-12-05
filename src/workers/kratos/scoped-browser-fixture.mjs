// LOCAL TEST FIXTURE ONLY: synthetic provisioning, credentials and backend.
import { DurableObject } from 'cloudflare:workers';
import { FixtureRegistry, FixtureOwner, FixtureBindings } from './prototype-scope-fixture.mjs';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
import entry, { PrivateBrowser } from './private-browser.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';
export { FixtureRegistry, FixtureOwner, FixtureBindings };
export class FixtureSessions extends SessionStore {
  count() { return this.sql.exec('SELECT count(*) AS n FROM bindings').one().n; }
}
export class FixtureOwners extends DurableObject {
  constructor(ctx, env) { super(ctx,env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS owners(org TEXT, db TEXT, identifier TEXT, identity_id TEXT, PRIMARY KEY(org,db,identifier))'); }
  seed() { this.ctx.storage.sql.exec("INSERT INTO owners VALUES ('org-a','db-a','member@example.invalid','identity-a'), ('org-b','db-b','foreign@example.invalid','identity-b')"); }
  armRouteChange(origin, lookupNumber) { this.routeChange = {origin, remaining:lookupNumber}; }
  async lookup(org,db,identifier) {
    const row = this.ctx.storage.sql.exec('SELECT org,db,identity_id FROM owners WHERE org=? AND db=? AND identifier=?', org,db,identifier).toArray()[0];
    if (this.routeChange && --this.routeChange.remaining === 0) {
      const origin = this.routeChange.origin; this.routeChange = null;
      await this.env.REGISTRY.getByName('projects').bump(origin);
    }
    return row ? {orgId:row.org, database:row.db, identityId:row.identity_id} : null;
  }
}
export class FixtureKratos extends DurableObject {
  constructor(ctx,env) { super(ctx,env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS metrics(submits INTEGER NOT NULL, sessions INTEGER NOT NULL)'); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS fixture_session_identity(identity_id TEXT NOT NULL)'); if (!ctx.storage.sql.exec('SELECT * FROM fixture_session_identity').toArray().length) ctx.storage.sql.exec("INSERT INTO fixture_session_identity VALUES ('identity-a')"); if (!ctx.storage.sql.exec('SELECT * FROM metrics').toArray().length) ctx.storage.sql.exec('INSERT INTO metrics VALUES (0,0)'); }
  stats() { return this.ctx.storage.sql.exec('SELECT * FROM metrics').one(); }
  revoke() { this.revoked = true; }
  unrevoke() { this.revoked = false; }
  identity(value) { this.ctx.storage.sql.exec('UPDATE fixture_session_identity SET identity_id=?', value); }
  holdWhoami() { this.whoamiGate = { entered: Promise.withResolvers(), resume: Promise.withResolvers() }; }
  waitForWhoami() { return this.whoamiGate.entered.promise; }
  releaseWhoami() { this.whoamiGate.resume.resolve(); this.whoamiGate = null; }
  async fetch(request) {
    const url=new URL(request.url);
    if (url.pathname === '/self-service/login/browser') return new Response(null,{status:303,headers:{location:'/login?flow=12345678-1234-1234-1234-123456789abc','set-cookie':'csrf_token=synthetic; Path=/'}});
    if (url.pathname === '/self-service/login/flows') return Response.json({type:'browser',ui:{nodes:[{attributes:{name:'csrf_token',value:'synthetic'}}]}});
    if (url.pathname === '/self-service/login') {
      this.ctx.storage.sql.exec('UPDATE metrics SET submits=submits+1');
      const data=await request.json();
      if (data.password !== 'synthetic-password') return Response.json({}, {status:400});
      this.ctx.storage.sql.exec('UPDATE metrics SET sessions=sessions+1');
      return Response.json({session:{active:true}}, {headers:{'set-cookie':'ory_kratos_session=synthetic; Path=/'}});
    }
    if (url.pathname === '/sessions/whoami') {
      if (this.revoked) return new Response(null, {status:401});
      const gate = this.whoamiGate;
      if (gate) {
        gate.entered.resolve();
        await gate.resume.promise;
      }
      return Response.json({id:'session-a',active:true,identity:{id:this.ctx.storage.sql.exec('SELECT identity_id FROM fixture_session_identity').one().identity_id},expires_at:new Date(Date.now()+60000).toISOString()});
    }
    return new Response(null,{status:404});
  }
}
// Exercise the production private entry point with local-only fixture dependencies.
export class FixtureBrowser extends PrivateBrowser {
  constructor(ctx,env) {
    const service = env.KRATOS.getByName('backend');
    const owners = env.IDENTITY_OWNERS.getByName('private');
    super(ctx, {...env, KRATOS:service, KRATOS_DATABASE:'db-a', IDENTITY_OWNERS:{async lookup(scope, identifier) { return (await owners.lookup(scope.orgId, scope.database, identifier))?.identityId ?? null; }}});
  }
  async dispatch(request, scope) {
    if (!scope) { try { scope = await resolvePrototypeScope(request, this.dependencies.registry, this.dependencies.bindings); } catch { return new Response(null, {status:403}); } }
    return super.dispatch(request, scope);
  }
}

function check(value,label) { if (!value) throw new Error(label); }
export default { async fetch(request,env) {
  if (new URL(request.url).pathname !== '/run') return new Response(null,{status:404});
  try {
    const registry=env.REGISTRY.getByName('projects'), bindings=env.BINDINGS.getByName('private'), owners=env.IDENTITY_OWNERS.getByName('private');
    const browser=env.BROWSER.getByName('adapter'), backend=env.KRATOS.getByName('backend');
    const a='https://a.example.invalid', b='https://b.example.invalid', stale='https://stale.example.invalid';
    for (const [origin,project,owner] of [[a,'proj_a','a'],[b,'proj_b','b'],[stale,'proj_stale','stale']]) {
      await registry.reserve(origin,owner); await env.NEXTGEN_APPLICATION.getByName(owner).prepare(project); await registry.activate(origin,owner,project);
    }
    await bindings.seed([['proj_a','org-a',a,'a',1],['proj_b','org-b',b,'b',1],['proj_stale','org-a',stale,'stale',1]], [['org-a','db-a','default',1],['org-b','db-b','default',1]]);
    await owners.seed();
    const req=(origin,path,body,cookie='')=>new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});
    const start=async origin=>{ const r=await browser.dispatch(req(origin,'/__nextgen/flows',{project_id:origin===a?'proj_a':origin===stale?'proj_stale':'proj_b',purpose:'login'})); check(r.status===201,'start'); return {id:(await r.json()).id,cookie:r.headers.get('set-cookie').split(';')[0]}; };
    const raceEnv = {...env, KRATOS_DATABASE:'db-a', BROWSER:{getByName: () => ({async dispatch(request, scope) { await registry.bump(a); return browser.dispatch(request, scope); }})}};
    const beforeDispatch = await backend.stats();
    check((await entry.fetch(req(a, '/__nextgen/flows', {project_id:'proj_a',purpose:'login'}), raceEnv)).status === 403, 'changed scope between entry and dispatch');
    check((await backend.stats()).submits === beforeDispatch.submits, 'changed scope dispatched credentials');
    await registry.resetGeneration(a);
    const flow=await start(a), staleFlow=await start(stale);
    const submit=(origin,id,cookie,identifier)=>req(origin,`/__nextgen/flows/${id}/submit`,{action:'submit',fields:{identifier,password:'synthetic-password'}},cookie);
    const before=await backend.stats();
    check((await browser.dispatch(submit(a,flow.id,flow.cookie,'foreign@example.invalid'))).status===400,'foreign identifier');
    check((await browser.dispatch(submit(b,flow.id,flow.cookie,'member@example.invalid'))).status===403,'foreign route');
    check((await browser.dispatch(submit('https://missing.example.invalid',flow.id,flow.cookie,'member@example.invalid'))).status===403,'missing route');
    await registry.bump(stale);
    check((await browser.dispatch(submit(stale,staleFlow.id,staleFlow.cookie,'member@example.invalid'))).status===403,'stale route');
    const after=await backend.stats();
    check(after.submits===before.submits && after.sessions===before.sessions && after.sessions===0,'denied mutation or session');
    for (const project of ['proj_a','proj_b','proj_stale']) {
      check(await env.SESSIONS.getByName(project).count()===0, 'denied continuation for ' + project);
    }
    const allowed=await browser.dispatch(submit(a,flow.id,flow.cookie,'member@example.invalid'));
    check(allowed.status===200,'allowed submission');
    const completed = await allowed.json();
    const exchange = await browser.dispatch(req(a, '/__nextgen/sessions/exchange?project_id=proj_a', {handoff_token:completed.handoff_token}, flow.cookie));
    check(exchange.status === 200, 'exchange');
    const sessionCookie = exchange.headers.get('set-cookie').split(';')[0];
    const entryEnv = {...env, KRATOS_DATABASE:'db-a', BROWSER:{getByName: () => browser}};
    const app = (path='/app/session', cookie=sessionCookie) => entry.fetch(new Request(a + path, {headers:{cookie}}), entryEnv);
    check((await entry.fetch(new Request(a + '/login'), entryEnv)).status === 200, 'entry login');
    check((await app('/app', '')).status === 401, 'entry landing denies missing session');
    check((await app('/app')).status === 200, 'entry landing authorizes live session');
    check((await entry.fetch(new Request(b + '/login'), entryEnv)).status === 403, 'entry denies foreign database');
    await backend.holdWhoami();
    const heldApp = app();
    await Promise.race([backend.waitForWhoami(), heldApp.then(() => { throw new Error('authorization never reached held WhoAmI'); })]);
    try { await registry.bump(a); } finally { await backend.releaseWhoami(); }
    check((await heldApp).status === 403, 'changed registry cannot release authorization');
    await registry.resetGeneration(a);
    check((await app()).status === 200, 'live authorization');
    check((await backend.stats()).sessions===1,'allowed session');
    check(await env.SESSIONS.getByName('proj_a').count()===1,'allowed continuation');
    await backend.revoke();
    check((await app()).status === 401, 'first authorization after revoke');
    await backend.unrevoke();
    const mismatch=await start(a); await backend.identity('wrong-identity');
    check((await browser.dispatch(submit(a,mismatch.id,mismatch.cookie,'member@example.invalid'))).status===503,'mismatched live identity');
    const mismatchStats = await backend.stats();
    check(mismatchStats.submits===2 && mismatchStats.sessions===2,'mismatch did not reach post-submit validation');
    check(await env.SESSIONS.getByName('proj_a').count()===1,'mismatched identity issued continuation');
    const held = await start(a);
    await backend.identity('identity-a');
    await backend.holdWhoami();
    const pending = browser.dispatch(submit(a, held.id, held.cookie, 'member@example.invalid'));
    await Promise.race([backend.waitForWhoami(), pending.then(() => { throw new Error('browser never reached held WhoAmI'); })]);
    const fence = new SessionAuthority(env.SESSIONS);
    const aScope = { projectId:'proj_a', orgId:'org-a', origin:a, generation:1 };
    try {
      if (env.KRATOS_BROWSER_PARALLEL_FLOWS === 'true') await start(a);
      check(await fence.setIdentityEnabled(aScope, 'identity-a', false), 'browser identity disable committed');
      check(await fence.setIdentityEnabled(aScope, 'identity-a', true), 'browser identity re-enable committed');
    } finally { await backend.releaseWhoami(); }
    check((await pending).status === 503, 'previously admitted browser submission released after re-enable');
    check(await env.SESSIONS.getByName('proj_a').count() === 0, 'held submission issued a continuation');
    const fresh = await start(a);
    check((await browser.dispatch(submit(a, fresh.id, fresh.cookie, 'member@example.invalid'))).status === 200, 'fresh browser flow after re-enable');
    check(await env.SESSIONS.getByName('proj_a').count() === 1, 'fresh browser continuation missing');
    const racing=await start(a);
    await backend.holdWhoami();
    const racingSubmit = browser.dispatch(submit(a,racing.id,racing.cookie,'member@example.invalid'));
    await Promise.race([backend.waitForWhoami(), racingSubmit.then(() => { throw new Error('route race never reached held WhoAmI'); })]);
    try {
      if (env.KRATOS_BROWSER_PARALLEL_FLOWS === 'true') await start(a);
      await owners.armRouteChange(a, 1);
    } finally { await backend.releaseWhoami(); }
    check((await racingSubmit).status===503,'route change during final owner lookup');
    check((await registry.resolve(a)).generation===2,'route change was not injected');
    check(await env.SESSIONS.getByName('proj_a').count()===1,'route change issued continuation');
    return Response.json({ok:true,parallelFlows:env.KRATOS_BROWSER_PARALLEL_FLOWS === 'true',cases:['exact entry landing and denial','held authorization scope change denied','entry-to-dispatch scope change denied','held browser admission denied after disable and re-enable','route change during final owner lookup','mismatched live identity denied continuation','owner denial','foreign route','missing route','stale route','no denied dispatch or session','allowed owner and live identity']});
  } catch (error) { return Response.json({error:error.message},{status:500}); }
}};
