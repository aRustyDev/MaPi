# H07 · Settle uncertain attempts and bound startup recovery

**Scope:** Local implementation. **Tracking:** C-003, F-002, F-004 · #133, #161. **Dispatch:** Evidenced locally. Local cutoff, uncertain attempts and post-commit fault cases have receipts. Hosted old-event exclusivity is open.

## Goal

Prove reserve/commit/deny/cancel behavior across interruption, restart and bounded alarm cleanup.

## Non-goals

Marking a hosted namespace drained or exposing a recovery-control RPC.

## Context and prerequisites

- [H05](goal-05-atomic-mint-release.md) supplies transaction and receipt invariant report.
- Recovery inputs: `mint-settlement-barrier.js`, `mint-recovery-cutoff.js`, `token-orchestration.js` in `src/workers/hydra-issuer/`; recipes `test-recovery`, `test-settlement`, `test-orchestration`
- Use the original attempt ID, a persisted recovery cutoff and separately labeled pending and ready barrier fixtures. Model absent, committed, released and denied receipts.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Mint settlement and barrier design](../../../../../../docs/src/reports/hydra-mvp-settlement.md) · [Replacement candidate fence evidence](../../../../../../docs/src/reports/hydra-fence-fix-local.md) · [Recovery and transition contract](../../../../mapi/hydra/docs/recovery.md)

[Reservation and cutoff](../../../../../../docs/src/reports/hydra-mvp-settlement.md) · [Post-commit faults](../../../../../../docs/src/reports/hydra-staging-review-local.md#local-behavior)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Reconcile the original attempt ID on unknown outcomes. Check persisted cutoff, pending versus ready barrier, prior-event fencing, post-commit unavailable/exception/timeout and retry behavior. Use instrumented test harnesses outside release bundles.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the local fault/recovery receipts and event-order matrix from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Code and refresh fail closed after a lost reply. Keep a potentially executable reservation pending. Only a proven exclusive handler generation and the eligible cutoff permit terminalization. Show bounded cursor progress and idempotent cleanup after duplicate alarms and restart.

## Failure criteria

Timeout substituted for drain, reservation deleted before mutation is ruled out, response bytes released after unknown authority, or alarms skip durable cleanup. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Hold an authority response after commit, make final authority unavailable, then reconcile the denied receipt with the same attempt ID.

## Stop point

Stop with the local reservation matrix and outstanding hosted replacement case. A timeout, empty object, storage enumeration or local restart cannot authorize a hosted drain. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H07 — Settle uncertain attempts and bound startup recovery — from .agents/plans/hydra/phase/0300-issuer-coordination/prompts/goal-07-unknown-attempt-recovery.md.
Dispatch: Evidenced locally. Local cutoff, uncertain attempts and post-commit fault cases have receipts. Hosted old-event exclusivity is open.
Scope: Local implementation. Prove reserve/commit/deny/cancel behavior across interruption, restart and bounded alarm cleanup.
Out of scope: Marking a hosted namespace drained or exposing a recovery-control RPC.
Prerequisites: H05. Recovery inputs: mint-settlement-barrier.js, mint-recovery-cutoff.js, token-orchestration.js in src/workers/hydra-issuer/; recipes test-recovery, test-settlement, test-orchestration. Use the original attempt ID, a persisted recovery cutoff and separately labeled pending and ready barrier fixtures. Model absent, committed, released and denied receipts.
Tasks: Reconcile the original attempt ID on unknown outcomes. Check persisted cutoff, pending versus ready barrier, prior-event fencing, post-commit unavailable/exception/timeout and retry behavior. Use instrumented test harnesses outside release bundles.
Accept only if: Code and refresh fail closed after a lost reply. Keep a potentially executable reservation pending. Only a proven exclusive handler generation and the eligible cutoff permit terminalization. Show bounded cursor progress and idempotent cleanup after duplicate alarms and restart.
Fail or block if: Timeout substituted for drain, reservation deleted before mutation is ruled out, response bytes released after unknown authority, or alarms skip durable cleanup. State any missing prerequisite or permission explicitly.
Stop with the local reservation matrix and outstanding hosted replacement case. A timeout, empty object, storage enumeration or local restart cannot authorize a hosted drain.
```
