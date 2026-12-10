# Talos engineering plan

Use the Talos runtime and edition selected in [#141](https://github.com/aRustyDev/MaPi/issues/141). The preferred proof path is an OSS Go/Wasm handler with a SQLite-backed Durable Object for each project. Qualify the private storage and runtime seam with [#139](https://github.com/aRustyDev/MaPi/issues/139). Keep commercial PostgreSQL as an edition-dependent alternative and an upstream deployment as the control. [Conversion map](../docs/conversion-map.md)

## Data and authority

1. MaPi derives the tenant/project from trusted routing context and calls private Talos verification for the presented token. Talos reads current scoped lifecycle state and returns a typed result carrying the principal and effective scopes on success.
2. MaPi requires the route's scope and calls the existing permission adapter for the project, principal, action and resource. Pass the verified principal and identifiers to Keto without passing the raw key. The final generation fence checks relevant eligibility before dispatch. Unsupported mixed credentials and dependency errors end the request without durable effects.
3. Admin issuance, rotate, and revoke use an existing console session or scoped operator identity and a project-bound mutation route. The Talos owner validates and commits lifecycle records and replay/audit state. Only fresh issue and rotate responses can contain one-time key material.
4. Optional bounded last-used flushing and expiry metadata sweeps serve observability and inventory. Synchronous expiry, revocation and scope checks govern authorization. Generation-tagged work rechecks project, epoch and row existence before updates.
5. Recovery selects a verified primary and committed access-affecting generation before opening traffic. Keep an explicit barrier for pause, destructive replacement, and rollback. [Recovery protocol](../docs/recovery.md)

## Delivery and measurement

- **PoC** follows existing implementation evidence first. Run the pinned CLI and generated client against native and candidate profiles where available. Attach the edition decision, unresolved dependencies and supported contract to the issues already responsible for the port.
- **Prototype** builds on [#145](https://github.com/aRustyDev/MaPi/issues/145). Compare native database and Worker binding transactions with two projects and replay, concurrent rotate, expired key, cold restart and list fixtures.
- **MVP** uses [#152](https://github.com/aRustyDev/MaPi/issues/152) and the approved permission path. Exercise 10,000 issued keys across two staging projects with a 70/30 hot-project split and 100 total verifications/s for 30 minutes. Provisional warm-path p95 is ≤150 ms from the chosen staging region, with 25% memory headroom and zero false allows or blocked-route side effects. Report p99, cold starts, restore slowdown, SQL calls, CPU, worker bundle and billed usage. Treat 55 MiB uncompressed as proposed project headroom. Adjust targets only with an explicit, measured cohort limit.
- **Production** repeats the hosted profile with recovery sealing and final egress checks active. Measure write overhead and redo growth. Rehearse project-by-project handoff with sufficient deny coverage, a stable recovery path, and a current Talos go or hold memo before application-level launch.

A workload estimate starts with one verification and at most one resource policy decision per admitted machine request. Capture actual calls and classify retries, background writes, operator mutations and recovery writes separately. Size key rows, idempotency receipts and lifecycle records using synthetic measured distributions. Record regional access costs and the hot project's serialization/backpressure. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/) · [Observability plan](../docs/telemetry.md)
