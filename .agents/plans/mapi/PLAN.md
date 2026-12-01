# Engineering plan

## Ownership and data flow

```mermaid
flowchart LR
    Browser["Browser and relying parties"] --> Edge["MaPi routing Worker"]
    Edge --> Frontend["ZITADEL login and Console assets"]
    Edge --> Adapter["Project-bound MaPi adapters"]
    Adapter --> Owner["Project control and audit owner"]
    Adapter --> Hydra["Hydra issuer"]
    Adapter --> Kratos["Kratos identities and sessions"]
    Adapter --> Keto["Keto scoped resource decisions"]
    Adapter --> Talos["Talos machine key authority"]
    Owner --> SQLite["Durable Object SQLite"]
    Hydra --> GrantDB["Hydra PostgreSQL"]
    Kratos --> IdentityDB["Kratos PostgreSQL"]
    Keto --> PolicyDB["Keto PostgreSQL candidate"]
    Talos --> KeyDB["Selected Talos edition and store"]
```

The ingress Worker binds the verified origin, tenant, principal, operation and current authority before dispatch. ZITADEL serves browser assets and renders results. Hydra owns issue, refresh, signing and grant state. Kratos owns identity, credential mutation and live sessions after the approved switch. Keto decides scoped resource permissions behind the MaPi adapter. Talos authenticates machine credentials. MaPi project-owned writes and audit remain with the rightful owner. Use cache-disabled reads wherever a decision requires current state. Verify transaction affinity and migration/runtime role separation on the exact hosted database paths. [Conversion map](docs/conversion-map.md) · [Cloudflare Hyperdrive query caching](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/)

## Critical path

1. Freeze the exact component pins, authority choices and supported surface. Close the browser contract seams before accepting combined evidence. Workstream baseline and scoped fixture work can proceed concurrently. [Application baseline](milestone/00-poc.md) · [Runtime and ownership](milestone/01-prototype.md)
2. Qualify Hydra with the existing Nextgen session authority first. Use a separate staged candidate to integrate Kratos after the approved ownership and session decision. Exercise both project origins with the real ZITADEL component and independent RP, including lost replies and scoped revocation. [Hosted pilot](milestone/02-mvp.md)
3. Wire Console identity projections and Keto-backed delegation to the authority results. Verify Talos machine ingress with Oathkeeper disabled and a separate resource permission result. A valid key cannot bypass the permission adapter. [Console and machine ingress](milestone/03-parity.md)
4. Freeze the full release composition in [#185](https://github.com/aRustyDev/MaPi/issues/185). Review distribution and maintenance in [#186](https://github.com/aRustyDev/MaPi/issues/186) in parallel. Use the qualification and recovery evidence gates to complete [#187](https://github.com/aRustyDev/MaPi/issues/187) and [#188](https://github.com/aRustyDev/MaPi/issues/188). The [#189](https://github.com/aRustyDev/MaPi/issues/189) decision consumes those results and the versioned handoffs. [Production milestone](milestone/04-production.md)

## Composed acceptance

- Run actual login, reload, logout and refresh against two isolated origins. Compare advertised discovery, RP behavior, cookie and CSRF gates. For an acknowledged revoke, stale browser or grant outcomes cannot restore current access. Preserve the separate expiry policy for already issued offline tokens.
- For Console, start with distinct tenants and a zero-child user. Assert exact list membership and cursor behavior, then test detail, optional expansion denial, grant mutation, a lost reply and post-revoke denial against authority readback. Keep sign-in project and managed project distinct.
- For machine ingress, vary key validity, scope and resource decision independently. Exercise stale, foreign, revoked and unavailable outcomes. For denial or uncertainty, verify zero protected dispatch. Test API-key admin, OAuth and signed webhook boundaries separately when in the release ledger.
- Qualify the exact full candidate with measured frontend and authority outcomes, a hot project and ordinary tenants, private backend timings and bounded background work. Track resource pressure and redact sensitive browser or service data. Distinguish component observations from the integrated result.
- Exercise fenced restore across the selected domains. Independently record successful writes and revocations after a backup, induce the scoped failure, reconcile using authoritative records, verify negative access and reopen only under a current authority. Keep frontend rollback compatible with durable state and retire old writers before promotion.

[Source specification](docs/source-spec.md) · [Telemetry](docs/telemetry.md) · [Recovery objectives and acceptance](docs/recovery.md) · [Exact issue links](docs/workstream-dependencies.md)
