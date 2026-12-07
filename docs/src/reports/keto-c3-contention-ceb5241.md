# Keto C3 · Concurrent list snapshot retry

Worktree `/private/tmp/mapi-keto-resume-586.cyxhLl/c3`, branch `codex/keto-c3-list-contention`, base `ceb52412873947287c7b277c17b144544fbc0b8e`. Scope: local synthetic workerd only. The #586 diagnostic recorded 206 unexpected authorized-list 404s correlated with concurrent grant writes; its 404 branch was not observed, so this local reproduction is a plausible matching mechanism, not proof of each hosted failure.

## Source and change

The owner captures a scoped authority snapshot, waits for the evaluator, then `createReplay` compares that snapshot within the list transaction. On a changed snapshot it returned zero, and `ListProjectAdmins` mapped the failed proof to concealed 404. The change records only a successful snapshot comparison that found a difference. The outer split-owner wrapper retries that condition only for lists, recapturing the authenticated request and rerunning Keto up to three total attempts; an exhausted conflict returns 503. Other proof errors, true evaluator denials and create/delete behavior remain on their original paths. A continuation is checked against the newly accepted transaction revision, so a changed view still requires typed 409 and releases no rows. No unverified old allow is used for a read.

## Local checkpoints

- **Before:** in a fresh fixture, disabling the new retry in the generated wrapper returned 404 where the held authorized first page expected 200 after an unrelated grant. Redacted fixture output `/private/tmp/mapi-c3-contention-before.jsonl`. This one-line generated-bundle diagnostic was discarded; the tracked inputs were not changed by it.
- **After:** `node scripts/test-admin-cursor.mjs`, redacted output `/private/tmp/mapi-c3-contention-ceb5241-final.jsonl`, passed. The test held an evaluator allow, committed a separate ordinary Admin grant and released the list. A fresh first page returned 200 with two rows; an old continuation returned 409, wire `mapi.admin_list_restart`, client `list_restart_required`, zero rows. Each case observed two independent scoped list allows, proving re-evaluation. A second held viewer was revoked via ordinary Admin delete before release and returned 404 with zero rows. Existing grant/revoke, restored-graph, signed continuation, scoped denial and fixture controls also passed.
- **Unavailable:** `MAPI_TEST_EVALUATOR_FAILURE=1 node scripts/test-admin-cursor.mjs` passed fail-closed behavior; output `/private/tmp/mapi-c3-contention-failure.jsonl`.
- **Owner transaction state:** `node --test src/experiments/keto-sqlite-do/owner-snapshot/transaction-state.test.mjs` passed all three checks, including stale authority and the active-projection limit.

The fixture uses `scripts/admin-cursor-test.wrangler.jsonc`, no named environment, loopback-only local workerd, synthetic sessions, project owners and fresh temporary SQLite. Node 26.14.0, Go 1.26.9, Wrangler 4.165.0 and pinned Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c`. The rebuilt owner Wasm is `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`; changes are in the JS wrapper and host, not Wasm. Evaluator and baseline artifacts were reused from prior verified local fixtures. Local expected diagnostic errors include intentionally rejected fixture RPCs and object eviction.

## Remaining qualification

The three-attempt exhaustion path and repeated sustained contention have not been separately exercised in this fixture. Each conflict may incur an additional evaluator call and latency; no performance, hosted or D3 conclusion is implied. Independent review and a same-assembly diagnostic are needed to establish the observed hosted branch and whether unexpected authorized 404s are eliminated. D3 stays on hold.
