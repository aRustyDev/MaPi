# C-001 Pinned Go/Wasm and OPL runtime in Keto Prototype

[C-001 inventory](../../CAPABILITIES.md#c-001) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

Verify Keto Postgres transaction and freshness boundaries · Qualify scoped OPL evaluation against the upstream graph oracle.

## Builds on

Build on the [PoC plan](../../phase/00-poc/c-001-runtime-and-policy.md). Prerequisite evidence includes selected community pin or verified existing fork.

## Implementation

1. Extend candidate failure tests around an asynchronous, transaction-pinned host interface over uncached Hyperdrive. Compare runtime and migration roles, abort/cancel handling, transaction rollback and confirmed SQL outcome across Worker restart. Verify the authority reads revision, policy and graph through one explicitly selected database snapshot or a validated equivalent.
2. Pin the immutable OPL policy artifact and pass the same input over the candidate private binding and upstream native oracle. Include direct subjects, inherited subject sets, union/intersection, representative cycles, limit behavior, unknown namespace and policy-version changes. Test claims-provided tenant and project scope before evaluation.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Inject mixed-result writes, lost commit response, timeout, cancellation, and read-after-revoke. Pool reuse leaves no tenant or transaction context behind. Known abort rolls back the entire mutation. Resolve an unknown outcome using the proof transaction marker. Public grant receipts are covered by the hosted mutation work.
  - **Abort a mixed change batch**. Known abort leaves an unchanged graph and never acknowledges success. Ambiguous commit resolves to one signed-off terminal outcome without state or connection bleed
  - **Check again after committed revoke**. Every fresh check denies the revoked authority. The adjacent policy remains intact and invalid or stale state cannot yield an allow
- [W-004](../../docs/github-issues.md#w-004) Exact expected allow/deny results agree for supported fixtures. Budget exhaustion, malformed policy and unavailable storage stop authorization without an allow. Reused object IDs in a second project cannot collide with the first.
  - **Compare scoped OPL truth table**. Supported cases match expected outcomes. A cycle or budget breach terminates predictably. An unsupported or failed evaluation produces unavailable without allow
  - **Reuse subject and object IDs across projects**. Trusted scope controls the graph and caller. Cross-scope requests cannot read, grant, revoke or infer foreign tuples

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#140](../../docs/existing-work.md#issue-140) · [#149](../../docs/existing-work.md#issue-149).
- [W-004](../../docs/github-issues.md#w-004). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#146](../../docs/existing-work.md#issue-146).

Open question. Active branch, host bridge, policy compilation options. Hold the milestone gate for build and policy drift from approved artifacts. Estimated size L.

## Other milestones for this item

[PoC](../../phase/00-poc/c-001-runtime-and-policy.md) · [MVP](../../phase/02-mvp/c-001-runtime-and-policy.md)
