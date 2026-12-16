# Kratos PoC specification

Local disposable Worker, pinned stock Kratos v1.3.1/v26.2.0 differential, synthetic users and matched PostgreSQL/SQLite DO transaction/password cases.

**Browser Session.** Stock and workerd fixtures own the disposable flow and session records. A test client holds the cookie jar. Browser DO and Session DO bindings are unnecessary here. [Worker specification](../../../../../docs/src/kratos/workers/browser-session.md#poc)

**Control.** Model the scoped operation and its acknowledgment against the Engine transaction fixture. An independent Control Worker, registry, Workflow and JournalState store are unnecessary for this proof. [Worker specification](../../../../../docs/src/kratos/workers/control.md#poc)

**Courier.** Observe the stock account operation and its queued SQL job using a disposable stock database and capture sink. There is no separate Courier Worker, Queue or external sender. [Worker specification](../../../../../docs/src/kratos/workers/courier.md#poc)

**Edge.** The stock browser fixture supplies HTTP requests and a disposable cookie jar. There is no Edge deployment, route registry or Flagship binding. [Worker specification](../../../../../docs/src/kratos/workers/edge.md#poc)

**Engine.** The stock oracle is the comparison target. The PostgreSQL Worker binds `KRATOS_POSTGRES` via Hyperdrive, the SQLite variant binds `KRATOS_SQLITE` to its disposable DO, and both call `KRATOS_VERIFIER` (future B09). [Worker specification](../../../../../docs/src/kratos/workers/engine.md#poc)

**Live Session Reader.** Use Engine/stock WhoAmI and its disposable primary as the oracle. The PoC has no Reader deployment, Reader SQL role, B23, B24 or B29. [Worker specification](../../../../../docs/src/kratos/workers/live-session-reader.md#poc)

**Password Verifier.** Engine calls `KRATOS_VERIFIER` (B09). The verifier routes through `VERIFIER_CONTAINER` (B10) to the pinned native image. Use disposable supported encoded hashes. Passwords and hashes traverse the verifier in request memory. [Worker specification](../../../../../docs/src/kratos/workers/password-verifier.md#poc)

## Acceptance

Publish separate stock, local workerd and hosted observations. The feasible candidate must build within the MaPi package gate, pass transactional/cancellation checks, and provide the hosted evidence needed for #144. Record the #147 disposition before authorized hosted delivery.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
