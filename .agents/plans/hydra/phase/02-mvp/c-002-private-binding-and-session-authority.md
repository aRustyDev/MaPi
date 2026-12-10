# C-002 Private ingress and authoritative session adapter in Hydra Phase 2

[Inventory row](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/02-mvp.md)

## Delivery

Use the existing Nextgen session authority contract with the SQLite issuer. Qualify registered project routing, private challenge handling, live Nextgen reads, and the logout boundary. [Nextgen integration work](sqlite-issuer.md#2-nextgen-session-integration)

## Builds on

[Prior phase](../01-prototype/c-002-private-binding-and-session-authority.md). Project registry, service bindings and Nextgen-compatible authentication.

## Steps

1. Persist the selected public endpoint/method and grant matrix, approved discovery claims, explicit exclusions and observable response contracts as versioned test fixtures. Wire the current hosted RP, race and recovery evidence into a reusable release check. #133 and #134 retain ownership of qualification runs and the profile decision.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) The release check catches synthetic route, discovery, scope, status and conformance-claim drift. Each requirement names an exact evidence case, candidate identity and owning implementation issue. Missing evidence blocks the affected claim.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Outage behavior, route aliases and freeze semantics**.

## Tracked work and blockers

Roadmap items [W-002](../../docs/github-issues.md#w-002). Existing owners and prerequisites [#133](../../docs/existing-work.md#issue-133) · [#134](../../docs/existing-work.md#issue-134).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001).

## Other milestones for this item

[Phase 1](../01-prototype/c-002-private-binding-and-session-authority.md)
