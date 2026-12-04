// Stock Kratos v26.2.0 courier.MessageStatusQueued. This scan does not claim
// messages: delivery must independently coordinate ownership and eligibility.
const QUEUED = 1;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PAGE = 100;

// db.query follows the PostgreSQL client interface and returns { rows }.
// Repeat sweeps from the beginning: concurrent inserts behind a cursor are
// intentionally picked up by the next sweep. Never put message contents in a
// wakeup or logs.
export async function scanQueuedCourierIds(db, { networkId, after = null, limit = MAX_PAGE }) {
  if (!UUID.test(networkId) || (after !== null && !UUID.test(after))) throw new TypeError('invalid courier scan scope');
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE) throw new RangeError('invalid courier scan limit');
  const result = await db.query(
    `SELECT id FROM courier_messages
     WHERE nid = $1 AND status = $2 AND ($3::uuid IS NULL OR id > $3::uuid)
     ORDER BY id ASC LIMIT $4`,
    [networkId, QUEUED, after, limit],
  );
  const ids = result.rows.map(({ id }) => id);
  return { ids, next: ids.length === limit ? ids.at(-1) : null };
}
