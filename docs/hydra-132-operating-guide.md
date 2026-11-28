# Hydra staging operations and qualification

This guide accompanies the experimental [Hydra integration](hydra-132-staging-evidence.md). It does not authorize a production release. Use a dedicated synthetic project, client and database for experiments.

## History lookup migration and deletion

Apply `experiments/hydra-phase0/bound-schema.sql` first. Run `experiments/hydra-phase0/bound-history-index.sql` separately with the migration role, outside a transaction. Its concurrent index build avoids blocking normal writes. The script verifies the target table, key order, collation, index definition and ready/valid state even when the name already exists. A failed concurrent build can leave an invalid index; inspect it and remove the intended invalid index concurrently before retrying. Do not automatically drop an unrelated same-named index. Runtime credentials do not need DDL rights.

Deploy the new Hydra engine before the new owner: the engine retains the old single-session RPC during the transition. The owner reads at most four current or historical session IDs per step, waits for every close and verification in the page, and advances the durable cursor only after all succeed. A failed or interrupted page is retried idempotently. The operator must repeat `POST /_mapi/admin/hydra/delete` with the same target until 204; a 202 means more work remains. The operator-only `GET` on the same path reports an active job's target and phase. The project remains unavailable for ordinary owner operations while the job is active.

An indexed database query is not a full deletion benchmark. Four-session pages still require repeated Worker and Durable Object calls, and a large user's existing sessions and historical references may overlap. Qualify total duration, database load and project unavailability at the expected largest user size before rollout.

## Completion-record retention

The completion table preserves delayed-request deduplication for the current recovery epoch without a time-based expiry. Completion records may contain project and target identifiers. On an idle project, an operator can call `POST /_mapi/admin/hydra/prune` with the same bearer operator token. Each call examines at most 64 rows and removes only records whose epoch is not current. Repeat until its `done` field is true. A cursor survives eviction, resets after an epoch change, and is upgraded from the earlier cursor-only schema. A deletion in progress prevents pruning. Failures roll back the page. This is explicit maintenance, not an automatic retention schedule.

Current-epoch records are retained indefinitely; determine the allowed deduplication window, identifier-retention policy, monitoring and storage budget before production. Records are control data and are not exported during relocation, so a delayed retry after a move may repeat the idempotent deletion. Changing recovery epoch permits a fresh deletion instead of trusting a restored old completion record. Do not prune current-epoch records merely to reduce storage without choosing and testing a replacement retry policy.

## Build and incident diagnosis

The compact build produces `hydra-build-manifest.json`, containing the pinned Hydra commit, tool versions, compact/optimizer choices, Wasm size and SHA-256, Go shim SHA-256, and input hashes. Keep the exact manifest, Wasm, Go shim and source revision in access-controlled build storage. The manifest is an integrity aid, not a signature or a software supply-chain attestation. Retain the separately built native migration tool and its provenance as well.

After generating `worker/generated/hydra.wasm`, `hydra-wasm-exec.js` and `hydra-build-manifest.json`, run:

```sh
node scripts/check-hydra-upload.mjs <hydra-wrangler-config>
```

The gate rejects a mismatched binary, shim or source input, performs a Wrangler dry run, and applies the upper rounding bound to the reported uncompressed size against 55 MiB. It does not prove runtime behavior or validate the deployed version. Record the actual deployment version and compare the structured runtime event's `wasmSha256` and `compact` fields with the preserved manifest. Runtime events include a bounded phase, response status, Wasm high-water sample and transport counters; they do not contain Go stacks or host error strings. Their elapsed time is inside the adapter, not the platform's complete CPU or wall time.

Garble `-tiny` removes panic and source diagnostics. For an incident, preserve the sanitized runtime phase, deployment version and artifact hash; reproduce with the same source and toolchain in an isolated standard build and synthetic database. A standard build is larger and is not a drop-in replacement where the 55 MiB target applies. Reproduction can identify a class of failure but cannot reconstruct a missing stack from the compact production invocation. Keep an escalation path for cases that cannot be reproduced.

[Workers invocation logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) expose CPU and wall time, but sampling can miss a failure and log retention is finite. [Automatic trace attributes](https://developers.cloudflare.com/workers/observability/traces/spans-and-attributes/) can include SQL query text and bindings. Review OAuth URLs, headers, database metadata, sampling, access control, export and retention before enabling or exporting platform logs or traces. The application's redacted event does not establish that platform-generated request or trace data are redacted. Never place tokens, cookies, credentials or query strings in incident artifacts.

For reproducible local sizing, `python3 scripts/benchmark-hydra-history.py` uses a disposable PostgreSQL container, and `node scripts/qualify-hydra-retention.mjs` uses disposable local workerd storage. They provide controlled comparisons, not production capacity guarantees. For staged tests, use `scripts/benchmark-hydra-history-hosted.go` only with the dedicated private staging fixture; it creates and removes randomly prefixed synthetic rows. If its private cleanup marker remains, do not rerun until those exact synthetic rows have been reconciled. Refresh statistics after cleanup. `--reclaim-fixture` is an explicit staging-only vacuum and concurrent reindex, not a production maintenance instruction.
