# C-004 Durable courier and worker delivery in Kratos MVP

[Inventory row](../../CAPABILITIES.md#c-004) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Bind Kratos courier jobs to durable delivery state.
- Qualify one-time verification and account recovery behavior.

## Builds on

[E-07](../../docs/assessment.md#e-07). Approved test sender, stable dispatch record and suspension gate.

## Implementation steps

1. For approved email journeys, keep courier work authoritative in Postgres. Send opaque Queue wakeups and run a bounded recovery scan. Adapt one approved sender, retain delivery classification and require provider-aware deduplication or explicit duplicate handling.
2. Cover the approved browser email code flows via Kratos and the frontend adapter. Preserve one-time token transitions, expiry, uniform external response for unknown recipients, and the restricted post-recovery settings session.

## Acceptance evidence

- [W-006](../../docs/github-issues.md#w-006). Exercise restart, duplicate dispatch, lost provider acknowledgment, expired messages, credential suspension and DLQ handoff with synthetic mail. No message content, raw code or recipient enters telemetry.
  - **Recover a courier job after lost wakeup**. No committed message is lost. One canonical outcome is recorded, and any provider duplicate is tracked as ambiguous rather than confirmed twice. Expired or suspended jobs do not send automatically on resume.
- [W-007](../../docs/github-issues.md#w-007). Record exact flow/state transitions for valid, consumed, expired and foreign context and measure whether public responses distinguish known and unknown addresses. Confirm expired recovery cannot change credentials.
  - **Redeem verification code once**. The authorized address changes once. Replay, wrong scope and expiry cause no second transition.
  - **Recover without turning the flow into a reusable login**. Public outcomes meet the approved enumeration policy. Only the valid flow grants restricted settings, expired/replayed codes cannot replace credentials, and old-session behavior matches the lifecycle contract.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-006](../../docs/github-issues.md#w-006) · after [W-003](../../docs/github-issues.md#w-003), [W-004](../../docs/github-issues.md#w-004) · Existing related work [#138](https://github.com/aRustyDev/mapi/issues/138), [#147](https://github.com/aRustyDev/mapi/issues/147).
- [W-007](../../docs/github-issues.md#w-007) · after [W-005](../../docs/github-issues.md#w-005), [W-006](../../docs/github-issues.md#w-006) · Existing related work [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147).

Open question. Provider deduplication and chosen retry bounds.

## Local prerequisite

The [stock-table scan and synthetic checks](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-courier-scan.md) and local PostgreSQL atomic lease prerequisite are recorded in the courier scan report. This does not close W-006 or W-007. Worker integration, fenced mutations, and opaque Queue wakeups with bounded fallback remain open.

The local scheduled Queue relay exercises a durable sweep cursor and scoped claim with synthetic messages. Sender, fenced completion and hosted qualification remain open. [Local scheduled Queue relay](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-courier-scan.md#local-scheduled-queue-relay)
