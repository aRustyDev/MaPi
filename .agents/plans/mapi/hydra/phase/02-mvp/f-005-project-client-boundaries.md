# F-005 Project isolation and private OAuth client state in Hydra Phase 2

[Inventory row](../../FEATURES.md#f-005) · [Milestone](../../milestone/02-mvp.md)

## Delivery

Test issuer, client, key and data isolation using independent RPs and repeated IDs across projects.

## Builds on

[E-04](../../docs/assessment.md#e-04) · [E-07](../../docs/assessment.md#e-07) · [E-09](../../docs/assessment.md#e-09) · [E-11](../../docs/assessment.md#e-11). Registry ownership and controlled client provisioning.

## Steps

1. Persist the selected public endpoint/method and grant matrix, approved discovery claims, explicit exclusions and observable response contracts as versioned test fixtures. Wire the current hosted RP, race and recovery evidence into a reusable release check. #133 and #134 retain ownership of qualification runs and the profile decision.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) The release check catches synthetic route, discovery, scope, status and conformance-claim drift. Each requirement names an exact evidence case, candidate identity and owning implementation issue. Missing evidence blocks the affected claim.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Two-project proof and complete custody/reissue coverage**.

## Tracked work and blockers

Roadmap items [W-002](../../docs/github-issues.md#w-002). Existing owners and prerequisites [#134](../../docs/existing-work.md#issue-134).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001).

## Other milestones for this item

[Phase 3](../../phase/03-production/f-005-project-client-boundaries.md)
