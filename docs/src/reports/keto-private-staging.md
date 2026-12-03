# Keto on private Cloudflare staging

On December 3, 2026, Woven deployed the Keto Go/OPL proof of concept as a private Worker with a dedicated SQLite Durable Object. The first check after an acknowledged revoke denied the nested permission. The denial and the underlying graph persisted across a redeployment using the same namespace.

| Evidence | Value |
| --- | --- |
| Candidate | `a430978c3baa5a8c94e35634689558e3006e084a`, merged as `a2d96a66e465d5097af3deb9919c584eef703645` in [PR #246](https://github.com/aRustyDev/MaPi/pull/246) |
| Source | Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3` |
| Policy SHA-256 | `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26` |
| Reactor SHA-256 | `d0e1e74a7ef20319ba0a65d1bf7dca1c5e25bf4e90b2fca4f06fe9be0ac96ea3` |
| Runtime | `mapi-keto-sqlite-do-private-staging`, compatibility date 2026-11-18, SQLite class `KetoGraph`, migration `v1`. Go 1.26.9 and Wrangler 4.165.0. |
| Version IDs | Initial `9c0e5cc5-0495-455f-ac45-73561b32e9ea` and redeploy `7d0e9a32-a76e-4c17-9b9e-b790639b1d50` |
| Bundle | 52,930.82 KiB uncompressed. Wrangler reported 155 ms initial startup and 207 ms startup on redeploy. |

The configuration disables workers.dev and preview URLs and declares no routes. Wrangler reported no targets deployed. An HTTP request to the workers.dev hostname returned 404. The loopback smoke client invoked the hosted Worker through a remote service binding. [Staging commands](https://github.com/aRustyDev/MaPi/blob/a2d96a66e465d5097af3deb9919c584eef703645/src/experiments/keto-sqlite-do/STAGING.md)

| Phase | Result |
| --- | --- |
| Initial | Seed 204, initial deny, grant 204, nested allow, revoke 204, first fresh deny. |
| After redeploy | First check denied, regrant 204, nested allow through persisted graph structure, revoke 204, first fresh deny. |

Every check returned 200 and the expected boolean. The next request after each revoke was the check, with no sleep or retry. The hosted test observed redeployment persistence. The local comparison separately exercised workerd process restart. [Local results](keto-sqlite-do-poc.md) · [Staging CI](https://github.com/aRustyDev/MaPi/actions/runs/47226957539)

The hosted build uses one fixed synthetic graph with a 100-tuple limit. Indexed storage at the target graph size, hosted Admin and project-owner integration, and the soak remain qualification work. The smoke client timings include the remote binding proxy. Service-only latency, CPU, isolate memory headroom, and Durable Object eviction were unmeasured. [Cleanup #244](https://github.com/aRustyDev/MaPi/issues/244) · [Adoption #150](https://github.com/aRustyDev/MaPi/issues/150) · [Hosted soak #208](https://github.com/aRustyDev/MaPi/issues/208)
