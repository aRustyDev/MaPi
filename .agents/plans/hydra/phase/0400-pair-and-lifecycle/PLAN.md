# D · Composition and SQLite lifecycle · Workstream plan

## Goal

Run the actual service pair and prove persisted identity, migration and restart behavior before using it in staging.

## Non-goals

Cloudflare deployment or destructive restore of real storage.

## Context

The retained candidate passed local migration failure/retry and future-schema checks. Prior local candidate replacement used schema v3 on both sides. A real older release or first-release decision is still required. [Previous-release gap](../../../../../docs/src/reports/hydra-staging-review-local.md#migration-limits-and-next-decision) · [Hosted sequence under review](../../../../../docs/src/reports/hydra-staging-review-local.md#proposed-hosted-qualification-sequence-for-review)

## Stage sequence

| Stage | Prerequisites | Required handoff | Dispatch |
| --- | --- | --- | --- |
| [H08](prompts/goal-08-exact-local-composition.md) · Qualify the exact local service pair | [H02](../0100-package/prompts/goal-02-service-pair-package.md), [H04](../0200-nextgen-authority/prompts/goal-04-nextgen-login-consent.md), [H06](../0300-issuer-coordination/prompts/goal-06-rotation-and-revocation.md), [H07](../0300-issuer-coordination/prompts/goal-07-unknown-attempt-recovery.md) | exact local service-pair receipts and matched case matrix | Evidenced locally |
| [H09](prompts/goal-09-schema-restart.md) · Verify SQLite schema, rollback and restart | [H08](prompts/goal-08-exact-local-composition.md) | lifecycle matrix with before/after state, hashes and restart receipts | Evidenced locally |
| [H10](prompts/goal-10-prior-release-disposition.md) · Resolve the real previous-release upgrade case | [H09](prompts/goal-09-schema-restart.md) | old-to-new release receipt or dated first-release decision | Ready in parallel |

## Acceptance, failure and stop

Review the workstream when the listed outputs and the [H10](prompts/goal-10-prior-release-disposition.md) exit are dispositioned. An unresolved safety, authorization or artifact mismatch holds dependent execution. Link the candidate, evidence and applicable reviewer for each row. Stop at the workstream evidence and return the next eligible stage. [Master plan](../../PLAN.md)
