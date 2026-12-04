// Only fixed lifecycle labels and the current buffer size may leave the object.
export function observeReactor(enabled, phase, reason, reactor) {
  if (!enabled) return;
  try {
    const event = { event: 'mapi.keto.reactor', phase, reason };
    if (phase === 'ready') event.linearMemoryBytes = reactor.memory.buffer.byteLength;
    console.log(JSON.stringify(event));
  } catch {} // Diagnostics do not change decisions.
}
