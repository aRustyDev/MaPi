# Hydra engineering plan

## Selected path

A public Worker resolves the registered issuer and project, forwards allowlisted operations to a private Hydra Go/Wasm engine, and delegates authentication and session checks to Nextgen. One SQLite-backed Durable Object per canonical issuer owns Hydra's grant transaction, receipt, release fence and cleanup. The December 3 MVP selection builds on the local SQLite PoC. The PostgreSQL staging integration supplies the reference Nextgen adapter and historical evidence. [Implementation plan](../phase/02-mvp/sqlite-issuer.md) · [PoC results](../../../../docs/reports/hydra/sqlite-do-poc.md)

```mermaid
flowchart LR
    RP["Browser and relying party"] --> Ingress["MaPi issuer Worker"]
    Ingress --> Session["Nextgen session authority"]
    Ingress --> Engine["Private Hydra Go/Wasm Worker"]
    Engine --> Session
    Engine --> Issuer["One SQLite Durable Object per issuer"]
    Recovery["Independent recovery authorities"] --> Ingress
    Recovery --> Issuer
```

1. Authorization routes through the registered issuer and private engine. Login and consent use the bound session and private challenge operations. The code is bound to the verified session before the RP sees the redirect.
2. Token exchange and refresh validate the client and bound grant. The issuer object admits one attempt and commits the token mutation and receipt together. After the live Nextgen check, Issuer checks the grant-bound enrollment generation and current fence at final release (T08). Its release receipt and the caller’s observation of the buffered response are separate evidence.
3. Logout closes admission before Nextgen mutates the session. Bounded object alarms resume grant-scoped cleanup. Held and unknown outcomes keep their original attempt IDs until settlement.
4. Rollout keeps the existing issuer URL, one credential authority and a defined verifier/key window. Recovery, cutover and rollback require explicit reconciliation evidence before promotion or reopening. [Recovery](../docs/recovery.md)

## Delivery stages for the revised Worker contracts

The [Production → MVP → Prototype → PoC plan](../delivery/index.md) tracks when each public, private, Queue and recovery contract first needs proof. The [spec/ADR review](../delivery/spec-adr-review.md) records H15 choices for the signed profile. Use the [temporary-work register](../delivery/transitional-work.md) before admitting a new composition or retiring its predecessor. The execution-stage and milestone gates below own qualification status.

## Critical path

- Start with the fixture-free deployable and Nextgen integration in parallel. The full bundle must meet the 55 MiB release budget. The real Nextgen journey and race schedules must pass on the SQLite candidate before hosted qualification. [Implementation plan](../phase/02-mvp/sqlite-issuer.md)
- Qualify the SQLite lifecycle. After H14 and H16, verify the signed Stage pair and reserve separate windows for H17 conformance and H18 release scoring. Join both runs on identical serving versions for MVP review. Tie each advertised claim to a named case. [#133](../docs/existing-work.md#issue-133) · [#134](../docs/existing-work.md#issue-134) · [MVP exit gate](../milestone/02-mvp.md#exit-gate)
- Close hosted performance and staging rollback, operational security and the independent recovery prerequisites on their existing issues. Qualify emergency key behavior for online and offline verifiers and close or explicitly disposition staging reliability. The issuer packet supplies the evidence for application release review.
- Keep review evidence labeled upstream, local workerd, hosted synthetic or independently administered rehearsal. Any later authorization to change live routing, issuer ownership or production reopen state is outside this planning and publication work.

## MVP placement and release evidence

- **I11 placement.** A proposed change needs 12 ENROLL-04 results under its own fault-window run ID and both arm manifests. On native A and variant B, run code exchange, refresh and canonical GET UserInfo in both orders (clear first and decision first). Witness the final active B05 Session check and policy order. For each token case record the original mutation and T08 release count. For GET record the U05 read verdict and zero authorization writes. Independently record caller status, headers and body for that case. Adoption requires six witnessed passes per arm and the remaining I11 guardrails. [Paired cases and expected outcomes](../../../../docs/src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)
- **H18 release.** Score 97 observations on the selected signed pair in the approved #135 window. Schedule one first discovery, 12 each of sequential discovery, JWKS and healthy refresh, then 20 mixed discovery/JWKS reads at each concurrency of 1, 2 and 4. Only these scheduled IDs enter release counts and percentiles. For each refresh link the original rotation, final B05 and T08 enrollment and fence decision with its release count to the ID. Independently record caller HTTP or transport outcome, elapsed time and full-body RC1 verdict. On a lost reply retain the failed delivery, stop the chain and reconcile the original attempt. [H18 release score sheet](../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload)

A missing I11 case or unproven order leaves placement inconclusive. A clear-first credential release or subject disclosure vetoes adoption. A deferred or inconclusive trial leaves the independently qualified native pair eligible for H18. An adopted variant needs the full H18 workload on its own signed pair. [Source compatibility and acceptance matrix](../docs/source-spec.md#compatibility-and-acceptance-matrix)

[Public contracts](../docs/source-spec.md) · [Telemetry](../docs/telemetry.md) · [Issue index](../docs/github-issues.md)
