# Keto MVP workstream C · Admin listing and cursors

Every `listProjectAdmins` page uses current Keto authority and the project owner’s indexed read. A signed continuation identifies the authorized view it can resume. Terra 6.1 takes C1 and C2 in one isolated checkout. Sol 6.2 owns C3. Start C1 alongside authority and receipts. [Listing contract #207](https://github.com/aRustyDev/MaPi/issues/207) · [Implementation #380](https://github.com/aRustyDev/MaPi/pull/380) · [Predecessor #367](https://github.com/aRustyDev/MaPi/pull/367)

## Stages

- [C1. Qualify per-page authorization and membership](stages/c1-qualify-per-page-authorization.md) — Verify per-page authorization, ordered membership, and empty-list behavior.
- [C2. Qualify signed continuation and restart behavior](stages/c2-qualify-signed-continuation.md) — Verify cursor binding and the client-visible restart response.
- [C3. Qualify the list contract on the composed candidate](stages/c3-qualify-hosted-list-contract.md) — Qualify list and continuation behavior on the reviewed private candidate.

Sol assigns an independent reviewer, verifies acceptance on the reviewed PR
head, squash-merges the slice and serializes its private deployment.
[Review and deployment handoff](keto-a-commit-authority.md#review-and-deploy-each-slice)

## Listing evidence and handoff

C1 records the synthetic viewers, exact ordered membership, tied sort keys
and overlapping member IDs before traversal. C2 records the raw HTTP status
and private wire error type alongside the ordinary client's typed result,
using only fixture aliases in reports. Each stage checkpoints completed cases
so a later agent can restart a traversal from the declared baseline.

Sol takes C3 in a serialized staging slot after A3, using the reviewed
deployable candidate and the C1 manifest. Compare product membership and
response types through real ingress. Record a missing fixture capability
against its own case. Send the hosted report to the
[integrated functional gate](keto-d-capacity-qualification.md#integrated-functional-gate).
[Product Admin runbook](../../../src/workers/keto-admin/README.md#private-staging-split-evaluator)

[Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)

[Hosted C3 page and stale-continuation observations for `497b933`](../../../docs/src/reports/keto-c3-497b933.md). [Local private fixture controls](../../../docs/src/reports/keto-c3-fixture-controls-6bb93b5.md). [Hosted C3 pass on `7cc2539`](../../../docs/src/reports/keto-c3-7cc2539.md).
