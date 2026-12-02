# MaPi diagram index

## Ory Kratos on Cloudflare

- [Service seams and architecture views](kratos-cloudflare/production/index.md)

## Keto authorization

- [Keto Cloudflare service seams](keto-cloudflare/production/index.md)
- [Keto projected deployment](keto-cloudflare/production/deployment.html)
- [Keto containment](keto-cloudflare/production/boundaries.html)
- [Keto block decomposition](keto-cloudflare/production/blocks.html)
- [Keto permission check](keto-cloudflare/production/blueprint-check.html)
- [Keto grant and revoke](keto-cloudflare/production/blueprint-grant.html)
- [Keto administrator list](keto-cloudflare/production/blueprint-list.html)
- [Keto restore and handoff](keto-cloudflare/production/blueprint-restore.html)

## Worker architecture and deployment

- [Workers and WebAssembly deployment](worker-architecture/deployment.html)
- [Worker call map](worker-architecture/worker-calls.html)
- [Worker seams and binding contracts](worker-architecture/worker-seams.html)

## Hydra Cloudflare architecture

- [Projected deployment and service seams](hydra-cloudflare/production/index.md)

## Tenant isolation and issuer transition

- [Tenant routing and data ownership](tenant-isolation/mapi-tenant-routing-and-data-ownership.html)
- [Nextgen-to-Hydra issuer transition](issuer-transition/mapi-nextgen-to-hydra-issuer-transition.html)

## OIDC and session lifecycle

- [OIDC login overview](oidc-and-sessions/oidc-login.html)
- [OIDC login by Worker binding](oidc-and-sessions/worker-seams-oidc-login.html)
- [Token refresh](oidc-and-sessions/token-refresh.html)
- [Browser and relying-party logout](oidc-and-sessions/oidc-logout.html)
- [OAuth token revocation](oidc-and-sessions/oauth-token-revocation.html)
- [Kratos session revocation](oidc-and-sessions/kratos-session-revocation.html)
- [Token refresh racing with session revocation](oidc-and-sessions/refresh-revocation-race.html)
- [Token refresh racing with logout by Worker binding](oidc-and-sessions/worker-seams-refresh-logout.html)

## Oathkeeper on Cloudflare Workers

- [Deployment and policy boundaries](oathkeeper-cloudflare/production/index.md)
- [Protected request and Decision API](oathkeeper-cloudflare/production/blueprint-decide-request.html)

## API requests and integrations

- [API-key request with optional Oathkeeper](api-and-integrations/api-key-request.html)
- [API-key request by Worker binding](api-and-integrations/worker-seams-api-key-request.html)
- [Admin API call](api-and-integrations/admin-api.html)
- [Inbound webhook](api-and-integrations/inbound-webhook.html)

## Project storage and recovery

- [Project relocation and writer handoff](project-storage/mapi-project-relocation-state-machine.html)
- [Point-in-time recovery swimlane](project-storage/mapi-point-in-time-recovery-swimlane.html)

## Ory Polis federation and directory sync

- [Polis service seams](polis-cloudflare/production/index.md)
- [Projected production deployment](polis-cloudflare/production/deployment.html)
- [Federated sign-in](polis-cloudflare/production/blueprint-federated-sign-in.html)
- [SCIM and webhook delivery](polis-cloudflare/production/blueprint-scim-delivery.html)
