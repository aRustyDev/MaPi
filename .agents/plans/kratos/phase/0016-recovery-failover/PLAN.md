# 0016 · Production recovery rehearsal · Standalone stage plan

**Milestone** Production · **Work item** W-010 · **Snapshot** W-010 rehearsal awaits qualified W-009 and an isolated loss model. · [#229](https://github.com/aRustyDev/MaPi/issues/229) · [#188](https://github.com/aRustyDev/MaPi/issues/188)

## Run status and parallel work

**Blocked.** Defer the rehearsal until 0011 and 0012 establish W-009. Once qualified, it may use an independent recovery environment alongside 0015 dossier review. The production decision stays separate.

## Goal

Rehearse supported PostgreSQL primary loss and prove that acknowledged security mutations survive or that affected scope stays fenced.

## Scope

Disposable production-like recovery topology, backup/WAL provenance, accepted password change, revoke and disable receipts, scoped recovery and checked reopen. Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

## Non-goals

No destructive production failover, finite recovery claims beyond the approved loss model, or reopening a stale or uncertain authority.

## Prerequisites

- Stage inputs · [0011](../0011-sustained-capacity/PLAN.md), [0012](../0012-origin-outage/PLAN.md) (W-009).
- Exact qualified candidate, declared provider loss model and verified WAL/replica behavior, reviewer, private failover authorization and independent redacted receipts. Confirm the selected provider tier actually supports the declared loss model and backup/WAL lineage. Define acknowledgment and independently durable receipts, an isolated writer fence, a clock origin and the 60-minute objective.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The plan proposes RPO zero for acknowledged critical mutations, with RTO ≤60 minutes from detection and fencing to checked reopen. The provider tier and model must be proven in this rehearsal.

## Example

The synthetic database loses the primary after an acknowledged revoke. Recovery retains that revoke, or the cohort remains fenced.

## Steps and tasks

1. Establish a verified pre-mutation backup. Record independent receipts for acknowledged post-backup password change, session revoke and identity disable.
2. Fence the synthetic cohort and induce the declared isolated primary loss. Recover eligible data with verified continuity and compare current identities, sessions and receipt versions.
3. Test a deliberately missing recovery segment. Verify a fail-closed outcome there and measure readmitted timing only after reconciliation in the supported success case.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- [ ] A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- [ ] Reconcile post-backup password change, direct session revoke and identity disable against external receipts. Measure detection/fence-to-verified-reopen duration and zero lost acknowledged changes. A missing segment keeps the cohort closed.

## Failure criteria

Lost acknowledged writes, stale sessions reactivated, unsupported provider guarantees, missing WAL proof or unverified reopen prevents handoff. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A measured recovery dossier and explicit supported fault boundary for 0017 and application #188.

On uncertain lineage, stale writes or an RTO miss, record the observed recovery envelope and retain the fence. Sign the rehearsal only within the demonstrated loss class.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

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

## References

- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
