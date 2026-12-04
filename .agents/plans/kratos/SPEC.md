# Kratos system specification

## Contract sources

- Kratos OSS v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5` is the selected authority implementation. Stock v1.3.1 remains a differential control.
- Retain `@zitadel/components` 0.7.0 standalone module, SHA-256 `4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36`, for the stated password-browser profile.
- Resolve origin, organization, project, database, network, schema and generation before selecting a privileged Kratos operation. A browser field, cookie or bare identifier cannot establish a new ownership context.

## Ownership and availability

| Boundary | Authority and invariant |
| --- | --- |
| Browser and flow | ZITADEL renders the client. MaPi binds the external flow and cookie context. Kratos owns actual flow, credential and transaction semantics. |
| Persistence | PostgreSQL via cache-disabled Hyperdrive holds authoritative identities, credentials, flows and sessions. A separate migration owner changes the schema. SQLite DO is the bounded PoC alternative and stores coordination state under the pilot design. |
| Session | Read current session/identity state and expiry from Kratos. MaPi's per-session DO fence controls release and persists scoped cleanup intent. Failed authority reads deny access with typed unavailability. |
| OAuth and OIDC | MaPi owns login/consent integration. Hydra owns grants and token state. Cleanup acts on the trusted exact grant. Already released offline tokens follow their adopted TTL policy. |
| Operator | Authorized private binding reads permitted projected fields. Scope, deterministic sorting and cursor ownership are explicit. |
| Courier | PostgreSQL owns the job and code. Queue carries opaque wakeup. Bounded retry and confirmed or ambiguous provider outcome follow the approved delivery policy. |
| Recovery | Backup, WAL lineage and separately observed receipts establish retained acknowledged state. Reopening a scope requires a verified epoch and single writer. |

## Proof levels

Pin a source and artifact before comparing behavior. A local stock oracle, local workerd and live hosted proof are separately labeled. Check authoritative storage without printing row identifiers or sensitive values. A version-scoped observation needs its coverage limits documented. Confirm scope, deployment and cleanup directly.

[Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md) · [Kratos conversion map](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/conversion-map.md) · [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md) · [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
