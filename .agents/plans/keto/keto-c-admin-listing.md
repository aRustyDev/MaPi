# Keto MVP workstream C · Admin listing and cursors

Every `listProjectAdmins` page uses current Keto authority and the project owner’s indexed read. A signed continuation identifies the authorized view it can resume. Terra 6.1 takes C1 and C2 in one isolated checkout. Sol 6.2 owns C3. Start C1 alongside authority and receipts. [Listing contract #207](https://github.com/aRustyDev/MaPi/issues/207) · [Implementation #380](https://github.com/aRustyDev/MaPi/pull/380) · [Predecessor #367](https://github.com/aRustyDev/MaPi/pull/367)

## Stages

- [C1. Qualify per-page authorization and membership](stages/c1-qualify-per-page-authorization.md) — Verify per-page authorization, ordered membership, and empty-list behavior.
- [C2. Qualify signed continuation and restart behavior](stages/c2-qualify-signed-continuation.md) — Verify cursor binding and the client-visible restart response.
- [C3. Qualify the list contract on the composed candidate](stages/c3-qualify-hosted-list-contract.md) — Qualify list and continuation behavior on the reviewed private candidate.

[Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
