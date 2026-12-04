# 0016.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0016 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0016-recovery-failover/PLAN.md and the current authoritative evidence.

Scope
Disposable production-like recovery topology, backup/WAL provenance, accepted password change, revoke and disable receipts, scoped recovery and checked reopen.
Current run boundary · Blocked · Defer the rehearsal until 0011 and 0012 establish W-009. Once qualified, it may use an independent recovery environment alongside 0015 dossier review. The production decision stays separate.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0011,0012 (W-009). Exact qualified candidate, declared provider loss model and verified WAL/replica behavior, reviewer, private failover authorization and independent redacted receipts. Confirm the selected provider tier actually supports the declared loss model and backup/WAL lineage. Define acknowledgment and independently durable receipts, an isolated writer fence, a clock origin and the 60-minute objective.

Tasks
- Establish a verified pre-mutation backup. Record independent receipts for acknowledged post-backup password change, session revoke and identity disable.
- Fence the synthetic cohort and induce the declared isolated primary loss. Recover eligible data with verified continuity and compare current identities, sessions and receipt versions.
- Test a deliberately missing recovery segment. Verify a fail-closed outcome there and measure readmitted timing only after reconciliation in the supported success case.

Acceptance criteria
- No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- Reconcile post-backup password change, direct session revoke and identity disable against external receipts. Measure detection/fence-to-verified-reopen duration and zero lost acknowledged changes. A missing segment keeps the cohort closed.

Stop point
On uncertain lineage, stale writes or an RTO miss, record the observed recovery envelope and retain the fence. Sign the rehearsal only within the demonstrated loss class.
```
