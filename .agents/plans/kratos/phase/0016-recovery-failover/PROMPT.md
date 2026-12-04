# 0016 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0016 — Production recovery rehearsal.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0016-recovery-failover/. Replay earlier evidence only when needed to verify this stage.

Scope
Disposable production-like recovery topology, backup/WAL provenance, accepted password change, revoke and disable receipts, scoped recovery and checked reopen.
Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

Run status at the reviewed snapshot
Blocked · Defer the rehearsal until 0011 and 0012 establish W-009. Once qualified, it may use an independent recovery environment alongside 0015 dossier review. The production decision stays separate.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0011,0012 (W-009). Exact qualified candidate, declared provider loss model and verified WAL/replica behavior, reviewer, private failover authorization and independent redacted receipts. Confirm the selected provider tier actually supports the declared loss model and backup/WAL lineage. Define acknowledgment and independently durable receipts, an isolated writer fence, a clock origin and the 60-minute objective.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- Reconcile post-backup password change, direct session revoke and identity disable against external receipts. Measure detection/fence-to-verified-reopen duration and zero lost acknowledged changes. A missing segment keeps the cohort closed.

Failure criterion
Lost acknowledged writes, stale sessions reactivated, unsupported provider guarantees, missing WAL proof or unverified reopen prevents handoff.

Stop point
On uncertain lineage, stale writes or an RTO miss, record the observed recovery envelope and retain the fence. Sign the rehearsal only within the demonstrated loss class.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
