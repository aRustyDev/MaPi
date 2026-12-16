# Talos PoC specification

A disposable local Worker, project SQLite DOs and the pinned native Talos oracle demonstrate one synthetic issued-key lifecycle.

**Admin.** The PoC operator supplies one of two synthetic project tokens and a canonical action. The harness compares issue, direct verify, rotate and revoke results to the native oracle. For issue, capture status, ID, Location and whether a secret was present. A fresh 201 can carry the credential once. An identical issue retry returns the same ID without disclosing it again. Direct verify belongs to the local compatibility fixture. [Worker specification](workers/admin.md)

**Authority.** The pinned Talos OSS v26.2.0 Go/Wasm handler must agree with the native oracle on the selected issue, direct verify, rotate and revoke calls. A fresh issue returns 201, the key’s Location and its one-time secret. Repeating the client request ID returns the same ID with the secret omitted. A completed rotation immediately retires the predecessor. Define success here as a committed change on the local project primary. [Worker specification](workers/authority.md)

**Jobs.** The driver observes a completed issue, rotation or revocation and compares it with the primary’s visible state. Store synthetic outcomes such as status, count and whether a secret was present. An observation provides test evidence about the run. This stage promises no audit export or independent audit delivery. [Worker specification](workers/jobs.md)

**Recovery.** The only recovery claim is rollback within one SQLite transaction and restart of the same project object using the same storage. The witness is the test driver’s before/after observation of key eligibility and row counts. Preserve the source and artifact revisions, project scope and fault point with those results. [Worker specification](workers/recovery.md)

## Acceptance

A reproducible native oracle and selected isolated runtime fixture record source, license/edition limits, toolchain, configuration, exact routes and expected outcomes. #139 has a qualification disposition and #141 records an explicit go or no-go before rollout work relies on the candidate.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
