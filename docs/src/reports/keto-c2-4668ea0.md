# Keto C2 · Signed Admin continuation

Worktree `/private/tmp/mapi-keto-c2`, branch `codex/keto-c2-signed-continuation`. The starting revision is `4668ea0727a000277e49837f3a20d07839848575`, which contains merged C1. The worktree and index were clean. This checkpoint uses synthetic scopes and the ordinary loopback Admin client. [Pinned C2 stage](https://github.com/aRustyDev/MaPi/blob/e4661b7604a277b8fbdf302f48493eba7a6edf1a/.agents/plans/keto/stages/c2-qualify-signed-continuation.md)

## Declared cases

Alpha reader starts at one normal two-row page with A and B. The ordinary second page contains C. Alpha's second eligible viewer, Beta reader, and changed page limits exercise the signed scope. Alpha begins at owner generation 1. New grants, grant restoration, policy activation, the supported schema migration, and an expiring assignment use local synthetic authority only. The separate unavailable configuration retains the C1 dependency control. [C1 fixture](keto-c1-035a710.md)

The loopback fixtures use `scripts/admin-cursor-test.wrangler.jsonc` and `scripts/admin-cursor-failure-test.wrangler.jsonc`. Each invocation uses a temporary SQLite persistence directory.

## Candidate and checks

The tested implementation is `8fff7c37afbc653c2318e778cb07a64c55176939`, based on main `e57ca03e3ba9fecb69b1df2dc99bb12f5c30a258` with the B2 receipt change. The synthetic scope uses pinned Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c` and the split Keto owner. The evaluator reactor SHA-256 is `236e1f8bd6451d4e0bfe242e31a7b64be6f7ae97bbdd495bf53ec28565f578e4`. The split owner WASM SHA-256 is `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`. The tested viewer policy SHA-256 is `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2`.

The ordinary fixture emits the following aliases, types and counts to standard output. Cases after page one reuse a fixture-issued continuation. All error cases have no continuation. The unavailable evaluator uses a separate clean fixture. [Ordinary harness](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/scripts/test-admin-cursor.mjs) · [Cases and assertions](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/scripts/admin-cursor-test-worker.mjs)

| Fixture and view | HTTP | Private wire code | Client type | Ordered rows |
| --- | ---: | --- | --- | --- |
| Alpha R1 first page | 200 | — | `page` | 2 · A, B |
| Alpha R1 exact continuation | 200 | — | `page` | 1 · C |
| Alpha malformed continuation | 400 | `req.invalid` | `error` | 0 |
| Beta reader and project with Alpha continuation | 400 | `req.invalid` | `error` | 0 |
| Second authorized Alpha reader with Alpha continuation | 400 | `req.invalid` | `error` | 0 |
| Alpha changes page bound from 2 to 1 | 400 | `req.invalid` | `error` | 0 |
| Alpha R1 after owner restart | 200 | — | `page` | 1 · C |
| Alpha R2 after Admin creates a scoped viewer grant | 409 | `mapi.admin_list_restart` | `list_restart_required` | 0 |
| Alpha R3 after Admin revokes the same grant | 409 | `mapi.admin_list_restart` | `list_restart_required` | 0 |
| Alpha R3 fresh pages | 200 | — | `page` | 2 · A, B, then 1 · C |
| Alpha after stored policy pin changes and the evaluator's current pin reactivates | 409 | `mapi.admin_list_restart` | `list_restart_required` | 0 |
| Alpha with generation 1 continuation after schema version 2 activation | 409 | `mapi.admin_list_restart` | `list_restart_required` | 0 |
| Alpha fresh generation 2 pages | 200 | — | `page` | 2 · A, B, then 1 · C |
| Alpha after Admin creates an expiring viewer grant | 503 | — | `error` | 0 |
| Beta current authorized page | 200 | — | `page` | 2 · A, C |
| Empty authorized scope | 200 | — | `page` | 0 |
| Alpha ungranted reader | 404 | `proj.not_found` | `error` | 0 |
| Evaluator unavailable | 503 | — | `error` | 0 |

The R2 and R3 changes use real cookie and CSRF authorization on ordinary Admin POST and DELETE. Per-page Keto decisions still cover eligible readers. The C1 point and write-denial checks preserve the unversioned C1 list decision shape and observe HTTP 403 on both mutations attempted by the scoped viewer. The policy case changes the stored pin with the normal owner installer and exercises current pin activation with the unmodified evaluator. The evaluator remains on the current policy during this local pin transition.

The pinned transaction and ingress tests, combined split create and delete receipt fixture, and both Wrangler dry runs passed. The owner dry run measured 55,934.95 KiB uncompressed and 11,212.14 KiB gzip. The evaluator measured 52,939.62 KiB uncompressed and 10,971.96 KiB gzip. Both uncompressed packages fit the 55 MiB project budget. [Prior package qualification](keto-owner-snapshot-local.md)

## Storage and deployment behavior

- The owner installs its signing state and exact schema atomically at the first natively authorized list preflight. The private owner uses HMAC-SHA256 over the cursor format, project, viewer, normalized page bound and pinned Nextgen keyset position. Its authenticated revision digest also includes the registry origin, project, owner object and generation, database recovery epoch, monotonic graph revision and active viewer policy digest. This endpoint exposes one fixed list shape, ordered by user ID. The native indexed read follows current policy proof replay and revision comparison inside the same SQLite owner transaction. [Go continuation](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/upstream/overlay/apps/api/internal/api/mapi_admin_list_cursor_wasip1.go) · [Owner proof](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs) · [Durable Object transactions](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#transactionsync)
- Changes to the list's database inputs increment revision in the same write transaction. A canceled write rolls its revision back. Changes that arrive while the evaluator is responding can invalidate that request's detached proof and release no rows. The table and triggers survive ordinary eviction. The local coordinated schema migration preserves the table and changes the authoritative generation. Active expiring grants remain unsupported in the bounded profile and return HTTP 503. [Revision schema](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/worker/admin-list-schema.js)
- The list binds the persisted database recovery epoch so an approved recovery changes the signed view even when restoring an earlier counter. A recovery that restores a point before installation also gets a fresh key. This was traced against the existing owner recovery guard. The matrix exercised restart and schema migration through the Admin route. A full point-in-time restore cursor result remains open. [Recovery guard](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/worker/app.js)
- Local relocation exported and reconciled 128 users, 512 events and two B1/B2 grant receipt rows across 98 chunks. Exact cursor schema on the source passed inspection. Both the export manifest and reconciled destination excluded the cursor table and triggers. The destination creates fresh signing state when it starts serving lists. A source cursor then fails signature validation and requires a fresh listing. [Relocation fixture](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/scripts/relocation-nextgen-test-worker.mjs)
- The private evaluator can be upgraded before the split owner while C1 is serving. C2 owners require the returned digest to match their pinned policy before replay. Rollback uses the reverse order. The cursor schema persists after rollback. A relocation during rollback needs a package that recognizes that installed schema. A C1 unsigned continuation cannot carry signed state forward across this upgrade, so it returns HTTP 400 and the caller starts again at page one. The change keeps the pinned public SDK contract intact. [Private client mapping](https://github.com/aRustyDev/MaPi/blob/8fff7c37afbc653c2318e778cb07a64c55176939/src/workers/keto-admin/list-client.mjs)

## C3 handoff

After A3 clears, use the reviewed owner and evaluator artifacts with fresh approved staging scopes. Run the same ordinary Alpha, Beta and Empty cases with stable fixture aliases. Verify the first and second Alpha pages, capture only response status, type and row count, and repeat after an authorized grant and its revocation. Both incompatible-view responses must expose HTTP 409 and `list_restart_required` at the client boundary. Use fresh opaque continuations for each case and record only the ordered aliases, statuses, types and artifact provenance. The shared staging gate remains pending.
