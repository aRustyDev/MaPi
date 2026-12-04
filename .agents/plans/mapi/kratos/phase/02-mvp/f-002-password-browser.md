# F-002 Password and browser self-service in Kratos MVP

[Inventory row](../../FEATURES.md#f-002) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Measure the exact hosted Kratos candidate under a bounded identity workload.

## Builds on

[Kratos Prototype plan](../../phase/01-prototype/f-002-password-browser.md) · [E-02](../../docs/assessment.md#e-02) · [E-03](../../docs/assessment.md#e-03). Pinned UI profile and approved #143 evidence.

## Implementation steps

1. Record ingress, Wasm, password verifier, Hyperdrive pool, SQL and session fence timings. Qualify cold start, sustained skew, saturation, pool disposal and telemetry for the exact isolated Workers candidate.

## Acceptance evidence

The [local exact-entry browser proof](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md#exact-private-entry-with-native-kratos) covers two native Kratos sessions and scoped revocation. Hosted composition and capacity remain open.

- [W-009](../../docs/github-issues.md#w-009). Run 2 projects with 10,000 synthetic identities each. For a 30-minute proposed pilot profile at 20 session reads/s and 2 password attempts/s on the hot project, record warm p95, CPU, memory, pending verification and DB failures. Run 20 browser journeys per project at concurrency four with and without concurrent management. Meet the MaPi #49 limits of 55 MiB per Worker, 750 ms startup, 3.5 s warm sign-in p95 and zero CPU, memory or overload errors with unchanged Argon2. Exercise an unavailable Postgres origin and observe typed closed results.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-009](../../docs/github-issues.md#w-009) · after [W-005](../../docs/github-issues.md#w-005), [W-008](../../docs/github-issues.md#w-008) · Existing related work [#49](https://github.com/aRustyDev/mapi/issues/49), [#138](https://github.com/aRustyDev/mapi/issues/138), [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143).

Open question. Exact ZITADEL flow nodes and verifier capacity.

## Other milestones for this item

[Kratos PoC](../../phase/00-poc/f-002-password-browser.md) · [Kratos Prototype](../../phase/01-prototype/f-002-password-browser.md)

The [synthetic private composition preparation](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-synthetic-composition-local.md) records the route-free bindings and remaining hosted provisioning gates.

The [local capacity seed preparation](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-capacity-seed-local.md) records the password and background cohorts, recovery guard and remaining hosted qualification.

The [local capacity traffic client](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-capacity-traffic-local.md) exercises real component journeys; hosted qualification remains open.
