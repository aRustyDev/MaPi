# Kratos authority and credential references

**Component owner** aRustyDev owns the port, pinned builds and security updates under the recorded private staging decision. Use only the references and role scopes authorized for the active stage. Keep credential values in their approved store.

| Operation | Credential or profile | Scope and handling |
| --- | --- | --- |
| Read GitHub plans and evidence | Authorized GitHub identity for aRustyDev/MaPi | Read current issue and PR state. A write operation follows the current session's authorization. |
| Cloudflare read, stage or diagnostic | Authorized Woven staging Wrangler or Cloudflare profile | Check the account, Worker name, environment, active version and binding role. Use read-only access for metadata when available. Keep tokens out of Markdown, command arguments and captures. |
| Neon staging provisioning | Approved Woven Neon provisioning reference in 1Password | Only the existing Woven Neon project and named staging databases. Verify project, role and requested mutations before use. |
| Primary database roles | Approved primary staging database role reference in 1Password | Separate migration, runtime and readback duties. Verify hostname and certificate with the pinned CA. Supply credential values privately to the intended process. |
| Secondary database roles | Approved secondary staging database role reference in 1Password | Use the secondary binding and roles only. Refresh the existing role record before any change. |
| Synthetic bootstrap and operator | Lane-specific Stage A 1Password references | Scope registry, browser, and operator bindings are separate. Use the corresponding lane and least-privileged role. Keep local runners on loopback. |
| Stable engine cryptography | Existing per-lane `KRATOS_SECRET` through Worker secret bindings | Preserve existing secret identity through routine staging rollouts. Rotation and continuity require their own plan and verifiable rollback. |
| Courier sending | Approved test sender and recipient policy referenced by #147 or a specific project decision | Use a synthetic recipient, approved provider and reviewed suspension/ambiguity policy. |
| Recovery or cutover | Named operator and separately recorded authorization | Fence real authority movement, destructive production operations and public activation until expressly authorized. |

Use a private ephemeral process environment or approved secret handoff. Redact values, cookies, tokens, DSNs, direct data exports and connection strings. No credential discovery or retrieval was needed to write these plans.

[Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md) · [Private staging runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md) · [Boundaries](refs/boundaries.md)
