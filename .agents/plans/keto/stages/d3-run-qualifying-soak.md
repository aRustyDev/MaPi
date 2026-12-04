# Keto MVP D3 · Run the qualifying soak

Sol 6.2 is the MaPi Keto release owner for capacity sign-off and MVP closeout in #208 and #291.

## Context

The earlier component soak is comparison evidence. Product capacity sign-off
requires the exact assembled candidate, integrated functional acceptance, and
measurements from real point-check, Admin list, and grant mutation paths.

## Goals

- Measure the qualifying workload against the #208 thresholds.
- Give the owner enough evidence to disposition misses and follow up in #291.

## Non-goals

Production load, latency tuning during the measured run, and sign-off based on
an earlier candidate or incomplete workload.

## Fixture scope

Run the reviewed D1 adapters against the private Woven product candidate
in the same region. Use two synthetic tenants with two projects each and 25,000
active tuples per project. Designate one hot and one independent cold project.
Record the private service bindings and project aliases before seeding.
[Product Admin runbook](../../../../src/workers/keto-admin/README.md#private-staging-split-evaluator)

## Prerequisites

Require passing D1 and D2 handoffs and Sol's passing integrated functional
report at `docs/src/reports/keto-integrated-admin-<sha>.md` after A3, B3 and C3.
Compare its SHA, Worker versions, policy and artifact digests and SQLite
migrations with the running candidate. Record the region, destination and
available telemetry. A new candidate needs its own functional verdict.
[Release-owner gate](../keto-d-capacity-qualification.md#integrated-functional-gate)

## Steps and tasks

1. Sol owns abort and cleanup. With the runner author, confirm the effective
   destination, hot/cold aliases, per-call timeouts and configured profile. Use
   #378's 16 total outstanding requests, serialized mutations and one cold check/s.
   Record the agreed limits and partial-report location before launch.
2. Record the separate bounded fixture outcome through the approved private
   scope on this candidate. Mark the hosted criterion blocked if that observation
   is unavailable. Then measure one continuous 30-minute product workload and
   monitor the independent cold control and first post-revoke check.
3. Reconcile each operation's offered, achieved, failed and skipped counts.
   Record retries separately, compute achieved rates over the full offer window,
   and publish the per-operation latency sample definitions. Compare with each
   budget and record the release owner's disposition for measured misses.
4. Sol publishes the candidate-specific functional and capacity verdicts and
   completes the evidence and tracker updates in the stop point, including when
   either verdict is failed or blocked.

## Acceptance criteria

- For 30 minutes, offer the hot project 15 point checks/s, two Admin lists/s,
  and one grant mutation/s, with one independent cold-project check/s. Verify
  revocation freshness under contention and record the separate bounded
  capacity result for the candidate.
- Record offered and achieved rates, skipped work, failures, retries,
  per-operation p50/p95/p99, CPU, memory headroom, SQL work, telemetry sources,
  sampling rates, and any unmeasured values.
- Compare results against point-check p95 ≤125 ms, acknowledged-write p95
  ≤400 ms, and isolate memory headroom ≥25%. Record the owner's disposition for
  each missed budget before capacity sign-off. Link latency findings to #291.
- The closeout report identifies the exact tested build and contains redacted
  reproduction commands. The compatibility matrix, milestone and issue criteria
  link to the evidence and agree with both gate verdicts.

## Failure criteria

- Unexpected allow, disclosure, mutation, or cold-control failure invalidates
  the run. Record partial evidence and stop the workload.
- An incomplete run, missed offered rate, or missing required metric leaves the
  affected gate unverified. Any skipped or failed arrival is reported by the
  scheduler as a throughput miss. Show achieved rates next to offered rates and
  obtain an explicit owner disposition for the measured throughput shortfall.

## Example

A point-check p95 of 130 ms misses the 125 ms budget. A write p95 of 380 ms
meets its budget. If memory headroom is unavailable, report the missing
measurement alongside the check miss and sign-off status.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-d3-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Before launch, assign a run ID and reserve
`docs/src/reports/keto-d3-<sha>-<run-id>-partial.md` for redacted counters, last
completed interval, abort reason and cleanup status. Write progress during the run.
After interruption, Sol confirms the runner stopped, checks outstanding work and
fixture state, and closes any restoration. Retain the partial run. A new qualifying
attempt uses a new run ID and a full continuous window.

## Stop point

Sol owns these closeout actions for the tested candidate.

The [blocked closeout](../../../../docs/src/reports/keto-d3-497b933.md)
records the current functional and capacity verdicts, stage evidence,
and outstanding tracker updates.

1. Publish the redacted D3 report under `docs/src/reports/` and link the
   integrated functional report for the same revision. Include source commit,
   deployed Worker versions, policy and artifact digests, SQLite migration
   revision, region, fixture scope, measurements and the owner's disposition
   for each miss. Record the exact reproduction commands as run, with working
   directory, config, environment, runner arguments and fixture setup. Use
   placeholders for secret values. Include the command and result for the
   separate bounded case.
2. Update the affected rows of the compatibility matrix, the MVP milestone
   plan and GitHub milestone 16. Add the corresponding evidence and verdict
   to each linked issue criterion in #67, #148, #206, #207, #208 and #291.
   For #67, report the target-owner criterion separately from broader parity.
   Give each failed or blocked criterion an owner, remaining evidence and next
   step. [Compatibility matrix](../../mapi/keto/docs/source-spec.md#compatibility-and-acceptance-matrix)
   · [MVP milestone plan](../../mapi/keto/milestone/02-mvp.md#exit-gate)
   · [GitHub milestone 16](https://github.com/aRustyDev/MaPi/milestone/16)
3. Record the links to the updated rows, milestone and issue criteria in the
   D3 handoff. On interruption, resume at the first outstanding tracker update.
   Mark the private-staging MVP qualified only when integrated functional
   acceptance and capacity sign-off both pass on this candidate. Otherwise
   publish the failed or blocked decision and keep the affected criteria open.

## Related plans

- [Workstream D](../keto-d-capacity-qualification.md)
- [Prerequisite stage D1](d1-validate-runner-and-telemetry.md)
- [Prerequisite stage D2](d2-verify-bounded-failure.md)
- [Prerequisite stage A3](a3-record-hosted-qualification.md)
- [Prerequisite stage B3](b3-qualify-hosted-receipts.md)
- [Prerequisite stage C3](c3-qualify-hosted-list-contract.md)
