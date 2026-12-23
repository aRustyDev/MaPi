// Diagnostics must never alter the fixture's authorization result.
export function emitScopedObservation(sink, record) {
  try {
    sink(record);
  } catch {
    // The independent audit and underlying operation remain authoritative.
  }
}

// A failed local witness must not change the protected operation's outcome.
// The independent readback treats an absent or incomplete witness as a failure.
export async function persistScopedWitness(write) {
  try { await write(); return true; } catch { return false; }
}
