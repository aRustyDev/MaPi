# C-001 Go/Wasm and transactional Postgres in Kratos PoC

[Inventory row](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/00-poc.md)

## Delivery

- Record a Kratos version-differential contract fixture.
- Qualify Kratos transaction and password-verifier seams.

## Builds on

[E-01](../../docs/assessment.md#e-01) · [E-03](../../docs/assessment.md#e-03) · [E-08](../../docs/assessment.md#e-08). Successful #144 evidence and #138 deployment.

## Implementation steps

1. Freeze the stock v1.3.1 observation and compare it with OSS v26.2.0 using clean synthetic identities and identical browser clients. Save exact server/client pins, enabled strategies, normalized route results and baseline differences for the feasibility report.
2. An isolated host-to-Go cancellation mechanism is recorded in the [probe observation](../../../../../../docs/src/reports/kratos-workers-poc.md#host-to-go-cancellation-probe); it leaves transaction and Worker qualification open. Run the credential and session transaction through the Worker/Wasm host seam. Prove request-scoped PostgreSQL connection state, cancellation, rollback, and credential verifier concurrency before selecting the lean artifact. Compare on a pinned native Container control if the Wasm seam misses its gate.

## Acceptance evidence

- [W-001](../../docs/github-issues.md#w-001). Record a digest-backed fixture and replay instructions. The fixture distinguishes stock Kratos, the Wasm candidate and actual hosted evidence.
  - **Compare stock and candidate normal calls**. Retain the redirect and JSON outcomes, flow types, Cookie and CSRF contract, and any version difference in the ledger.
- [W-002](../../docs/github-issues.md#w-002). Capture cold build/startup provenance, transaction traces, expected rows and peak isolate memory. Apply the existing 55 MiB artifact and 750 ms startup budgets with unchanged Argon2 parameters. Verify no success or half-session when the transaction aborts and no committed session disappears on Worker reset.
  - **Abort before durable commit**. The failed transaction has no usable session or credential mutation. A valid retry commits once and remains observable after Worker restart.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-001](../../docs/github-issues.md#w-001) · ready to start · Existing related work [#144](https://github.com/aRustyDev/mapi/issues/144).
- [W-002](../../docs/github-issues.md#w-002) · after [W-001](../../docs/github-issues.md#w-001) · Existing related work [#144](https://github.com/aRustyDev/mapi/issues/144), [#138](https://github.com/aRustyDev/mapi/issues/138), [#49](https://github.com/aRustyDev/mapi/issues/49).

Open question. PG protocol, verifier, package and migration cost.

## Other milestones for this item

[Kratos Prototype](../../phase/01-prototype/c-001-runtime-persistence.md) · [Kratos MVP](../../phase/02-mvp/c-001-runtime-persistence.md) · [Kratos Production](../../phase/03-production/c-001-runtime-persistence.md)
