# 0002 · Product requirements

## Outcome

Establish the Go/Wasm transaction and verifier seams and qualify the bounded parity proof on the PostgreSQL Hyperdrive and SQLite Durable Object profiles.

## In scope

Pinned Kratos v26.2.0, stock verifier, equivalent login and revocation scenarios, transaction and cancellation evidence, and complete bundle sizing.

## Out of scope

Production SQLite migration, pilot throughput, courier rollout, and changing password costs are excluded.

## Release criteria

- [ ] Both backend runs show login and immediate scoped denial after revoke. Cancellation leaves zero usable sessions and clean retry commits once.
- [ ] The full uncompressed package meets the 55 MiB gate with the stock Argon2 comparison contract intact. Local and hosted results are labeled separately.
- [ ] Record ≤750 ms platform startup as well as full size, a before-commit interruption and retry/restart row trace per backend, request-to-Go cancellation propagation, verifier concurrency and whole-isolate peak with its measurement method. Distinguish a SQLite device-error rollback from a client interruption.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Build and fixture pins, the storage comparison, and evidence for the private staging decision.

## Disposition

Keep the bounded feasibility handoff available to private staging. If disconnect propagation, SQLite interruption or runtime measurements lack evidence, return the precise W-002 gap. Compare a pinned native Container control if the Wasm seam misses the agreed gate.

[#213](https://github.com/aRustyDev/MaPi/issues/213) · [#144](https://github.com/aRustyDev/MaPi/issues/144) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
