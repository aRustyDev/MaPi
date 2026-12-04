# Native Admin owner local integration

Scope: #148 native Nextgen prerequisite, tested on the candidate based on `885752e` with Nextgen v0.7.0 at `b0b74cd4a198428ea9b82910c217259ffc62b65c`. This is local workerd evidence, not a hosted or Keto integration result.

The opt-in Phase 1 owner mounts the pinned generated grant create, grant delete and project-admin list handlers. A same-project authenticated session is checked by the pinned resolver; a same-project project credential is also accepted for grant creation. Grant mutation callbacks repeat the resolver check using the transaction statements, while the host checks the project owner fence and recovery epoch inside its SQLite transaction. The generated owner requires its explicit feature flag, a verified active owner fence and route, and ready recovery state.

On Node 26.14.0 and Go 1.26.9, the production-tagged opt-in Phase 1 build passed. The private synthetic loopback harness at `8aac67c` passed twice against the same local state: real HTTPS session cookies, CSRF acceptance and rejection, scope isolation, authorized create/list/revoke, and denial on the first fresh request after revocation. Admin intake and caller proxy unit tests passed. An earlier rerun using the fixed-origin fixture failed its list assertion because its previous synthetic administrator remained in the persistent database; run-specific origins remove that collision.

This does not establish actual concurrent revocation between admission and commit, hosted operation, recovery or relocation behavior under failure, idempotent receipts, Keto policy evaluation, or the production release gates. Those remain separate work.
