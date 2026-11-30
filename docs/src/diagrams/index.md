# MaPi diagram index

## Worker architecture and deployment

- [Workers and WebAssembly deployment](../../../diagrams/mapi-workers-wasm/deployment.html)
- [Worker call map](../../../diagrams/mapi-workers-wasm/worker-calls.html)
- [Worker seams and binding contracts](../../diagrams/mapi-workers-wasm/worker-seams.html)

## Tenant isolation and issuer transition

- [Tenant routing and data ownership](tenant-isolation/mapi-tenant-routing-and-data-ownership.html)
- [Nextgen-to-Hydra issuer transition](issuer-transition/mapi-nextgen-to-hydra-issuer-transition.html)

## OIDC and session lifecycle

- [OIDC login overview](../../../diagrams/mapi-workers-wasm/oidc-login.html)
- [OIDC login by Worker binding](../../diagrams/mapi-workers-wasm/worker-seams-oidc-login.html)
- [Token refresh](../../../diagrams/mapi-workers-wasm/token-refresh.html)
- [Browser and relying-party logout](../../../diagrams/mapi-workers-wasm/oidc-logout.html)
- [OAuth token revocation](../../../diagrams/mapi-workers-wasm/oauth-token-revocation.html)
- [Kratos session revocation](../../../diagrams/mapi-workers-wasm/kratos-session-revocation.html)
- [Token refresh racing with session revocation](../../../diagrams/mapi-workers-wasm/refresh-revocation-race.html)
- [Token refresh racing with logout by Worker binding](../../diagrams/mapi-workers-wasm/worker-seams-refresh-logout.html)

## API requests and integrations

- [API-key request with optional Oathkeeper](../../../diagrams/mapi-workers-wasm/api-key-request.html)
- [API-key request by Worker binding](../../diagrams/mapi-workers-wasm/worker-seams-api-key-request.html)
- [Admin API call](../../../diagrams/mapi-workers-wasm/admin-api.html)
- [Inbound webhook](../../../diagrams/mapi-workers-wasm/inbound-webhook.html)

## Project storage and recovery

- [Project relocation and writer handoff](project-storage/mapi-project-relocation-state-machine.html)
- [Point-in-time recovery swimlane](project-storage/mapi-point-in-time-recovery-swimlane.html)
