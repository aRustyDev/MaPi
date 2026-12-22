const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Return a terminal empty page after any error. Keto's tuple-to-subject-set
// path does not complete when its tuple manager returns an error; the sticky
// flag makes the enclosing check fail closed regardless of the engine result.
export function tupleReader(sql, memory, signal, observation) {
  // A local restart inherits the logical request's consumed budgets. Keep
  // independent per-invocation caps even for a malformed observation.
  let calls = 0, totalRows = 0, failed = false;
  const priorRows = observation?.rows ?? 0;
  function empty(out, capacity) {
    if (capacity < 2) return -1;
    new Uint8Array(memory(), out, 2).set([91, 93]);
    return 2;
  }
  return {
    failed: () => failed,
    read(requestPointer, requestLength, outputPointer, outputLength) {
      if (observation) observation.callbacks++;
      if (signal?.aborted) failed = true;
      if (failed) return empty(outputPointer, outputLength);
      try {
        if (++calls > 512 || requestLength > 65536) throw new Error("read capacity exceeded");
        if (observation) {
          const limit = Math.min(observation.queryLimit ?? 512, 512);
          if (observation.queries >= limit || observation.requestBytes + requestLength > 65536) {
            throw Error('logical read budget');
          }
          observation.requestBytes += requestLength;
        }
        const q = JSON.parse(decoder.decode(new Uint8Array(memory(), requestPointer, requestLength)));
        if (![q.namespace, q.object, q.relation].every((value) => typeof value === "string")) throw new Error("unbounded query");
        let query = `SELECT tuple FROM tuples WHERE json_extract(tuple, '$.namespace') = ? AND json_extract(tuple, '$.object') = ? AND json_extract(tuple, '$.relation') = ?`;
        const args = [q.namespace, q.object, q.relation];
        if (q.subject_id !== undefined) {
          query += ` AND json_extract(tuple, '$.subject_id') = ?`;
          args.push(q.subject_id);
        } else if (q.subject_set !== undefined) {
          query += ` AND json_extract(tuple, '$.subject_set.namespace') = ? AND json_extract(tuple, '$.subject_set.object') = ? AND coalesce(json_extract(tuple, '$.subject_set.relation'), '') = ?`;
          args.push(q.subject_set.namespace, q.subject_set.object, q.subject_set.relation || "");
        }
        const remaining = 1000 - totalRows - Math.max(0, priorRows);
        if (remaining < 0) throw Error('logical row budget');
        const rows = sql.exec(query + " LIMIT ?", ...args, Math.min(101, remaining + 1)).toArray();
        if (rows.length > 100 || rows.length > remaining) throw new Error("read capacity exceeded");
        totalRows += rows.length;
        if (observation) {
          observation.queries++;
          observation.rows += rows.length;
        }
        signal?.throwIfAborted();
        const bytes = encoder.encode(JSON.stringify(rows.map((row) => JSON.parse(row.tuple))));
        if (bytes.length > outputLength) throw new Error("read response too large");
        new Uint8Array(memory(), outputPointer, bytes.length).set(bytes);
        return bytes.length;
      } catch {
        failed = true;
        return empty(outputPointer, outputLength);
      }
    },
  };
}

// A stale goroutine must not reach a later invocation's reader or SQL budget.
// Reject malformed or mismatched envelopes before calling the current reader.
export function invocationReader(memory, active) {
  return (pointer, length, output, capacity) => {
    try {
      if (!Number.isSafeInteger(length) || length < 1 || length > 65536) return -1;
      const current = active();
      if (!current) return -1;
      const q = JSON.parse(decoder.decode(new Uint8Array(memory(), pointer, length)));
      if (typeof q?._mapi_invocation !== 'string' || q._mapi_invocation !== current.id) return -1;
      return current.reader.read(pointer, length, output, capacity);
    } catch { return -1; }
  };
}
