# Hydra staging operations and qualification

This guide accompanies the experimental [Hydra integration](hydra-132-staging-evidence.md). It does not authorize a production release. Use a dedicated synthetic project, client and database for experiments.

## History lookup migration and deletion

Apply `experiments/hydra-phase0/bound-schema.sql` first. Run `experiments/hydra-phase0/bound-history-index.sql` separately with the migration role, outside a transaction. Its concurrent index build avoids blocking normal writes. The script verifies the target table, key order, collation, index definition and ready/valid state even when the name already exists. A failed concurrent build can leave an invalid index; inspect it and remove the intended invalid index concurrently before retrying. Do not automatically drop an unrelated same-named index. Runtime credentials do not need DDL rights.

Deploy the new Hydra engine before the new owner: the engine retains the old single-session RPC during the transition. The owner reads at most four current or historical session IDs per step, waits for every close and verification in the page, and advances the durable cursor only after all succeed. A failed or interrupted page is retried idempotently. The operator must repeat `POST /_mapi/admin/hydra/delete` with the same target until 204; a 202 means more work remains. The operator-only `GET` on the same path reports an active job's target and phase. The project remains unavailable for ordinary owner operations while the job is active.

An indexed database query is not a full deletion benchmark. Four-session pages still require repeated Worker and Durable Object calls, and a large user's existing sessions and historical references may overlap. Qualify total duration, database load and project unavailability at the expected largest user size before rollout.

## Completion-record retention

Completion markers contain project and target identifiers and provide retry deduplication within a recovery epoch. The staging policy retains a current-epoch marker for **at least 90 days from completion**. Records created by older builds have no completion time: the first sweep assigns the observation time, then preserves them for another 90 days. Older-epoch markers are immediately eligible. Eligibility is not a deletion deadline; there is no automatic sweep or strict maximum retention period.

On an idle project, an operator calls `POST /_mapi/admin/hydra/prune` with the operator bearer token and repeats until `done` is true. Each call examines at most 64 rows and reports `scanned`, `deleted`, `initialized`, and `done`. The cursor survives eviction and resets after an epoch change; a deletion in progress prevents pruning, and a malformed row rolls back its page. Schedule and monitor this maintenance according to the deployment's storage and privacy obligations; this proposal does not establish an approved organizational retention period. Monitor record counts, storage and unsuccessful sweeps.

After a marker expires and is pruned, a delayed retry starts the idempotent deletion again and makes the project unavailable during the job. This assumes opaque user and session IDs are never reused for new identities. Completion records are control data and are not exported during relocation, so a delayed retry after a move may repeat deletion before 90 days; a changed recovery epoch also permits a fresh deletion. Configure incident and client retry procedures with these boundaries in mind.

## Build and incident diagnosis

The compact build produces `hydra-build-manifest.json`, containing the pinned Hydra commit, tool versions, compact/optimizer choices, Wasm size and SHA-256, Go shim SHA-256, and input hashes. Keep the exact manifest, Wasm, Go shim and source revision in access-controlled build storage. The manifest is an integrity aid, not a signature or a software supply-chain attestation. Retain the separately built native migration tool and its provenance as well.

After generating `worker/generated/hydra.wasm`, `hydra-wasm-exec.js` and `hydra-build-manifest.json`, run:

```sh
node scripts/check-hydra-upload.mjs <hydra-wrangler-config>
```

The gate rejects a mismatched binary, shim or source input, performs a Wrangler dry run, and applies the upper rounding bound to the reported uncompressed size against 55 MiB. It does not prove runtime behavior or validate the deployed version. Record the actual deployment version and compare the structured runtime event's `wasmSha256` and `compact` fields with the preserved manifest. Runtime events include a bounded phase, response status, fixed transport-failure category, Wasm high-water sample and transport counters; they do not contain Go stacks or host error strings. Their elapsed time is inside the adapter, not the platform's complete CPU or wall time.

Garble `-tiny` removes panic and source diagnostics. For an incident, preserve the sanitized runtime phase, deployment version and artifact hash; reproduce with the same source and toolchain in an isolated standard build and synthetic database. A standard build is larger and is not a drop-in replacement where the 55 MiB target applies. Reproduction can identify a class of failure but cannot reconstruct a missing stack from the compact production invocation. Keep an escalation path for cases that cannot be reproduced.

The example Worker configurations enable application logs with query-string redaction, disable invocation logs, and disable automatic traces. The runtime event logs only allowlisted paths and grant types, and fixed transport categories rather than exception text. Transport categories identify the first observed socket operation failure; they do not prove root cause, provide a Go stack, or identify HTTP failures without transport errors. Disabling invocation logs also removes their platform CPU and wall-time measurements; use an explicitly reviewed, isolated synthetic profiling environment when those measurements are needed.

[Workers logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) and [automatic trace attributes](https://developers.cloudflare.com/workers/observability/traces/spans-and-attributes/) have separate handling and can contain request or SQL details. Query redaction and disabled invocation logs in this configuration do not establish protection for account-level Logpush, Tail Workers, live tails, upstream services or other destinations. Verify those configurations, access controls and retention before release. Platform log redaction has not been independently verified for this candidate. Never place tokens, cookies, credentials or query strings in incident artifacts.

For reproducible local sizing, `python3 scripts/benchmark-hydra-history.py` uses a disposable PostgreSQL container, and `node scripts/qualify-hydra-retention.mjs` uses disposable local workerd storage. They provide controlled comparisons, not production capacity guarantees. For staged tests, use `scripts/benchmark-hydra-history-hosted.go` only with the dedicated private staging fixture; it creates and removes randomly prefixed synthetic rows. If its private cleanup marker remains, do not rerun until those exact synthetic rows have been reconciled. Refresh statistics after cleanup. `--reclaim-fixture` is an explicit staging-only vacuum and concurrent reindex, not a production maintenance instruction.
