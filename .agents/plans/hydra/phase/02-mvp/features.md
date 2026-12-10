# Hydra MVP features

Two named Workers with the private Issuer and real Nextgen authority plus owner-local cleanup. Complete the versioned signed profile on two isolated hosted origins with independent JS and Go RPs. Match exact modules, assets, bindings, namespace and test receipts. Measure hosted load and fault behavior.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Authorization, Nextgen login and consent](f-001-authorization-and-consent.md) | Freeze browser routes, consent choices and the privately bound challenge contract in the approved issuer profile. |
| [F-002 Authorization-code and refresh grants](f-002-code-and-refresh.md) | Require exact client authentication, PKCE, grant type and token endpoint outcomes under the selected profile. |
| [F-003 Discovery, claims, userinfo and signing keys](f-003-issuer-keys-and-discovery.md) | Qualify two-project discovery, claims, signed tokens and normal key overlap. Make userinfo support explicit. |
| [F-004 Logout and grant-scoped revocation](f-004-logout-and-revocation.md) | Make live versus offline revocation behavior explicit and test the adjacent grant. |
| [F-005 Project isolation and private OAuth client state](f-005-project-client-boundaries.md) | Test issuer, client, key and data isolation using independent RPs and repeated IDs across projects. |
| [C-001 Hydra Wasm runtime and provenance](c-001-workers-runtime-and-provenance.md) | Fit the complete SQLite-backed Worker release bundle and bind protocol and runtime results to its exact candidate identity. [Build and size work](sqlite-issuer.md#1-deployable-size-and-provenance) |
| [C-002 Private ingress and authoritative session adapter](c-002-private-binding-and-session-authority.md) | Use the existing Nextgen session authority contract with the SQLite issuer. Qualify registered project routing, private challenge handling, live Nextgen reads, and the logout boundary. [Nextgen integration work](sqlite-issuer.md#2-nextgen-session-integration) |
| [C-003 Durable mint release, settlement and cleanup](c-003-token-release-fencing.md) | Bind deterministic race and restart cases to the released contract. Write the Hydra grant mutation and its attempt receipt in one issuer DO transaction, with the final epoch check before response release. [Release and cleanup work](sqlite-issuer.md#2-nextgen-session-integration) |
| [C-004 JWKS, relying-party verification and conformance](c-004-issuer-verification.md) | Require claim, key, capability and conformance assertions per issuer and client. |

[Cross-phase feature tracks](../../delivery/index.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md)
