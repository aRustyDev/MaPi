# Talos Admin · Prototype SPEC

**First needed as a contract at Prototype.** The private MaPi Owner and Authority candidate profiles can exercise Admin’s responsibilities together. Separate the facade into its own private serving Worker at MVP.

[PoC](../../00-poc/workers/admin.md) → **Prototype** → [MVP](../../02-mvp/workers/admin.md) → [Production](../../../../../../docs/src/talos/workers/admin.md)

## Stage contract

Replace the PoC project token with a project-, principal- and action-scoped authorization fixture. Model two distinct paths. List and detail use an approved bounded read projection. Issue, rotate, revoke and rotation receipt lookup require an owner-prepared command. Binding a receipt lookup to its initiating principal and predecessor protects rotation history. The owner must recheck the current route and grant projection after the policy evaluation returns.

## Callers, bindings and state

The protected operator calls the candidate intake. MaPi Owner owns the session, CSRF check for writes, scoped policy decision, pending nonce and settlement barrier. Authority owns the journal, terminal disposition and any cancellation tombstone. Bind the client issue request ID to the requester and normalized arguments. Bind the separate owner nonce to one command. On an uncertain reply, hold the barrier, inspect that nonce, and settle once the primary proves the outcome. The facade keeps no durable state. Isolate any hosted fixtures and enable the [deployed telemetry baseline](../../../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation).

## Qualification for MVP

Exercise missing and wrong-action grants, changed policy during evaluation, foreign receipt reads, request-ID conflicts and lost issue/rotation replies. Check one commit, metadata-only replay, and no disclosure to another principal. Race cancellation against delayed execute and show one durable disposition. W-002’s hosted response-loss case needs matching candidate evidence. Before accepting the MVP split, repeat affected cases through the actual protected intake, `MAPI_ADMIN_OWNER` and `TALOS_MANAGEMENT` bindings.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#lifecycle-intent-and-inventory) · [Owning task](../../../delivery/implementation-tasks.md#task-admin-inventory) · [Stage gate](../../../delivery/implementation-tasks.md#gate-prototype)
