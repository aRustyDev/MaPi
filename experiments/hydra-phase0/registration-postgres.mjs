// Private experimental Postgres adapter. The pool and network ID come from the
// trusted issuer configuration, not from an OAuth request or the browser.
const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const valid = value => value?.provider === "kratos" && id(value.registration) && id(value.session);

export const registrationSchema = `
CREATE TABLE IF NOT EXISTS mapi_kratos_registration (
  nid UUID NOT NULL, registration_id TEXT NOT NULL, session_id TEXT NOT NULL,
  grant_id TEXT NOT NULL, cleaned BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (nid, registration_id), UNIQUE (nid, grant_id)
);
CREATE TABLE IF NOT EXISTS mapi_kratos_release_binding (
  nid UUID NOT NULL, registration_id TEXT NOT NULL, binding JSONB NOT NULL,
  PRIMARY KEY (nid, registration_id),
  FOREIGN KEY (nid, registration_id) REFERENCES mapi_kratos_registration(nid, registration_id)
)`;

export function registrationPostgres(pool, network) {
  if (typeof network !== "string" || !/^[0-9a-f-]{36}$/i.test(network)) throw new Error("invalid trusted network");
  async function transaction(fn) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally { client.release(); }
  }
  return {
    async create(binding, code) {
      if (!valid(binding) || typeof code !== "string" || code.length > 4096) throw new Error("invalid registration");
      const dot = code.indexOf(".");
      if (dot < 0 || dot === code.length - 1) throw new Error("invalid code");
      const signature = code.slice(dot + 1);
      return transaction(async client => {
        const found = await client.query("SELECT request_id FROM hydra_oauth2_code WHERE signature = $1 AND nid = $2 FOR UPDATE", [signature, network]);
        const grant = found.rows[0]?.request_id;
        if (found.rowCount !== 1 || !id(grant)) throw new Error("code unavailable");
        await client.query(`INSERT INTO mapi_kratos_registration (nid, registration_id, session_id, grant_id)
          VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [network, binding.registration, binding.session, grant]);
        const existing = await client.query(`SELECT session_id, grant_id, cleaned FROM mapi_kratos_registration
          WHERE nid = $1 AND registration_id = $2 FOR UPDATE`, [network, binding.registration]);
        const row = existing.rows[0];
        if (!row || row.session_id !== binding.session || row.grant_id !== grant || row.cleaned) throw new Error("registration conflict");
      });
    },
    async lookup(binding) {
      if (!valid(binding)) throw new Error("invalid registration");
      const result = await pool.query(`SELECT session_id, grant_id FROM mapi_kratos_registration
        WHERE nid = $1 AND registration_id = $2`, [network, binding.registration]);
      const row = result.rows[0];
      if (!row) return { status: "absent" };
      if (row.session_id !== binding.session) throw new Error("registration conflict");
      return { status: "committed", ...binding, grant: row.grant_id };
    },
    async cleanup(binding) {
      if (!valid(binding) || !id(binding.grant)) throw new Error("invalid cleanup");
      return transaction(async client => {
        // Match create's code-row-before-registration order. The exact grant is
        // supplied by a private trusted registration owner.
        await client.query("SELECT signature FROM hydra_oauth2_code WHERE nid=$1 AND request_id=$2 FOR UPDATE", [network, binding.grant]);
        const result = await client.query(`SELECT grant_id, session_id, cleaned FROM mapi_kratos_registration
          WHERE nid = $1 AND registration_id = $2 FOR UPDATE`, [network, binding.registration]);
        const row = result.rows[0];
        if (!row || row.session_id !== binding.session || row.grant_id !== binding.grant) return false;
        if (!row.cleaned) {
          // Hydra v26.2.0 revokes access/refresh by request_id and network.
          // Also remove the unreleased code for a closed registration.
          for (const table of ["hydra_oauth2_code", "hydra_oauth2_access", "hydra_oauth2_refresh"]) {
            await client.query(`DELETE FROM ${table} WHERE nid = $1 AND request_id = $2`, [network, binding.grant]);
          }
          await client.query("DELETE FROM mapi_kratos_release_binding WHERE nid = $1 AND registration_id = $2", [network, binding.registration]);
          await client.query("UPDATE mapi_kratos_registration SET cleaned = TRUE WHERE nid = $1 AND registration_id = $2", [network, binding.registration]);
        }
        return true;
      });
    },
  };
}
