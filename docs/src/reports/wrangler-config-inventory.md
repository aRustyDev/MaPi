# Wrangler config inventory

**Snapshot** [MaPi main at `17e2e15`](https://github.com/aRustyDev/MaPi/tree/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490), verified against the remote on November 30, 2026. The snapshot contains **99 tracked JSONC configs**, with 12 at the root and 87 under `scripts/`. They resolve to **94 distinct entry-point paths**. Wrangler 4.165.0 read all **103 effective configurations** when counting the top-level settings and four named environments.

[PR #160](https://github.com/aRustyDev/MaPi/pull/160) subsequently consolidated the three OIDC and Argon pairs and moved 16 parity fixtures to a shared config. That change reduced the tracked config count to **81** and kept recovery in the application config.

## Consolidation decisions

| Files or group | Recommendation and basis |
| --- | --- |
| `wrangler.oidc-local.jsonc` and `wrangler.oidc-staging.jsonc` | Fold the hosted config into an explicit `env.staging` in the OIDC owner config. Both use `worker/app.js`, the same OIDC WASM alias, assets, and class migrations. Preserve the current top-level and staging Worker names, the staging compatibility date, origin, bindings, and observability. The secondary router remains its own Worker and its `MAPI_OWNER` service target stays the same. |
| `scripts/argon-spike-verifier.wrangler.jsonc` and `scripts/argon-spike-hosted-verifier.wrangler.jsonc` | Use one verifier config with local defaults and `env.staging` for the hosted verifier. Preserve its existing target name and private exposure. Put it with the Argon experiment. |
| `scripts/argon-spike-hosted-probe-test.wrangler.jsonc` and `scripts/argon-spike-hosted-probe.wrangler.jsonc` | Use one probe config with local defaults and `env.staging`. Declare the `ARGON_VERIFIER` service binding for each environment, since the target changes. Keep `argon-spike-caller` as a separate fixture for service-binding tests. |
| 16 local parity configs with a single `NextgenProject` SQLite binding | Generate test-local config from one shared definition parameterized by Worker name and entry point. These files have identical settings apart from those two fields. The group covers account, branding, events, invitations, management parity, passkeys, release deployment, release variables, schemas, SDK API, self-service, session extras, system, teams, user creation, and user deletion. Preserve each harness's build, temp persistence path, and inputs. |
| Console, relocation, recovery, and management fixtures | Share config definitions selectively. Console combined, flow, and management share one exact config shape, as do the two large relocation fixtures, the recovery batch and credential proofs, and management E2E with the shared-owner fixture. Their entry points still load different code or expose different test hooks. The static and runtime-only Console proofs have different assets or bindings. |
| PoC, application, MVP flow, and OIDC owner | Keep distinct configs for these runtime lanes. The PoC has its own entry point and `NextgenProject` migration. Application, MVP, and OIDC share `worker/app.js`, but select different WASM builds and have different migration histories or bindings. |
| Phase 1 owner, control, and caller | Keep the three roles explicit. The control binds to the owner's Durable Objects and the local caller binds to the control service. Preserve the separate synthetic hosted rehearsal generator. |
| Same-name owner fixtures | Keep `scripts/phase1-binding-owner.wrangler.jsonc` distinct from `wrangler.phase1-local.jsonc`, and `scripts/shared-owner-test.wrangler.jsonc` distinct from `wrangler.combined-owner.jsonc`. The harness deliberately supplies an owner under the name expected by its peer's external Durable Object bindings. The Phase 1 fixture wraps the generated application with test behavior, and the shared-owner fixture imports a separate test build. |

I flattened all three proposed local/hosted pairs with Wrangler 4.165.0 in a temporary copy of the snapshot. The six original targets and their proposed replacements matched on every effective field except config path and internal environment metadata. This verifies the config structure. A migration still needs caller updates for the named environments, a bundle check from the destination directory, and the relevant local multi-Worker tests. The longer-term layout can put deployable configs with their Workers, experiment configs with their experiments, and test definitions with the harnesses that own them. [Wrangler environments](https://developers.cloudflare.com/workers/wrangler/environments/) · [Durable Object bindings per environment](https://developers.cloudflare.com/durable-objects/reference/environments/)

## Recovery

**Keep recovery as an explicit isolated environment in the application config.** `wrangler.app.jsonc` already resolves `env.recovery` to `mapi-nextgen-app-recovery` and `env.staging` to `mapi-nextgen-app-staging`. Both use `worker/app.js`, with self-owned `NextgenApplication` and `ProjectRegistry` bindings and migration history `v1`, `v2`. The recovery environment has its own Worker name, origin, and rehearsal epoch. Its storage isolation follows from the separate Worker and its own bindings. A separate file adds no storage isolation. [Application config](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/wrangler.app.jsonc) · [Cloudflare environment isolation](https://developers.cloudflare.com/durable-objects/reference/environments/)

**Keep the disposable hosted rehearsal generated.** The recorded Phase 0 PITR rehearsal used `scripts/phase0-config.mjs` to create a uniquely named Worker and fresh namespaces, then temporarily instrumented a pinned source revision. The timed runner targeted the generated `wrangler.phase0-app.json`. This evidence belongs to the generated Phase 0 setup. The checked-in `env.recovery` has no dedicated caller in the tracked scripts or commands. [Phase 0 baseline](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/docs/phase-0-baseline.md) · [Hosted rehearsal](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/docs/phase-0-hosted-recovery.md)

**Recover the affected application objects in place once coordinated recovery is ready.** SQLite point-in-time restore applies to the affected Durable Object's storage. The isolated rehearsal environment cannot restore the staging objects through its own bindings. On this main snapshot, `NextgenApplication.restore()` and `recover()` throw `Coordinated recovery is required`; the admin endpoints catch that failure and return 503 even with maintenance enabled. The README sequence describes the older workflow. A new config would not enable those operations. A future recovery authority would justify separate deployment configuration if its design requires independent credentials, bindings, or a separate failure domain. [Application implementation](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/worker/app.js#L1129-L1137) · [SQLite PITR API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) · [Worker rollback scope](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

## Root configs

Consumers include commands that select the config directly and documented HTTP clients that target the resulting Worker. Hosted status in this report comes from repository evidence. This inventory did not query the Cloudflare account or launch Workers.

| Config | Worker and entry point | Consumers or evidence |
| --- | --- | --- |
| `wrangler.jsonc` | `mapi-nextgen-poc` and `mapi-nextgen-poc-staging` · `worker/index.js` | Default discovery for `npm run dev`, `npm run deploy:staging`, and the local branch of `scripts/test-worker.mjs`. The same test can target the deployed PoC via `MAPI_WORKER_URL`. |
| `wrangler.app.jsonc` | `mapi-nextgen-app`, `mapi-nextgen-app-staging`, and `mapi-nextgen-app-recovery` · `worker/app.js` | `npm run dev:app`, `npm run deploy:app-staging`, `scripts/cold-app.mjs`, and the README rollback command. App, browser, and benchmark clients use the application URL. Recovery is configured as a separate named environment. |
| `wrangler.mvp.jsonc` | `mapi-nextgen-mvp` and `mapi-nextgen-mvp-staging` · `worker/app.js` with flow WASM | README official-login dry run and Phase 1 bundle-size comparison. |
| `wrangler.oidc-local.jsonc` | `mapi-nextgen-oidc-local` · `worker/app.js` with OIDC WASM | `test-flow-release-app.mjs`, `test-oauth-browser.mjs`, `test-oidc-project-isolation.mjs`, and `test-oidf-local.mjs` under `scripts/`. |
| `wrangler.oidc-staging.jsonc` | `mapi-nextgen-oidc-isolated-staging` · `worker/app.js` with OIDC WASM | Hosted owner named in `docs/hosted-staging.md`, which points to `test:hosted-oidc` via `MAPI_URL`. The secondary config binds to this Worker. |
| `wrangler.oidc-secondary-staging.jsonc` | `mapi-nextgen-oidc-isolated-secondary` · `worker/secondary-router.js` | Second hosted origin documented in `docs/hosted-staging.md`; proxies to the isolated staging owner through `MAPI_OWNER`. |
| `wrangler.management.jsonc` | `mapi-nextgen-management-local` · `worker/management-app.js` | Standalone management adapter proof and Phase 1 bundle-size control. See `docs/management-read-proof.md` and `docs/phase1-runtime.md`. |
| `wrangler.combined-owner.jsonc` | `mapi-nextgen-combined-owner-local` · `worker/combined-owner.js` | Combined-owner proof and bundle-size control. Shared management targets this Worker name; its automated harness supplies `scripts/shared-owner-test.wrangler.jsonc` under that name. |
| `wrangler.shared-management.jsonc` | `mapi-nextgen-shared-management-local` · `worker/shared-management.js` | `scripts/test-shared-management.mjs` and the management read proof. Binds to the combined owner's objects. |
| `wrangler.phase1-local.jsonc` | `mapi-phase1-owner-local` · `worker/phase1-owner.js` | Phase 1 owner dry run and runtime diagnostics. Phase 1 binding tests supply `scripts/phase1-binding-owner.wrangler.jsonc` under this name. |
| `wrangler.phase1-control-local.jsonc` | `mapi-phase1-control-local` · `worker/phase1-control.js` | `scripts/test-phase1-bindings.mjs` and the documented local benchmark topology. Binds to the Phase 1 owner's objects. |
| `wrangler.phase1-caller-local.jsonc` | `mapi-phase1-caller-local` · `worker/phase1-caller.js` | `scripts/test-phase1-bindings.mjs` and the local control endpoint used by `scripts/benchmark-phase1.mjs`. Binds to the control Worker. |

## Generated configs and experiments

| Workflow | Config source and consumers |
| --- | --- |
| Phase 0 hosted recovery | `scripts/phase0-config.mjs` writes `wrangler.phase0-app.json` and optionally `wrangler.phase0-poc.json`. The hosted runbook, timed recovery script, app test, and PoC test consume those deployments. |
| Phase 1 synthetic hosted relocation and restart rehearsals | `scripts/relocation-rehearsal-config.mjs` generates `owner.json`, `router.json`, `control.json`, and `caller.json` with per-run identities. The enable-config script derives `owner-enabled.json` and `control-enabled.json`. The runbook uses these for the synthetic topology, and `test-relocation-rehearsal.mjs` and `test-hosted-restarts-local.mjs` exercise the generated topology locally. |
| Local audit relocation | `scripts/build-audit-relocation-test.mjs` reads `scripts/real-relocation-test.wrangler.jsonc` and generates `worker/generated/audit-relocation-test.wrangler.jsonc` for `scripts/test-audit-relocation.mjs`. This is distinct from the tracked large-audit fixture. |
| Temporary test configs | Archive object store, synthetic archive key Workerd, static asset routing, export replay integrity, and Phase 1 replay integration write test-specific configs inside temporary directories. |
| Argon, DPoP, egress, socket peer, TLS pinning, cursor, and SQL limit probes | These consume tracked configs under `scripts/`. The rows below name the entry points and harnesses. The hosted Argon probe and verifier use separate identities linked by a service binding. |
| Audit snapshot and Hydra Phase 0 | Tests under `experiments/audit-snapshot/` and probes under `experiments/hydra-phase0/` use native runners or specify Workerd options in JavaScript through Miniflare. They have no tracked Wrangler config. |

## Script configs

Paths in the config, entry-point, and test columns below are relative to `scripts/`. Line numbers for direct references are from the audited snapshot. The inventory followed named config arguments, default discovery, temporary copies, generators, and service or external Durable Object bindings. Historical checksum manifests were treated as provenance, while the code or runbooks that select the config establish usage.

| Config | Worker name | Entry point | Test, experiment, or runbook |
| --- | --- | --- | --- |
| `account-test.wrangler.jsonc` | `mapi-account-test` | `account-test-worker.mjs` | `test-account-parity.mjs:18`, `test-sdk-session-parity.mjs:28` |
| `app-owner-fence-test.wrangler.jsonc` | `mapi-app-owner-fence-test` | `app-owner-fence-test-worker.mjs` | `test-app-owner-fence.mjs:16` |
| `argon-spike-caller.wrangler.jsonc` | `mapi-argon-spike-caller` | `argon-spike-caller.mjs` | `test-argon-spike.mjs:21` |
| `argon-spike-hosted-probe-test.wrangler.jsonc` | `mapi-argon-spike-hosted-probe-test` | `argon-spike-hosted-probe.mjs` | `test-argon-spike.mjs:35` |
| `argon-spike-hosted-probe.wrangler.jsonc` | `mapi-argon-probe-isolated-staging` | `argon-spike-hosted-probe.mjs` | Hosted Argon probe in [Argon verifier spike](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/docs/argon-verifier-spike.md), calls the hosted verifier |
| `argon-spike-hosted-verifier.wrangler.jsonc` | `mapi-argon-verifier-isolated-staging` | `argon-spike-verifier.mjs` | Private hosted verifier in [Argon verifier spike](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/docs/argon-verifier-spike.md) |
| `argon-spike-verifier.wrangler.jsonc` | `mapi-argon-spike-verifier` | `argon-spike-verifier.mjs` | `test-argon-spike.mjs:20`, `test-split-latency.mjs:30`, `test-upstream-split.mjs:22` |
| `branding-test.wrangler.jsonc` | `mapi-branding-test` | `branding-test-worker.mjs` | `test-branding-parity.mjs:22` |
| `client-assertion-test.wrangler.jsonc` | `mapi-client-assertion-test` | `client-assertion-test-worker.mjs` | `test-client-assertions.mjs:17` |
| `console-combined-proof.wrangler.jsonc` | `mapi-console-combined-proof-local` | `console-combined-proof-worker.mjs` | `test-console-combined-proof.mjs:17` |
| `console-flow-proof.wrangler.jsonc` | `mapi-console-flow-proof-local` | `console-flow-proof-worker.mjs` | `test-console-flow-proof.mjs:18,93` |
| `console-management-proof.wrangler.jsonc` | `mapi-console-management-proof-local` | `console-management-proof-worker.mjs` | `test-console-management-proof.mjs:17` |
| `console-runtime-proof.wrangler.jsonc` | `mapi-console-runtime-proof-local` | `console-runtime-proof-worker.mjs` | `test-console-runtime-proof.mjs:21,43` |
| `console-static-proof.wrangler.jsonc` | `mapi-console-static-proof-local` | `console-static-proof-worker.mjs` | `test-console-static-proof.mjs:14` |
| `cursor-prototype/wrangler.jsonc` | `mapi-phase1-cursor-prototype` | `cursor-prototype/worker.mjs` | `test-cursor-prototype.mjs:14,19` copies the config and starts the cursor semantics prototype |
| `dpop-spike.wrangler.jsonc` | `mapi-dpop-spike` | `dpop-spike-worker.mjs` | `test-dpop-spike.mjs:24` |
| `egress-spike.wrangler.jsonc` | `mapi-egress-spike-local` | `egress-spike-harness.mjs` | `test-egress-spike.mjs:31` |
| `enumeration-test.wrangler.jsonc` | `mapi-enumeration-test` | `enumeration-test-worker.mjs` | `test-enumeration-browser.mjs:23` |
| `events-combined-size.wrangler.jsonc` | `mapi-events-combined-size-test` | `events-combined-size-worker.mjs` | Upload-size dry run in [Events read proof](https://github.com/aRustyDev/MaPi/blob/17e2e15ae85c57fcc5ea7e416d939bbb6bcb1490/docs/events-read-proof.md) |
| `events-test.wrangler.jsonc` | `mapi-events-test` | `events-test-worker.mjs` | `test-events-parity.mjs:39` |
| `fapi-app-test.wrangler.jsonc` | `mapi-fapi-private-app-test` | `fapi-app-test-worker.mjs` | `test-fapi-app.mjs:20` |
| `fapi-browser-test.wrangler.jsonc` | `mapi-fapi-browser-test` | `fapi-browser-test-worker.mjs` | `test-fapi-browser.mjs:23`, `test-fapi-oidf-local.mjs:23` |
| `fapi-jkt-only-test.wrangler.jsonc` | `mapi-fapi-jkt-test` | `fapi-jkt-only-test-worker.mjs` | `test-fapi-jkt-only.mjs:20` |
| `flow-release-test.wrangler.jsonc` | `mapi-flow-release-test` | `flow-release-test-worker.mjs` | `test-flow-release.mjs:19` |
| `hot-path-guard-test.wrangler.jsonc` | `mapi-hot-path-guard-test` | `hot-path-guard-test-worker.mjs` | `test-hot-path-guard.mjs:16` |
| `idp-bridge.wrangler.jsonc` | `mapi-idp-bridge-private-local` | `idp-bridge-worker.mjs` | `test-idp-bridge-worker.mjs:22` |
| `idp-callback.wrangler.jsonc` | `mapi-idp-callback-private-local` | `idp-callback-worker.mjs` | `test-idp-callback.mjs:35` |
| `invitations-test.wrangler.jsonc` | `mapi-invitations-test` | `invitations-test-worker.mjs` | `test-invitations-parity.mjs:16` |
| `key-rotation-test.wrangler.jsonc` | `mapi-key-rotation-test` | `key-rotation-test-worker.mjs` | `test-key-rotation.mjs:16` |
| `large-audit-relocation-test.wrangler.jsonc` | `mapi-large-audit-relocation-local-test` | `large-audit-relocation-test-worker.mjs` | `test-large-audit-relocation.mjs:27` |
| `large-real-relocation-test.wrangler.jsonc` | `mapi-large-real-relocation-test` | `large-real-relocation-test-worker.mjs` | `test-large-real-relocation.mjs:24` |
| `legacy-status-test.wrangler.jsonc` | `mapi-legacy-status-local-test` | `legacy-status-test-worker.mjs` | `test-legacy-status.mjs:43` |
| `management-e2e.wrangler.jsonc` | `mapi-management-e2e` | `management-e2e-worker.mjs` | `test-management-e2e.mjs:24,81,88` |
| `management-test.wrangler.jsonc` | `mapi-management-test` | `management-test-worker.mjs` | `test-management-parity.mjs:18` |
| `mutation-generation-test.wrangler.jsonc` | `mapi-mutation-generation-test` | `mutation-generation-test-worker.mjs` | `test-mutation-generation.mjs:20` |
| `native-import-test.wrangler.jsonc` | `mapi-native-import-test` | `native-import-test-worker.mjs` | `test-native-import.mjs:113` |
| `oauth-browser-test.wrangler.jsonc` | `mapi-oauth-browser-test` | `oauth-browser-test-worker.mjs` | `test-oauth-browser.mjs:41` |
| `oauth-composition-test.wrangler.jsonc` | `mapi-oauth-composition-test` | `oauth-composition-test-worker.mjs` | `test-oauth-composition.mjs:18` |
| `owner-fence-test.wrangler.jsonc` | `mapi-owner-fence-test` | `owner-fence-test-worker.mjs` | `test-owner-fence.mjs:23` |
| `owner-route-test.wrangler.jsonc` | `mapi-owner-route-test` | `owner-route-test-worker.mjs` | `test-owner-route.mjs:23` |
| `passkey-test.wrangler.jsonc` | `mapi-passkey-test` | `passkey-test-worker.mjs` | `test-passkey-parity.mjs:16` |
| `password-split-test.wrangler.jsonc` | `mapi-password-split-private-test` | `password-split-test-worker.mjs` | `test-password-split.mjs:30` |
| `pending-owner-test.wrangler.jsonc` | `mapi-pending-owner-test` | `pending-owner-test-worker.mjs` | `test-pending-owner.mjs:17` |
| `phase1-binding-owner.wrangler.jsonc` | `mapi-phase1-owner-local` | `phase1-binding-owner-worker.mjs` | `test-phase1-bindings.mjs:47` |
| `phase1-control-test.wrangler.jsonc` | `mapi-phase1-control-test` | `phase1-control-test-worker.mjs` | `test-phase1-control-e2e.mjs:25` |
| `phase1-owner-fence-test.wrangler.jsonc` | `mapi-phase1-owner-fence-test` | `phase1-owner-fence-test-worker.mjs` | `test-phase1-owner-fence.mjs:16` |
| `phase1-row-fragment-probe.wrangler.jsonc` | `mapi-local-resumable-boundary` | `phase1-row-fragment-probe-worker.mjs` | `test-phase1-row-fragment-probe.mjs:4` |
| `phase1-sql-limit-probe.wrangler.jsonc` | `mapi-phase1-sql-limit-probe` | `phase1-sql-limit-probe-worker.mjs` | `test-sql-limits.mjs:14`, `test-sql-returning-exact.mjs:15` |
| `preflight-revision-test.wrangler.jsonc` | `mapi-preflight-revision-local` | `preflight-revision-test-worker.mjs` | `test-preflight-revision.mjs:17` |
| `profiles-browser-test.wrangler.jsonc` | `mapi-profiles-browser-test` | `profiles-browser-test-worker.mjs` | `test-profiles-browser.mjs:23`, `test-profiles-oidf-local.mjs:23` |
| `real-recovery-proof.wrangler.jsonc` | `mapi-real-recovery-proof` | `real-recovery-proof-worker.mjs` | `test-real-recovery-proof.mjs:21` |
| `real-relocation-test.wrangler.jsonc` | `mapi-real-relocation-test` | `real-relocation-test-worker.mjs` | `build-audit-relocation-test.mjs:74`, `test-real-relocation.mjs:16` |
| `recovery-batch-proof.wrangler.jsonc` | `mapi-recovery-batch-proof` | `recovery-batch-proof-worker.mjs` | `test-recovery-batch-proof.mjs:18` |
| `recovery-credential-proof.wrangler.jsonc` | `mapi-recovery-credential-proof` | `recovery-credential-proof-worker.mjs` | `test-recovery-credential-proof.mjs:18` |
| `recovery-epoch-guard-test.wrangler.jsonc` | `mapi-recovery-epoch-guard-test` | `recovery-epoch-guard-test-worker.mjs` | `test-recovery-epoch-guard.mjs:16` |
| `recovery-era-test.wrangler.jsonc` | `mapi-recovery-era-test` | `recovery-era-test-worker.mjs` | `test-recovery-era.mjs:23` |
| `registry-generation-test.wrangler.jsonc` | `mapi-registry-generation-test` | `registry-generation-test-worker.mjs` | `test-registry-generation.mjs:23` |
| `registry-move-test.wrangler.jsonc` | `mapi-registry-move-test` | `registry-move-test-worker.mjs` | `test-registry-move.mjs:23` |
| `release-deployment-test.wrangler.jsonc` | `mapi-release-deployment-test` | `release-deployment-test-worker.mjs` | `test-release-deployment-parity.mjs:21` |
| `release-variables-test.wrangler.jsonc` | `mapi-release-variables-test` | `release-variables-test-worker.mjs` | `test-release-variables-parity.mjs:21` |
| `relocation-chunks-test.wrangler.jsonc` | `mapi-relocation-chunks-test` | `relocation-chunks-test-worker.mjs` | `test-relocation-chunks.mjs:33` |
| `relocation-control-bench.wrangler.jsonc` | `mapi-relocation-control-local` | `relocation-control-bench-worker.mjs` | `test-relocation-control-bench.mjs:18` |
| `relocation-coordinator-test.wrangler.jsonc` | `mapi-relocation-coordinator-test` | `relocation-coordinator-test-worker.mjs` | `test-relocation-coordinator.mjs:23` |
| `relocation-go-fixture.wrangler.jsonc` | `mapi-relocation-go-fixture` | `relocation-go-fixture-worker.mjs` | `test-relocation-go-fixture.mjs:25` |
| `relocation-manifest-test.wrangler.jsonc` | `mapi-relocation-manifest-test` | `relocation-manifest-test-worker.mjs` | `test-relocation-manifest.mjs:16` |
| `relocation-nextgen-test.wrangler.jsonc` | `mapi-relocation-nextgen-test` | `relocation-nextgen-test-worker.mjs` | `test-relocation-nextgen.mjs:28` |
| `relocation-prefreeze-test.wrangler.jsonc` | `mapi-relocation-prefreeze-test` | `relocation-prefreeze-test-worker.mjs` | `test-relocation-prefreeze.mjs:16` |
| `relocation-test.wrangler.jsonc` | `mapi-relocation-test` | `relocation-test-worker.mjs` | `test-relocation.mjs:23` |
| `schema-migration-test.wrangler.jsonc` | `mapi-schema-migration-test` | `schema-migration-test-worker.mjs` | `test-schema-migration.mjs:15` |
| `schemas-test.wrangler.jsonc` | `mapi-schemas-test` | `schemas-test-worker.mjs` | `test-schemas-parity.mjs:23` |
| `sdk-api-test.wrangler.jsonc` | `mapi-sdk-api-test` | `sdk-api-test-worker.mjs` | `test-sdk-api-parity.mjs:59` |
| `self-test.wrangler.jsonc` | `mapi-self-test` | `self-test-worker.mjs` | `test-self-parity.mjs:24` |
| `session-extra-test.wrangler.jsonc` | `mapi-session-extra-test` | `session-extra-test-worker.mjs` | `test-session-config.mjs:29`, `test-session-extra-parity.mjs:27`, `test-session-overflow-probe.mjs:17` |
| `shared-owner-test.wrangler.jsonc` | `mapi-nextgen-combined-owner-local` | `shared-owner-test-worker.mjs` | `test-shared-management.mjs:35,67,74,86` |
| `socket-peer-probe.wrangler.jsonc` | `mapi-socket-peer-probe` | `socket-peer-probe-worker.mjs` | `test-socket-peer-probe.mjs:23` |
| `split-latency-test.wrangler.jsonc` | `mapi-split-latency-test` | `split-latency-test-worker.mjs` | `test-split-latency.mjs:31` |
| `sqlite-bridge-test.wrangler.jsonc` | `mapi-sqlite-bridge-test` | `sqlite-bridge-test-worker.mjs` | `test-sqlite-bridge.mjs:71`, `test-sqlite-migration-snapshot.mjs:56` |
| `synthetic-archive-combined-test.wrangler.jsonc` | `mapi-local-synthetic-archive-combined-test` | `synthetic-archive-combined-test-worker.mjs` | `test-synthetic-archive-combined.mjs:23` |
| `synthetic-archive-staged-test.wrangler.jsonc` | `mapi-local-synthetic-staged-test` | `synthetic-archive-staged-test-worker.mjs` | `test-synthetic-archive-staged.mjs:23` |
| `system-test.wrangler.jsonc` | `mapi-system-test` | `system-test-worker.mjs` | `test-system-parity.mjs:17` |
| `team-ownership-proof.wrangler.jsonc` | `mapi-team-ownership-proof` | `team-ownership-proof-worker.mjs` | `test-team-ownership-proof.mjs:11` |
| `teams-test.wrangler.jsonc` | `mapi-teams-test` | `teams-test-worker.mjs` | `test-teams-parity.mjs:16` |
| `tls-pin-probe.wrangler.jsonc` | `mapi-tls-pin-private-local` | `tls-pin-probe-worker.mjs` | `test-tls-pin-probe.mjs:21` |
| `upstream-split-test.wrangler.jsonc` | `mapi-upstream-split-test` | `upstream-split-test-worker.mjs` | `test-upstream-split.mjs:23` |
| `upstream-sqlite-wasi-test.wrangler.jsonc` | `mapi-upstream-sqlite-statement-test` | `upstream-sqlite-wasi-test-worker.mjs` | `test-upstream-sqlite-wasi.mjs:135` |
| `usercreate-test.wrangler.jsonc` | `mapi-usercreate-test` | `usercreate-test-worker.mjs` | `test-usercreate-parity.mjs:23` |
| `userdelete-test.wrangler.jsonc` | `mapi-userdelete-test` | `userdelete-test-worker.mjs` | `test-userdelete-parity.mjs:17` |
