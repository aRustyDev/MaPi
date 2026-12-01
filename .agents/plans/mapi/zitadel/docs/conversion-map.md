# Conversion map

| Boundary | Existing source or proof | Target ownership and open check |
| --- | --- | --- |
| Asset and navigation | Official login module and React/Vite Console, native CSP and SPA routing, MaPi Static Assets proofs | Workers Static Assets for hashed assets and explicit Worker routing for Console documents. Compare redirect, MIME, CSP, no-store and mixed-version promotion. |
| Login start, view, submit and exchange | Generated API plus native handlers and a narrow same-origin MaPi flow proxy | Browser adapter in MaPi Workers talks to trusted Hydra/Kratos integration. Preserve supported request/result shapes and prove cross-origin and handoff ownership. |
| Session, CSRF, logout and account | Native session service and browser SDK cache, old project SQLite authority | Kratos owns identity, factors and session. Hydra owns linked grants and issuer behavior. MaPi projects relevant state and rejects stale protected UI or ambiguous success. |
| Console bootstrap and tenant selection | Native runtime metadata and local origin registry proofs | Resolve current trusted origin and project route in Worker. Serve innocuous runtime metadata with no-store and treat selected managed project as a distinct backend permission check. |
| Users and delegated administrators | React Console list, detail, add and remove actions, native APIs | MaPi admin adapters and Keto decide and return scoped outcomes. Kratos identity storage remains authoritative. Observe display/cache changes after permission loss. |
| API keys | Talos rollout issues and a separate MaPi ingress boundary | Talos owns capability and secrets. Timebox Console UI scope. Retain API-only when frontend rollout has no approved screen. |
| Operational signals and rollback | Worker diagnostics, browser proofs, separately owned recovery | Correlate browser, Workers and owner statuses. Frontend rollback changes only the versioned UI/adapter release and consumes current backend state. |

Authoritative data belongs to its existing owner. Keep tenant validation and denied outcomes in the Worker and owner path. An existing Durable Object registry can coordinate route identity. KV or public cache is appropriate for eligible immutable metadata only. Record any need for a server-only fallback through the adoption owners. [Cloudflare storage choices](https://developers.cloudflare.com/workers/platform/storage-options/) · [Kratos browser flows](https://www.ory.com/docs/kratos/self-service/flows/user-login) · [MaPi dependency register](existing-work.md)
