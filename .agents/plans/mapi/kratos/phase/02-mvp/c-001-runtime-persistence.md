# C-001 Go/Wasm and transactional Postgres in Kratos MVP

[Inventory row](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Measure the exact hosted Kratos candidate under a bounded identity workload.

## Builds on

[Kratos Prototype plan](../../phase/01-prototype/c-001-runtime-persistence.md) · [E-01](../../docs/assessment.md#e-01) · [E-03](../../docs/assessment.md#e-03) · [E-08](../../docs/assessment.md#e-08). Successful #144 evidence and #138 deployment.

## Implementation steps

1. Record ingress, Wasm, password verifier, Hyperdrive pool, SQL and session fence timings. Qualify cold start, sustained skew, saturation, pool disposal and telemetry for the exact isolated Workers candidate.

## Acceptance evidence

- [W-009](../../docs/github-issues.md#w-009). Run 2 projects with 10,000 synthetic identities each. For a 30-minute proposed pilot profile at 20 session reads/s and 2 password attempts/s on the hot project, record warm p95, CPU, memory, pending verification and DB failures. Run 20 browser journeys per project at concurrency four with and without concurrent management. Meet the MaPi #49 limits of 55 MiB per Worker, 750 ms startup, 3.5 s warm sign-in p95 and zero CPU, memory or overload errors with unchanged Argon2. Exercise an unavailable Postgres origin and observe typed closed results.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-009](../../docs/github-issues.md#w-009) · after [W-005](../../docs/github-issues.md#w-005), [W-008](../../docs/github-issues.md#w-008) · Existing related work [#49](https://github.com/aRustyDev/mapi/issues/49), [#138](https://github.com/aRustyDev/mapi/issues/138), [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143).

Open question. PG protocol, verifier, package and migration cost.

## Other milestones for this item

[Kratos PoC](../../phase/00-poc/c-001-runtime-persistence.md) · [Kratos Prototype](../../phase/01-prototype/c-001-runtime-persistence.md) · [Kratos Production](../../phase/03-production/c-001-runtime-persistence.md)
