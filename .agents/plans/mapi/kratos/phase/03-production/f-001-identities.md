# F-001 Identity, schema and owner mapping in Kratos Production

[Inventory row](../../FEATURES.md#f-001) · [Milestone](../../milestone/03-production.md)

## Delivery

- Rehearse identity import and one-writer cutover for a Kratos cohort.

## Builds on

[Kratos MVP plan](../../phase/02-mvp/f-001-identities.md) · [E-04](../../docs/assessment.md#e-04) · [E-08](../../docs/assessment.md#e-08). Verified route-to-network ownership and one-writer handover.

## Implementation steps

1. Run a scoped import and remap supported identifiers from the legacy authority. Stage a credential strategy, freeze writes, verify the final delta, require fresh session generation and rehearse reversal after a target write.

## Acceptance evidence

- [W-011](../../docs/github-issues.md#w-011). Export/import manifests reconcile the same identities and verified address state. Duplicate owners are quarantined, new writes are reconciled before authority changes, and the pre-cutover session cannot reappear.
  - **Rehearse one cohort and reverse one committed identity change**. One authority serves writes. Conflicts stay quarantined, old sessions do not regain activity, and reversal preserves the acknowledged identity change or remains fenced.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-011](../../docs/github-issues.md#w-011) · after [W-010](../../docs/github-issues.md#w-010) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147), [#188](https://github.com/aRustyDev/mapi/issues/188).

Open question. Existing identity namespace and hash import policy.

## Other milestones for this item

[Kratos Prototype](../../phase/01-prototype/f-001-identities.md) · [Kratos MVP](../../phase/02-mvp/f-001-identities.md)
