// Private W-002 witness. Only Chromium stops navigation. The observer can
// delay a checkpoint but always releases a successful response.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { checkReceipt, checkSQLiteMarks, checkSQLiteReceipt, decide } from './cancellation-verdict.mjs';

async function until(predicate, end) {
  while (performance.now() < end) {
    if (await predicate()) return true;
    await wait(10);
  }
  return false;
}

function closeWait() {
  try {
    return execFileSync('netstat',['-an','-p','tcp'],{encoding:'utf8',timeout:1000})
      .split('\n').some(row => /127\.0\.0\.1\.4456\s+127\.0\.0\.1\.\d+\s+CLOSE_WAIT/.test(row));
  } catch { return null; }
}

async function authority({sqliteMode,fixtureFetch,restartRuntime,port,dbPassword,witness}) {
  if (sqliteMode) return {
    read:witness,
    async restart() {
      const id = async () => (await fixtureFetch('/__fixture/instance')).json();
      const prior = await id();
      assert.equal((await fixtureFetch('/__fixture/restart',{method:'POST'})).status,204);
      assert.notEqual(await id(),prior);
    },
    idle: () => true,
  };
  const db = new pg.Client({host:'127.0.0.1', port, user:'kratos', database:'kratos',
    password:dbPassword, connectionTimeoutMillis:3000, statement_timeout:3000});
  await db.connect();
  return {
    async read() {
      const {rows} = await db.query('SELECT s.id,s.active,count(d.id)::int AS devices FROM sessions s LEFT JOIN session_devices d ON s.id=d.session_id GROUP BY s.id ORDER BY s.id');
      const creds = await db.query('SELECT id,config FROM identity_credentials ORDER BY id');
      return {sessions:rows.length,devices:(await db.query('SELECT count(*)::int AS n FROM session_devices')).rows[0].n,
        complete:rows.every(r => r.devices === 1), ids:rows.map(r => r.id), active:rows.filter(r => r.active).map(r => r.id),
        credential:creds.rowCount ? JSON.stringify(creds.rows) : null};
    },
    async receipt(id) {
      // Read each terminal decision from a new connection after settlement.
      const reader = new pg.Client({host:'127.0.0.1', port, user:'kratos', database:'kratos',
        password:dbPassword, connectionTimeoutMillis:3000, statement_timeout:3000});
      await reader.connect();
      try {
        const {rows} = await reader.query('SELECT state, decision_xid FROM fixture_attempt WHERE id=$1', [id]);
        return rows[0] ?? null;
      } finally { await reader.end(); }
    },
    async hold() {
      await db.query(`CREATE FUNCTION fixture_deferred() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN PERFORM pg_advisory_xact_lock(78261223); RETURN NEW; END $$;
        CREATE CONSTRAINT TRIGGER fixture_deferred AFTER INSERT ON session_devices
        DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fixture_deferred();
        SELECT pg_advisory_lock(78261223)`);
    },
    async committing() {
      const r = await db.query(`SELECT count(*)::int AS n FROM pg_stat_activity
        WHERE state='active' AND lower(query) LIKE 'commit%' AND pg_backend_pid()=ANY(pg_blocking_pids(pid))`);
      return r.rows[0].n === 1;
    },
    release: () => db.query('SELECT pg_advisory_unlock(78261223)'),
    remove: () => db.query('DROP TRIGGER fixture_deferred ON session_devices; DROP FUNCTION fixture_deferred()'),
    async idle() {
      const r = await db.query(`SELECT count(*)::int AS n FROM pg_stat_activity
        WHERE datname=current_database() AND pid<>pg_backend_pid() AND xact_start IS NOT NULL`);
      return r.rows[0].n === 0;
    },
    restart: () => restartRuntime(),
    close: () => db.end(),
  };
}

export function matrix(profile) {
  const h2 = profile.startsWith('h2-'), fenced = profile.endsWith('-fenced');
  let current;
  function observe(step, details = {}) {
    if (!current) return;
    current.events.push({step, ms:Math.ceil(performance.now()-current.start), ...details});
    if (step === current.hold) current.arrived.resolve(true);
  }
  function begin(hold) {
    current = {id:randomUUID(), start:performance.now(), events:[], hold, arrived:Promise.withResolvers(), release:Promise.withResolvers()};
    return current;
  }
  async function probe(request) {
    const step = new URL(request.url).pathname.slice(1);
    const a = current;
    if (step === 'open') return new Response(a?.id ?? '');
    if (!a || request.headers.get('x-trace') !== a.id) return new Response(null,{status:409});
    if (!['fence-canceled','fence-committed','fence-missing','before','between','precommit','committed','go-canceled','host-canceled','drained','sqlite-authorized','sqlite-last-check','sqlite-transaction-return'].includes(step))
      return new Response(null,{status:400});
    if (step === 'drained') {
      const {openSockets,wasmBytes} = await request.json();
      a.resources = {openSockets,wasmBytes};
    }
    const details = step.startsWith('sqlite-') ? await request.json() : {};
    if (step.startsWith('sqlite-') && (!Number.isSafeInteger(details.ordinal) || details.ordinal < 1)) {
      return new Response(null,{status:400});
    }
    observe(step,details);
    if (step === a.hold) {
      // A lost driver must never strand a guest or authorize publication.
      const timeout = setTimeout(() => a.release.resolve(false), Math.max(0,a.start+20000-performance.now()));
      try {
        if (await a.release.promise !== true) return new Response(null,{status:503});
      } finally { clearTimeout(timeout); }
    }
    return new Response(null,{status:204});
  }
  async function verifier() {
    observe('verifier-aborted');
    return new Response(null,{status:204});
  }
  const log = (event,record) => console.log(JSON.stringify({event:'kratos.local.'+event,profile,...record}));

  async function run(options) {
    const {browser,base,password,sqliteMode,login,revokeBase} = options;
    const db = await authority(options);
    const who = context => context.request.get(base + '/sessions/whoami');
    async function healthy(context) {
      const res = await who(context);
      assert.equal(res.status(),200);
      return (await res.json()).id;
    }
    async function recovery(kind) {
      const a = begin(kind);
      try {
        const context = await login();
        const id = await healthy(context);
        observe('validated');
        assert.ok(a.events.some(e => e.step === 'committed') && a.resources?.openSockets === 0);
        return {context,id,trace:a.id};
      } finally {
        log('recovery',{trace:a.id,kind,events:a.events,resources:a.resources});
        current = undefined;
      }
    }
    let neighbor;
    try {
      neighbor = await recovery('baseline');
      const barriers = ['compare-start','before',...(profile.endsWith('-sqlite') ? [] : ['between','precommit']),
        ...(!sqliteMode ? ['commit-in-flight'] : []),'committed'];
      for (const hold of barriers) {
        const before = await db.read();
        assert.ok(before.complete && before.credential && before.active.includes(neighbor.id));
        const context = await browser.newContext();
        const race = hold === 'commit-in-flight', late = hold === 'committed';
        try {
          const page = await context.newPage();
          await page.goto(base + '/self-service/login/browser');
          await page.locator('input[name=identifier]').fill('fixture@example.invalid');
          await page.locator('input[name=password]').fill(password);
          const client = await context.newCDPSession(page);
          const loginPost = r => r.method() === 'POST' && new URL(r.url()).pathname === '/self-service/login';
          let replied = false;
          page.on('response',r => { if (loginPost(r.request())) replied = true; });
          page.on('requestfailed',r => { if (loginPost(r)) observe('browser-failed'); });
          if (race) await db.hold();
          const a = begin(hold);
          const seen = step => a.events.some(e => e.step === step);
          const click = page.locator('button').click({noWaitAfter:true,timeout:5000})
            .catch(() => a.arrived.resolve(false));
          const timer = setTimeout(() => a.arrived.resolve(false),5000);
          const reached = await (race ? until(db.committing,a.start+5000) : a.arrived.promise);
          clearTimeout(timer);
          if (!reached || replied) {
            log('missed',{hold,reached,replied,events:a.events});
            throw Error('login barrier missed');
          }
          const stop = performance.now();
          observe('stop');
          await client.send('Page.stopLoading');
          await click;
          const halfClosed = h2 ? null : closeWait();
          const required = ['browser-failed','caller','engine','host-canceled','go-canceled',
            ...(fenced ? [late ? 'fence-committed' : 'fence-canceled'] : []), ...(sqliteMode ? ['sqlite'] : []), ...(h2 ? ['h2-cancel','upstream-reset'] : [])];
          const ack = await until(() => required.every(seen),stop+5000);
          const ackMs = Math.ceil(performance.now()-stop);
          const stillHeld = race && await db.committing();
          observe('release');
          a.release.resolve(true);
          if (race) await db.release();
          const drained = await until(() => a.resources && seen('compare-end') && db.idle(),a.start+20000);
          const elapsedMs = Math.ceil(performance.now()-a.start);
          if (race) await db.remove();
          const after = await db.read();
          // This independent connection observes the durable fence decision; a
          // transaction ID identifies the decision but is not a wall clock.
          const receipt = fenced ? await db.receipt(a.id) : null;
          const sqliteReceipt = profile.endsWith('-staged')
            ? after.receipts?.includes(a.id) : undefined;
          const delta = after.sessions-before.sessions, devices = after.devices-before.devices;
          const added = after.ids.filter(id => !before.ids.includes(id));
          const unchanged = before.credential === after.credential && before.ids.every(id =>
            after.ids.includes(id) && before.active.includes(id) === after.active.includes(id));
          const exact = after.complete && unchanged && delta === devices && added.length === delta;
          const bounded = drained && elapsedMs <= 20000 && a.resources.openSockets === 0 &&
            a.resources.wasmBytes > 0 && a.resources.wasmBytes <= 128 * 1024 * 1024;
          const browserDenied = (await who(context)).status() === 401;
          const healthyNeighbor = (await healthy(neighbor.context)) === neighbor.id;
          const index = step => a.events.findIndex(e => e.step === step);
          const duringCompare = hold !== 'compare-start' || index('compare-end') > index('stop');
          const propagation = ack && ackMs <= 5000 && duringCompare;
          const observedVerdict = decide({hold,events:a.events,exact,bounded,browserDenied,healthyNeighbor,
            replied,delta,active:after.active.includes(added[0]),propagation,stillHeld,fenced});
          let verdict = fenced ? checkReceipt(observedVerdict, receipt) : observedVerdict;
          if (profile.endsWith('-staged')) {
            verdict = checkSQLiteReceipt(verdict, sqliteReceipt);
            verdict = checkSQLiteMarks(verdict, a.events);
          }
          log('matrix',{hold,trace:a.id,verdict,propagation,ackMs,halfClosed,stillHeld,
            elapsedMs,bounded,drained,resources:a.resources,delta,devices,unchanged,exact,browserDenied,healthyNeighbor,replied,receipt,sqliteReceipt,events:a.events});
          current = undefined;
          if (verdict === 'failed') process.exitCode = 1;
          if (verdict === 'unqualified' && !process.exitCode) process.exitCode = 2;
          if (!drained) throw Error('outstanding work, quarantine fixture');
          // No blind retries for a committed or indeterminate login.
          const retry = verdict === 'canceled' ? await recovery('retry') : null;
          try {
            const expected = await db.read();
            assert.equal(expected.sessions,after.sessions + Number(Boolean(retry)));
            assert.equal(expected.devices,after.devices + Number(Boolean(retry)));
            await db.restart();
            const restored = await db.read();
            assert.ok(restored.complete && restored.credential === before.credential);
            assert.ok(restored.ids.join() === expected.ids.join(), 'session membership drifted');
            assert.ok(restored.active.join() === expected.active.join(), 'active membership drifted');
            if (profile.endsWith('-staged')) {
              assert.deepEqual(restored.receipts, expected.receipts, 'receipt membership drifted');
            }
            if (fenced) assert.deepEqual(await db.receipt(a.id), receipt, 'fence receipt drifted');
            if (retry) assert.ok(await healthy(retry.context) === retry.id && restored.active.includes(retry.id));
            assert.ok(await healthy(neighbor.context) === neighbor.id);
            assert.equal((await who(context)).status(),401);
            log('restart',{hold,trace:a.id,retry:Boolean(retry),preserved:true});
          } finally { await retry?.context.close(); }
        } finally {
          current?.release.resolve();
          current = undefined;
          await context.close();
        }
      }
      const fresh = await recovery('revoke-control');
      try {
        assert.equal((await fetch(revokeBase+'/sessions/'+fresh.id,{method:'DELETE'})).status,204);
        assert.equal((await who(fresh.context)).status(),401);
        assert.ok(await healthy(neighbor.context) === neighbor.id);
        log('revocation',{trace:fresh.trace,denied:true,neighbor:true});
      } finally { await fresh.context.close(); }
    } finally { await neighbor?.context.close(); await db.close?.(); }
  }
  return {observe,probe,verifier,run,trace:() => current?.id};
}
