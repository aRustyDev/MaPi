# Keto Worker specifications by delivery phase

The early-stage specs identify a role's actual fixture, owner-local capability or deployable for that stage. The existing five Worker specifications are the proposed Production contracts. Their deployable boundaries require qualification. [Implementation review and open gates](../../../../docs/reports/keto/phase-roadmap-review.md) · [Delivery variants](index.md) · [Implementation roadmap](implementation-roadmap.md) · [Temporary work](transitional-work.md)

| Worker role | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| MaPi Ingress | [PoC](../phase/00-poc/workers/ingress-poc.md) | [Prototype](../phase/01-prototype/workers/ingress-prototype.md) | [MVP](../phase/02-mvp/workers/ingress-mvp.md) | [Production](../../../../docs/src/keto/workers/ingress.md) |
| Project Authority | [PoC](../phase/00-poc/workers/project-authority-poc.md) | [Prototype](../phase/01-prototype/workers/project-authority-prototype.md) | [MVP](../phase/02-mvp/workers/project-authority-mvp.md) | [Production](../../../../docs/src/keto/workers/project-authority.md) |
| Evaluation | [PoC](../phase/00-poc/workers/evaluation-poc.md) | [Prototype](../phase/01-prototype/workers/evaluation-prototype.md) | [MVP](../phase/02-mvp/workers/evaluation-mvp.md) | [Production](../../../../docs/src/keto/workers/evaluation.md) |
| Control | [PoC](../phase/00-poc/workers/control-poc.md) | [Prototype](../phase/01-prototype/workers/control-prototype.md) | [MVP](../phase/02-mvp/workers/control-mvp.md) | [Production](../../../../docs/src/keto/workers/control.md) |
| Audit Delivery | [PoC](../phase/00-poc/workers/audit-delivery-poc.md) | [Prototype](../phase/01-prototype/workers/audit-delivery-prototype.md) | [MVP](../phase/02-mvp/workers/audit-delivery-mvp.md) | [Production](../../../../docs/src/keto/workers/audit-delivery.md) |

The [service contract](../../../../docs/src/keto/service-contracts.md) defines the projected production bindings and versioned data. The canonical Keto milestone and issue records own acceptance and status. Each staged spec links its implementation track and temporary-resource disposition.

<!-- OBS-v1 -->
## Worker observability acceptance

For each applicable task, add the matching role check after working behavior and before refinement. Include independent evidence of success, fault, recovery, signal safety and cleanup. A failed observation holds the affected path. See [Keto OBS-v1](../observability.md#task-observe).
