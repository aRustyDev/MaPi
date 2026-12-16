# Hydra PoC tasks

- [PoC 1 · Boot pinned Hydra in workerd](../../delivery/implementation-tasks.md#task-poc-runtime). Run the pinned upstream reactor, declared patches and SQLite schema on a disposable issuer DO. Record fingerprints and full size. Show the test can reach the real runtime.
- [PoC 2 · Prove the synthetic OAuth flow](../../delivery/implementation-tasks.md#task-poc-flow). Create scoped test client and issuer fixtures. Complete synthetic login and consent, S256 exchange, opaque access/refresh and verified signed ID token. Compare both issuers using the same client label. Verify the ID token against the issuing key. Wrong redirect, verifier, issuer, code replay and inactive, unavailable or wrong-project authority return no credentials. Record the active control and each denial.
- [PoC 3 · Prove transaction and revocation feasibility](../../delivery/implementation-tasks.md#task-poc-settle). Run a concurrent refresh/reuse case, interrupted scoped deletion and cleanup across the 128-grant regression. Check durable row rollback before retry and preserve the unrelated grant and second issuer.
- [PoC 4 · Package restart and adoption evidence](../../delivery/implementation-tasks.md#task-poc-record). Restart on intact persisted state. Prove the revoked credential stays closed and the control issuer remains usable with its own keys. Record selected pin, patch ownership, measured size, scope and limitations. Cross-reference historical hosted and local SQLite artifacts by separate identity. Inventory disposable seed data, keys, reset hooks and fake authority bindings. H01/H02 verifies their exclusion from the release build.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/implementation-tasks.md) · [Delivery tasks and gates](../../delivery/implementation-tasks.md#poc) · [Worker tasks and retirement](../../delivery/worker-tasks.md#poc)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Hydra OBS-v1](../../observability.md#task-observe).
