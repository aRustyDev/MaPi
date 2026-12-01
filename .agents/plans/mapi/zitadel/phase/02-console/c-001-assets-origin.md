# C-001 Static Assets, same-origin routing and builds

[Inventory](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/02-console.md)

## Delivery

Apply exact origin and runtime checks to the integrated Console shell.

## Builds on

Use the [prior phase](../../phase/01-login/c-001-assets-origin.md). Pinned component and Console lockfile.

## Implementation steps

1. Load the real Console SPA and resolve authoritative runtime from the exact registered origin. Keep public runtime data browser-safe, distinguish unprovisioned from unavailable and separate login project from the managed project decision. Use the production-shaped session adapter with no diagnostic shortcuts.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities. A and B receive distinct authorized runtime and session scope. Unknown/unavailable never hydrate another project. Outage has retry UX. Method and cache rules match the approved matrix. A recheck does not replay under a different identity. Confirmed sign-out blocks the old session at the authority and clears the Console tab. A different app session remains scoped to that app.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities. Waits on [W-003](../../docs/github-issues.md#w-003) · [W-005](../../docs/github-issues.md#w-005). Use the accepted session adapter and permission contract. Confirm origin and route ownership on the candidate. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#146](https://github.com/aRustyDev/MaPi/issues/146)

**Open question** Cache/asset compatibility during rollout. **Delivery gate** Hashes and exact deploy evidence.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/c-001-assets-origin.md) · [Hosted login and account experience](../../phase/01-login/c-001-assets-origin.md) · [Frontend release and handoff](../../phase/03-release/c-001-assets-origin.md)
