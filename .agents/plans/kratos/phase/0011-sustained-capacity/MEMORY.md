# 0011 · Resume record

## Evidence at the source snapshot

Full 30-minute workload has no passing candidate preflight. · MaPi revision `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866` · December 4, 2026.

The established profile is 10,000 identities per lane. The hot lane receives 20 live reads/s and 2 password attempts/s for 30 minutes. The current runner also sends one read/s to the neighbor. Each browser mode runs 20 journeys per project at concurrency four.

- [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Guarded synthetic inventory seeder](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-capacity-seed-local.md)
- [Private workload client and cleanup contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-capacity-traffic-local.md)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)

## Resume from

**Run status** Blocked · Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.

Verify [0006](../0006-private-staging/PLAN.md), [0008](../0008-operator-reads/PLAN.md), [0010](../0010-capacity-readiness/PLAN.md). Open [the stage plan](PLAN.md) and compare the current authority, evidence and expected outputs against the snapshot. Keep failed or superseded observations attached to their original candidate.

## Run log

| Checkpoint | Evidence to record |
| --- | --- |
| Before work | Reviewed scope, exact revision, environment, candidate pins, dependency disposition |
| During work | Check or test executed, observed outcome, evidence location and active job handle when applicable |
| Handoff | Completed and open criteria, verified rollback or cleanup, reviewer, next dependency |

No new run was performed while writing this plan.
