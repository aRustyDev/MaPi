# Hydra Worker architecture

The target keeps the OAuth issuer and its credentials in one SQLite Durable Object per issuer. Edge owns the stable public hostname. Session owns the current Nextgen identity. Jobs advances already-committed cleanup. Control owns scoped administration and the independent records needed to recover an issuer. The retained two-Worker candidate supplies evidence for parts of this design. Hosted acceptance of the five-Worker composition is a separate milestone. [Architecture diagram](../../diagrams/hydra-cloudflare/flow-analysis/architecture.html) · [Delivery stages and dependencies](../../../.agents/plans/hydra/delivery/index.md)

| Implementing | Start with | First acceptance case |
| --- | --- | --- |
| Public hostname, browser asset or OAuth dispatch | [Edge spec](workers/edge.md) | Page retains the selected SDK across a flag change. |
| Browser identity, live authority or logout | [Session spec](workers/session.md) | Retried logout closes and deletes the intended session once. |
| Grants, userinfo, revocation or key management | [Issuer spec](workers/issuer.md) | An interrupted close can be reconciled after token rows are removed. |
| Queue delivery or cleanup recovery | [Jobs spec](workers/jobs.md) | Duplicate delivery and an interrupted continuation preserve cursor and settlement. |
| Provisioning, independent approvals or replay | [Control spec](workers/control.md) | Recovery with missing independent evidence keeps only the affected scope held where isolation permits. |

Each Worker spec maps responsibilities, dependencies, exit criteria and temporary component retirement through the four stages.

| Worker role | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Edge | [PoC](workers/edge.md#poc) | [Prototype](workers/edge.md#prototype) | [MVP](workers/edge.md#mvp) | [Production](workers/edge.md#production) |
| Session | [PoC](workers/session.md#poc) | [Prototype](workers/session.md#prototype) | [MVP](workers/session.md#mvp) | [Production](workers/session.md#production) |
| Issuer | [PoC](workers/issuer.md#poc) | [Prototype](workers/issuer.md#prototype) | [MVP](workers/issuer.md#mvp) | [Production](workers/issuer.md#production) |
| Jobs | [PoC](workers/jobs.md#poc) | [Prototype](workers/jobs.md#prototype) | [MVP](workers/jobs.md#mvp) | [Production](workers/jobs.md#production) |
| Control | [PoC](workers/control.md#poc) | [Prototype](workers/control.md#prototype) | [MVP](workers/control.md#mvp) | [Production](workers/control.md#production) |

The [Edge release diagram](../../diagrams/hydra-cloudflare/flow-analysis/architecture.html#edge-release) separates the Stage-only rehearsal from approval of an intermediate production cohort. The [signed grant](../../diagrams/hydra-cloudflare/flow-analysis/flows/signed-grant.md#final-enrollment-check) and [UserInfo](../../diagrams/hydra-cloudflare/flow-analysis/flows/userinfo.md#post-b05-enrollment-decision) charts show the final enrollment comparison in Issuer.

Follow a request in the [target flow index](../../diagrams/hydra-cloudflare/flow-analysis/index.md#target-flows). Use the [service and event contracts](service-contracts.md) for caller, payload, error and retry semantics, and the [stateful release and rollback runbook](stateful-release.md) for writer handoff. The [public profile](../../../.agents/plans/hydra/docs/source-spec.md#five-worker-public-profile), [recovery and retention contract](../../../.agents/plans/hydra/docs/recovery.md#five-worker-recovery-evidence-and-retention), and [operational qualification](../../../.agents/plans/hydra/docs/telemetry.md#five-worker-qualification-and-response) own the cross-service acceptance criteria.

For local H16 execution, use the [qualification runbook](h16-local-qualification/index.md) and its [24-case evidence matrix](h16-local-qualification/evidence-matrix.md).

For H17 on Stage, the [hosted qualification runbook](h17-hosted-qualification/index.md) covers enrollment through H18 handoff. Record the four RP journeys, PKCE denials and both official Config OP results in the [hosted evidence matrix](h17-hosted-qualification/evidence-matrix.md).

For H18, use the [hosted runtime runbook](h18-hosted-runtime/index.md) to collect the #135 workload and incident evidence. The [runtime evidence matrix](h18-hosted-runtime/evidence-matrix.md) joins both Stage windows on the served pair for the MVP decision.

After an accepted MVP decision, the [H19 emergency signer retirement runbook](h19-emergency-signer-retirement/index.md) and [evidence matrix](h19-emergency-signer-retirement/evidence-matrix.md) qualify online cutoff and residual offline acceptance for the H21 handoff.

The [H20 independent recovery runbook](h20-independent-recovery/index.md) covers restoring a pre-revocation backup under hold. Its [evidence matrix](h20-independent-recovery/evidence-matrix.md) records replay, unaffected issuers and measured recovery objectives for H21.

The [H21 cutover and rollback runbook](h21-cutover-rollback/index.md) rehearses transfer and reversal after a new write. Use its [evidence matrix and decision record](h21-cutover-rollback/evidence-matrix.md) to prepare W-004 for the application owner.

The [H15/W-002 ADRs](../../../.agents/plans/hydra/adrs/README.md) record the four accepted MVP policies. Review the [RC1 wire and claims matrix](h16-wire-and-claims.md) with its [RP, suite and H08 evidence packet](../../reports/hydra/h16-entry.md) and [approved RC1 adapter revisions and results](../../reports/hydra/purpose-rp-local.md).

The [Hydra ADR review](../../reports/hydra/adr-review.md) links the approved scope to the remaining delivery gates, owners and evidence.

The [Worker-stage task register](../../../.agents/plans/hydra/delivery/worker-tasks.md) and [implementation roadmap](../../../.agents/plans/hydra/delivery-roadmap/index.md) connect these specifications to delivery, retirement, acceptance and existing issue tracking.

The synthetic walkthrough traces each flow through its bindings and authoritative stores. The companion assessment records scope, retention, platform guarantees and proposed qualification experiments. [Data flow map](../../reports/hydra/data-flow-map.md)

For runtime placement, start with the Issuer token-exchange cost map. The matrix identifies which functions to profile in each Worker and stage, with experiment designs and proposed acceptance criteria. [Wasm candidate matrix](../../reports/hydra/wasm-candidate-matrix.md)

The Issuer evidence table records measured code exchange and refresh outcomes by candidate. Each missing measurement links to a staged probe with an owner and exit criteria. [Instrumentation tasks](wasm-experiments/instrumentation-tasks.md) · [Measurement runbook](wasm-experiments/issuer-runbook.md) · [Evidence table](wasm-experiments/issuer-evidence.md) · [Experiment tasks](wasm-experiments/index.md)
