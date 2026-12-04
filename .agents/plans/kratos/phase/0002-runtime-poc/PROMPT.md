# 0002 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0002 — Workers and storage feasibility.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0002-runtime-poc/. Replay earlier evidence only when needed to verify this stage.

Scope
Pinned Kratos v26.2.0, stock verifier, equivalent login and revocation scenarios, transaction and cancellation evidence, and complete bundle sizing.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Ready locally · Run outstanding W-002 probes in a disposable PostgreSQL/DO fixture alongside 0007, 0009 and 0010 development. Allocate separate ports and load windows for resource measurements.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0001. 0001 oracle and fixture, pinned upstream source and build tools, disposable PostgreSQL and DO fixtures. Hosted PoC replay requires scoped staging authorization and cleanup. Use the packed two-backend build and an interruptible workerd fixture. Read the later PostgreSQL cancellation section before assigning work. Define how to measure whole-isolate peak and verifier concurrency.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Both backend runs show login and immediate scoped denial after revoke. Cancellation leaves zero usable sessions and clean retry commits once.
- The full uncompressed package meets the 55 MiB gate with the stock Argon2 comparison contract intact. Local and hosted results are labeled separately.
- Record ≤750 ms platform startup as well as full size, a before-commit interruption and retry/restart row trace per backend, request-to-Go cancellation propagation, verifier concurrency and whole-isolate peak with its measurement method. Distinguish a SQLite device-error rollback from a client interruption.

Failure criterion
A usable session on abort, returned internal error data, weakened Argon2, adjacent session loss or a package over the gate requires a new candidate or an explicit architecture decision.

Stop point
Keep the bounded feasibility handoff available to private staging. If disconnect propagation, SQLite interruption or runtime measurements lack evidence, return the precise W-002 gap. Compare a pinned native Container control if the Wasm seam misses the agreed gate.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
