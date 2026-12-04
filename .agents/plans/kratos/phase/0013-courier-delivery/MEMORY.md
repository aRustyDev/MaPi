# 0013 · Resume record

## Evidence at the source snapshot

Local relay and lease passed. Fenced completion and actual delivery remain open. · MaPi revision `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866` · December 4, 2026.

The local scheduler and Queue consumer recover opaque wakeups via PostgreSQL and a durable sweep cursor. The consumer retries each claim. Fenced completion, coordination with stock courier, expiry/suspension at dispatch and provider outcome reconciliation still need proof.

- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)

## Resume from

**Run status** Ready locally · Develop fenced completion, provider ambiguity and dead-letter tests with a synthetic local sender in parallel with 0007, 0009 and 0010. Real sending needs a named authorized sender and recipient policy.

Verify [0003](../0003-identity-ownership/PLAN.md), [0004](../0004-browser-contract/PLAN.md) · [0006](../0006-private-staging/PLAN.md) for hosted sender. Open [the stage plan](PLAN.md) and compare the current authority, evidence and expected outputs against the snapshot. Keep failed or superseded observations attached to their original candidate.

## Run log

| Checkpoint | Evidence to record |
| --- | --- |
| Before work | Reviewed scope, exact revision, environment, candidate pins, dependency disposition |
| During work | Check or test executed, observed outcome, evidence location and active job handle when applicable |
| Handoff | Completed and open criteria, verified rollback or cleanup, reviewer, next dependency |

No new run was performed while writing this plan.
