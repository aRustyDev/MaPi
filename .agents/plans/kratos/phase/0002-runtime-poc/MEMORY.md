# 0002 · Resume record

## Evidence at the source snapshot

Two-backend PoC passed bounded fixtures. W-002 and #144 are open. · MaPi revision `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866` · December 4, 2026.

The packed implementation proved both backends for bounded flows. This stage gives the later PostgreSQL staging design its contract. A successful SQLite PoC establishes only the tested profile.

- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Kratos conversion map](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/conversion-map.md)
- [Kratos Workers PoC recipes](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md)
- [Stock cancellation, restart and remaining seam checks](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md#cancellation-inside-the-postgresql-login-transaction)

## Resume from

**Run status** Ready locally · Run outstanding W-002 probes in a disposable PostgreSQL/DO fixture alongside 0007, 0009 and 0010 development. Allocate separate ports and load windows for resource measurements.

Verify [0001](../0001-stock-contract/PLAN.md). Open [the stage plan](PLAN.md) and compare the current authority, evidence and expected outputs against the snapshot. Keep failed or superseded observations attached to their original candidate.

## Run log

| Checkpoint | Evidence to record |
| --- | --- |
| Before work | Reviewed scope, exact revision, environment, candidate pins, dependency disposition |
| During work | Check or test executed, observed outcome, evidence location and active job handle when applicable |
| Handoff | Completed and open criteria, verified rollback or cleanup, reviewer, next dependency |

No new run was performed while writing this plan.

### December 22 local handoff

The dedicated worktree `/private/tmp/wave1i-kratos.CchbdsZJ/mapi` on `codex/wave1i-kratos-cancellation` uses base `020ce91a2bd862d516f3bc5ec86d539d8efd871c` and tested implementation `913644d41c6cd86841e4ac8469ab5d30183ed8a0`. The [Wave 1I report](../../../../../docs/src/reports/kratos-workers-poc.md#wave-1i-browser-cancellation) covers the local HTTP/2 and storage arms. The handoff adds documentation and a stream isolation control. Retain the local branch for independent reproduction. No hosted or two-lane work ran. Require independent review before credit and an explicit serving decision before adopting either opt-in path.
