// Internal fixed-case readback. The database connection and all scope fields
// are selected by a trusted private composition, never by an OAuth caller.
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const networkId = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
export function fixedGrantReadback(pool, scope) {
  if (!scope || !networkId(scope.network) || !['registration','session','grant','subject','client'].every(k => id(scope[k]))) throw Error('invalid fixed scope');
  const {network, registration, session, grant, subject, client} = scope;
  return async () => {
    try {
      // One statement gives the registration and both token tables one MVCC
      // snapshot. It exposes neither stored tokens nor session data.
      const result = await pool.query(`SELECT r.cleaned,
        (SELECT count(*) FROM hydra_oauth2_access a WHERE a.nid=r.nid AND a.request_id=r.grant_id) AS access_count,
        (SELECT count(*) FROM hydra_oauth2_refresh f WHERE f.nid=r.nid AND f.request_id=r.grant_id) AS refresh_count,
        (SELECT count(*) FROM hydra_oauth2_code c WHERE c.nid=r.nid AND c.request_id=r.grant_id) AS code_count,
        (SELECT count(*) FROM hydra_oauth2_access a WHERE a.nid=r.nid AND a.request_id=r.grant_id AND (a.client_id<>$5 OR a.subject<>$6)) +
        (SELECT count(*) FROM hydra_oauth2_refresh f WHERE f.nid=r.nid AND f.request_id=r.grant_id AND (f.client_id<>$5 OR f.subject<>$6)) +
        (SELECT count(*) FROM hydra_oauth2_code c WHERE c.nid=r.nid AND c.request_id=r.grant_id AND (c.client_id<>$5 OR c.subject<>$6)) AS mismatch
        FROM mapi_kratos_registration r WHERE r.nid=$1 AND r.registration_id=$2 AND r.session_id=$3 AND r.grant_id=$4`, [network,registration,session,grant,client,subject]);
      if(result.rowCount!==1) return 'unavailable';
      const row=result.rows[0];
      if(row.mismatch!=='0') return 'unavailable';
      if(row.cleaned===true && row.access_count==='0' && row.refresh_count==='0' && row.code_count==='0') return 'cleaned';
      if(row.cleaned===false && Number(row.access_count)>0 && Number(row.refresh_count)>0) return 'linked';
      return 'unavailable';
    } catch { return 'unavailable'; }
  };
}
