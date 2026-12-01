# C-002 Private tenant and project permission adapter in Keto Prototype

[C-002 inventory](../../CAPABILITIES.md#c-002) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

Qualify scoped OPL evaluation against the upstream graph oracle.

## Builds on

Start from [E-02](../../docs/assessment.md#e-02) · [E-06](../../docs/assessment.md#e-06) · [E-08](../../docs/assessment.md#e-08). Prerequisite evidence includes verified caller, #146 contract and read/write gates.

## Implementation

1. Pin the immutable OPL policy artifact and pass the same input over the candidate private binding and upstream native oracle. Include direct subjects, inherited subject sets, union/intersection, representative cycles, limit behavior, unknown namespace and policy-version changes. Test claims-provided tenant and project scope before evaluation.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) Exact expected allow/deny results agree for supported fixtures. Budget exhaustion, malformed policy and unavailable storage stop authorization without an allow. Reused object IDs in a second project cannot collide with the first.
  - **Compare scoped OPL truth table**. Supported cases match expected outcomes. A cycle or budget breach terminates predictably. An unsupported or failed evaluation produces unavailable without allow
  - **Reuse subject and object IDs across projects**. Trusted scope controls the graph and caller. Cross-scope requests cannot read, grant, revoke or infer foreign tuples

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#146](../../docs/existing-work.md#issue-146).

Open question. Claim provenance and authoritative freshness. Hold the milestone gate for untrusted scope, stale decisions or private-route exposure. Estimated size XL.

## Other milestones for this item

[MVP](../../phase/02-mvp/c-002-private-permission-adapter.md)
