# Talos private staging smoke

On December 3, 2026, `mapi-talos-staging` served the Talos OSS v26.2.0 lifecycle from the Woven account. The Worker used one SQLite Durable Object per synthetic project. The Wrangler staging environment had no public routes, workers.dev hostname, or preview URLs. The smoke test reached it through a loopback Wrangler proxy with a remote service binding.

The build used Go 1.26.9 and Wrangler 4.165.0. Its Talos source was `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, and its MaPi source matched merge commit `d58d85f523beccae3f55163b07214c41e2c701ef`. The 64,761,360-byte Wasm digest was `ce101b0a34660e034549fbebbfa25a074e368b224fdc0250f83496fc4055cd2b`. Wrangler reported **63,272.88 KiB** uncompressed upload and **108 ms** startup validation. That leaves approximately 2.2 MiB under the Cloudflare upload limit and exceeds the proposed 55 MiB project target. [Staging PR and CI](https://github.com/aRustyDev/MaPi/pull/257) · [Worker limits](https://developers.cloudflare.com/workers/platform/limits/#worker-size)

Cloudflare deployment `c1cb1f9e-62ad-4e40-8dd3-ce9cd64d22cf` served version `2f33ab8d-0946-41a4-9e58-72730c708986` at 100%. The hosted smoke passed issue, verify, rotate, and revoke in both projects. Each prior key denied after rotation and each replacement verified before revoke. In each project, all 16 verification requests started after its revoke acknowledgment returned `is_valid: false` and `VERIFICATION_ERROR_REVOKED`, for **32 denials** total. The fixture also verified cross-project denial, invalid bearer rejection, and 404 responses from both local fault-control paths. [Staging reproduction commands](https://github.com/aRustyDev/MaPi/blob/d58d85f523beccae3f55163b07214c41e2c701ef/src/workers/talos/README.md)

The smoke covers direct verification on the deployed lifecycle. Scoped inventory and pagination, production replay ownership, the MaPi final dispatch fence, and the sustained hosted envelope remain open. The local recipe separately compares the same lifecycle against the native oracle and proves rollback and restart persistence. [Local comparison](talos-local-poc.md) · [Contract provenance](https://github.com/aRustyDev/MaPi/issues/194) · [MaPi admission](https://github.com/aRustyDev/MaPi/issues/198) · [Load qualification](https://github.com/aRustyDev/MaPi/issues/199)

## Private machine verifier

A later private staging deployment used the Talos runtime from MaPi `4cfb9c9507809fb79193a9f9e4e5afaa648a81de` with the same upstream pin, Go 1.26.9 and Wrangler 4.165.0. The Wasm measured 64,777,633 bytes with SHA-256 `4fdc295b98abc4039e9a3d2d25bca60ab2bc803afb6bfea67ece744d2463b997`. Wrangler reported 63,302.13 KiB uncompressed and 261 ms startup validation. The deployment retained the existing isolated namespace and private settings. [Source and exact-head CI](https://github.com/aRustyDev/MaPi/pull/297)

The loopback relay used a remote service binding to the named `TalosMachine` entrypoint. The smoke issued and rotated disposable keys in each project, verified that the other project denied each key, and retained a verified generation before revocation. After each revoke acknowledgment, the RPC returned 16 fresh denials and denied the retained generation. The final inventory check found no active smoke keys. An initial 16-request probe burst timed out through the relay. The two-concurrent rerun passed, and the timeout has a separate follow-up. [Relay follow-up](https://github.com/aRustyDev/MaPi/issues/308)

Reproduce the write-free binding and lifecycle checks locally with `just -f src/experiments/talos-poc/.justfile verify`. For the existing isolated staging lane, use the deployment recipe in the Talos Worker README and add a loopback-only probe binding to its `TalosMachine` entrypoint. Issue synthetic keys through the staging lifecycle, call `verifyMachine`, retain the key IDs and opaque generations privately, then use `checkMachineGeneration` after rotate and revoke. Keep the protected relay bound to localhost and retire the disposable keys after the check. This component smoke did not exercise the MaPi owner or resource-permission service. [Staging and binding contract](https://github.com/aRustyDev/MaPi/blob/4cfb9c9507809fb79193a9f9e4e5afaa648a81de/src/workers/talos/README.md)

## Hosted trusted Admin replay

On December 4, 2026, two new private synthetic projects and three password-issued
Nextgen Admin sessions passed the hosted [#195](https://github.com/aRustyDev/MaPi/issues/195)
matrix. Each lifecycle call required its own project-scoped Keto grant. The
owner checked current session and grant inputs when preparing the write, then
Talos committed the key, terminal operation record, and audit in one SQLite
Durable Object transaction. Local workerd separately proved that a detached
Keto allow fails after grant revocation and that an already prepared operation
cannot commit after terminal cancellation.

The validation checkout was `69fafc70b6804b0b661b525c4291ed884f42323a`, with
owner code `eb8fc2c6a9118f70783952abf009ddfe2a930693` and the Talos fence from
`17367eafcf75efc4fd4f9ca566252495fae82a5b`. Wrangler 4.165.0 reported one
active version at 100% for each of four private Workers. The active versions,
verified bindings, fixture scope and private recovery records are retained in
the operator ledger. The profile had no public routes, previews, or workers.dev
hostnames. The local runner used Node 26.14.0 and the Wasm artifacts used Go
1.26.9.

| Component | Wasm SHA-256 | Uncompressed upload |
| --- | --- | ---: |
| Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c` | `6795bde34c60d796c0d72c51c7674b4fa7c228538179b041935c616a9bbe138d` | 55,821.31 KiB |
| Talos OSS v26.2.0 `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` | `c702d306e13d72afe9c3351203347829895af1206b60267d12b6c7010ce6df4c` | 63,312.74 KiB |
| Keto v26.2.0 `e4393662cd2e744deeb79de77669e07b6ccf51f3` | `236e1f8bd6451d4e0bfe242e31a7b64be6f7ae97bbdd495bf53ec28565f578e4` | 52,937.05 KiB |

The response-loss proxy closed the local socket after the private upstream
reported a successful committed operation and before the caller received any
response headers. The original Admin recovered the exact key ID and Location
without the secret. Changed content and a second Admin in the same project
conflicted without receipt metadata. The other project issued its own key
for the same request ID. Two concurrent rotations produced one successful
successor. Receipt lookup exposed only the predecessor and successor IDs,
the old credential denied, and the repeat was terminal. A separate revoke's
committed reply was dropped. The repeat returned 409, retained detail was
revoked, and verification denied. Redacted audit counts confirmed one
successful rotation and revoke in their respective cases. All disposable
keys were retired, all three sessions logged out, and dedicated grants were
withdrawn.

The exact private setup and rerun commands are in the [profile runbook](https://github.com/aRustyDev/MaPi/blob/main/src/workers/talos-admin/README.md)
and [replay driver runbook](https://github.com/aRustyDev/MaPi/blob/main/src/experiments/talos-hosted-replay/README.md).
This qualifies trusted replay on the private staged profile. Integrated
machine admission, hosted load and production recovery remain on
[#198](https://github.com/aRustyDev/MaPi/issues/198),
[#199](https://github.com/aRustyDev/MaPi/issues/199), and
[#373](https://github.com/aRustyDev/MaPi/issues/373).
