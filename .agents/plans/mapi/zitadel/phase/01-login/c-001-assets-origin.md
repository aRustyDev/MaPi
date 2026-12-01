# C-001 Static Assets, same-origin routing and builds

[Inventory](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/01-login.md)

## Delivery

Prove cache and fallback rules across two versioned asset sets.

## Builds on

Use the [prior phase](../../phase/00-baseline/c-001-assets-origin.md). Pinned component and Console lockfile.

## Implementation steps

1. Build login and Console from the pinned component and lockfile. Bind an asset manifest, routing behavior, CSP and runtime schema to each deployed version. Add a mixed-version browser test that detects stale HTML, wrong MIME, hashed asset delivery and API fallback mistakes. Reuse the existing static mount work.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Qualify versioned login and Console asset delivery. Canonical redirect is 308. Deep route gives shell. Missing asset and API get their own 404. Asset MIME and CSP match each complete build. HTML and runtime stay no-store.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003) Qualify versioned login and Console asset delivery. Waits on [W-001](../../docs/github-issues.md#w-001).

**Open question** Cache/asset compatibility during rollout. **Delivery gate** Hashes and exact deploy evidence.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/c-001-assets-origin.md) · [Hosted Console and scoped administration](../../phase/02-console/c-001-assets-origin.md) · [Frontend release and handoff](../../phase/03-release/c-001-assets-origin.md)
