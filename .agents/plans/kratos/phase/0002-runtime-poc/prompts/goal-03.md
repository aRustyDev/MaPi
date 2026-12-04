# 0002.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0002 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0002-runtime-poc/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Ready locally · Run outstanding W-002 probes in a disposable PostgreSQL/DO fixture alongside 0007, 0009 and 0010 development. Allocate separate ports and load windows for resource measurements.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001. Read Goal 02 evidence, current issue state and the stop point. Build and fixture pins, the storage comparison, and evidence for the private staging decision.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. A usable session on abort, returned internal error data, weakened Argon2, adjacent session loss or a package over the gate requires a new candidate or an explicit architecture decision.

Acceptance criteria
- Both backend runs show login and immediate scoped denial after revoke. Cancellation leaves zero usable sessions and clean retry commits once.
- The full uncompressed package meets the 55 MiB gate with the stock Argon2 comparison contract intact. Local and hosted results are labeled separately.
- Record ≤750 ms platform startup as well as full size, a before-commit interruption and retry/restart row trace per backend, request-to-Go cancellation propagation, verifier concurrency and whole-isolate peak with its measurement method. Distinguish a SQLite device-error rollback from a client interruption.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
