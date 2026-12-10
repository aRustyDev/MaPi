# Keto Production features

Qualify the proposed five-role target, versioned bindings and event paths, durable audit delivery, recovery through the candidate durability mechanism, fenced cutover and reversal, observability, custody and approved retention. [Profile-specific acceptance](spec.md#acceptance)

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-002 Delegated grant creation and revocation](f-002-grant-mutation.md) | Verify acknowledged effects and deterministic receipt replay after scoped primary loss and reconciled reversal. |
| [F-004 Grant recovery and authority handoff](f-004-recovery-and-handoff.md) | Rehearse loss before fencing and planned authority reversal. Publish the component release evidence and handoff. |
| [C-003 Transactions, freshness and receipts](c-003-transactions-and-receipts.md) | Prove durability of the whole protected transaction and fresh decisions on the candidate backend after loss and reversal. |
| [C-005 Recovery and current-authority fencing](c-005-recovery-authority.md) | Prove independent closure and stale-writer exclusion after sudden loss. Qualify planned switch and rollback separately. |
| [C-006 Observability, benchmarking and release evidence](c-006-qualification.md) | Publish the Keto component release evidence and handoff. |

[Cross-phase feature tracks](../../delivery/index.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md)
