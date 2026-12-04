# Hydra ownership and execution boundaries

| Component | Owns | Interface |
| --- | --- | --- |
| Public MaPi Nextgen app | HTTP routing, project registry/owner, browser flow, sessions, scoped operator client provisioning | Public OAuth allowlist, login/consent, private `HydraSessionAuthority` |
| Private Hydra Worker | Pinned OAuth/OIDC handlers and allowlisted protocol and challenge operations | Named `HydraIssuer`; no general public admin surface |
| One SQLite Durable Object per canonical issuer | Client/key/grant/token state, schema, session/grant fences, receipt, terminal settlement and bounded cleanup | Typed private operations and synchronous storage transaction |
| Relying party | Correct OAuth state, S256 verifier, ID-token nonce and issuer/audience checks; verifier caching according to profile | Approved callback and enrolled online or offline verification |
| Independent recovery/operator authority | Revoke acknowledgments, custody, audit, writer transition proof, restore/reopen decisions | Scoped runbook, independently retained evidence and named reviewer |

A session or owner lookup is outside the Hydra SQLite transaction. The expected live result and exact issuer epoch are both needed for release. Public identity headers are untrusted. The issuer does not own mutable Nextgen sessions, and a staged app bootstrap does not direct public OAuth traffic into the issuer. [Source specification](../../mapi/hydra/docs/source-spec.md) · [Settlement design](../../../../docs/src/reports/hydra-mvp-settlement.md)

## Evidence and stop points

Treat local fault injection, hosted behavior and provider history as different observations with separate candidate fingerprints. An existing namespace needs reviewed prior-writer/event evidence before settlement promotion. Transaction receipts track unknown mint outcomes. Issuer routing and recovery hold are separate boundaries from provider deployment and production owner movement. Use [authorization profiles](../AUTH.md), [stage ordering](../PLAN.md), and [recovery contract](../../mapi/hydra/docs/recovery.md).
