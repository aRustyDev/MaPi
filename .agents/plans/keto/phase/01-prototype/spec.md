# Keto Prototype specification

A bounded private evaluator and project owner exercise authenticated scope, current graph, transaction guard, fail-closed failures and local lost-result recovery. Compare supported policy and wire cases against the pinned oracle.

**Audit Delivery.** Product audit is written by the project owner in the same transaction as a real grant or revoke; export is a design/test lane. [Worker specification](workers/audit-delivery-prototype.md)

**Control.** Use scoped manual owner commands. A separate proposed journal simulator supplies recovery design evidence for Production. [Worker specification](workers/control-prototype.md)

**Evaluation.** Run the pinned reactor as a bounded private service or a qualified owner-local evaluator, using exact request-bound scoped snapshot bytes. [Worker specification](workers/evaluation-prototype.md)

**Ingress.** Use the existing MaPi admission path or bounded loopback private caller to exercise the scoped owner and evaluator. [Worker specification](workers/ingress-prototype.md)

**Project Authority.** Use the real project owner transaction to capture, evaluate and revalidate a scoped authorization view. [Worker specification](workers/project-authority-prototype.md)

## Acceptance

Revoke a grant while an earlier allow is waiting to commit. The waiting operation creates no effect. Cross-scope access, stale proofs and unavailable dependencies release no protected data. A known audit/receipt failure rolls back the mutation. Verify the promoted package has no reachable fixture access before hosted assembly. [Prototype gate](../../milestone/01-prototype.md#exit-gate)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
