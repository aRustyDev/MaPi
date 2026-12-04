// Local proof only: the stock Fosite handler must authenticate the complete
// authorization code before supplying its signature. This lookup alone does
// not authenticate a code or bind it to a Kratos session.
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
export function stockCodeGrant(pool, scope) {
  if (!scope || !uuid(scope.network) || !id(scope.client) || !id(scope.subject)) throw Error('invalid fixed scope');
  const {network,client,subject} = scope;
  return async signature => {
    if(typeof signature !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(signature)) return null;
    try {
      const result=await pool.query(`SELECT request_id FROM hydra_oauth2_code
        WHERE nid=$1 AND signature=$2 AND client_id=$3 AND subject=$4
          AND active=TRUE AND expires_at IS NOT NULL AND expires_at>timezone('UTC',clock_timestamp())`,[network,signature,client,subject]);
      const grant=result.rows[0]?.request_id;
      return result.rowCount===1 && id(grant) ? grant : null;
    } catch { return null; }
  };
}
