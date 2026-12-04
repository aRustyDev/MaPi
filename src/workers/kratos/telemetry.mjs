// Numeric-only, request-local observations. Boundary codes are fixed; no caller
// inputs, URLs, SQL, identifiers, error text, or response bodies are recorded.
export function timing(enabled, boundaries, sink = value => console.log(JSON.stringify(value)), unsupported = [9, 10, 11]) {
  if (!enabled) return { async measure(_id, work) { return work(); }, reject() {}, fail() {}, record() {}, flush() {} };
  const samples = new Map(boundaries.map(id => [id, { count: 0, failed: 0, rejected: 0, duration_ms: 0 }]));
  return {
    async measure(id, work) {
      const sample = samples.get(id);
      if (!sample) throw new Error('unknown timing boundary');
      const start = performance.now();
      sample.count++;
      try { return await work(); }
      catch (error) { sample.failed++; throw error; }
      finally { const elapsed = performance.now() - start; if (Number.isFinite(elapsed) && elapsed >= 0) sample.duration_ms += elapsed; }
    },
    record(id, elapsed, failed) {
      const sample = samples.get(id);
      if (!sample || !Number.isFinite(elapsed) || elapsed < 0 || typeof failed !== 'boolean') return;
      sample.count++; sample.duration_ms += elapsed; if (failed) sample.failed++;
    },
    fail(id) { const sample = samples.get(id); if (sample) sample.failed++; },
    reject(id) { const sample = samples.get(id); if (sample) sample.rejected++; },
    flush() {
      for (const [boundary, sample] of samples) {
        try { sink({ event: 'mapi.kratos.timing.v1', boundary, supported: Number(!unsupported.includes(boundary)), observed: Number(sample.count > 0), ...sample }); } catch {}
      }
    },
  };
}
