# F-001 Issue, rotate and revoke machine keys

[Talos · PoC](../../milestone/00-poc.md) · [Inventory](../../FEATURES.md#f-001)

## Delivery

Pin the implementation and contract for the issue, rotate and revoke machine keys surface.

## Builds on

[E1](../../docs/assessment.md#e1) · [E3](../../docs/assessment.md#e3) · [E4](../../docs/assessment.md#e4)

Prerequisite work uses approved implementation and project-scoped writer.

## Implementation

1. Attach the in-flight patch, build and evidence to the Talos workstream. Capture a native oracle from the selected tag and generated SDK calls. Record the exact API profile, release conditions, license evidence and candidate deployment IDs.

## Acceptance evidence

- [W-001](../../docs/github-issues.md#w-001) Two synthetic projects produce a runnable redacted fixture pack. Source and candidate revisions, edition and unsupported options are explicit. The route matrix exercises real CLI or SDK calls and gateway status, method and slash variants.
  - **Route matrix with redirects disabled**. Record matched canonical behavior and exact error/status envelope. MaPi target rejects unadvertised variants without a redirect or mutation

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-001](../../docs/github-issues.md#w-001) Freeze Talos candidate provenance and the pinned client contract. Plan dependency Ready for provenance or fixture work. Existing issue gates [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141).

Remaining question concerns ambiguous response recovery and old-key retirement.

## Other milestones

[Talos · Prototype](../../phase/01-prototype/f-001-issued-key-lifecycle.md) · [Talos · Production](../../phase/03-production/f-001-issued-key-lifecycle.md)
