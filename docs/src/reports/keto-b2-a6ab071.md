# Keto B2 delete receipt qualification

## Scope and checkpoint

The isolated worktree `mapi-keto-b2-delete-receipts` on branch `codex/keto-b2-delete-receipts` started at the B1 merge `a6ab0711f485c6d32c0460705c1cac71b22da028`. The verified implementation and fixture revision is `28cf6dff1b55fbbe796875ba43441b268ad2ef79`. The B2 matrix uses two disposable SQLite project owners with independent synthetic sessions and known targets. [B2 instructions](https://github.com/aRustyDev/MaPi/blob/e4661b7604a277b8fbdf302f48493eba7a6edf1a/.agents/plans/keto/stages/b2-qualify-delete-receipts.md) · [B1 create evidence](keto-b1-035a710.md) · [Receipts #206](https://github.com/aRustyDev/MaPi/issues/206)

The normal DELETE path passes the optional key through the B1 receipt handler and fingerprints the decoded grant ID. The owner checks current authority in the SQLite transaction before looking up the stored result. An authorized retry can therefore recover the original empty 204 after the grant becomes inactive. A fresh keyed delete commits the revoke, success audit, and terminal receipt together. The B1 migration already supports the distinct delete action. The fixture checked one create and one delete receipt under the same project, tenant origin, dataset epoch, caller, and key, and verified the committing owner generation for each.

## Local results

Native and split workerd produced identical results for all 19 B2 cases. Counts are active grant rows, revoked grant rows, owner-wide delete receipt rows, and successful revoke audits. Grant and audit counts refer to the specified fixture target in each case.

| Case | HTTP | Before | After | Same response |
| --- | ---: | ---: | ---: | --- |
| seed primary grant with shared key | 201 | 0/0/0/0 | 1/0/0/0 |  |
| seed changed-target grant | 201 | 0/0/0/0 | 1/0/0/0 |  |
| seed unkeyed-delete grant | 201 | 0/0/0/0 | 1/0/0/0 |  |
| seed independent owner grant with shared key | 201 | 0/0/0/0 | 1/0/0/0 |  |
| missing CSRF on keyed delete | 403 | 1/0/0/0 | 1/0/0/0 |  |
| delete audit failure | 500 | 1/0/0/0 | 1/0/0/0 |  |
| delete receipt failure | 500 | 1/0/0/0 | 1/0/0/0 |  |
| ordinary no-key delete | 204 | 1/0/0/0 | 0/1/0/1 |  |
| primary delete before restart | 204 | 1/0/0/0 | 0/1/1/1 |  |
| first primary delete replay after restart | 204 | 0/1/1/1 | 0/1/1/1 | Yes |
| same-key create still replays original | 201 | 0/1/1/1 | 0/1/1/1 | Yes |
| changed delete target conflicts | 409 | 1/0/1/0 | 1/0/1/0 |  |
| different principal cannot retrieve delete receipt | 404 | 0/1/1/1 | 0/1/1/1 |  |
| independent owner cannot retrieve primary receipt | 404 | 1/0/0/0 | 1/0/0/0 |  |
| independent owner may use the same delete key | 204 | 1/0/0/0 | 0/1/1/1 |  |
| different dataset cannot retrieve delete receipt | 404 | 0/1/1/1 | 0/1/1/1 |  |
| original dataset replays delete receipt | 204 | 0/1/1/1 | 0/1/1/1 |  |
| ordinary revoke of receipt principal | 204 | 1/0/1/0 | 0/1/1/1 |  |
| revoked principal cannot retrieve delete receipt | 404 | 0/1/1/1 | 0/1/1/1 |  |

The primary target moved from one active grant to one revoked row after commit. The fixture observed the original empty 204 and discarded its response. It stopped workerd, retained its SQLite directory, and started a fresh process. The first same-key retry returned empty 204 with the active count at zero and exactly one revoke, one receipt, and one success audit. The same create key still returned the original 201 body. Its replay did not restore the revoked grant. The fixture also reran all 24 B1 cases against the B2 build, with matching native and split results.

The relocation fixture copied both action rows for a shared key. Source and destination matched at two receipt rows with digest `fd9ae46546527d2cb1941e94cd6612b6c710f91a81c6cf8a80c6f06fe35863df`. No schema change was required for B2.

## Reproduction and provenance

Select `scripts/admin-grant-receipts-test.wrangler.jsonc` for native workerd. The split runner adds the direct evaluator using `scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc`. Each run uses loopback and a new disposable local SQLite directory. The runner emits status and count data. It compares response bodies in memory. Runs used Node 26.14.0, Go 1.26.9, Wrangler 4.165.0 and the Nextgen and Keto pins from B1.

```sh
npm run build
npm run baseline
MAPI_ADMIN_OWNER_ENABLED=1 npm run build:phase1-owner
node scripts/test-admin-grant-receipts.mjs
node src/experiments/keto-sqlite-do/build-oracle.mjs
node src/experiments/keto-sqlite-do/build-reactor.mjs
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 npm run build:phase1-owner
node scripts/test-admin-grant-receipts.mjs --split
npm run test:relocation-nextgen
```

| Artifact | SHA-256 |
| --- | --- |
| Native owner | `676f0a794d334b5632e065105e8de6af9e312218b2c7466d1d5166707d1694a9` |
| Split owner | `7b600cb7e99a4e9a0f1abb04c29f05c02763d8c72c6a21e1f101341b7fc3dd38` |
| Keto reactor | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Admin evaluator policy | `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d` |

Admin ingress, control, loopback proxy, current-session identity, relocation, parity inventory and book checks passed. The local dry runs reported 55,900.35 KiB for the split owner and 52,955.53 KiB for the direct evaluator. Independent B2 review is next. B3 owns the two hosted restart replays and direct effect and audit readbacks on the reviewed composed candidate.
