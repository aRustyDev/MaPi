# 0006 · Resume record

## Evidence at the source snapshot

Hosted common baseline restored. #138 closed. · MaPi revision `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866` · December 4, 2026.

The common engines measured 41,817,731 bytes each, with 113/94 ms platform startup. After the failed streamed comparison, primary returned to e4ba7a70-58b0-4608-a187-b22c40438345 at 100% in deployment 2c95bf32-1371-4add-adb8-61cf8002bd78. Secondary retained ac8cffd4-a045-4a08-a06b-68b21eafd22b. These are published observations.

- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Common private staging build evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#common-engine-build-in-private-staging)
- [Private staging runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)

## Resume from

**Run status** Carry forward · Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.

Verify [0002](../0002-runtime-poc/PLAN.md), [0003](../0003-identity-ownership/PLAN.md). Open [the stage plan](PLAN.md) and compare the current authority, evidence and expected outputs against the snapshot. Keep failed or superseded observations attached to their original candidate.

## Run log

| Checkpoint | Evidence to record |
| --- | --- |
| Before work | Reviewed scope, exact revision, environment, candidate pins, dependency disposition |
| During work | Check or test executed, observed outcome, evidence location and active job handle when applicable |
| Handoff | Completed and open criteria, verified rollback or cleanup, reviewer, next dependency |

No new run was performed while writing this plan.
