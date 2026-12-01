# C-003 Console runtime and scoped API projection

[Inventory](../../CAPABILITIES.md#c-003) · [Milestone](../../milestone/02-console.md)

## Delivery

Integrate scoped runtime, users and administrator endpoints. Record the optional Talos display boundary.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Admin API and permission adapter contracts.

## Implementation steps

1. Load the real Console SPA and resolve authoritative runtime from the exact registered origin. Keep public runtime data browser-safe, distinguish unprovisioned from unavailable and separate login project from the managed project decision. Use the production-shaped session adapter with no diagnostic shortcuts.
2. Verify the rendered users list, pagination, empty lists, detail and field visibility through the scoped Console client. Use backend-authoritative lists and details and demonstrate isolation during an active project change. Keep broader Nextgen management operations in historical scope unless commissioned.
3. Drive add, list and remove administrator through the real Console and the first Keto-backed Admin slice. Resolve ambiguous replies through scoped authoritative readback. Show direct and team-derived grants correctly and prevent stale decisions from re-enabling actions.
4. Timebox the optional frontend boundary to two working days. Determine whether selected Talos capabilities should appear in the Console, surface elsewhere, or stay API-only. If included later, specify create-once reveal, list metadata, revocation and authorization tests without introducing another key store.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities. A and B receive distinct authorized runtime and session scope. Unknown/unavailable never hydrate another project. Outage has retry UX. Method and cache rules match the approved matrix. A recheck does not replay under a different identity. Confirmed sign-out blocks the old session at the authority and clears the Console tab. A different app session remains scoped to that app.
- [W-008](../../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens. Exactly A rows appear once. Empty query succeeds without phantom items. A zero-child user remains visible. Foreign detail and foreign cursor fail without disclosing records. Base users render with a continuation. The denied fields remain absent and the next page stays in unexpanded mode.
- [W-009](../../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys. One grant and one backend outcome on lost reply. Inherited permission remains when still supported. Final removed privilege denies next operation and UI drop follows authority result.
- [W-010](../../docs/github-issues.md#w-010) Decide the initial Talos API-key experience in the ZITADEL Console. Attach the named comparison, artifact digest and disposition to the issue.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities. Waits on [W-003](../../docs/github-issues.md#w-003) · [W-005](../../docs/github-issues.md#w-005). Use the accepted session adapter and permission contract. Confirm origin and route ownership on the candidate. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#146](https://github.com/aRustyDev/MaPi/issues/146)
- [W-008](../../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens. Waits on [W-006](../../docs/github-issues.md#w-006) · [W-007](../../docs/github-issues.md#w-007). Use selected scoped user read endpoints and approved Keto decisions. Existing Nextgen read mocks alone cannot satisfy this gate. [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#150](https://github.com/aRustyDev/MaPi/issues/150)
- [W-009](../../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys. Waits on [W-007](../../docs/github-issues.md#w-007) · [W-008](../../docs/github-issues.md#w-008). Wait for the first scoped Keto Admin operations and its authorization gate. [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150)
- [W-010](../../docs/github-issues.md#w-010) Decide the initial Talos API-key experience in the ZITADEL Console. Waits on [W-007](../../docs/github-issues.md#w-007). Use current Talos decisions to bound the UI study. The study is independent of frontend release acceptance. [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141) · [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152)

**Open question** Selected project, authz and safe credential scope. **Delivery gate** Manage no authority from browser state.

## Related milestones

[Frontend release and handoff](../../phase/03-release/c-003-admin-adapter.md)
