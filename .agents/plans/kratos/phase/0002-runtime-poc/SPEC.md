# 0002 · Technical specification

## Contract

Establish the Go/Wasm transaction and verifier seams and qualify the bounded parity proof on the PostgreSQL Hyperdrive and SQLite Durable Object profiles. The packed implementation proved both backends for bounded flows. This stage gives the later PostgreSQL staging design its contract. A successful SQLite PoC establishes only the tested profile.

## Scope and preconditions

Pinned Kratos v26.2.0, stock verifier, equivalent login and revocation scenarios, transaction and cancellation evidence, and complete bundle sizing.

0001 oracle and fixture, pinned upstream source and build tools, disposable PostgreSQL and DO fixtures. Hosted PoC replay requires scoped staging authorization and cleanup. Use the packed two-backend build and an interruptible workerd fixture. Read the later PostgreSQL cancellation section before assigning work. Define how to measure whole-isolate peak and verifier concurrency.

## Observable behavior

- Both backend runs show login and immediate scoped denial after revoke. Cancellation leaves zero usable sessions and clean retry commits once.
- The full uncompressed package meets the 55 MiB gate with the stock Argon2 comparison contract intact. Local and hosted results are labeled separately.
- Record ≤750 ms platform startup as well as full size, a before-commit interruption and retry/restart row trace per backend, request-to-Go cancellation propagation, verifier concurrency and whole-isolate peak with its measurement method. Distinguish a SQLite device-error rollback from a client interruption.

## Denial and failure boundary

A usable session on abort, returned internal error data, weakened Argon2, adjacent session loss or a package over the gate requires a new candidate or an explicit architecture decision. Production SQLite migration, pilot throughput, courier rollout, and changing password costs are excluded.

## Reference scenario

After a private Admin revoke, the first WhoAmI for the target is denied and another active session still reads successfully.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Kratos conversion map](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/conversion-map.md)
- [Kratos Workers PoC recipes](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md)
- [Stock cancellation, restart and remaining seam checks](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md#cancellation-inside-the-postgresql-login-transaction)
