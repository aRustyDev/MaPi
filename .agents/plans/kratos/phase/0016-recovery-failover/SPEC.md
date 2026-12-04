# 0016 · Technical specification

## Contract

Rehearse supported PostgreSQL primary loss and prove that acknowledged security mutations survive or that affected scope stays fenced. The plan proposes RPO zero for acknowledged critical mutations, with RTO ≤60 minutes from detection and fencing to checked reopen. The provider tier and model must be proven in this rehearsal.

## Scope and preconditions

Disposable production-like recovery topology, backup/WAL provenance, accepted password change, revoke and disable receipts, scoped recovery and checked reopen.

Exact qualified candidate, declared provider loss model and verified WAL/replica behavior, reviewer, private failover authorization and independent redacted receipts. Confirm the selected provider tier actually supports the declared loss model and backup/WAL lineage. Define acknowledgment and independently durable receipts, an isolated writer fence, a clock origin and the 60-minute objective.

## Observable behavior

- No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- Reconcile post-backup password change, direct session revoke and identity disable against external receipts. Measure detection/fence-to-verified-reopen duration and zero lost acknowledged changes. A missing segment keeps the cohort closed.

## Denial and failure boundary

Lost acknowledged writes, stale sessions reactivated, unsupported provider guarantees, missing WAL proof or unverified reopen prevents handoff. No destructive production failover, finite recovery claims beyond the approved loss model, or reopening a stale or uncertain authority.

## Reference scenario

The synthetic database loses the primary after an acknowledged revoke. Recovery retains that revoke, or the cohort remains fenced.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
