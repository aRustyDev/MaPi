# Hydra MVP specification

Two named Workers with the private Issuer and real Nextgen authority plus owner-local cleanup. Complete the versioned signed profile on two isolated hosted origins with independent JS and Go RPs. Match exact modules, assets, bindings, namespace and test receipts. Measure hosted load and fault behavior.

**Control.** Manual private owner procedures enroll the two origins, manage ordinary signer overlap and document the approved acknowledgment and recovery boundary. [Worker specification](../../../../../docs/src/hydra/workers/control.md#mvp)

**Edge.** The public MaPi app exposes the approved signed profile and delegates live UserInfo and protocol responses to Issuer. [Worker specification](../../../../../docs/src/hydra/workers/edge.md#mvp)

**Issuer.** A separate signed candidate implements the approved H15 profile, including resource audience and live UserInfo. Issuer checks the released receipt, grant and live Nextgen status. At final token release (T08) or the read-only UserInfo decision (U05), it compares the grant’s enrollment generation with the currently eligible generation and checks the local fence. [Worker specification](../../../../../docs/src/hydra/workers/issuer.md#mvp)

**Jobs.** Issuer alarms advance post-commit cleanup. The durable local closure governs the MVP revoke response. A Job or Queue acknowledgment cannot complete an uncertain close. An isolated Queue and DLQ can prepare the production message and continuation contract. [Worker specification](../../../../../docs/src/hydra/workers/jobs.md#mvp)

**Session.** The MaPi app supplies current Nextgen status for signed token release and live UserInfo. Nextgen remains the owner of browser mutations and sessions. [Worker specification](../../../../../docs/src/hydra/workers/session.md#mvp)

## Acceptance

Run the frozen product cases, both independent relying parties on each of two origins, and Config OP discovery against both issuers. Verify live closure, ordinary key overlap and the H18 operating envelope on the same deployment. Record Basic OP as outside the selected MVP claim. [Accepted conformance decision](../../../../../docs/src/adrs/hydra/0005-conformance-and-h16-gate.md#official-suite-selection)

For H16, use two isolated local issuers, four disposable registrations and issuer-specific trust. Attach the 17 frozen RC1 verdicts and the seven ADR 0018 verdicts to the same signed manifest. H17 consumes H14, accepted H16 and named Stage enrollment for the JS/Go journeys and full Config OP on both issuers. H18 joins runtime and incident evidence to those serving identities. [H16 case matrix](../0600-bearer-mvp/SPEC.md#h16-re-enrollment-supplement)

### Placement and release evidence

- **I11 placement.** A proposed change requires 12 ENROLL-04 results in a separate fault window. On native A and variant B, exercise code exchange, refresh and canonical GET UserInfo in both orders (clear first and decision first). For each result, link the final active B05 Session check and policy order to Issuer’s T08 release count or U05 read verdict. GET must have zero authorization writes. Independently record what the caller received. Adoption requires six witnessed passes per arm and the other I11 guardrails. [Paired cases and verdicts](../../../../../docs/src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)
- **H18 release.** Score 97 scheduled observations on the selected signed pair in its own #135 window. Count one first discovery, 12 each of sequential discovery, JWKS and healthy refresh, then 20 mixed discovery/JWKS at each concurrency of 1, 2 and 4. Only these observations enter H18 counts and latency. Each refresh needs the original rotation and final Issuer release decision plus an independent caller receipt for HTTP or transport outcome and full-body RC1 validation. A lost reply fails delivery even if Issuer released the rotation. Stop the chain and reconcile the original attempt. [Release score sheet](../../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload)

A missing case or unproven order leaves I11 inconclusive. A confirmed clear-first credential release or subject disclosure vetoes adoption. A deferred or inconclusive I11 leaves the independently qualified native pair eligible for H18. An adopted variant needs all 97 observations on its own signed pair and matching H17 conformance for MVP acceptance. [MVP runtime task](../../delivery/implementation-tasks.md#mvp-9-placement-and-release-evidence)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For MVP, exercise operational dashboards, owner notification, alert clearing and telemetry loss under the agreed workload. Apply this to each selected role before sign-off. See [Hydra OBS-v1](../../observability.md#task-observe).
