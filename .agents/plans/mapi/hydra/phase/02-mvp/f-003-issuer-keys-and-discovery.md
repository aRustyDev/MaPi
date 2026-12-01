# F-003 Discovery, claims, userinfo and signing keys in Hydra Phase 2

[Inventory row](../../FEATURES.md#f-003) · [Milestone](../../milestone/02-mvp.md)

## Delivery

Qualify two-project discovery, claims, signed tokens and normal key overlap. Make userinfo support explicit.

## Builds on

[E-02](../../docs/assessment.md#e-02) · [E-05](../../docs/assessment.md#e-05) · [E-07](../../docs/assessment.md#e-07) · [E-09](../../docs/assessment.md#e-09). Approved issuer/audience profile and key ownership.

## Steps

1. Persist the selected public endpoint/method and grant matrix, approved discovery claims, explicit exclusions and observable response contracts as versioned test fixtures. Wire the current hosted RP, race and recovery evidence into a reusable release check. #133 and #134 retain ownership of qualification runs and the profile decision.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) The release check catches synthetic route, discovery, scope, status and conformance-claim drift. Each requirement names an exact evidence case, candidate identity and owning implementation issue. Missing evidence blocks the affected claim.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Signed access token support, hosted conformance and verifier caches**.

## Tracked work and blockers

Roadmap items [W-002](../../docs/github-issues.md#w-002). Existing owners and prerequisites [#134](../../docs/existing-work.md#issue-134).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001).

## Other milestones for this item

[Phase 3](../../phase/03-production/f-003-issuer-keys-and-discovery.md)
