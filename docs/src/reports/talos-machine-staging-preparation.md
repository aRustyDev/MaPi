# Private MaPi machine staging preparation

This report asks whether a dedicated, private staging profile can package the existing MaPi machine status route with the selected SQLite Durable Object permission path. At base `65f8f11741f3e5c614c0829c67f0ba35d3b6a878` plus this change, the profile selects the normal `worker/app.js`, separate application and project registry namespaces, the existing private Talos `TalosMachine` service, a private Keto `MachinePermission` service, and a private two-project tenant resolver. The app's opt-in flag is enabled only by the new profile. Both deployed configurations disable workers.dev and previews and declare no public route. The loopback caller is local-only and has a bounded path allowlist; it is not deployed.

On local macOS/arm64 with Node and Wrangler 4.165.0, synthetic checks passed for resolver scope validation, loopback path restrictions, configuration assertions, real local workerd tenant RPC, and protected bootstrap files and overwrite refusal. Wrangler dry runs packaged the app, tenant resolver, and loopback caller with their explicit configs and no named environment. The app dry run used the previously built pinned core Wasm and baseline from an isolated build. Dry runs do not contact or verify target service deployment, storage identity or the scope actually configured remotely. No deployment or hosted traffic occurred.

The two project IDs do not exist until coordinated bootstrap. The resolver fails closed while its protected mapping is absent or invalid; the operator derives exactly two project/tenant entries from the protected bootstrap output. Separate Talos and Keto staging controls must be deployed and scoped to the same synthetic entries before machine acceptance can be attempted. Project creation and other synthetic test records persist once hosted bootstrap is run. The local checks do not prove hosted revocation, resource decisions, deployed Admin, credential redaction under load, or cross-owner atomicity. Those remain open under [#198](https://github.com/aRustyDev/MaPi/issues/198), [#148](https://github.com/aRustyDev/MaPi/issues/148), and the wider [#150](https://github.com/aRustyDev/MaPi/issues/150) disposition. Bootstrap and validation commands are in `src/workers/machine-stage/README.md`.

## Hosted two-project machine smoke

On December 3, 2026, the private app used MaPi `7dfadb1d15a5e23d1e2cf9c7729358b5a3839e4b`,
the normal app entry point, and separate SQLite app and registry namespaces.
The Talos authority used the audited runtime from main at
`9a2eae4a66c0d6bd1afa180b23599b0cb57badaf`. The scoped Keto service used
`cac5ce25c40af293ce3e8f358f06973d5b2ef196` and a separate SQLite graph for
each project. The tenant service used the app revision. The private Talos
control used the replay correction at
`48486f1b72f88b5d72b472734ef0fb88098fcd55`. The two synthetic scopes were
checked for equality across their protected configuration files. Wrangler
reported no public deployment targets. Oathkeeper was absent from the profile.
Exact deployment versions and private fixture files are retained in the
operator's protected local staging ledger. [App profile](https://github.com/aRustyDev/MaPi/pull/333) · [Keto service](https://github.com/aRustyDev/MaPi/pull/332) · [Talos control](https://github.com/aRustyDev/MaPi/pull/337)

| Component | Build evidence |
| --- | --- |
| MaPi / Nextgen | Pinned Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c`. Wasm SHA-256 `f598a203eae0d3cccca3ec889696570020f7d3536e793d200513eb4548910120`. Upload 52,100.62 KiB uncompressed. |
| Talos OSS v26.2.0 | Upstream `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`. Wasm SHA-256 `c702d306e13d72afe9c3351203347829895af1206b60267d12b6c7010ce6df4c`. Upload 63,304.04 KiB uncompressed. |
| Keto Community v26.2.0 | Upstream `e4393662cd2e744deeb79de77669e07b6ccf51f3`. Wasm SHA-256 `6eb042ae918f142a249ca311c418eaf6a7f5a7bc845e3575c5b185678383868f`. OPL SHA-256 `4adaebb8fdd29267f20426cb71523334e19bc274689976defddde8231207e19e`. Upload 52,941.02 KiB uncompressed. |

The builds used Go 1.26.9 and Wrangler 4.165.0. With the protected Keto scope
intentionally absent, a valid scoped key received an empty HTTP 503. After
configuring the scope, both projects returned 200 for their allowed keys.
Foreign, missing, invalid, ambiguous, wrong-scope and ungranted requests
were denied. The operator status route rejected Talos keys and accepted the
separate operator credential. The first request after an acknowledged
permission revoke denied, and a regrant restored access. Rotation rejected
the predecessor and authorized the successor. All six new requests per project
after the Talos revoke receipt denied. Matching issue replays returned the
same ID without a secret, changed input conflicted, and the shared request ID
remained project-scoped. All disposable keys were retired.

The initial run caught two fixture issues. The pinned gateway serializes an
empty string for the replay secret, which the control now omits from its
response. The cross-project denial test requires both key stores to have been
initialized; an uninitialized read-only store returns unavailable. The
passing smoke provisioned both positive controls before the denial matrix.

Reproduce using the configuration and bootstrap commands in the [machine
staging README](https://github.com/aRustyDev/MaPi/blob/main/src/workers/machine-stage/README.md).
With the three localhost relays on ports 8787, 8791 and 8792 bound to the
verified private deployments, run `node src/workers/machine-stage/smoke.mjs`
from the repository root. The pinned local workerd requires the corrected
localhost relay compatibility date in #337.

This was a bounded functional smoke on the read-only project status route.
The full hosted #198 gate still needs the real Keto-backed Admin path, the
separate deployed OAuth and signed-webhook checks, a held-request revocation
run, and correlated proof of zero handler starts and durable mutations.
The held race and OAuth protocol have separate local evidence. Hosted load,
platform headroom and redacted audit/trace capture remain in #199.

## Two-project held admission runner

In local workerd, the held admission runner exercised real MaPi owners and
registry, the pinned Talos SQLite authority and the Keto SQLite OPL adapter
through the same hold control used by the private profile. The runner observed
two allowed status reads, twelve ordinary denials, eight fresh post-revoke
denials and two held requests rejected after a real revoke acknowledgment. For
the rejected requests, the observed MaPi owners had zero new handler starts,
SQLite row changes or audit entries. The registry counters and schema were
unchanged. Comparisons required stable boot IDs.

The local runner used the Nextgen and Talos Wasm digests above and Keto Wasm
SHA-256 `236e1f8bd6451d4e0bfe242e31a7b64be6f7ae97bbdd495bf53ec28565f578e4`.
The local harness is `node src/experiments/talos-machine-composition/test-local.mjs`
after building and installing its dependencies. The [held admission runbook](https://github.com/aRustyDev/MaPi/blob/main/src/workers/machine-held-app/ADMISSION.md)
records the hosted relay and scope prerequisites. This run was local only.

Separately, the private Admin Worker passed a two-project hosted run using
real Nextgen sessions and Keto-backed grant writes, including immediate denial
for a revoked delegate with a still-valid session. Hosted trusted key lifecycle
and the integrated held, OAuth and webhook checks remain open. [Hosted Admin split](keto-owner-snapshot-local.md#hosted-private-admin-split)
