# F-005 Scoped Console users list and detail

[Inventory](../../FEATURES.md#f-005) · [Milestone](../../milestone/02-console.md)

## Delivery

Qualify rendered pagination, empty state, expansion denial, and scoped detail independent of list behavior.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Console runtime and selected admin read API.

## Implementation steps

1. Verify the rendered users list, pagination, empty lists, detail and field visibility through the scoped Console client. Use backend-authoritative lists and details and demonstrate isolation during an active project change. Keep broader Nextgen management operations in historical scope unless commissioned.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens. Exactly A rows appear once. Empty query succeeds without phantom items. A zero-child user remains visible. Foreign detail and foreign cursor fail without disclosing records. Base users render with a continuation. The denied fields remain absent and the next page stays in unexpanded mode.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens. Waits on [W-006](../../docs/github-issues.md#w-006) · [W-007](../../docs/github-issues.md#w-007). Use selected scoped user read endpoints and approved Keto decisions. Existing Nextgen read mocks alone cannot satisfy this gate. [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#150](https://github.com/aRustyDev/MaPi/issues/150)

**Open question** Field redaction and page stability under project switch. **Delivery gate** Keto policy/identity fixture availability.

## Related milestones

[Frontend release and handoff](../../phase/03-release/f-005-console-users.md)
