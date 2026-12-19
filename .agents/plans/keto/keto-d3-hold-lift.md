# Keto D3 hold-lift plan

**D3 is on hold. Capacity sign-off is open.** Sol owns both decisions.
On the #584 deployment, revoke 99 failed in snapshot capture before the
evaluator call. Its audit showed one create and zero revokes even after
restoration. In local SQLite, counting revoked assignments made the
101st row exceed the 100-row proof limit.
[Hosted diagnostic and local reproduction](../../../docs/src/reports/keto-revoke-diagnostic-451799f.md)

## 1. Fix the snapshot projection

1. Turn the local 100-to-101 boundary into a regression through the
   real split owner. Match the project-secret setup and actor grants,
   repeated creates and revokes for one delegate, and the still-live
   grant at revoke 99. The old build should fail closed at that boundary.
2. Review an active-only decision projection as the first fix. Verify
   which assignment kinds the evaluator needs and use an indexed
   predicate so the work stays bounded as revoked history grows. Keep
   the durable rows, audits and receipts intact. Preserve fail-closed
   behavior for overflow and unsupported live grant expiry. Check
   using the pinned SQLite schema and query plan.
3. Extend the [A2 stale-revision case](stages/a2-verify-local-commit-behavior.md#acceptance-criteria)
   through the real split owner. Hold an admitted create on one target. While
   the actor retains authority, create and revoke a distinct grant in the
   same project. Verify that the active assignment set returns to its
   original contents. Release the pending create. Require rejection in the
   committing transaction and zero added target grants, success audits and
   receipts for that request. A fresh request from the same actor with a new
   idempotency key must succeed with one target grant, success audit and receipt.
   Verify that the mutation proof detects the intervening change even when
   the projected active rows compare equal.
4. Verify direct and team grants, owner fencing, grant targeting, lost-reply
   recovery, one durable audit per acknowledged mutation and the first fresh
   read after revoke. Run the C3 continuation case independently. The reverted
   grant must invalidate the old cursor with typed 409, zero rows and an
   ordinary-client restart.
5. Obtain independent review and passing checks on the exact fix head.
   Record the reviewed head and resulting merge SHA.

The local fix and regressions passed on `f5e788cc0f655d21978b49deeca30e083a91c96b`
in worktree `mapi-keto-projection.TEmdhX/worktree`, branch
`codex/keto-active-snapshot-revision`. The clean build passed revokes 99 and
100, the A2 reverted-grant case and the C3 restart. Independent review and
passing CI on the PR head precede merge and private staging. D3 remains on hold.
[Local evidence and reproduction](../../../docs/src/reports/keto-snapshot-projection-f5e788c.md)

## 2. Verify the fix and the collectors in private staging

Acquire the exclusive staging lock and record ordinary versions, bindings and
the restoration owner. Prepare separate synthetic projects for targeted churn
and for the four-project workload so each has its own grant history. Record the
reviewed merge SHA, exact Worker versions at 100%, bindings, policy and artifact
digests, SQLite migration revision and region. Verify the retained canary for
the exact Admin owner before load. [Retained canary procedure](../../../src/workers/keto-admin/README.md#retained-diagnostic-canary)

1. Exercise grant churn through revoke 99 and at least one later revoke on
   one hot project. Require HTTP 204 for both and one create and one revoke
   in each exact grant audit. Verify the first fresh delegated read denies.
   If capture fails, record the exact grant's commit outcome and a redacted
   typed reason or safe aggregate active and historical row counts when available.
2. Repeat that boundary **during one continuous 10-minute offer window** on
   the original four-project D1 profile. Require revoke 99 and a later revoke
   to return 204 on the same hot project within this run, with the same exact
   audits. Record authorized creates and revokes, the first fresh denial and
   the independent cold-control outcomes. A repeated snapshot/capture 503
   fails the regression even if its audit establishes the outcome. Any failed
   mutation, unexpected allow, disclosure or failed cold control stops the
   workload. Drain, check the affected grant and save the partial counters.
   A short window or too few revokes leaves the criterion unverified.
3. Reconcile scored hot Admin lists by status and membership against the
   authorized actor's expected HTTP 200 roster. In #584 that lane had 89
   unexpected 404s and two 503s. The revoked delegate's first fresh read
   supplied a separate, expected 404. For each unexpected status class,
   record its count, scope, source evidence and authorized-list contract
   verdict. Record the expected probe separately, including when it shares
   the same route. An unexplained response or a remaining contract violation
   holds D3. Publish offered, achieved, failed and skipped counts per lane.
4. Demonstrate the D3 collectors using actual samples from this diagnostic.
   Record the UTC offer window, runner and service region, Worker versions,
   data sources, sampling rates and sample counts. Show CPU time by relevant
   Worker version and operation, isolate memory usage with its statistic and
   applicable limit in bytes, and SQL statements, rows read and rows written
   by operation on the graph and Admin owner. Calculate memory headroom as
   `(limit − observed usage) / limit`. Reconcile status counts and retries with
   the runner, and report per-lane latency with its sample definition.
   Missing samples, unavailable version attribution or an unknown memory
   denominator block the launch. [D1 metric sources](../../../docs/src/reports/keto-d1-c73b75d.md#metric-sources)

The December 6 diagnostic-only exception covered merge
`ceb52412873947287c7b277c17b144544fbc0b8e`. Revokes 99 and 100 passed
locally and in the full 10-minute four-project workload. All 143 hosted
revokes committed. Of 618 authorized lists, 206 returned unexpected 404s.
The separate delegate denial was expected. The collectors measured CPU,
isolate memory and namespace SQL totals. Per-operation SQL remains open.
Ordinary staging was restored and passed 40/40 before release. D3 remains
on hold and capacity sign-off remains open.
[Diagnostic evidence and restoration](../../../docs/src/reports/keto-revoke-diagnostic-ceb5241.md)

## 3. Qualify the deployment that will serve D3

Sol verifies the D1 and D2 handoffs and records the candidate manifest under
the exclusive lock. Include the Admin owner, evaluator wrapper, pinned evaluator,
indexed graph, ordinary audit control, temporary integrated control and retained
Tail Worker. Record the effective bindings and tail attachment as well as version
IDs. Prepare the synthetic fixtures before scoring the final assembly.

Under one uninterrupted lock, run the final integrated A3/B3/C3 gate and the
separate hosted bounded case on that assembly. Require a passing integrated
report, an empty 503 with zero protected effects in the bounded case, and a
successful independent cold check before, during and after that case. Clear
scoped faults and verify ordinary behavior on the candidate. Immediately
before D3, compare **every running Worker version**, allocation, binding and
digest with the passing manifest. Record the comparison and both report paths.
[Integrated runbook](../../../src/workers/keto-admin/README.md#integrated-admin-functional-gate) ·
[D2 bounded case](stages/d2-verify-bounded-failure.md#acceptance-criteria)

If the diagnostic uses an earlier slot, restore ordinary staging, detach the
tail and pass the 40-check smoke before releasing that slot. In the final
slot, verify the diagnostic's measured versions and collector settings. Repeat
affected diagnostic checks on the final versions if those inputs changed.
Restoration withdraws the temporary integrated control. Recreating it, even
from the same SHA, requires a fresh integrated pass and hosted bounded result
on the new assembly. Keep the final lock through the launch decision, any
authorized soak, restoration, confirmed tail detachment and the 40-check
ordinary smoke. If a prerequisite fails or launch is deferred, restore and
smoke before releasing the slot.

## 4. Decide whether to start D3

Sol records the hold-lift decision only after the reviewed fix, both churn
checks, list reconciliation, sampled telemetry, integrated gate, bounded case
and deployment comparison pass. Link each result in the candidate report.
Any failed or unverified prerequisite keeps D3 on hold. Capacity sign-off stays
open when a soak is authorized. [Workstream D](keto-d-capacity-qualification.md) ·
[D3 acceptance and failure criteria](stages/d3-run-qualifying-soak.md)

When authorized, start a fresh continuous 30-minute D3 soak on the verified
assembly at the documented offer rates and outstanding limit. Record achieved
throughput and skips, retries, per-lane p50/p95/p99, revocation freshness,
cold-control outcome and the bounded result. Compare point-check p95
against 125 ms, acknowledged-write p95 against 400 ms and memory headroom
against 25%. Sol records the disposition for each miss before capacity
sign-off, restores ordinary staging and verifies the 40-check smoke.
Update the compatibility matrix, milestone and linked issue criteria with
the exact candidate evidence and both gate verdicts.
[Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) ·
[Hot-check latency #291](https://github.com/aRustyDev/MaPi/issues/291)
