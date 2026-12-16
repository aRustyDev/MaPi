# Hydra PoC specification

Disposable workerd Worker and issuer SQLite namespace, pinned real OAuth code/refresh and revocation, synthetic authority/client fixtures, rollback and restart, second issuer as a scope control. Retain the exact build/test receipts.

**Control.** Disposable local scripts seed projects and clients through the fixture path. No standalone Control Worker is required. [Worker specification](../../../../../docs/src/hydra/workers/control.md#poc)

**Edge.** Local route fixture and synthetic RP call the pinned issuer using a fixed origin and a second issuer as the isolation control. [Worker specification](../../../../../docs/src/hydra/workers/edge.md#poc)

**Issuer.** The local experiment runs pinned Hydra/Wasm with one disposable SQLite DO per issuer and synthetic session authority. It exercises S256, opaque access and refresh, ID-token signing and scoped revocation. [Worker specification](../../../../../docs/src/hydra/workers/issuer.md#poc)

**Jobs.** The Issuer harness exercises bounded cleanup against disposable grants. A separate Jobs Worker is not required for this stage. [Worker specification](../../../../../docs/src/hydra/workers/jobs.md#poc)

**Session.** A local authority fixture supplies synthetic identity and session results to the issuer experiment. [Worker specification](../../../../../docs/src/hydra/workers/session.md#poc)

## Acceptance

Retain the accepted Hydra OSS pin and patch-owner decision, matching the hosted transaction and revocation evidence to its exact historical artifact. Track unresolved release questions explicitly.

H00 closes the local run by recording fixture disposal and the retained artifact references. The adoption receipt identifies the historical scope for later evidence review. [PoC exit and cleanup](../../delivery-roadmap/index.md#mil-poc)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Hydra OBS-v1](../../observability.md#task-observe).
