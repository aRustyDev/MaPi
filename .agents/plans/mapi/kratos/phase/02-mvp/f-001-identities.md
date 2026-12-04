# F-001 Identity, schema and owner mapping in Kratos MVP

[Inventory row](../../FEATURES.md#f-001) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Implement scoped identity list and detail checks for Kratos operators.

## Builds on

[Kratos Prototype plan](../../phase/01-prototype/f-001-identities.md) · [E-04](../../docs/assessment.md#e-04) · [E-08](../../docs/assessment.md#e-08). Verified route-to-network ownership and one-writer handover.

## Implementation steps

1. Expose an allowlisted private MaPi operator adapter for the approved identity read schema. Apply project scope and safe projection and verify upstream pages and exact ID detail separately.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008). Prove list membership and pagination with a same-timestamp case, identity with no sessions and a foreign tenant. Detail and credential redaction have separate checks.
  - **List identities with no session or credential child row**. Scoped pages contain the expected identities once, including the zero-session identity. Detail gives the exact permitted owner and safe projection. No foreign or credential material appears.

The scope-bound authority and stock PostgreSQL paging passed locally. Hosted isolation and pagination through the private operator binding remain open. [Operator read evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-operator-reads.md)

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008) · after [W-003](../../docs/github-issues.md#w-003), [W-005](../../docs/github-issues.md#w-005) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#147](https://github.com/aRustyDev/mapi/issues/147).

Open question. Existing identity namespace and hash import policy.

## Other milestones for this item

[Kratos Prototype](../../phase/01-prototype/f-001-identities.md) · [Kratos Production](../../phase/03-production/f-001-identities.md)
