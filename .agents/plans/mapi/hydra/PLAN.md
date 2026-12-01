# Hydra engineering plan

## Selected path

A public Worker resolves the issuer origin and project, forwards an allowlisted operation to a private Hydra Go/Wasm engine, and delegates login/consent to the existing Nextgen session authority. The engine uses a request-scoped Go-to-Worker PostgreSQL bridge through Hyperdrive. The Durable Object owns session admission, attempt state, release and cleanup generation. PostgreSQL owns the grant transaction and its receipt. Session and recovery evidence must match the issuer, project, session, grant and candidate.

```mermaid
flowchart LR
    RP["Browser and relying party"] --> Ingress["MaPi issuer Worker"]
    Ingress --> Session["Nextgen session authority"]
    Ingress --> Engine["Private Hydra Go/Wasm Worker"]
    Engine --> PG["Hyperdrive → PostgreSQL"]
    Engine --> Fence["Session fence in DO SQLite"]
    Fence --> Engine
    Recovery["Independent recovery authorities"] --> Ingress
    Recovery --> Fence
```

1. Authorization routes through the registered issuer and private engine. Login and consent use the bound session and private challenge operations. The code is bound to the verified session before the RP sees the redirect.
2. Token exchange and refresh validate client and grant, admit one attempt, write the token operation and receipt in PostgreSQL, then verify live session and the final release fence before returning credentials. The cookie stays transient. Token responses are never a durable retry payload.
3. Logout closes admission before session mutation. Recovery or ambiguous settlement uses the existing receipt and independent authorities. Bounded object alarms resume scoped cleanup. Held and unknown outcomes keep their original IDs until settlement.
4. Rollout keeps the existing issuer URL, one credential authority and a defined verifier/key window. Recovery, cutover and rollback require explicit reconciliation evidence before promotion or reopening. [Recovery](docs/recovery.md)

## Critical path

- Retain the Phase 0 evidence and the accepted decision. Start candidate work from [#132](docs/existing-work.md#issue-132) and the current integration PR. Connect its evidence to the exact build gate.
- Require the same candidate for [#133](docs/existing-work.md#issue-133) and [#134](docs/existing-work.md#issue-134). The versioned profile check catches discovery drift and ties each release assertion to a named case. Keep runtime/reliability and recovery preparation moving in parallel.
- Close hosted performance and staging rollback, operational security and the independent recovery prerequisites on their existing issues. Qualify emergency key behavior for online and offline verifiers and close or explicitly disposition staging reliability. The issuer packet supplies the evidence for application release review.
- Keep review evidence labeled upstream, local workerd, hosted synthetic or independently administered rehearsal. Any later authorization to change live routing, issuer ownership or production reopen state is outside this planning and publication work.

[Public contracts](docs/source-spec.md) · [Telemetry](docs/telemetry.md) · [Issue index](docs/github-issues.md)
