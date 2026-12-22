# 0002 · Stage notes

## Known considerations

The packed implementation proved both backends for bounded flows. This stage gives the later PostgreSQL staging design its contract. A successful SQLite PoC establishes only the tested profile.

## Concrete scenario

After a private Admin revoke, the first WhoAmI for the target is denied and another active session still reads successfully.

## Watch for

A usable session on abort, returned internal error data, weakened Argon2, adjacent session loss or a package over the gate requires a new candidate or an explicit architecture decision.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

Keep the bounded feasibility handoff available to private staging. If disconnect propagation, SQLite interruption or runtime measurements lack evidence, return the precise W-002 gap. Compare a pinned native Container control if the Wasm seam misses the agreed gate.

[#213](https://github.com/aRustyDev/MaPi/issues/213) · [#144](https://github.com/aRustyDev/MaPi/issues/144) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

### Wave 1I local cancellation

Reproduce direct disconnection, isolate caller ingress, then compare per-stream HTTP/2 cancellation and storage-specific publication guards. Check durable state at each barrier before a single retry, restart and scoped revoke. The [bounded results](../../../../../docs/src/reports/kratos-workers-poc.md#wave-1i-browser-cancellation) leave direct ingress and the unfenced PostgreSQL COMMIT race open. Keep native SQLite interruption, mixed capacity, 0011 and #458 independent.
