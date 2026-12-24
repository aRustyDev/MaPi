// The marker reserves a line for local fixture observations. Other diagnostic
// lines are not evidence and are never interpreted as fixture records.
export const FRAME = 'KETO_FIXTURE_V1:';

export function parseScopedRecords(stdout, stderr) {
  const result = [];
  for (const [index, stream] of [stdout, stderr].entries()) {
    for (const line of stream.split('\n')) {
      const start = line.indexOf(FRAME);
      if (start < 0) {
        // An unframed observation is never evidence. Reject even malformed or
        // Unicode-escaped fixture namespaces instead of silently discarding it.
        const decoded = line.replace(/\\u([0-9a-fA-F]{4})/g,
          (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
        if (decoded.includes('keto.fixture.')) throw new Error('unframed fixture observation');
        continue;
      }
      if (index !== 0 || start !== 0 || line.indexOf(FRAME, start + FRAME.length) !== -1) {
        throw new Error('invalid fixture frame');
      }
      const raw = line.slice(start + FRAME.length);
      let record;
      try { record = JSON.parse(raw); } catch { throw new Error('invalid fixture frame'); }
      // Re-serialization rejects duplicate keys and ambiguous encodings.
      if (!record || Array.isArray(record) || typeof record !== 'object' ||
          JSON.stringify(record) !== raw || typeof record.event !== 'string' ||
          !record.event.startsWith('keto.fixture.')) {
        throw new Error('invalid fixture frame');
      }
      result.push(record);
    }
  }
  return result;
}
