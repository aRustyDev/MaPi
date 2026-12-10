# Hydra PoC features

Disposable workerd Worker and issuer SQLite namespace, pinned real OAuth code/refresh and revocation, synthetic authority/client fixtures, rollback and restart, second issuer as a scope control. Retain the exact build/test receipts.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Authorization, Nextgen login and consent](f-001-authorization-and-consent.md) | Retain the successful hosted RP redirect and code proof and its raw-cookie fixture limitation. |
| [F-002 Authorization-code and refresh grants](f-002-code-and-refresh.md) | Preserve historical code replay, rotation and Postgres transaction schedules. |
| [F-004 Logout and grant-scoped revocation](f-004-logout-and-revocation.md) | Retain the verified spike timing schedules and the specific local Kratos fixture limitation. |
| [C-001 Hydra Wasm and hosted PostgreSQL](c-001-workers-runtime-and-provenance.md) | Keep the timeboxed hosted evidence and adoption decision with separate release capacity conditions. |
| [C-003 Durable mint release, settlement and cleanup](c-003-token-release-fencing.md) | Preserve the hosted timing matrix and distinguish its fixture inputs from production paths. |

[Cross-phase feature tracks](../../delivery/index.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md)
