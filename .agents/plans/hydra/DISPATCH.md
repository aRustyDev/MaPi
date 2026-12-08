# Sol dispatch ledger · December 4, 2026

Sol fetched `origin/main` and pinned `c49ebe31891b5550dd2c16eaaea7436367e1c6b1`. Each lane starts at that SHA in its own Git worktree, with separate fixture, build and evidence directories. Sol reviews the returned commits and integrates the handoffs on `codex/hydra-coordinator-integration-c49ebe3`. The [stage index](phase/INDEX.md), [authorization boundaries](AUTH.md) and [review template](templates/prompts/review.md) govern the gates.

## Candidate and receipt scope

| Scope | Identity and limits |
| --- | --- |
| Historical hosted PostgreSQL | The [adoption decision](https://github.com/aRustyDev/MaPi/issues/137) records the go and patch ownership. [#507](https://github.com/aRustyDev/MaPi/pull/507) and [#511](https://github.com/aRustyDev/MaPi/pull/511) add stock Hydra grant readback and derivation in the PostgreSQL experiment. Those observations stay with that experiment. |
| Retained SQLite Prototype | The [manifest](../../../docs/src/reports/hydra-staging-review-candidate.json) is `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`. The [no-bundle receipt](../../../docs/src/reports/hydra-staging-prebuilt-review.json) is `a129edaf74994b7f21c2c504db1bb74a24eabd98ce1ac98b246422732942b396`, and the [same-host clean-pair rebuild receipt](../../../docs/src/reports/hydra-clean-pair-rebuild.json) is `d45f0ff822e4bfc0ed4108e03e3e567f7d316e0a66ecb16aed5d997191af52d7`. Sol verified the retained config, upload module, asset, baseline and manifest hashes. |
| H08 local workerd | The [exact prebuilt pair cases](../../../docs/src/reports/hydra-staging-review-local.md#local-behavior) cover the browser journey, controlled races and scoped revocation on disposable local state. Earlier two-project and both refresh reuse orderings used their own manifests and harnesses. |
| H09 local workerd | The [exact-module lifecycle cases](../../../docs/src/reports/hydra-staging-review-local.md#migration-limits-and-next-decision) cover emulated v1/v2 rollback and retry and v4 rejection. The [v3-to-v3 replacement](../../../docs/src/reports/hydra-fence-fix-local.md#replacement-from-the-previous-local-candidate) is between two local candidates. A real previous release remains H10's separate gate. |
| Hosted app bootstrap | [Provider observations](../../../docs/src/reports/hydra-staging-review-local.md#hosted-app-bootstrap) record `mapi-hydra-app-isolated-staging` at the manifest origin with `MAPI_HYDRA_ENABLED=0` and no issuer binding. App version SHA-256 `f45f6e4176defcd717c1ad64ac2dc0389415de163e333bf2e219e06daddba3c6`, deployment SHA-256 `b802a2c51e59a5d3a4827e33eee36a286f8dbaa2da2e98f495e7b67302971d12`. The [real session probe](../../../docs/src/reports/hydra-staging-review-local.md#hosted-live-session-authority) observed current-generation unavailable and stale-generation inactive. |
| Intended enabled issuer | `mapi-hydra-issuer-isolated-staging` is the proposed private issuer. A verified hosted enabled pair and issuer deployment receipt are outstanding. |
| Signed bearer MVP | The [JWT experiment](../../../docs/src/reports/hydra-jwt-experiment.md) used experimental Wasm `4752d61ec7a99d46b80ce4ba59db70030dcbe3d43600698e95591db30e231cad` and observed an empty audience. H16 must produce a separate candidate under the approved profile. H17 and H18 must reference the same signed deployment. |

[#499](https://github.com/aRustyDev/MaPi/pull/499) published the stage pack. [#516](https://github.com/aRustyDev/MaPi/pull/516) and [#521](https://github.com/aRustyDev/MaPi/pull/521) published references, candidate material and the reusable evidence workflow. The fetched tree still lacks build inputs including issuer `main.go` and `worker.js`. Its staging configs and RP and lifecycle harness hashes differ from the retained receipts. The fetched RP SHA-256 is `3923f9333fdd972fbb538644627853e4deaedd61475ecc10db588312e2cd0b6b` and the fetched revocation harness SHA-256 is `1819ae8ffb3dd2eb71240285e9646164264d659a9f97acea146c1bce4fae8443`. The retained results remain scoped to their original inputs. Any dependent fresh build or new case needs the missing source and matching checks against its selected artifact.

A second fetch advanced `origin/main` to `2c4b0bc040878ebfacafe78ecba458cc4adc80ed`. [#529](https://github.com/aRustyDev/MaPi/pull/529) and [#530](https://github.com/aRustyDev/MaPi/pull/530) concern Talos and leave the retained Hydra manifest unchanged. #529 changes tracked `worker/app.js` to SHA-256 `1c32a01932092f6f1095a602cac6e2ab28ec709522a16b9ee3958b2101b925b1`. The lane base stays pinned to `c49ebe3`. A build incorporating changed app bytes requires a new manifest and fresh artifact, composition, app-dependent lifecycle and hosted identity checks before promotion. The final comparison at `d7b1b84042e6da913b704b058ce44ba4267b470e` found only the later Talos dispatch documentation and Kratos rollback rehearsal updates. No Hydra gate or retained input changed in those commits.

## Dispatched work

| Stage | Lane branch | SHA reviewed by Sol | Disposition |
| --- | --- | --- | --- |
| H10 | `codex/hydra-h10-release-c49ebe3` | `0390cc2093b29e4af3d765a8dd1aff784fdf597a` | Blocked. Accepted the [inventory and owner decision draft](../../../docs/src/reports/hydra-h10-prior-release.md). Requires an authenticated earlier release or a dated first-release disposition. Sol corrected stray Markdown prefixes during integration. |
| H11 | `codex/hydra-h11-namespace-c49ebe3` | `3e623cb2a98bb580b4968ac0fb60ad36713e02cf` | Blocked. Accepted the [read-only provenance review](../../../docs/src/reports/hydra-h11-namespace-preflight.md). Requires protected provider lineage or old-event drain evidence and a named independent reviewer decision. |
| H15 | `codex/hydra-h15-bearer-c49ebe3` | `cd1edc9a563c139a322af8259230c032ea765940` | Draft complete. Accepted [v0.1.0 for owner review](../../../docs/src/reports/hydra-h15-bearer-profile.md). The #133 winning rotation and #134 profile and OIDF decisions remain open. |
| H14 preparation | `codex/hydra-h14-ci-review-c49ebe3` | `bd05ebf56eb4101bb39cdcb3a60944932d43c8ab` | [Offline review complete](../../../docs/src/reports/hydra-h14-artifact-ci-review.md). W-001 needs tracked verifier dependencies, signer and trust custody, a required release caller and CI promotion controls. Local controls used explicit verified fixture substitutions. |
| H17 preparation | `codex/hydra-h17-offline-rps-c49ebe3` | `50728ecc823f4d098dc4915495ecefa7c9128029` | [Offline fixtures and four-cell matrix complete](../../../docs/src/reports/hydra-h17-offline-rps.md). Both independent RPs passed on both synthetic loopback origins. The hosted runners and outcomes need the approved profile and signed candidate. |
| H18 preparation | `codex/hydra-h18-offline-workload-c49ebe3` | `0dfde0efe4c4297b18ec99bae937a9aab381b62e` | [Offline workload and incident checklist complete](../../../docs/src/reports/hydra-h18-workload-preparation.md). The 97-case plan and scorer passed synthetic checks. Hosted collection and scoring need the verified signed pair and an authorized separate window. |

## Successor decisions

- H12 requires the scoped H09 receipt, accepted H10 disposition, independent H11 creation or drain decision and an authorized runbook and window with one staging operator. Sol owns dispatch. H13 requires the verified enabled pair.
- H14's final decision requires H10 and H13, the #133 interpretation, the complete Prototype evidence matrix and the enforced W-001 gate.
- H16 needs owner-recorded H15 and H08 inputs matched to the signed build. H17 and H18 hosted runs require accepted H14, H16 and provenance for the actual signed deployment, with separate windows. H18's MVP decision needs H17 on the same versions.
- H19 and H20 wait for H18. H21 waits for H19 and H20.

All six lanes reached their assigned stop points. The next available execution paths are H12 after the migration and namespace decisions and authorized change window, and H16 after the approved bearer profile and matching build and composition inputs. The W-001 gap requires its release owner's decision and an enforcing CI change.

Sol repeated the H17 loopback fixture and H18 scorer tests, checked new relative links and all 22 stage dependencies, and verified the book with `just docs check`. Sol made no shared staging changes.

## December 5 reconciliation

Sol resumed from main at `6bb93b547bcef1bc8e2d2ef72c63a3b896a49b21` on the isolated `codex/hydra-reconcile-539-6bb93b5` branch. [#539](https://github.com/aRustyDev/MaPi/pull/539) restores the verifier and packaging inputs missing in the original handoffs. With retained manifest `cd1aa189…996b3`, 32 offline verification tests passed with zero skips, including the three previously skipped CLI cases. The comparator rejected all five isolated field changes. The local no-bundle, issuer secret, closed bootstrap and inert dry runs passed. [Current evidence and exact blocker list](../../../docs/src/reports/hydra-539-reconciliation.md)

- **H14** can now run its verifier controls from clean main. W-001 still needs the release caller, protected signer and trust configuration, and an enforcing CI run. Prototype acceptance waits for its existing predecessors and #133.
- **H12** remains blocked on a release owner disposition for H10, protected provider provenance and independent H11 decision, and a named operator and authorized change window. Use the exact retained H09 and packaging receipts for their local scope.
- **H16** remains blocked on dated #133 and #134 approval of H15 and matching H08 build and composition inputs. Published verifier files leave the missing issuer and SQLite build sources unresolved.

## December 5 post-merge gate recheck

At merged main `229292fa8f250453b5fcb8e6aeb306fa565f37b4`, the retained artifact inventory and checker fingerprint matched #563. The H10 inventory, protected H11 access check, and #133/#134 issue reads yielded no gate-clearing evidence. The local source trees match the retained manifest and the source inventory identifies files absent or changed on main. H12 and H16 remain blocked. [Owner-ready decision and evidence requests](../../../docs/src/reports/hydra-h12-h16-owner-requests.md)

## December 5 owner reply review

At main `6eff8a0eb2ca89385b350108defd316b6452b8f5`, Sol verified all three owner replies and their pinned evidence. #133 resolves winning rotation. #134 approves restricted bearer scope and the exact conformance allocation. #164 designates `aRustyDev` as H10 release owner. H12 remains held for the release disposition, staging designations, independent namespace decision and authorized window. H16 remains held for the completed versioned profile and reviewed immutable build source with matching H08 evidence. [Verified decisions and open gates](../../../docs/src/reports/hydra-owner-reply-review.md)

## December 5 H16 gate clearance

The #191 owner reply freezes H15 v0.1.0 and accepts the exact H08 rerun. Sol verified the profile revision, protected archive and summary digests, all eight case receipts, and restored the matching source in the isolated local H16 worktree. H16 has started on `codex/hydra-h16-cd1aa189`. H12 remains blocked pending the H10 disposition and independent staging designations and evidence. [Gate verification and local dispatch](../../../docs/src/reports/hydra-h16-local-dispatch.md)

## December 5 H16 local handoff

Sol accepted the local H16 stop point on protected branch `codex/hydra-h16-cd1aa189` at `a94dd81dfbbddb70d0ec151de8e133eaf856ac02`. Exact manifest `fa5632980f557fbc3d732ffeae097498810c84f4e4cc5124b7d2d82a74a05941` passed the local bearer, key, settlement and lifecycle matrix. Sol matched all 15 receipt fingerprints, confirmed the manifest in nine exact runtime logs and replayed 33 focused tests. H12 awaits the H10 disposition, H11 decision and H12 designations and window. H17 and H18 await H14 acceptance and the verified hosted signed deployment. [H16 release matrix](../../../docs/src/reports/hydra-h16-signed-bearer-local.md) · [H12 requirements](../../../docs/src/reports/hydra-h16-local-dispatch.md#h12-remains-held)

## December 5 post-#575 gate recheck

Sol verified the #575 handoff on main at `ae4ac16c20529141101d2f83daf95cf87d685dfe`. Both retained package inventories and the protected H08 handoff match. #164 still names `aRustyDev` as H10 release owner. H12 remains held for a candidate-specific H10 disposition, independent H11 first-creation or verified-drain decision, and named H12 operator and reviewer with an authorized runbook and window. Sol reconciled the local H06 status with the merged signed-pair results. No additional execution stage became eligible. [Recheck evidence and remaining decisions](../../../docs/src/reports/hydra-h16-local-dispatch.md#post-merge-recheck-after-575)

## December 7 owner and staging evidence reconciliation

At main `ceb52412873947287c7b277c17b144544fbc0b8e`, Sol verified the H10 first-release disposition, H11 read-only owner closure with risk accepted for the retained Prototype, and the H12 independent acceptance of the already-enabled pair. Protected checksum and module replays matched the selected candidate. #589 owns the deferred lineage and drain proof. H13 remains held after its bounded hosted refresh rerun exceeded the allowed HTTP 503 count. [Verified decisions and protected fingerprints](../../../docs/src/reports/hydra-staging-handoffs-20261207.md)

## December 7 H13 local reproduction after #590

At main `e38e9842a046979021e267f037d9d4dce1926145`, the retained Prototype `cd1aa189…996b3` matched its manifest and the protected local workerd run. With a controlled unavailable result after commit and six unavailable inactive-credential checks, the fixture reproduced seven token-free 503s, one token-free 400, one denied and settled mutation, and zero releases. The original local control passed. The hosted result still exceeds the one-503 allowance and lacks per-request authority or issuer correlation. **H13 remains held.** The next step is independent review of the evidence and a correlation and authorization plan for any further hosted run. H14's Prototype decision continues to depend on H13. [Local evidence and review requirements](../../../docs/src/reports/hydra-h13-local-reproduction-20261207.md)
