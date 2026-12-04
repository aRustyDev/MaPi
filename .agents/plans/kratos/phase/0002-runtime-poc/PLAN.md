# 0002 · Workers and storage feasibility · Standalone stage plan

**Milestone** PoC · **Work item** W-002 · **Snapshot** Two-backend PoC passed bounded fixtures. W-002 and #144 are open. · [#213](https://github.com/aRustyDev/MaPi/issues/213) · [#144](https://github.com/aRustyDev/MaPi/issues/144) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## Run status and parallel work

**Ready locally.** Run outstanding W-002 probes in a disposable PostgreSQL/DO fixture alongside 0007, 0009 and 0010 development. Allocate separate ports and load windows for resource measurements.

## Goal

Establish the Go/Wasm transaction and verifier seams and qualify the bounded parity proof on the PostgreSQL Hyperdrive and SQLite Durable Object profiles.

## Scope

Pinned Kratos v26.2.0, stock verifier, equivalent login and revocation scenarios, transaction and cancellation evidence, and complete bundle sizing. Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

## Non-goals

Production SQLite migration, pilot throughput, courier rollout, and changing password costs are excluded.

## Prerequisites

- Stage inputs · [0001](../0001-stock-contract/PLAN.md).
- 0001 oracle and fixture, pinned upstream source and build tools, disposable PostgreSQL and DO fixtures. Hosted PoC replay requires scoped staging authorization and cleanup. Use the packed two-backend build and an interruptible workerd fixture. Read the later PostgreSQL cancellation section before assigning work. Define how to measure whole-isolate peak and verifier concurrency.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The packed implementation proved both backends for bounded flows. This stage gives the later PostgreSQL staging design its contract. A successful SQLite PoC establishes only the tested profile.

## Example

After a private Admin revoke, the first WhoAmI for the target is denied and another active session still reads successfully.

## Steps and tasks

1. Build the pinned Go/Wasm candidate using the repository recipe. Record complete module bytes and compare with the 55 MiB MaPi gate.
2. Run the same login, invalid password, CSRF, expiry, logout and direct revoke tests on stock, local Hyperdrive and SQLite DO. Check authoritative storage independently.
3. Inject cancellation before commit and a verifier outage. Verify rollback, valid retry and restart, and preserve already-valid session checks where the contract allows them.
4. If hosted proof needs refreshing, run the same fixtures on specifically authorized disposable hosted profiles and verify teardown. Document database and verifier transaction edges.
5. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Both backend runs show login and immediate scoped denial after revoke. Cancellation leaves zero usable sessions and clean retry commits once.
- [ ] The full uncompressed package meets the 55 MiB gate with the stock Argon2 comparison contract intact. Local and hosted results are labeled separately.
- [ ] Record ≤750 ms platform startup as well as full size, a before-commit interruption and retry/restart row trace per backend, request-to-Go cancellation propagation, verifier concurrency and whole-isolate peak with its measurement method. Distinguish a SQLite device-error rollback from a client interruption.

## Failure criteria

A usable session on abort, returned internal error data, weakened Argon2, adjacent session loss or a package over the gate requires a new candidate or an explicit architecture decision. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Build and fixture pins, the storage comparison, and evidence for the private staging decision.

Keep the bounded feasibility handoff available to private staging. If disconnect propagation, SQLite interruption or runtime measurements lack evidence, return the precise W-002 gap. Compare a pinned native Container control if the Wasm seam misses the agreed gate.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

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

## References

- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Kratos conversion map](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/conversion-map.md)
- [Kratos Workers PoC recipes](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md)
- [Stock cancellation, restart and remaining seam checks](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md#cancellation-inside-the-postgresql-login-transaction)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
