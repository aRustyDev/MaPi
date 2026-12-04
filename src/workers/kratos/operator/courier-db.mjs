import pg from 'pg';

// A fresh connection belongs to one event, and every transaction uses that
// same connection. Throw on any uncertain commit; never retry writes here.
export async function withCourierDatabase(connectionString, work) {
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 2000, query_timeout: 2500, application_name: 'mapi_kratos_courier' });
  let disconnected = false;
  client.on('error', () => { disconnected = true; });
  client.on('end', () => { disconnected = true; });
  try {
    await client.connect();
    const db = {
      transaction: async fn => {
        await client.query('BEGIN');
        try {
          await client.query("SET LOCAL idle_in_transaction_session_timeout = '4s'");
          const value = await fn({ query: (sql, params) => client.query(sql, params) });
          if (disconnected) throw new Error('database connection lost');
          const result = await client.query('COMMIT');
          if (disconnected || result.command !== 'COMMIT') throw new Error('database commit uncertain');
          return value;
        } catch (error) {
          try { await client.query('ROLLBACK'); } catch {}
          throw error;
        }
      },
    };
    return await work(db);
  } finally { try { await client.end(); } catch {} }
}
