# 0002.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0002 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0002-runtime-poc/PLAN.md and the current authoritative evidence.

Scope
Pinned Kratos v26.2.0, stock verifier, equivalent login and revocation scenarios, transaction and cancellation evidence, and complete bundle sizing.
Current run boundary · Ready locally · Run outstanding W-002 probes in a disposable PostgreSQL/DO fixture alongside 0007, 0009 and 0010 development. Allocate separate ports and load windows for resource measurements.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001. 0001 oracle and fixture, pinned upstream source and build tools, disposable PostgreSQL and DO fixtures. Hosted PoC replay requires scoped staging authorization and cleanup. Use the packed two-backend build and an interruptible workerd fixture. Read the later PostgreSQL cancellation section before assigning work. Define how to measure whole-isolate peak and verifier concurrency.

Tasks
- Build the pinned Go/Wasm candidate using the repository recipe. Record complete module bytes and compare with the 55 MiB MaPi gate.
- Run the same login, invalid password, CSRF, expiry, logout and direct revoke tests on stock, local Hyperdrive and SQLite DO. Check authoritative storage independently.
- Inject cancellation before commit and a verifier outage. Verify rollback, valid retry and restart, and preserve already-valid session checks where the contract allows them.
- If hosted proof needs refreshing, run the same fixtures on specifically authorized disposable hosted profiles and verify teardown. Document database and verifier transaction edges.

Acceptance criteria
- Both backend runs show login and immediate scoped denial after revoke. Cancellation leaves zero usable sessions and clean retry commits once.
- The full uncompressed package meets the 55 MiB gate with the stock Argon2 comparison contract intact. Local and hosted results are labeled separately.
- Record ≤750 ms platform startup as well as full size, a before-commit interruption and retry/restart row trace per backend, request-to-Go cancellation propagation, verifier concurrency and whole-isolate peak with its measurement method. Distinguish a SQLite device-error rollback from a client interruption.

Stop point
Keep the bounded feasibility handoff available to private staging. If disconnect propagation, SQLite interruption or runtime measurements lack evidence, return the precise W-002 gap. Compare a pinned native Container control if the Wasm seam misses the agreed gate.
```
