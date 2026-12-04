# F-001 Scoped permission checks and OPL in Keto Prototype

[F-001 inventory](../../FEATURES.md#f-001) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

Qualify scoped OPL evaluation against the upstream graph oracle.

## Builds on

Build on the [PoC plan](../../phase/00-poc/f-001-permission-check.md). Prerequisite evidence includes pinned artifact and verified caller context.

## Implementation

1. Pin the immutable OPL policy artifact and pass the same input over the candidate private binding and upstream native oracle. Include direct subjects, inherited subject sets, union/intersection, representative cycles, limit behavior, unknown namespace and policy-version changes. Test claims-provided tenant and project scope before evaluation.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) Exact expected allow/deny results agree for supported fixtures. Budget exhaustion, malformed policy and unavailable storage stop authorization without an allow. Reused object IDs in a second project cannot collide with the first.
  - [Local policy bundle replacement evidence](../../../../../../docs/src/reports/keto-scoped-local.md#policy-bundle-replacement-on-a-retained-graph) compares both pinned variants on a retained graph; deployed policy activation remains open.
  - **Compare scoped OPL truth table**. Supported cases match expected outcomes. A cycle or budget breach terminates predictably. An unsupported or failed evaluation produces unavailable without allow
  - **Reuse subject and object IDs across projects**. Trusted scope controls the graph and caller. Cross-scope requests cannot read, grant, revoke or infer foreign tuples

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#146](../../docs/existing-work.md#issue-146).

Open question. Supported OPL flags, cancellation and graph breadth. Hold the milestone gate for unsafe or unclassified decision differences. Estimated size L.

## Other milestones for this item

[PoC](../../phase/00-poc/f-001-permission-check.md) · [MVP](../../phase/02-mvp/f-001-permission-check.md)
