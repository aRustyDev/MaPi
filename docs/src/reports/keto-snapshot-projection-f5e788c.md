# Split-owner snapshot projection under grant churn

The local split owner passed 100 grant and revoke cycles on MaPi
`f5e788cc0f655d21978b49deeca30e083a91c96b`, built from a clean checkout.
The control used the #584 owner artifact with #585 source. Those revisions
differ only in documentation. Both runs used loopback workerd with disposable
SQLite storage, one project-secret assignment, one authorized user and one
delegate. Each cycle created a distinct grant for that delegate and deleted
it through the product Admin routes. The observer counted events by exact
project and grant ID. [Original hosted failure](keto-revoke-diagnostic-451799f.md)

| Build | Revoke | Create | Delete | Exact audit, creates / revokes | First fresh delegate list |
| --- | ---: | ---: | ---: | --- | --- |
| Control | 98 | 201 | 204 | 1 / 1 | 404 |
| Control | 99 | 201 | 503 | 1 / 0 | Run stopped |
| Fix | 1 through 100, including 99 and 100 | 201 | 204 | 1 / 1 per grant | 404 after every revoke |

The active assignment query used the pinned partial index
`idx_authz_assignments_principal_project` with a single indexed search and
no temporary sort. The projection accepted 100 live rows, rejected 101,
and accepted the project again after one row was revoked. A live expiring
grant still caused an empty 503 in the local listing fixture.

## Authorization, receipts and continuation

- **A2.** The evaluator held an authorized keyed create. A second administrator
  created and revoked an unrelated grant, restoring the original active
  assignments. After release, the pending create returned 404. The owner
  counted zero target grants, success audits and receipts. The same actor used
  a fresh key and received 201, with one grant, one success audit and one
  receipt. The separate revoked-actor case also returned 404 with zero effects.
- **C3.** After a grant and its revoke, the original cursor returned 409 with
  `mapi.admin_list_restart`, zero rows and no continuation. The ordinary client
  mapped it to `list_restart_required`. Starting again returned the expected
  ordered pages `[A, B]` and `[C]`.
- **Other coverage.** The pinned reactor passed direct and team decisions and
  owner-fence checks. The split receipt tests passed create/delete replay,
  lost replies, restart, rollback and grant targeting. The separate evaluator
  outage returned an empty 503.

## Reproduction

From the repository root, use the Keto Admin CI prerequisites to build the
pinned Nextgen baseline and Keto reactor. These commands select only local
workerd. The churn runner derives its two Worker configs from
`scripts/admin-grant-receipts-test.wrangler.jsonc` and
`scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc`. The cursor
runner uses `scripts/admin-cursor-test.wrangler.jsonc` and its failure variant.
[Build prerequisites](https://github.com/aRustyDev/MaPi/blob/f5e788cc0f655d21978b49deeca30e083a91c96b/.github/workflows/keto-admin.yml)

```sh
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 npm run build:phase1-owner
node --test src/experiments/keto-sqlite-do/owner-snapshot/transaction-state.test.mjs
node src/experiments/keto-sqlite-do/owner-snapshot/test.mjs
node scripts/test-admin-grant-receipts.mjs --split --churn
node scripts/test-admin-grant-receipts.mjs --split
node scripts/test-admin-receipt-lifecycle.mjs
node scripts/test-admin-cursor.mjs
MAPI_TEST_EVALUATOR_FAILURE=1 node scripts/test-admin-cursor.mjs
```

Node 26.14.0, Go 1.26.9 and Wrangler 4.165.0 ran on macOS arm64.
The build used Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c`.
Owner Wasm SHA-256 was `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`.
The evaluator Wasm SHA-256 was `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf`.

D3 is on hold and capacity sign-off is open. Independent review, merge and
the serialized hosted diagnostic remain pending.
