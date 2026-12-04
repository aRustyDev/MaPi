# H09 · Verify SQLite schema, rollback and restart

**Scope:** Local workerd with disposable storage. **Tracking:** C-001, C-003 · #161, #163. **Dispatch:** Evidenced locally. Exact local modules cover emulated v1/v2 rollback and retry, v4 rejection and persisted restart. Two v3 candidates also replaced each other locally.

## Goal

Verify fresh install, durable restart and ordered version migrations on release modules with intact state.

## Non-goals

Claiming a true prior-release upgrade or restoring a production database.

## Context and prerequisites

- [H08](goal-08-exact-local-composition.md) supplies exact local service-pair receipts and matched case matrix.
- Lifecycle inputs: `src/workers/hydra-issuer/schema-version.js`, recipe `test-schema-upgrade`; retained module and migration-fault modes in `scripts/test-hydra-revocation.mjs`
- Use the reviewed prebuilt modules, a stopped disposable database selected by issuer identity and a before/after state inventory. Keep emulated v1/v2, unknown future version and v3-to-v3 candidate replacement as separate cases.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Retained candidate lifecycle evidence](../../../../../../docs/src/reports/hydra-retained-lifecycle-local.md) · [Mint settlement and barrier design](../../../../../../docs/src/reports/hydra-mvp-settlement.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md)

[Exact-module lifecycle cases](../../../../../../docs/src/reports/hydra-staging-review-local.md#migration-limits-and-next-decision) · [Instrumented history checks](../../../../../../docs/src/reports/hydra-retained-lifecycle-local.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Use disposable copies with unexchanged codes, active/revoked grants, signing keys and sessions. Exercise same-schema module replacement, emulated v1 and v2 to v3, injected SQL interruption and retry, and unknown future or malformed history before recovery writes.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the lifecycle matrix with before/after state, hashes and restart receipts from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

For both v1 and v2, abort the migration marker, observe token-free exchange failure, verify state rolls back, restart and exchange the original code exactly once. With a future marker, prove startup makes no recovery writes against a cutoff that would otherwise advance. Verify keys, live/revoked grants and real sessions through restart. Identify the fixture used for malformed history and typed SQL.

## Failure criteria

Successful token response during failure, partially applied version marker, unknown schema recovery writes, or same-schema replacement labeled a prior-schema upgrade. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Insert a synthetic future version only in a disposable local copy, show guard failures leave state unchanged, then remove it to reset the fixture.

## Stop point

Stop with version, state and case receipts. Record an injected SQL fault, same-schema replacement and database edits as their respective local cases. A genuine prior-release upgrade goes to H10. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H09 — Verify SQLite schema, rollback and restart — from .agents/plans/hydra/phase/0400-pair-and-lifecycle/prompts/goal-09-schema-restart.md.
Dispatch: Evidenced locally. Exact local modules cover emulated v1/v2 rollback and retry, v4 rejection and persisted restart. Two v3 candidates also replaced each other locally.
Scope: Local workerd with disposable storage. Verify fresh install, durable restart and ordered version migrations on release modules with intact state.
Out of scope: Claiming a true prior-release upgrade or restoring a production database.
Prerequisites: H08. Lifecycle inputs: src/workers/hydra-issuer/schema-version.js, recipe test-schema-upgrade; retained module and migration-fault modes in scripts/test-hydra-revocation.mjs. Use the reviewed prebuilt modules, a stopped disposable database selected by issuer identity and a before/after state inventory. Keep emulated v1/v2, unknown future version and v3-to-v3 candidate replacement as separate cases.
Tasks: Use disposable copies with unexchanged codes, active/revoked grants, signing keys and sessions. Exercise same-schema module replacement, emulated v1 and v2 to v3, injected SQL interruption and retry, and unknown future or malformed history before recovery writes.
Accept only if: For both v1 and v2, abort the migration marker, observe token-free exchange failure, verify state rolls back, restart and exchange the original code exactly once. With a future marker, prove startup makes no recovery writes against a cutoff that would otherwise advance. Verify keys, live/revoked grants and real sessions through restart. Identify the fixture used for malformed history and typed SQL.
Fail or block if: Successful token response during failure, partially applied version marker, unknown schema recovery writes, or same-schema replacement labeled a prior-schema upgrade. State any missing prerequisite or permission explicitly.
Stop with version, state and case receipts. Record an injected SQL fault, same-schema replacement and database edits as their respective local cases. A genuine prior-release upgrade goes to H10.
```
