# Kratos Prototype specification

Scoped owner, retained browser component, live session and private DO fences in local fixtures.

**Browser Session.** Two private lane fixtures resolve owners and scope. The adapter uses Browser DO for scoped flow/nonce/jar state (B04), Session DO for continuations, handle digests and release fences (B05), and scoped Engine browser/owner reads (B08). [Worker specification](../../../../../docs/src/kratos/workers/browser-session.md#prototype)

**Control.** Resolve origin, owner, schema and generation from the local registry/scope fixture (future B02/B19). Send scoped provision commands to Engine (future B12). Exercise synthetic hold, encrypted append, checkpoint and key fixtures in a separate test lane. [Worker specification](../../../../../docs/src/kratos/workers/control.md#prototype)

**Courier.** The local relay scans disposable PostgreSQL through a scoped DB adapter. `COURIER_SWEEP` stores its bounded cursor in a SQLite DO (B14) and `COURIER_QUEUE` carries opaque job IDs (B15). Exercise B13 lease, dispatch and settlement semantics with a synthetic B17 provider. [Worker specification](../../../../../docs/src/kratos/workers/courier.md#prototype)

**Edge.** Private test ingress admits two exact origins using fixture scope/registry and owner bindings, pinned frontend assets and the browser adapter. These exercise the future B02 resolve and B03 forward paths. [Worker specification](../../../../../docs/src/kratos/workers/edge.md#prototype)

**Engine.** Use verified owner/schema fixtures, scoped browser/owner calls (future B08), the private verifier (B09) and current PostgreSQL for identity, credentials, sessions and idempotency receipts (future B11). Test the ordered outbox on synthetic data. [Worker specification](../../../../../docs/src/kratos/workers/engine.md#prototype)

**Live Session Reader.** If investigated, Browser & Session obtains a verified cookie digest from the separate B29 verifier and calls B23 with scoped IDs and digest. Reader uses a test B24 execute-only routine on the current PostgreSQL primary. Cookie keys stay with the verifier. Reader owns no session store. [Worker specification](../../../../../docs/src/kratos/workers/live-session-reader.md#prototype)

**Password Verifier.** The private browser path reaches B09 only through Engine. Keep B10 private and bound concurrency, input size and deadline at the native executor. The verifier needs neither an identity database nor durable credential storage. [Worker specification](../../../../../docs/src/kratos/workers/password-verifier.md#prototype)

## Acceptance

Two projects pass duplicate-ownership, interrupted-browser, missing-session and no-cache regressions. The retained ZITADEL frontend reaches the scoped Kratos adapter. The route and custody rules identify any pilot gaps.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
