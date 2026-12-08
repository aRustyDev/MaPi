# Hydra staging handoffs on December 7

Sol reconciled the authenticated owner replies on #163 and #164 against MaPi main `ceb52412873947287c7b277c17b144544fbc0b8e`. These decisions apply to the isolated PostgreSQL-free Prototype, manifest `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`. The local signed bearer candidate retains its separate H16 evidence. The December 4 disabled app bootstrap remains the historical bootstrap receipt. [Retained Prototype manifest](hydra-staging-review-candidate.json) · [Local signed pair](hydra-h16-signed-bearer-local.md) · [Historical bootstrap](hydra-staging-review-local.md#hosted-app-bootstrap)

## H10 first-release disposition

The designated release owner, `aRustyDev`, approved first-release treatment for this exact retained issuer and candidate on December 7. GitHub returned zero visible releases, tags, deployments, and accessible retained Actions artifacts. The protected upload history contains one recorded issuer version and deployment for the known Worker. Sol matched the version and deployment to the selected pair, confirmed the December 4 version date, and replayed the exact issuer module check. Earlier or deleted identities, the provider retention boundary, and unavailable or external release stores remain coverage limits. Carry the H09 local lifecycle receipts. Require a real upgrade on disposable state before the next applicable replacement or persisted-state migration, and reopen the disposition if an applicable earlier release surfaces. [H10 owner decision](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7496993500) · [H09 lifecycle evidence](hydra-staging-review-local.md#migration-limits-and-next-decision)

## H11 read-only review and owner closure

`aRustyDev` is the staging custodian. The owner selected authenticated provider readbacks in protected custody and an independent read-only reviewer session. The owner records that the independent review matched the deployed issuer module bytes and current namespace identity, then closes H11 by accepting the remaining lineage, earlier-writer, event and drain risks for this exact staging scope. The public record identifies the review by its session label. Track the deferred proof in #589. [Custody and scope](https://github.com/aRustyDev/MaPi/issues/163#issuecomment-7450926685) · [H11 owner closure](https://github.com/aRustyDev/MaPi/issues/163#issuecomment-7496351720) · [Deferred lineage and drain](https://github.com/aRustyDev/MaPi/issues/589)

Sol verified the protected packet collected between 20:18:02 and 20:24:31 UTC and its linked issuer upload-history packet. The collection records 309 completed GETs, including 288 audit pages and 287,662 records, with a matching cursor chain and an exhausted terminal cursor. The known-identity upload history, current namespace inventory, and version module replay support the scoped decision. Provider retention and prior identities that lack a logged reference bound coverage. Sol reviewed the existing packet offline.

## H12 acceptance of the enabled pair

The owner appointed `aRustyDev` as the single operator and the independent H11 review session as the separate H12 approver. The approved read-only window on December 7 was 22:42:49–23:42:49 UTC. The retained before/after packet ran from 22:45:19 to 22:45:52 UTC under the approved runbook. The enabled app and private issuer each reported one active version at 100% traffic. Sol matched the selected deployment and version fingerprints across both observations, replayed the exact retained app and issuer module comparisons on the protected version captures, and confirmed all three SQLite binding identities. Both sampled login asset checks and the approved app route and issuer privacy checks passed. The retained no-bundle receipt and the app and issuer config digests match the approved runbook. [Runbook](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7498418301) · [Roles and window approval](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7498470210) · [Independent H12 acceptance](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7498625416)

The prior authorized issuer close and the H12 SELECT agree on one closed grant and fence, one completed cleanup, and zero code, access and refresh rows or pending attempts and cleanup for the selected grant. The SELECT reported zero rows written. The later audit check matched the primary packet and reported no unreconciled writes in the sampled interval. The subsequent authoritative Nextgen readback matched the selected session and showed it expired and inactive, clearing the remaining session condition. [Issuer cleanup](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7498338408) · [Nextgen expiry](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7499790676)

## H13 hold

A separately approved bounded hosted rerun reached concurrent refresh. Sol matched all eight protected wire outcomes to their recorded digest. Seven returned token-free HTTP 503 `temporarily_unavailable` and one returned token-free HTTP 400 `invalid_grant`. This exceeds the bounded allowance of one 503 when the race produces no success. The postflight shows one denied committed mutation, zero durable releases, zero pending attempts and completed grant cleanup. The owner recorded a hold pending local investigation of the issuer's shared 503 paths. [Hosted rerun decision](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7500767060)

## Protected evidence fingerprints

Sol matched 411 checksummed entries across the seven protected packets. Exact provider identities, query payloads, module bodies and credentials remain in custody.

| Protected packet | Index SHA-256 | Verified entries |
| --- | --- | ---: |
| H11 readbacks | `1359b2e2d1341443ef5903c30905a2b765fa8e1efe63719029a3afa6b66cfc98` | 310 |
| Issuer upload history | `9d32470907b87f045c8368fc041f3c456a2f647495d25220609e78569b87f01d` | 21 |
| H12 window | `44f64944610f481daf10d3178ce2b41920b373b08b41d213a0cf7a468f265abe` | 44 |
| H12 follow-up audit | `c8f737a893f04f12a8bc427561950b60012ee5ce9e8d618fb483606714ca53ee` | 2 |
| Synthetic issuer cleanup | `bcb2f72779742139aa3db8d5e3d93e40d3d4bd22539581b54c8e5eb666a83dde` | 7 |
| Nextgen expiry | `0999249cd89042a988e3aed9f3fcc1f03df0f494113f3459a466d0c4d85c1213` | 12 |
| H13 postflight | `d77477dd3012cbfff9f8093e15c02fec071765fd15bcdc45cb38e563a03c6b32` | 15 |

The exact module verifier replay ran offline with Node `v26.14.0`. The H13 captured wire outcomes hash to `cdb6086da2e434611f2ce0adf1d0b6903b52104447e874e4efa2dc0b50c090c2`.
