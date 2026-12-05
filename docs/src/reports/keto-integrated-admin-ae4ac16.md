# Keto integrated Admin functional gate

## Candidate and scope

The December 5, 2026 private Woven run used the clean merge
`ae4ac16c20529141101d2f83daf95cf87d685dfe`. Keto Admin CI passed on the
exact approved head `5b948fb186a0c100f235b915c1dc05d00608f738`.
[Fixture PR #576](https://github.com/aRustyDev/MaPi/pull/576) · [Exact-head Admin CI](https://github.com/aRustyDev/MaPi/actions/runs/47548589308) · [Prerequisite stage evidence](keto-integrated-admin-preflight.md)

All scored cases ran through the same assembled private deployment and a
refreshed loopback relay. The project owner and registry retained
`NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`, with SQLite migrations
`v1` and `v2`. Alpha and the auxiliary Empty owner reported applied
schema 2 and owner generation 1. Alpha and Beta used the same B and C
user ID strings in separate project scopes and password-backed sessions.
The manifest used an Alpha writer, a separately delegated actor and
ungranted, outage and listing viewers. Page size was 2.

| Worker role | Version during scored cases |
| --- | --- |
| Split integrated Admin owner | `d3bddba2-8313-4909-b89f-83a042fcacb7` |
| Integrated race and outage evaluator wrapper | `99e20a29-56c7-487d-9e7b-c830ac9a600f` |
| Integrated fixture control | `0445d3ff-ba1c-4769-b721-1d8c5a9cc5a1` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Ordinary Admin control | `b4ed5144-2f22-4e61-a422-c33b1850f147` |

| Build input | SHA-256 |
| --- | --- |
| Split owner Wasm | `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd` |
| Pinned evaluator Wasm | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| List policy | `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2` |
| Mutation policy | `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d` |

## Observed matrix

| Case | Scope and client | Expected and observed |
| --- | --- | --- |
| Ordered list and signed continuation | Alpha and Beta password sessions | Alpha returned 200 with A and B and a signed cursor, then 200 with C and no cursor. Beta returned 200 with B and C and no cursor. The Alpha cursor returned 400 with zero rows in Beta. |
| Authorized empty and concealed denial | Empty and ungranted Alpha password sessions | Empty returned 200 with zero rows and no continuation. Ungranted Alpha returned concealed 404 with zero rows. The independent Keto point decision denied that principal. |
| Graph, reverted grant and policy revision | Ordinary Alpha list client | Each stale continuation returned 409 with zero rows and no continuation. Wire code was `mapi.admin_list_restart` and the ordinary client reported `list_restart_required`. A fresh traversal returned the declared pages. The earlier policy pin advanced revision 2 to 3 and ordinary preflight restored the current pin at revision 4. |
| Evaluator unavailable | Scoped Alpha outage viewer | The healthy pinned evaluator independently allowed the viewer. The scoped fault returned 503 with zero rows and no continuation. The proxy emitted exactly one matching fault event. Independent normal Alpha and Beta list controls stayed healthy. |
| Cookie-write CSRF | Alpha writer's password session | Missing and invalid CSRF each returned 403 on both create and delete. Owner target, project, audit and receipt counts remained equal across each pair. The delegation's success audit was unchanged until the authorized revoke. |
| Held create and acknowledged revoke | Alpha delegated write with a separate writer revoking | The held permitted decision was released after revoke returned 204. The pending write returned 404 with zero target assignments and audits. The delegation had one grant and one revoke audit. The first delegated read returned 404 and the retained session still reached the app with 200. |
| Owner snapshot storage unavailable | Alpha writer plus healthy Beta reader | List and create each returned 503. The list returned zero rows and no continuation. The write had an empty reply and unchanged authoritative assignment, audit and receipt counts. The owner reported one scoped hit per operation. Beta returned 200 with its exact roster while each probe was armed. |
| ID create and known-grant delete after lost reply | Alpha writer, separate authoritative receipt control | The initial/replay statuses were 201/201 for create and 204/204 for delete and their bodies matched. The shared key held one terminal create and one terminal delete receipt. Each exact grant had one matching product audit per committed action. Changed create payload returned 409 with unchanged counts. |
| Resolved, duplicate and unresolved identifiers | Alpha writer and receipt observer | Each initial and replay response was empty 202 across an acknowledged owner restart, with one terminal receipt per key. Duplicate and unresolved cases left grant and success-audit counts unchanged. |
| Receipt persistence rollback | Alpha create and delete with one witnessed fault each | Both scoped failures returned 500 and preserved assignment, audit and receipt counts. After disarming, the same operations committed with 201 and 204. |
| First delegated read after owner restart | Original revoked Alpha delegate | A sixth acknowledged restart retained the owner generation. The first delegated read returned 404, the session still reached the app with 200, and the writer's observed counts remained unchanged. |

## Restoration and disposition

The C3 policy pin was current after the matrix. The operator cleared the
storage probe, disarmed the receipt trigger and cleared the restart marker.
The integrated fixture control was withdrawn before the ordinary smoke.
The four ordinary Workers were verified at 100% after the smoke.

| Restored Worker role | Version at 100% |
| --- | --- |
| Admin owner | `062407ad-6349-4f7c-972b-cad1b0311bfa` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Admin control | `b4ed5144-2f22-4e61-a422-c33b1850f147` |
| Ordinary race evaluator | `8278a6ea-39da-482d-aaea-a39664aea0dc` |

The first ordinary smoke attempt stopped in native bootstrap after a grant
request returned 404. The runner restored the ordinary split owner and
retried with fresh synthetic owners. The retry passed all 40 assertions at
12:53:27 EST. The loopback relay and evaluator tail stopped. The operator
released the staging lock at 12:53:34 EST.

**Integrated functional gate passed on `ae4ac16`.** All 46 redacted case
checkpoints passed. D3's functional prerequisite is complete for this
recorded assembly. The qualifying soak is a separate stage.
[Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [D3 capacity #208](https://github.com/aRustyDev/MaPi/issues/208)

The operator later re-created the control from the same source, repeated the
integrated gate with new Worker versions and collected a partial D3 run.
[Requalification and D3 verdict](keto-d3-ae4ac16.md)

## Reproduction

Use the [integrated Admin runbook](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/src/workers/keto-admin/README.md#integrated-admin-functional-gate)
from the tested merge. With the private staging lock held, run
`node scripts/admin-c3-hosted.mjs <loopback-url> <private-state-dir> <owner-json> <control-json> --integrated`.
After restoring the ordinary configuration, run the standard two-phase
`smoke.mjs` through a fresh relay. The operator retained the redacted case,
evaluator witness, version, cleanup, and smoke journals. The report uses
only fixture aliases and aggregate counts.
