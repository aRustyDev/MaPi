# H10 · Resolve the real previous-release upgrade case

**Scope:** Read-only provenance and local upgrade. **Tracking:** C-001, W-001 · #163, #190. **Dispatch:** Ready in parallel. Inventory authentic prior releases and draft the first-release decision. Running an upgrade or accepting an exception requires the corresponding evidence.

## Goal

Obtain a provenance-verified prior SQLite release and prove migration, or obtain a recorded first-release disposition.

## Non-goals

Manufacturing an old release, using an emulated schema as evidence, or deleting unresolved history.

## Context and prerequisites

- [H09](goal-09-schema-restart.md) supplies lifecycle matrix with before/after state, hashes and restart receipts.
- Migration inputs: Release inventories and H09 results to start. Prior deployed build and config for the upgrade branch, or owner decision for the first-release branch
- The recorded H09 lifecycle cases suffice to start the read-only release inventory. The upgrade branch additionally needs authentic earlier release bytes, config, recorded older schema and a disposable copy. The first-release branch needs release-owner review of the inventory.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Retained candidate lifecycle evidence](../../../../../../docs/src/reports/hydra-retained-lifecycle-local.md) · [Prototype milestone](../../../../mapi/hydra/milestone/01-prototype.md) · [Repository and Codex source register](../../../refs/other-workers.md)

[Previous-release gap](../../../../../../docs/src/reports/hydra-staging-review-local.md#migration-limits-and-next-decision) · [Hosted sequence under review](../../../../../../docs/src/reports/hydra-staging-review-local.md#proposed-hosted-qualification-sequence-for-review)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Inventory release records and digest-pinned artifacts. With an authentic v1/v2 pair, seed state using the old release, then upgrade via the exact supported candidate and rerun continuity/deny controls. If first release, record owner decision, scope and when this gate applies again.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the old-to-new release receipt or dated first-release decision from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

For a real predecessor, retain both manifests and the old release record. Seed an unused code, live and revoked grants, keys and a Nextgen session through the old Worker. Migrate a disposable copy and confirm the code exchanges once, live grants and keys remain valid, and an acknowledged revocation stays closed. For first release, record which release inventory was checked, who confirmed the disposition, and scope H09 as local migration evidence.

## Acceptance criteria

Either prove continuity from the authentic older release on matching artifacts, or link the dated, issuer- and candidate-scoped first-release disposition with owner, searched releases and trigger for the next real upgrade. Record H09 limitations in either outcome.

## Failure criteria

Missing proof of older artifact identity, unreviewed waiver, or inferring first release from a current namespace or checkout alone. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

An intentionally downgraded database stays in H09 evidence even if every current migration test passes.

## Stop point

Stop at a passing old-to-new receipt, a owner-recorded first-release disposition, or a blocked inventory naming the missing artifact or owner. H10 cannot grant namespace freshness, event exclusivity or H12 deployment authority. Both H12 creation and H14 review consume the migration disposition. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H10 — Resolve the real previous-release upgrade case — from .agents/plans/hydra/phase/0400-pair-and-lifecycle/prompts/goal-10-prior-release-disposition.md.
Dispatch: Ready in parallel. Inventory authentic prior releases and draft the first-release decision. Running an upgrade or accepting an exception requires the corresponding evidence.
Scope: Read-only provenance and local upgrade. Obtain a provenance-verified prior SQLite release and prove migration, or obtain a recorded first-release disposition.
Out of scope: Manufacturing an old release, using an emulated schema as evidence, or deleting unresolved history.
Prerequisites: H09. Migration inputs: Release inventories and H09 results to start. Prior deployed build and config for the upgrade branch, or owner decision for the first-release branch. The recorded H09 lifecycle cases suffice to start the read-only release inventory. The upgrade branch additionally needs authentic earlier release bytes, config, recorded older schema and a disposable copy. The first-release branch needs release-owner review of the inventory.
Tasks: Inventory release records and digest-pinned artifacts. With an authentic v1/v2 pair, seed state using the old release, then upgrade via the exact supported candidate and rerun continuity/deny controls. If first release, record owner decision, scope and when this gate applies again.
Accept only if: Either prove continuity from the authentic older release on matching artifacts, or link the dated, issuer- and candidate-scoped first-release disposition with owner, searched releases and trigger for the next real upgrade. Record H09 limitations in either outcome.
Fail or block if: Missing proof of older artifact identity, unreviewed waiver, or inferring first release from a current namespace or checkout alone. State any missing prerequisite or permission explicitly.
Stop at a passing old-to-new receipt, a owner-recorded first-release disposition, or a blocked inventory naming the missing artifact or owner. H10 cannot grant namespace freshness, event exclusivity or H12 deployment authority. Both H12 creation and H14 review consume the migration disposition.
```
