// Diagnostics must never alter the fixture's authorization result.
export function emitScopedObservation(sink, record) {
  try {
    sink(record);
  } catch {
    // The independent audit and underlying operation remain authoritative.
  }
}
