# 0005 · Product requirements

## Outcome

Prove current-state authorization, revoked and expired denial, scoped session inventory, and durable logout convergence in the local contract.

## In scope

Uncached WhoAmI, per-session DO fence, per-project session inventory, expiry, disable/re-enable, ambiguous logout and repeatable cleanup intent.

## Out of scope

Hosted grant race, Hydra issuer cutover, offline JWT invalidation outside the adopted TTL model and production single-writer migration are excluded.

## Release criteria

- [ ] The first live read after a direct revoke denies the target and preserves an unrelated session. Unavailable has a distinct closed response.
- [ ] Inventory has exact scoped membership and empty results. Replay/restart leaves one durable cleanup intent and no stale release.
- [ ] Record distinct unauthenticated and unavailable results and the active MaPi-observed inventory boundary. Broader stock inactive inventory and concurrency-sensitive pagination have separate coverage under #330.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A live session and logout contract for hosted browser and Hydra tests, plus local restart and inventory evidence.

## Disposition

Hand off the proved local scope. A different credential reader or assurance policy needs a new comparison before release.

[#219](https://github.com/aRustyDev/MaPi/issues/219) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#92](https://github.com/aRustyDev/MaPi/issues/92)
