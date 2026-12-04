# H05 · Prove atomic mutation and release fencing

**Scope:** Local implementation. **Tracking:** F-001, F-002, C-003 · #132, #133. **Dispatch:** Evidenced locally. Receipt linkage, rollback and release fencing have local witnesses. Bind each case to its specific module and harness.

## Goal

Bind code, PKCE, session and grant before authorization redirect; commit token mutation and exact receipt in the issuer transaction, then separately authorize release.

## Non-goals

JWT profile expansion or promotion of a pending barrier.

## Context and prerequisites

- [H00](../../0000-feasibility/prompts/goal-00-adoption-evidence.md) supplies adoption evidence map.
- Issuer inputs: `src/workers/hydra-issuer/worker.js` and `issuer-fence.js`; recipes `test-auth-fault`, `test-settlement`, `test-access-receipt`
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[SQLite implementation plan](../../../../mapi/hydra/phase/02-mvp/sqlite-issuer.md) · [Mint settlement and barrier design](../../../../../../docs/src/reports/hydra-mvp-settlement.md) · [Replacement candidate fence evidence](../../../../../../docs/src/reports/hydra-fence-fix-local.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md)

[Receipt matching](../../../../../../docs/src/reports/hydra-access-receipt-local.md) · [Closed-fence correction](../../../../../../docs/src/reports/hydra-fence-fix-local.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Trace transactionSync and Go callback boundaries, release rechecks and receipt-to-response digest. Run authorization-fault, mint and receipt tests with rollback, commit-before-release and lost replies.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the transaction and receipt invariant report from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

A failed commit leaves no released response; the committed attempt is correlated to the exact token signature digest and live grant/session epoch before release.

## Failure criteria

Runtime DDL in mint; token bytes without a matching committed receipt or after a confirmed closed fence; raw tokens stored as receipts. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Hold a committed response, close its grant epoch, and confirm token-free invalid_grant on the losing schedule.

## Stop point

Stop after recording the transaction and receipt invariant report and its disposition, or after documenting the missing prerequisite that prevents that handoff. The next consumers are [H06](goal-06-rotation-and-revocation.md), [H07](goal-07-unknown-attempt-recovery.md). A successor requires its own execution or review decision.

## Agent prompt

```text
Execute only H05 — Prove atomic mutation and release fencing — from .agents/plans/hydra/phase/0300-issuer-coordination/prompts/goal-05-atomic-mint-release.md.
Dispatch: Evidenced locally. Receipt linkage, rollback and release fencing have local witnesses. Bind each case to its specific module and harness.
Scope: Local implementation. Bind code, PKCE, session and grant before authorization redirect; commit token mutation and exact receipt in the issuer transaction, then separately authorize release.
Out of scope: JWT profile expansion or promotion of a pending barrier.
Prerequisites: H00. Issuer inputs: src/workers/hydra-issuer/worker.js and issuer-fence.js; recipes test-auth-fault, test-settlement, test-access-receipt
Tasks: Trace transactionSync and Go callback boundaries, release rechecks and receipt-to-response digest. Run authorization-fault, mint and receipt tests with rollback, commit-before-release and lost replies.
Accept only if: A failed commit leaves no released response; the committed attempt is correlated to the exact token signature digest and live grant/session epoch before release.
Fail or block if: Runtime DDL in mint; token bytes without a matching committed receipt or after a confirmed closed fence; raw tokens stored as receipts. State any missing prerequisite or permission explicitly.
Stop after recording the transaction and receipt invariant report and disposition. Include candidate and environment, redacted evidence, and unresolved cases. Do not start a successor.
```
