# Hydra MVP plan

H16 is ready for [local-only dispatch](../../adrs/README.md#gate-h16-enrollment) with isolated fixtures. Use the approved H15 profile and matched H08 inputs to qualify the signed pair at H16. After H14 and H16, verify the signed Stage pair. Run H17 conformance with named enrollment and H18 load in separate approved windows. Join their evidence on the same serving versions at MVP review.

## Exit criteria

Run the 17 frozen product cases and separate ENROLL-01–07, both independent relying parties on each of two origins, and Config OP discovery against both issuers. Verify live closure, ordinary key overlap and the H18 operating envelope on the same deployment. Record Basic OP as outside the selected MVP claim. [Accepted conformance decision](../../../../../docs/src/adrs/hydra/0005-conformance-and-h16-gate.md#official-suite-selection)

- **I11 placement, if a change is proposed.** Use a separate fault window for 12 ENROLL-04 results. On native A and variant B, run code exchange, refresh and canonical GET UserInfo in both orders (clear first and decision first). Each case needs a witness to the order, Issuer’s final token release count or read-only UserInfo verdict, and an independent receipt for what the caller received. Adoption requires six passes per arm and the other I11 guardrails. [Placement criteria](spec.md#placement-and-release-evidence)
- **H18 release.** Score 97 scheduled observations on the selected signed pair. Run one first discovery, then 12 each of sequential discovery, JWKS and healthy refresh, then 20 mixed discovery/JWKS reads at each concurrency of 1, 2 and 4. Calculate counts and latency from these IDs alone. For each refresh retain the original rotation and final T08 release decision separately from caller HTTP or transport outcome and full-body RC1 verdict. A lost reply fails delivery even after release. Stop the chain and reconcile the original attempt. [H18 release score sheet](../../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload)

A deferred or inconclusive I11 allows H18 on the independently qualified native pair. An adopted variant needs the complete H18 workload on its own signed pair. [Milestone exit gate](../../milestone/02-mvp.md#exit-gate)

[Feature allocations](features.md) · [Worker contracts](spec.md) · [Implementation tasks](tasks.md) · [Milestone and issue ownership](../../milestone/02-mvp.md) · [Workstream roadmap](../../ROADMAP.md) · [Delivery sequence](../../delivery/index.md)
