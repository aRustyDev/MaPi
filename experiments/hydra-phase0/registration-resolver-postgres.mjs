// Private fixture adapter. Its caller must already have authenticated the
// Kratos scope and handle and selected the registration server-side.
export const releaseBindingSchema = `
CREATE TABLE IF NOT EXISTS mapi_kratos_release_binding (
  nid UUID NOT NULL, registration_id TEXT NOT NULL, binding JSONB NOT NULL,
  PRIMARY KEY (nid, registration_id),
  FOREIGN KEY (nid, registration_id) REFERENCES mapi_kratos_registration(nid, registration_id)
)`;
const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
export function registrationResolverPostgres(pool, network) {
  if (typeof network !== "string" || !/^[0-9a-f-]{36}$/i.test(network)) throw new Error("invalid trusted network");
  return {
    async bind(registration, session, binding) {
      if (!id(registration) || !id(session) || !binding || typeof binding !== "object") throw new Error("invalid private binding");
      const encoded = JSON.stringify(binding);
      if (!encoded || encoded.length > 4096) throw new Error("invalid private binding");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const intent = await client.query(`SELECT grant_id FROM mapi_kratos_registration
          WHERE nid=$1 AND registration_id=$2 AND session_id=$3 AND cleaned=FALSE FOR UPDATE`, [network, registration, session]);
        if (intent.rowCount !== 1) throw new Error("registration unavailable");
        const result = await client.query(`INSERT INTO mapi_kratos_release_binding (nid, registration_id, binding)
          VALUES ($1, $2, $3::jsonb) ON CONFLICT DO NOTHING`, [network, registration, encoded]);
        const existing = await client.query(`SELECT 1 FROM mapi_kratos_release_binding
          WHERE nid=$1 AND registration_id=$2 AND binding=$3::jsonb`, [network, registration, encoded]);
        if (existing.rowCount !== 1) throw new Error("binding conflict");
        await client.query("COMMIT");
        return { grant: intent.rows[0].grant_id, inserted: result.rowCount === 1 };
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally { client.release(); }
    },
    async lookup(session, grant) {
      if (!id(session) || !id(grant)) throw new Error("invalid mapping");
      const result = await pool.query(`SELECT r.registration_id, b.binding FROM mapi_kratos_registration r
        JOIN mapi_kratos_release_binding b ON b.nid=r.nid AND b.registration_id=r.registration_id
        WHERE r.nid=$1 AND r.session_id=$2 AND r.grant_id=$3 AND r.cleaned=FALSE`, [network, session, grant]);
      const row = result.rows[0];
      return row ? { provider: "kratos", registration: row.registration_id, session, grant, binding: row.binding } : null;
    },
  };
}
