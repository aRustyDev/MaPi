# Keto MVP workstream A · Commit authority and revocation

The SQLite-backed MaPi project owner verifies current authorization in the transaction that commits a grant and its success audit. Terra 6.1 takes A1 and A2, starting in parallel with receipts and Admin listing. Sol 6.2 takes A3 in the first hosted slot. [Owner commit gate #67](https://github.com/aRustyDev/MaPi/issues/67) · [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148)

## Stages

- [A1. Map the owner commit check](stages/a1-map-owner-commit-check.md) — Trace current authority through the owner transaction and map local coverage.
- [A2. Verify local commit behavior](stages/a2-verify-local-commit-behavior.md) — Verify revocation, audit counts, session validity, and CSRF in the local fixture.
- [A3. Record hosted qualification](stages/a3-record-hosted-qualification.md) — Record candidate-specific evidence in the first private staging slot.

## Review and deploy each slice

Sol 6.2 owns the queue, implementation PR merges, private deployments and hosted
evidence. Start from the deployed SQLite Durable Object prototype. Sol coordinates three implementers in separate checkouts,
using four slots in total. Assign A, B and C one focused PR per slice.
Prefer Terra 6.1 for implementation. Use Sol for changes spanning the Go handler,
Wasm bridge and owner transaction, or when a mapped boundary stalls implementation.
Start D1 in the first available implementation slot.

1. As soon as a slice is ready, rotate a slot to a Sol 6.2 reviewer independent
   of the slice author while the other lanes continue. Record the implementation PR, head SHA,
   acceptance criterion, reviewer and check URL in the stage handoff. Use Astra
   6.2 to resolve remaining questions about stale authority, cross-tenant
   visibility or ambiguous commits.
2. The reviewer verifies the changed behavior and the passing acceptance run for
   that exact head. For Admin slices, run the relevant real Admin path in CI and
   extend its coverage if the scenario is missing. Hold the slice on a stale
   allow, disclosure, incorrect mutation or audit, or failure of its promised
   behavior. For a non-blocker, reuse or file an issue with the observation,
   reproduction, impact and acceptance criterion, then link it from the PR.
   [Keto Admin CI](../../../.github/workflows/keto-admin.yml)
3. After the independent review and checks pass, Sol squash-merges the slice
   with `gh pr merge <pr> --squash --match-head-commit <reviewed-sha>`.
   If the head changes, repeat review and acceptance on the new SHA. Record the
   resulting commit on main alongside the reviewed head.
4. Immediately after merge, Sol queues the deployable slice in the next exclusive
   private-staging slot. A3 takes the first hosted slot. Deploy the merged
   artifact and run the affected product Admin smoke against the shared private
   owner. Record versions, configuration, fixture scope and smoke verdict.
   A passing smoke releases that slice for private use. On failure, hold the
   slice, follow the runbook's restoration steps and record the remaining work.
   The assembled candidate still goes through the integrated functional and
   capacity gates. [Product Admin runbook](../../../src/workers/keto-admin/README.md#private-staging-split-evaluator)

## Product evidence and handoff

Start A1, B1 and C1 in parallel in their own checkouts. A1 maps the authority
check. A2 verifies it using disposable local state. Sol takes the first
serialized staging slot for A3. Use the real MaPi Admin ingress, a run-scoped
delegate session and the product owner's counts for #148. The synthetic
component report supplies historical owner-fence evidence. [Product Admin runbook](../../../src/workers/keto-admin/README.md#private-held-delegation-race)

The A1 map and A2/A3 handoffs belong under `docs/src/reports/`, indexed by
stage and revision. Before a hosted configuration change, record the ordinary
versions and restoration owner. Release the slot after restoration and ordinary
smoke. Send the separate session, denial, audit and freshness results to Sol
for the [integrated functional gate](keto-d-capacity-qualification.md#integrated-functional-gate).

[Merged fixture #377](https://github.com/aRustyDev/MaPi/pull/377) · [Earlier hosted baseline #360](https://github.com/aRustyDev/MaPi/pull/360) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)

[Hosted A3 owner and restoration evidence for `497b933`](../../../docs/src/reports/keto-a3-497b933.md).
