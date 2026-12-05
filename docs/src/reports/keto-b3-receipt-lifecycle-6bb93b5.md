# Keto B3 receipt lifecycle fixture

## Checkpoint and scope

Worktree `/private/tmp/mapi-keto-release-098eece.rAxvnV/b3-receipt-lifecycle`, branch `codex/keto-b3-receipt-lifecycle-6bb93b5`, clean starting commit `6bb93b547bcef1bc8e2d2ef72c63a3b896a49b21`. This is a local fixture implementation and qualification checkpoint for the unresolved B3 lifecycle, authoritative receipt counts and rollback evidence under #206 and #148. [Hosted B3 observations](keto-b3-497b933.md) · [Integrated gate](keto-integrated-admin-497b933.md)

The isolated fixture uses the ordinary split Admin ingress and one fresh synthetic Alpha project in local workerd. The owner, evaluator and receipt control configurations are derived from `wrangler.receipt-owner.jsonc`, `scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc` and `wrangler.receipt-control.jsonc`. The harness binds to loopback, uses top-level settings and a disposable SQLite directory, and seeds its actor locally. It prepares the exact scope over the same state before exercising the isolate restart. The prior setup process switch is separate from the receipt case's explicitly acknowledged isolate reset.

Pending at first run are the opt-in owner mixin and private control, fixture caller, configurations, and this report. No existing product route or transaction code is edited. Evidence will record numeric results, response equivalence, and a restart verdict without identities, request keys, credentials, or payloads.

## Fixture boundary and commands

The fixture code under test is `ba29f8d19475580ff0d1dc85cea0cfe38e970b8d`. Its own control Worker has no configured route, workers.dev address or preview URL. The operator and owner RPC tokens are distinct. The control resolves the one configured synthetic Alpha origin through the ordinary registry, then the owner checks its active fence and the configured project, actor and target. The request may select only a fixed command and scenario. The observer counts the preset key's terminal receipt rows by action and status, including committing generation. It reads target and project-wide effect and audit aggregates, which can establish no effects for an unresolved identifier before the target is known.

The caller reads the original response to retain a comparison digest and the grant ID needed for the delete, then discards the body. It verifies the commit through the observer. An authenticated restart command persists a private challenge, incarnation, owner generation, and dataset and recovery epochs, syncs storage and requests `DurableObjectState.abort()`. The control's 503 is an interrupted acknowledgement. An independent request using the challenge must see a different incarnation with the same owner generation and epochs. The fixture reads the durable counts again before issuing the first replay. [Durable Object state and abort](https://developers.cloudflare.com/durable-objects/api/state/#abort)

The rollback opt-in arms a 60-second synthetic fault on receipt insertion, after the grant and its audit have been attempted in the transaction. The trigger matches the configured origin, project, epoch, generation, actor, action, fixture key and canonical target payload. The delete fault requires a known active grant of that exact target. Disarm removes the trigger. The observer returns numeric counts and the restart proof returns a boolean and owner generation.

```sh
npm ci
npm run build
npm run baseline
node src/experiments/keto-sqlite-do/build-oracle.mjs
node src/experiments/keto-sqlite-do/build-reactor.mjs
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 npm run build:phase1-owner
node scripts/test-admin-receipt-lifecycle.mjs
node scripts/test-admin-grant-receipts.mjs --split
node node_modules/wrangler/bin/wrangler.js deploy --dry-run --config src/workers/keto-admin/wrangler.receipt-owner.jsonc
node node_modules/wrangler/bin/wrangler.js deploy --dry-run --config src/workers/keto-admin/wrangler.receipt-control.jsonc
just docs check
```

The local run used Node 26.14.0, Go 1.26.9 and Wrangler 4.165.0. A local offline npm cache miss was resolved by copying the installed dependencies from the earlier B2 worktree with an identical lockfile and verifying the locked Wrangler and missing package version. The pinned Nextgen Git pack came from B1. The Keto reactor was copied from B2 and matched the prior pinned digest. The owner build used the pinned checkout and offline Go caches.

## Local results

Exact fixture commit `ba29f8d19475580ff0d1dc85cea0cfe38e970b8d` passed. The redacted journal is `.mapi/b3-receipt-lifecycle-exact.jsonl`. Counts below are target active assignments, target revoked assignments, target create audits, target revoke audits, and terminal receipt rows for that case key.

| Case | HTTP observations | Before | After original or injected fault | After replay or disarmed retry |
| --- | --- | ---: | ---: | ---: |
| keyed ID create | 201 / 201, equivalent after reset | 0/0/0/0/0 | 1/0/1/0/1 | 1/0/1/0/1 |
| changed create target | 409 | 1/0/1/0/1 | 1/0/1/0/1 | — |
| known-grant delete with create key | 204 / 204, equivalent after reset | 1/0/1/0/1 | 0/1/1/1/2 | 0/1/1/1/2 |
| create receipt persistence rollback | 500 / 201 after disarm | 0/1/1/1/0 | 0/1/1/1/0 | 1/1/2/1/1 |
| delete receipt persistence rollback | 500 / 204 after disarm | 1/1/2/1/1 | 1/1/2/1/1 | 0/2/2/2/2 |
| resolved identifier | 202 / 202, equivalent after reset | 0/2/2/2/0 | 1/2/3/2/1 | 1/2/3/2/1 |
| duplicate identifier | 202 / 202, equivalent after reset | 1/2/3/2/0 | 1/2/3/2/1 | 1/2/3/2/1 |
| unresolved identifier | 202 / 202, equivalent after reset | 1/2/3/2/0 | 1/2/3/2/1 | 1/2/3/2/1 |

All five isolate replacements were acknowledged independently at owner generation 1. The first replay of each key preserved the observed committed state. The primary same key kept one create 201 and one empty delete 204 receipt after both operations. All identifier originals and replays were empty 202. The unresolved case left both project-wide effect and audit counts unchanged. Both injected receipt failures returned 500 with all counts preserved. The same requests committed after disarm.

Admission checks rejected the disabled fixture, an incorrect operator token, a caller-chosen scope and an unknown scenario. Direct owner RPC refused a wrong owner token and a mismatched declared target. The fault arm refused a grant belonging to the bootstrap actor.

Both explicit Wrangler dry runs passed. The owner package was 55,942.48 KiB uncompressed and 11,214.71 KiB gzip. The control package was 4.78 KiB uncompressed and 1.88 KiB gzip. The owner manifest used Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c` and owner WASM SHA-256 `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`. The pinned Keto reactor SHA-256 was `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf`. The manifest's dirty bit reflects this documentation checkpoint.

The existing split receipt fixture also passed its 24 create and 19 delete cases and retained separate action outcomes. Redacted output is in `.mapi/b3-prior-split-receipts.log`. The documentation link check passed across 116 pages.

## Review follow-up

The revised fixture requires an owner witness for both rollback cases. A fresh marker is generated when each fault is armed. The owner observes that marker in exactly one SQLite receipt-insert error before accepting the unchanged grant, audit and receipt counts. Disarm removes the SQLite trigger and the in-memory witness.

An exact grant readback now checks the grant ID, scoped target and authenticated human actor against the success audit. The resolved and duplicate identifier cases read the target's sole active grant because the wire responses are empty. Project-wide effect and audit deltas remain required for the unresolved identifier.

## Private staging handoff

1. Obtain the separate review and passing checks on the assembled head, then reserve the exclusive staging slot. Record the ordinary owner, evaluator, control and any temporary evaluator version and bindings before the slot. Approve a fresh synthetic Alpha origin in the existing private staging namespace, a fresh authorized actor and a fresh ungranted target, and a second synthetic user for the changed-request control. Use the ordinary private bootstrap and keep session data in memory.
2. Prepare the scoped owner and receipt control with matching `MAPI_B3_ORIGIN`, `MAPI_B3_PROJECT`, `MAPI_B3_ACTOR` and `MAPI_B3_TARGET`. Enable `MAPI_B3_RECEIPT_LIFECYCLE=1` on both and set `MAPI_B3_ROLLBACK_ENABLED=1` only on the owner for the approved fault cases. Set a fresh 32-byte lowercase hex `MAPI_B3_OWNER_TOKEN` on both services and a distinct 32-byte lowercase hex `MAPI_B3_OPERATOR_TOKEN` on the control. Use the private secret workflow. Keep the ordinary owner secret and namespace intact. The receipt owner config retains the private owner Worker name, `NextgenApplication` and `ProjectRegistry` class names and bindings, v1/v2 migration tags and schema target 2. The receipt control's class bindings point to that same Worker. An assembled C3 owner can compose `withReceiptLifecycle(Base)` with its private owner mixin and use the separate B3 control binding and tokens.
3. After the controlled version switch, confirm the split version and evaluator and use a new loopback relay. The receipt smoke config routes ordinary Admin and audit calls through the existing service bindings and forwards only the separate local `POST /receipt-lifecycle` into the dedicated receipt control. Require a signed list continuation as split-path admission before starting the receipt cases. Record serving path and version attribution. A release switch is separate from the later owner isolate abort.
4. Call `verifyReceiptLifecycle` from `receipt-cases.mjs` with the run nonce from the scoped origin, target and alternate IDs, target identifier, the existing authenticated product mutation transport, and a separate control transport authenticated with the operator token. The mutation transport sends the provided fixture key on ordinary create or delete, with the verified actor session and CSRF. The observer selects among `primary`, `resolved`, `duplicate`, `unresolved` and `rollback`. Checkpoint only the redacted callback rows. Run the primary create and delete before fault arming so the receipt migration exists. Interpret a restart RPC exception only through the matching independent restart proof and durable counts.
5. On success or interruption, send scoped `disarm` and `clear-restart` before withdrawing the controls. Verify cleanup responses even after the 60-second fault expiry, since the inactive trigger still occupies the SQLite schema until disarmed. If the control or owner is unavailable, retain the slot and record the unresolved cleanup. Return the ordinary owner, evaluator and control versions and binding allocation, withdraw the temporary control and tokens, refresh the ordinary loopback caller and run the ordinary smoke. Record the final version allocation and stop the caller.

Hosted execution and per-request attribution remain pending. This fixture injects receipt-stage failures for both actions and verifies rollback of the preceding grant and audit writes. Independent audit-insert fault injection remains available in the separate local B1/B2 fixture. Keep that hosted row open if the release requires a separate audit-stage fault. [Existing local B2 evidence](keto-b2-a6ab071.md)
