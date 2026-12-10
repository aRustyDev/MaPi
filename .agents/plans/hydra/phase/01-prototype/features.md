# Hydra Prototype features

Retained, fixture-free pair with real Nextgen browser/login/consent, S256, opaque grant regression, local fences and alarms. Verify actual staging identity, exercise host-level failure behavior, and resolve the prior-release or first-release disposition.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Authorization, Nextgen login and consent](f-001-authorization-and-consent.md) | Validate the integrated project-bound login and consent flow against the exact Workers graph. |
| [F-002 Authorization-code and refresh grants](f-002-code-and-refresh.md) | Qualify strict rotation and the two-store release check with the production-intended session adapter. |
| [F-004 Logout and grant-scoped revocation](f-004-logout-and-revocation.md) | Exercise actual Nextgen sign-out and authoritative token response fencing on the selected build. |
| [C-001 Hydra Wasm and hosted PostgreSQL](c-001-workers-runtime-and-provenance.md) | Record the exact patch, tools, component digests and accepted runtime proof in a fail-closed CI check. |
| [C-002 Private ingress and authoritative session adapter](c-002-private-binding-and-session-authority.md) | Require stable issuer routing, strong private binding and authoritative project/session revalidation. |
| [C-003 Durable mint release, settlement and cleanup](c-003-token-release-fencing.md) | Qualify receipt ownership, final release and idempotent per-grant cleanup on the private candidate. |

[Cross-phase feature tracks](../../delivery/index.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md)
