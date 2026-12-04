# 0016.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0016 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0016-recovery-failover/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Blocked · Defer the rehearsal until 0011 and 0012 establish W-009. Once qualified, it may use an independent recovery environment alongside 0015 dossier review. The production decision stays separate.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0011,0012 (W-009). Read Goal 02 evidence, current issue state and the stop point. A measured recovery dossier and explicit supported fault boundary for 0017 and application #188.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. Lost acknowledged writes, stale sessions reactivated, unsupported provider guarantees, missing WAL proof or unverified reopen prevents handoff.

Acceptance criteria
- No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- Reconcile post-backup password change, direct session revoke and identity disable against external receipts. Measure detection/fence-to-verified-reopen duration and zero lost acknowledged changes. A missing segment keeps the cohort closed.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
