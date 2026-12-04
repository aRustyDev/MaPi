# Private Kratos staging preparation

## Candidate and package

On December 3, 2026, the MaPi staging package used Kratos OSS v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5`, Go 1.26.9, Binaryen 133, and Wrangler 4.165.0. The hosted compatibility date is `2026-12-02`. It reuses the packed-memory Worker, password login and session handlers, PostgreSQL socket transport, and the stock Argon2 comparator. Generated manifests record the configuration and module digests. [Adoption record](../decisions/kratos-private-staging.md) · [Kratos Worker PoC and patch points](kratos-workers-poc.md)

Wrangler dry runs passed for the private engine, ingress, and verifier. The engine upload was **41,418,724 bytes (40,447.97 KiB)** against the 55 MiB gate. The dry run used a placeholder Hyperdrive ID. The staging engine and ingress both require the real binding before deployment. [Staging package and runbook](https://github.com/aRustyDev/MaPi/tree/main/src/workers/kratos)

## Hosted verifier

The private Woven Worker `mapi-kratos-staging-verifier` was deployed as version `e26b2a58-c541-472e-838a-9848137d8fc2` with registry digest `sha256:321ed5ba2207b812dcc23e10a4826f8cc5de41fd017b37d3b55703106ba2767d`. It has no public routes, workers.dev hostname, or preview URLs. A loopback Wrangler proxy called it through a remote service binding. A correct synthetic Argon2id password returned 204, a wrong password returned 401, and an unsupported method returned 404. The first comparison took 5,764 ms and the following wrong-password and method checks took 455 ms combined. These are end-to-end timings through the proxy.

## Database and session acceptance

Woven's existing Neon origin passed direct PostgreSQL hostname and certificate verification. A dedicated Kratos database and separate migration and runtime roles are pending authorized provisioning access. Completing #138 requires deploying the engine and ingress, recording the database schema version, and passing the two-session login, restart, rollback, and revocation checks.

The smoke driver validates explicit PostgreSQL connection and role settings and uses separate loopback surfaces for browser traffic, stock identity provisioning, and engine session revocation. It checks the active engine version before and after redeployment and rollback and verifies both browser state and PostgreSQL session rows. Five local tests passed for connection validation and the deployment checks. [Private staging issue #138](https://github.com/aRustyDev/MaPi/issues/138)
