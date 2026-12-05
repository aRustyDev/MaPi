# Keto MVP workstream D · Capacity qualification

The first available implementer takes D1 and D2 while feature qualification proceeds. Sol 6.2 owns D3 with the runner author. The qualifying soak follows functional acceptance on the exact assembled candidate. [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Hot-check latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## Stages

- [D1. Validate the runner and telemetry](stages/d1-validate-runner-and-telemetry.md) — Verify the mixed-load runner, adapters, counters, and telemetry locally.
- [D2. Verify bounded failure behavior](stages/d2-verify-bounded-failure.md) — Verify fail-closed behavior and the cold-project control in the local fixture.
- [D3. Run the qualifying soak](stages/d3-run-qualifying-soak.md) — Measure the assembled private candidate after integrated functional acceptance.

Sol assigns an independent reviewer, verifies acceptance on the reviewed PR
head, squash-merges the slice and serializes its private deployment.
[Review and deployment handoff](keto-a-commit-authority.md#review-and-deploy-each-slice)

## Integrated functional gate

**Sol 6.2, the release owner, runs this gate after A3 and the later of B3 and C3,
before D3.** D1 and D2 can proceed locally while A, B and C qualify their
slices. Sol serializes shared-staging use and records the reviewed source
SHA, deployed Worker versions, effective bindings, owner namespace aliases,
policy and artifact digests, and SQLite migration revision. Use the private
product Admin ingress and target MaPi project owners. [Product Admin runbook](../../../src/workers/keto-admin/README.md#private-staging-split-evaluator)

1. Prepare one run-scoped manifest covering the two-tenant, two-project
   functional matrix. Record overlapping fixture identifiers, membership,
   supported credential modes, and the authorized, ungranted and other-scope
   principal for each operation. Use the normal client and the [shared fixtures from #146](https://github.com/aRustyDev/MaPi/issues/146).
2. Exercise createGrant, deleteGrant and listProjectAdmins on this assembled
   candidate. Verify scoped denial, cookie-write CSRF, owner counts and one
   product audit per committed mutation. Check the A3 pending-write denial,
   first fresh denial after revoke and after restart, and continued session
   validity. Exercise create/delete lost-reply recovery, exact membership,
   authorized empty lists and typed cursor restart. Use documented isolated
   fixture controls for storage and evaluator unavailability and verify denial
   before any write or row disclosure.
3. Publish **`docs/src/reports/keto-integrated-admin-<sha>.md`** for #148.
   Start it before the first case. For each row, record route, owner, credential
   mode, environment, lifecycle event, expected/observed result, evidence and
   verdict. Preserve completed rows on interruption, record the next case and
   any restoration owner, and compare the running versions before resuming.
   Rerun affected rows on the assembled revision when earlier slice evidence
   came from a different deployment.
4. Sol records pass only when every required row passes on that candidate.
   Record incorrect behavior as failed and missing capability or evidence as
   blocked. Either verdict holds D3. Hand D3 the passing report path and the
   deployment identifiers. [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [MVP exit gate](../mapi/keto/milestone/02-mvp.md#exit-gate)

## Capacity handoff

D1 supplies real product adapters, reconciled counters and a partial-report
recipe. D2 supplies the fixed local over-budget case and cold-control result.
For D3, Sol owns abort and cleanup. Record the private destination and #378
profile before launch. Offer 15 hot checks, two lists, one serialized mutation and
one independent cold check per second, with at most 16 outstanding requests.
Publish achieved rates and skipped/failed arrivals beside offered rates. Keep
an interrupted interval as partial evidence and start a new qualifying run
with a fresh run ID.

Sol owns D3 closeout. Publish the reproduction commands and both gate verdicts
for the candidate, then update the compatibility matrix, MVP milestone and
linked issue criteria with the supporting evidence. [D3 closeout](stages/d3-run-qualifying-soak.md#stop-point)

[Scheduler #378](https://github.com/aRustyDev/MaPi/pull/378) · [Earlier component soak](../../../docs/src/reports/keto-private-staging.md#hosted-indexed-component-qualification) · [Keto MVP milestone](https://github.com/aRustyDev/MaPi/milestone/16)

[Integrated product functional gate disposition for `497b933`](../../../docs/src/reports/keto-integrated-admin-497b933.md).

[Integrated fixture preflight and verified stage evidence](../../../docs/src/reports/keto-integrated-admin-preflight.md). [Integrated hosted pass on `ae4ac16`](../../../docs/src/reports/keto-integrated-admin-ae4ac16.md).

The re-created `ae4ac16` assembly passed the integrated matrix. The D3 soak
stopped after 8 minutes 27 seconds on an unexpected revoke 503, with observed
throughput and latency misses. Ordinary staging was restored and smoke
passed 40/40. An exact owner audit verified that the failed revoke did not
commit. Capacity sign-off remains open and the next soak is on hold until
the 503 cause is understood.
[D3 partial soak and verdict](../../../docs/src/reports/keto-d3-ae4ac16.md).
