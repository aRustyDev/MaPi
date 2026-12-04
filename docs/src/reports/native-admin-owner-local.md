# Native Admin owner verification

Scope: #148 native Nextgen prerequisite, tested on the candidate based on `885752e` with Nextgen v0.7.0 at `b0b74cd4a198428ea9b82910c217259ffc62b65c`. The first tests ran in local workerd.

The opt-in Phase 1 owner mounts the pinned generated grant create, grant delete and project-admin list handlers. A same-project authenticated session is checked by the pinned resolver; a same-project project credential is also accepted for grant creation. Grant mutation callbacks repeat the resolver check using the transaction statements, while the host checks the project owner fence and recovery epoch inside its SQLite transaction. The generated owner requires its explicit feature flag, a verified active owner fence and route, and ready recovery state.

On Node 26.14.0 and Go 1.26.9, the production-tagged opt-in Phase 1 build passed. The private synthetic loopback harness at `8aac67c` passed twice against the same local state: real HTTPS session cookies, CSRF acceptance and rejection, scope isolation, authorized create/list/revoke, and denial on the first fresh request after revocation. Admin intake and caller proxy unit tests passed. An earlier rerun using the fixed-origin fixture failed its list assertion because its previous synthetic administrator remained in the persistent database; run-specific origins remove that collision.

The local runs used the native Nextgen resolver. Concurrent revocation between admission and commit, recovery and relocation failures, idempotent receipts, and Keto policy evaluation remain separate acceptance work.

On the candidate based on `65f8f11`, the local private harness additionally checked the pinned `authz_assignment` event counts for a created grant. The create count was one and the revoke count zero after denied delete attempts; after valid deletion they were one each, and a repeated denied deletion added no event. The same grant ID returned zero counts in another project. The assertions covered the matching grant audit rows and target effects. The count endpoint is available only through the private control Worker and the opt-in fenced owner.

## Hosted native Admin verification

The native owner and its control deployed to separate private Woven Workers from merged source `65f8f11741f3e5c614c0829c67f0ba35d3b6a878`. The exact Admin-enabled build used Nextgen v0.7.0 at `b0b74cd4a198428ea9b82910c217259ffc62b65c`, Go 1.26.9, Node 26.14.0 and Wrangler 4.165.0. The generated manifest includes `mapi_admin_owner` and the three Admin mounts. [Reviewed implementation](https://github.com/aRustyDev/MaPi/pull/315) · [Private smoke runner](https://github.com/aRustyDev/MaPi/pull/311)

| Evidence | Value |
| --- | --- |
| Owner | `mapi-nextgen-keto-admin-private-staging`, `72e4efd3-7ff6-450a-b6fc-98308c99f167` |
| Control | `mapi-nextgen-keto-admin-private-control`, `0e4c8d7b-873c-4e6a-b949-cd03bf3c2d50` |
| Owner reactor SHA-256 | `bc773bd737c59944381ee58efdeabe4edb08844a398db2843df6f015f3bd1855` |
| Generated owner JavaScript SHA-256 | `9e058cb839f938a4565e72347022782170b87384b0e5bc69741651160efdd956` |
| Empty baseline SHA-256 | `a149f71ce1663fc485fbaeb93c16bb76a94998b08750d70d3c11c9fb718212c8` |
| Owner package | 55,798.97 KiB uncompressed, 11,185.17 KiB gzip, 136 ms Wrangler startup |
| Control package | 1.82 KiB uncompressed, 0.84 KiB gzip |
| Route isolation | Wrangler reported no deployed targets for either Worker. Both workers.dev probes returned 404. |

Both hosted runs passed on those versions on December 4, 2026 UTC. Run `7200b3ff45fc4fbca36ffc8377cbfc75` and rerun `dbc5a4e80b494c6da65ece957449f18f` each used two fresh synthetic projects and three password-issued sessions. The runner verified the `__Host-zitadel_session` cookie and obtained the real session CSRF token. The authorized project lists contained exactly the expected administrator IDs. Both runs yielded the same status matrix.

| Case | Status |
| --- | --- |
| No credential / foreign project selector / foreign project cookie | 401 / 403 / 401 |
| Unprivileged grant creation | 404 |
| Create and delete with missing or wrong CSRF | 403 |
| Authorized grant create, list, and delete | 201 / 200 / 204 |
| First delegated Admin list after the acknowledged revoke | 404 |
| Revoked delegate's session still valid at `/app` | 200 |
| Logout for each session | 303 |

These hosted steps exercise the real native MaPi session, CSRF and owner-fenced Nextgen grant path on isolated staging data. Keto-backed authorization, a real held-write revocation race, and recovery under failure still require separate evidence. [Product Admin #148](https://github.com/aRustyDev/MaPi/issues/148) · [Owner fence #67](https://github.com/aRustyDev/MaPi/issues/67)

### Hosted grant audit

The audit observer from [PR #328](https://github.com/aRustyDev/MaPi/pull/328) ran on the same private staging lane and SQLite migrations from merged source `1ac73646a26ab5d45cfad65ce2797717f5caf585`. The Admin-enabled owner build used the same pinned Nextgen source, Go, Node, reactor digest and baseline. The generated owner JavaScript SHA-256 was `93ced9beeb17bf5ae08c289c77150c37e55efc21c8ba68d8ac7204a5bf3bfa05`.

| Evidence | Value |
| --- | --- |
| Staging owner version | `11087c97-1243-4833-a5b4-cd9e75e08619`, 55,803.86 KiB uncompressed, 11,186.04 KiB gzip, 164 ms Wrangler startup |
| Private control version | `b4ed5144-2f22-4e61-a422-c33b1850f147`, 2.06 KiB uncompressed and 0.93 KiB gzip |
| Route isolation | Wrangler reported no deployed targets for either Worker. |

Hosted run `81656beee50f4f03b7d91b8aba49d75e` passed on December 4, 2026 UTC. It repeated the real session, CSRF, project isolation, and authorized grant cases. The request immediately after the 204 revoke was the delegate's Admin list, which returned 404. The delegate's session still returned 200 at `/app`.

| Audit observation for the created grant | Grant events | Revoke events |
| --- | ---: | ---: |
| Authorized grant create | 1 | 0 |
| Same grant ID looked up in the other project | 0 | 0 |
| After missing and invalid CSRF delete attempts | 1 | 0 |
| After the authorized delete | 1 | 1 |
| After a repeated denied delete | 1 | 1 |

All five count reads returned 200 and matched the runner's assertions. The observer counts the pinned `authz_assignment` events for the specific grant. Broader audit effects and idempotent product receipts are outside this test.
