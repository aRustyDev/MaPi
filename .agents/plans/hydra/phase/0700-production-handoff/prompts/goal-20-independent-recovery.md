# H20 · Prove post-backup revocation recovery

**Scope:** Authorized isolated recovery rehearsal. **Tracking:** F-004, F-005, C-005, W-004 · #165–#168, #170, #193. **Dispatch:** Blocked. After H18, run recovery alongside H19 only in a separate restore domain with independently controlled evidence.

## Goal

Demonstrate independent recovery after primary loss with acknowledged revoke preserved.

## Non-goals

Restoring the active issuer, treating restart as primary loss, or reopening production.

## Context and prerequisites

- [H18](../../0600-bearer-mvp/prompts/goal-18-hosted-runtime-mvp-review.md) supplies runtime report and reviewer-recorded MVP decision.
- Recovery inputs: Independent authority and audit/custody checkpoints, dated backup, approved restore domain and case-specific RPO/RTO
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Production milestone](../../../../mapi/hydra/milestone/03-production.md) · [Recovery and transition contract](../../../../mapi/hydra/docs/recovery.md) · [Telemetry and operational evidence](../../../../mapi/hydra/docs/telemetry.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md) · [Credential and operation boundaries](../../../AUTH.md)

[Recovery requirements](../../../../mapi/hydra/docs/recovery.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Verify independently administered inventory, custody, replay checkpoints and records. Restore a pre-revoke snapshot in the declared isolated failure domain, reconcile the later receipt plus in-flight attempts, test missing authority/receipt and reconstruction interruption, and measure per-class RPO and RTO.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the independent recovery rehearsal and custody/acknowledgment ledger from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Acknowledged online revocation cannot resurrect after restore, neighboring issuer remains available, absent independent evidence keeps the cohort held, and offline expiry is charted separately.

## Failure criteria

Independent evidence lives inside the rollback domain, unknown attempt gets blindly repeated, restoration crosses tenant boundary, or bearer works after acknowledged revocation. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Restore the old database, deny access for the later revoked grant, confirm its same-subject sibling still works, and repeat with the evidence source absent.

## Stop point

Stop after recording the independent recovery rehearsal and custody/acknowledgment ledger and its disposition, or after documenting the missing prerequisite that prevents that handoff. The next consumers are [H21](goal-21-cutover-handoff.md). A successor requires its own execution or review decision.

## Agent prompt

```text
Execute only H20 — Prove post-backup revocation recovery — from .agents/plans/hydra/phase/0700-production-handoff/prompts/goal-20-independent-recovery.md.
Dispatch: Blocked. After H18, run recovery alongside H19 only in a separate restore domain with independently controlled evidence.
Scope: Authorized isolated recovery rehearsal. Demonstrate independent recovery after primary loss with acknowledged revoke preserved.
Out of scope: Restoring the active issuer, treating restart as primary loss, or reopening production.
Prerequisites: H18. Recovery inputs: Independent authority and audit/custody checkpoints, dated backup, approved restore domain and case-specific RPO/RTO
Tasks: Verify independently administered inventory, custody, replay checkpoints and records. Restore a pre-revoke snapshot in the declared isolated failure domain, reconcile the later receipt plus in-flight attempts, test missing authority/receipt and reconstruction interruption, and measure per-class RPO and RTO.
Accept only if: Acknowledged online revocation cannot resurrect after restore, neighboring issuer remains available, absent independent evidence keeps the cohort held, and offline expiry is charted separately.
Fail or block if: Independent evidence lives inside the rollback domain, unknown attempt gets blindly repeated, restoration crosses tenant boundary, or bearer works after acknowledged revocation. State any missing prerequisite or permission explicitly.
Stop after recording the independent recovery rehearsal and custody/acknowledgment ledger and disposition. Include candidate and environment, redacted evidence, and unresolved cases. Do not start a successor.
```
