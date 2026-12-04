# 0016 · Product requirements

## Outcome

Rehearse supported PostgreSQL primary loss and prove that acknowledged security mutations survive or that affected scope stays fenced.

## In scope

Disposable production-like recovery topology, backup/WAL provenance, accepted password change, revoke and disable receipts, scoped recovery and checked reopen.

## Out of scope

No destructive production failover, finite recovery claims beyond the approved loss model, or reopening a stale or uncertain authority.

## Release criteria

- [ ] No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- [ ] A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- [ ] Reconcile post-backup password change, direct session revoke and identity disable against external receipts. Measure detection/fence-to-verified-reopen duration and zero lost acknowledged changes. A missing segment keeps the cohort closed.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A measured recovery dossier and explicit supported fault boundary for 0017 and application #188.

## Disposition

On uncertain lineage, stale writes or an RTO miss, record the observed recovery envelope and retain the fence. Sign the rehearsal only within the demonstrated loss class.

[#229](https://github.com/aRustyDev/MaPi/issues/229) · [#188](https://github.com/aRustyDev/MaPi/issues/188)
