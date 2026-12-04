# 0005 · Technical specification

## Contract

Prove current-state authorization, revoked and expired denial, scoped session inventory, and durable logout convergence in the local contract. A release requires fresh Kratos session/identity state and the current MaPi scope. Acknowledged MaPi logout establishes durable close and cleanup intent. Direct Kratos revoke is observed on the next live authority read.

## Scope and preconditions

Uncached WhoAmI, per-session DO fence, per-project session inventory, expiry, disable/re-enable, ambiguous logout and repeatable cleanup intent.

0003 owner and generation rules, 0004 browser flow, two local scope fixtures and controls for invalid and unavailable authority. Pin the authority and release policy, trusted owner/generation, expiry clock and independent stock Admin observer.

## Observable behavior

- The first live read after a direct revoke denies the target and preserves an unrelated session. Unavailable has a distinct closed response.
- Inventory has exact scoped membership and empty results. Replay/restart leaves one durable cleanup intent and no stale release.
- Record distinct unauthenticated and unavailable results and the active MaPi-observed inventory boundary. Broader stock inactive inventory and concurrency-sensitive pagination have separate coverage under #330.

## Denial and failure boundary

Treating cached, missing or unavailable state as active, using a bare session ID as tenant scope, or acknowledging logout without a durable intent blocks qualification. Hosted grant race, Hydra issuer cutover, offline JWT invalidation outside the adopted TTL model and production single-writer migration are excluded.

## Reference scenario

An expired row can remain marked active in storage. The authority denies it because expiry is checked separately.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Local Prototype evidence and requirements](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/01-prototype.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Prototype session inventory coverage](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-prototype-browser-sessions.md#remaining-gaps)
