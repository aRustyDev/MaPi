// Local authority experiment. A private binding owns the independent
// connection. The test driver has no method for canceling an attempt.
import pg from 'pg';

export async function postgresFence(port, password) {
  const db = new pg.Client({host:'127.0.0.1',port,user:'kratos',database:'kratos',password,
    statement_timeout:3000,connectionTimeoutMillis:3000});
  await db.connect();
  try {
    await db.query(`
      CREATE TABLE fixture_attempt (
        id uuid PRIMARY KEY, state text NOT NULL CHECK (state IN ('pending','canceled','committed')),
        decision_xid text, expires timestamptz NOT NULL DEFAULT clock_timestamp()+interval '20 seconds'
      );
      CREATE FUNCTION fixture_publish() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        UPDATE fixture_attempt SET state='committed', decision_xid=pg_current_xact_id()::text
          WHERE id=nullif(current_setting('fixture.login_attempt',true),'')::uuid
            AND state='pending' AND expires>clock_timestamp();
        IF NOT FOUND THEN RAISE EXCEPTION 'publication refused'; END IF;
        RETURN NEW;
      END $$;
      -- PostgreSQL runs same-kind triggers in name order. The diagnostic
      -- fixture_deferred barrier must execute before this decision.
      CREATE CONSTRAINT TRIGGER fixture_publish AFTER INSERT ON session_devices
        DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fixture_publish();
    `);
  } catch (error) { await db.end(); throw error; }
  async function read(id) {
    return (await db.query('SELECT state FROM fixture_attempt WHERE id=$1',[id])).rows[0]?.state;
  }
  return {
    async binding(request) {
      if (request.method !== 'POST') return new Response(null,{status:405});
      const id = await request.text();
      if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) return new Response(null,{status:400});
      const path = new URL(request.url).pathname;
      if (path === '/arm') {
        const r = await db.query('INSERT INTO fixture_attempt(id,state) VALUES($1,\'pending\') ON CONFLICT DO NOTHING',[id]);
        return new Response(null,{status:r.rowCount === 1 ? 204 : 409});
      }
      if (path !== '/cancel') return new Response(null,{status:404});
      await db.query("UPDATE fixture_attempt SET state='canceled', decision_xid=pg_current_xact_id()::text WHERE id=$1 AND state='pending'",[id]);
      const state = await read(id);
      return new Response(state ?? '', {status:state ? 200 : 404});
    },
    close:() => db.end(),
  };
}
