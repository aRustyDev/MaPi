# F-007 Optional API-key experience

[Inventory](../../FEATURES.md#f-007) · [Milestone](../../milestone/02-console.md)

## Delivery

Produce an optional Console scope decision and fixture design for Talos. Keep the issue independent of promotion.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Talos adoption and supported admin contract.

## Implementation steps

1. Timebox the optional frontend boundary to two working days. Determine whether selected Talos capabilities should appear in the Console, surface elsewhere, or stay API-only. If included later, specify create-once reveal, list metadata, revocation and authorization tests without introducing another key store.

## Acceptance evidence

- [W-010](../../docs/github-issues.md#w-010) Decide the initial Talos API-key experience in the ZITADEL Console. Attach the named comparison, artifact digest and disposition to the issue.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-010](../../docs/github-issues.md#w-010) Decide the initial Talos API-key experience in the ZITADEL Console. Waits on [W-007](../../docs/github-issues.md#w-007). Use current Talos decisions to bound the UI study. The study is independent of frontend release acceptance. [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141) · [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152)

**Open question** UI scope, edition, and reveal policy. **Delivery gate** Optional study result does not gate release.
