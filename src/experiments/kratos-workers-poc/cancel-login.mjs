// Local PostgreSQL only. Observe a write on an independent connection before
// interrupting the browser. Never kill a backend to make the rollback pass.
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import pg from 'pg';

async function eventually(check, label) {
  const end = performance.now() + 5000;
  do {
    if (await check()) return;
    await wait(20);
  } while (performance.now() < end);
  throw Error(label);
}

export async function cancelLogin({ browser, base, password, disconnects, port, dbPassword, interruption, bridgeMode, trace }) {
  assert.equal(base, 'http://127.0.0.1:4456');
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
  const db = new pg.Client({ host: '127.0.0.1', port, database: 'kratos', user: 'kratos',
    password: dbPassword, statement_timeout: 3000, connectionTimeoutMillis: 3000 });
  await db.connect();
  try {
    const counts = async () => (await db.query(`
      SELECT (SELECT count(*) FROM sessions)::integer AS sessions,
             (SELECT count(*) FROM session_devices)::integer AS devices`)).rows[0];
    const before = await counts();
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.goto(base + '/self-service/login/browser');
      await page.locator('input[name=identifier]').fill('fixture@example.invalid');
      await page.locator('input[name=password]').fill(password);
      // AFTER INSERT runs inside the login transaction. The backend must
      // have both rows before it can wait for this connection's lock.
      await db.query(`
        CREATE FUNCTION fixture_hold_device() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM sessions WHERE id = NEW.session_id) THEN
            RAISE EXCEPTION 'session missing before device';
          END IF;
          PERFORM pg_advisory_xact_lock(78261222);
          RETURN NEW;
        END $$;
        CREATE TRIGGER fixture_device AFTER INSERT ON session_devices
          FOR EACH ROW EXECUTE FUNCTION fixture_hold_device();
        SELECT pg_advisory_lock(78261222);`);
      const isLogin = r => r.method() === 'POST' && new URL(r.url()).pathname === '/self-service/login';
      let submitted = false, response = false, disconnected = false;
      page.on('request', r => { if (isLogin(r)) submitted = true; });
      page.on('response', r => { if (isLogin(r.request())) response = true; });
      page.on('requestfailed', r => { if (isLogin(r)) disconnected = true; });
      await page.locator('button').click({ noWaitAfter: true });
      let pid;
      await eventually(async () => {
        const { rows } = await db.query(`SELECT pid FROM pg_stat_activity
          WHERE state='active' AND pg_backend_pid() = ANY(pg_blocking_pids(pid))`);
        assert.ok(rows.length <= 1);
        pid = rows[0]?.pid;
        return pid !== undefined;
      }, 'device insert never waited');
      assert.ok(submitted && !response);
      const start = performance.now();
      await (await context.newCDPSession(page)).send('Page.stopLoading');
      await eventually(() => disconnected, 'login cancellation was not observed by Chromium');
      interruption?.resolve(true);
      // A stopped navigation is not an acknowledgement from workerd.
      // Never release the DB barrier on a browser-only signal and call
      // the resulting race a successful pre-commit cancellation.
      let missing;
      try {
        await eventually(() => disconnects.has('caller') && disconnects.has('engine'),
          'request abort missing at Worker boundary');
      } catch (error) { missing = error; }
      console.log(JSON.stringify({ event: 'kratos.local.login.propagation', trace,
        mode: bridgeMode ? 'socket' : interruption ? 'explicit' : 'native',
        caller: disconnects.has('caller'), engine: disconnects.has('engine') }));
      // Release only our own fixture barrier. Wait for the real transaction
      // to exit before checking the outcome from the stock login harness.
      await db.query('SELECT pg_advisory_unlock(78261222)');
      await eventually(async () => {
        const { rows } = await db.query('SELECT xact_start FROM pg_stat_activity WHERE pid=$1', [pid]);
        return !rows.length || rows[0].xact_start === null;
      }, 'login transaction still active');
      const elapsedMs = Math.ceil(performance.now() - start);
      const after = await counts();
      console.log(JSON.stringify({ event: 'kratos.local.login.disconnect', trace, deviceBarrier: true,
        transactionEnded: true, response, elapsedMs,
        sessionsAdded: after.sessions - before.sessions, devicesAdded: after.devices - before.devices }));
      assert.equal(response, false);
      assert.equal((await context.request.get(base + '/sessions/whoami')).status(), 401);
      assert.deepEqual(after, before, 'cancelled login persisted writes');
      if (missing) throw missing;
    } finally { await context.close(); }
  } finally {
    try {
      await db.query('SELECT pg_advisory_unlock_all()');
      await db.query('DROP TRIGGER IF EXISTS fixture_device ON session_devices; DROP FUNCTION IF EXISTS fixture_hold_device()');
    } finally { await db.end(); }
  }
}

// SQLite's synchronous commit cannot yield to the network. Stop the real
// browser while the private comparison is in flight, then separately test
// the last synchronous guard. Do not conflate these two boundaries.
export async function cancelAtComparison({ browser, base, password, disconnects, comparison, nativeProbe, trace }) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(base + '/self-service/login/browser');
    await page.locator('input[name=identifier]').fill('fixture@example.invalid');
    await page.locator('input[name=password]').fill(password);
    const stopped = page.waitForEvent('requestfailed', r => r.method() === 'POST' &&
      new URL(r.url()).pathname === '/self-service/login');
    await page.locator('button').click({ noWaitAfter: true });
    await eventually(() => comparison.entered, 'private comparison not reached');
    const start = performance.now();
    await (await context.newCDPSession(page)).send('Page.stopLoading');
    await stopped;
    try {
      await eventually(() => ['caller','engine','sqlite'].every(k => disconnects.has(k)),
        'request abort missing before SQLite login');
    } finally {
      console.log(JSON.stringify({ event:'kratos.local.sqlite.propagation', trace,
        mode:nativeProbe ? 'native' : 'socket', caller:disconnects.has('caller'),
        engine:disconnects.has('engine'), sqlite:disconnects.has('sqlite'),
        elapsedMs:Math.ceil(performance.now() - start) }));
    }
    comparison.release.resolve();
    assert.equal((await context.request.get(base + '/sessions/whoami')).status(), 401);
    console.log(JSON.stringify({ event: 'kratos.local.login.sqlite', trace,
      mode: nativeProbe ? 'native' : 'socket', caller: true, engine: true, sqlite: true, elapsedMs: Math.ceil(performance.now() - start) }));
  } finally {
    comparison.release.resolve();
    await context.close();
  }
}
