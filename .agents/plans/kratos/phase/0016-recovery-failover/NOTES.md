# 0016 · Stage notes

## Known considerations

The plan proposes RPO zero for acknowledged critical mutations, with RTO ≤60 minutes from detection and fencing to checked reopen. The provider tier and model must be proven in this rehearsal.

## Concrete scenario

The synthetic database loses the primary after an acknowledged revoke. Recovery retains that revoke, or the cohort remains fenced.

## Watch for

Lost acknowledged writes, stale sessions reactivated, unsupported provider guarantees, missing WAL proof or unverified reopen prevents handoff.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

On uncertain lineage, stale writes or an RTO miss, record the observed recovery envelope and retain the fence. Sign the rehearsal only within the demonstrated loss class.

[#229](https://github.com/aRustyDev/MaPi/issues/229) · [#188](https://github.com/aRustyDev/MaPi/issues/188)
