# Keto PoC specification

A disposable local worker and SQLite graph execute the pinned evaluator against synthetic allow, deny, nested membership, grant, revoke, rollback and restart cases. Record source, toolchain, policy, schema and native oracle comparisons.

**Audit Delivery.** The synthetic graph fixture observes mutation state. Audit Delivery has no deployable or Queue in this stage. [Worker specification](workers/audit-delivery-poc.md)

**Control.** Local fixture setup and teardown provide fixed policy and synthetic graph control; no separate Control deployment is required. [Worker specification](workers/control-poc.md)

**Evaluation.** Pinned Go/Wasm Keto evaluator and OPL execute inside the synthetic graph DO. [Worker specification](workers/evaluation-poc.md)

**Ingress.** Loopback test caller exercises the two PoC routes on fixed synthetic graph selectors; no public deployment is implied. [Worker specification](workers/ingress-poc.md)

**Project Authority.** Disposable SQLite-backed KetoGraph DO owns synthetic tuple batches and a complete bounded snapshot. [Worker specification](workers/project-authority-poc.md)

## Acceptance

Replay the same direct/nested allow and deny, invalid mixed write, fresh check immediately after revoke, and same-store restart. Capture source, artifact and policy digests, fixture bounds and raw-list oracle cases. The existing local report establishes its recorded fixture. [PoC evidence](../../../../../docs/reports/keto/sqlite-do-poc.md) · [Canonical PoC gate](../../milestone/00-poc.md#exit-gate)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
