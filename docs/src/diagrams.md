# Architecture diagrams

## Worker deployment and request flows

- [Workers and Wasm deployment](diagrams/mapi-workers-wasm/deployment.html)
- [Worker call map](diagrams/mapi-workers-wasm/worker-calls.html)
- [Admin API call](diagrams/mapi-workers-wasm/admin-api.html)
- [API key request](diagrams/mapi-workers-wasm/api-key-request.html)
- [Inbound webhook](diagrams/mapi-workers-wasm/inbound-webhook.html)
- [OIDC login](diagrams/mapi-workers-wasm/oidc-login.html)
- [Browser and RP-initiated logout](diagrams/mapi-workers-wasm/oidc-logout.html)
- [Token refresh](diagrams/mapi-workers-wasm/token-refresh.html)
- [OAuth token revocation](diagrams/mapi-workers-wasm/oauth-token-revocation.html)
- [Kratos session revocation](diagrams/mapi-workers-wasm/kratos-session-revocation.html)
- [Token refresh racing with session revocation](diagrams/mapi-workers-wasm/refresh-revocation-race.html)

## Worker seams and binding contracts

- [Worker architecture and binding contracts](diagrams/mapi-workers-wasm/worker-seams.html)
- [OIDC login across Workers](diagrams/mapi-workers-wasm/worker-seams-oidc-login.html)
- [API key request across Workers](diagrams/mapi-workers-wasm/worker-seams-api-key-request.html)
- [Token refresh racing with logout](diagrams/mapi-workers-wasm/worker-seams-refresh-logout.html)

## Tenant isolation and project storage

- [Tenant routing and data ownership](diagrams/tenant-isolation/mapi-tenant-routing-and-data-ownership.html)
- [Project relocation and writer handoff](diagrams/project-storage/mapi-project-relocation-state-machine.html)
- [Point-in-time recovery](diagrams/project-storage/mapi-point-in-time-recovery-swimlane.html)

## Issuer migration

- [Nextgen-to-Hydra issuer transition](diagrams/issuer-transition/mapi-nextgen-to-hydra-issuer-transition.html)
