# C-002 Scoped browser and session admission in Kratos MVP

[Inventory row](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Qualify one-time verification and account recovery behavior.
- Measure the exact hosted Kratos candidate under a bounded identity workload.

## Builds on

[Kratos Prototype plan](../../phase/01-prototype/c-002-browser-adapter.md) · [E-02](../../docs/assessment.md#e-02) · [E-05](../../docs/assessment.md#e-05) · [E-06](../../docs/assessment.md#e-06). Existing #142 and #143 provide implementation and hosted acceptance.

## Implementation steps

1. Cover the approved browser email code flows via Kratos and the frontend adapter. Preserve one-time token transitions, expiry, uniform external response for unknown recipients, and the restricted post-recovery settings session.
2. Record ingress, Wasm, password verifier, Hyperdrive pool, SQL and session fence timings. Qualify cold start, sustained skew, saturation, pool disposal and telemetry for the exact isolated Workers candidate.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007). Record exact flow/state transitions for valid, consumed, expired and foreign context and measure whether public responses distinguish known and unknown addresses. Confirm expired recovery cannot change credentials.
  - **Redeem verification code once**. The authorized address changes once. Replay, wrong scope and expiry cause no second transition.
  - **Recover without turning the flow into a reusable login**. Public outcomes meet the approved enumeration policy. Only the valid flow grants restricted settings, expired/replayed codes cannot replace credentials, and old-session behavior matches the lifecycle contract.
- [W-009](../../docs/github-issues.md#w-009). Run 2 projects with 10,000 synthetic identities each. For a 30-minute proposed pilot profile at 20 session reads/s and 2 password attempts/s on the hot project, record warm p95, CPU, memory, pending verification and DB failures. Run 20 browser journeys per project at concurrency four with and without concurrent management. Meet the MaPi #49 limits of 55 MiB per Worker, 750 ms startup, 3.5 s warm sign-in p95 and zero CPU, memory or overload errors with unchanged Argon2. Exercise an unavailable Postgres origin and observe typed closed results.

Both private browser lanes passed hosted password sign-in, live session readback, Admin revocation and browser sign-out on their pinned versions. The hosted expiry, remaining approved journey checks and Hydra composition remain open. [Hosted Stage A evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-synthetic-composition-local.md#positive-hosted-stage-a-browser-runs)

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) · after [W-005](../../docs/github-issues.md#w-005), [W-006](../../docs/github-issues.md#w-006) · Existing related work [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147).
- [W-009](../../docs/github-issues.md#w-009) · after [W-005](../../docs/github-issues.md#w-005), [W-008](../../docs/github-issues.md#w-008) · Existing related work [#49](https://github.com/aRustyDev/mapi/issues/49), [#138](https://github.com/aRustyDev/mapi/issues/138), [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143).

Open question. BFF flow fields, cookie scope and failure distinctions.

## Other milestones for this item

[Kratos Prototype](../../phase/01-prototype/c-002-browser-adapter.md)
