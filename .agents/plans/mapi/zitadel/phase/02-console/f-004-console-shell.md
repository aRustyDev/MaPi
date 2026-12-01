# F-004 Console SPA, project bootstrap and sign-in

[Inventory](../../FEATURES.md#f-004) · [Milestone](../../milestone/02-console.md)

## Delivery

Load the real Console using authoritative runtime metadata, project selection, sign-in and sign-out.

## Builds on

Use the [prior phase](../../phase/01-login/f-004-console-shell.md). Pinned scripts and runtime read model.

## Implementation steps

1. Load the real Console SPA and resolve authoritative runtime from the exact registered origin. Keep public runtime data browser-safe, distinguish unprovisioned from unavailable and separate login project from the managed project decision. Use the production-shaped session adapter with no diagnostic shortcuts.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities. A and B receive distinct authorized runtime and session scope. Unknown/unavailable never hydrate another project. Outage has retry UX. Method and cache rules match the approved matrix. A recheck does not replay under a different identity. Confirmed sign-out blocks the old session at the authority and clears the Console tab. A different app session remains scoped to that app.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities. Waits on [W-003](../../docs/github-issues.md#w-003) · [W-005](../../docs/github-issues.md#w-005). Use the accepted session adapter and permission contract. Confirm origin and route ownership on the candidate. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#146](https://github.com/aRustyDev/MaPi/issues/146)

**Open question** Native bootstrap and owner route differences. **Delivery gate** Current auth and routing readiness.

## Related milestones

[Hosted login and account experience](../../phase/01-login/f-004-console-shell.md) · [Frontend release and handoff](../../phase/03-release/f-004-console-shell.md)
