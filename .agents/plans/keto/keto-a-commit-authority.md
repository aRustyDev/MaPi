# Keto MVP workstream A · Commit authority and revocation

The SQLite-backed MaPi project owner verifies current authorization in the transaction that commits a grant and its success audit. Terra 6.1 takes A1 and A2, starting in parallel with receipts and Admin listing. Sol 6.2 takes A3 in the first hosted slot. [Owner commit gate #67](https://github.com/aRustyDev/MaPi/issues/67) · [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148)

## Stages

- [A1. Map the owner commit check](stages/a1-map-owner-commit-check.md) — Trace current authority through the owner transaction and map local coverage.
- [A2. Verify local commit behavior](stages/a2-verify-local-commit-behavior.md) — Verify revocation, audit counts, session validity, and CSRF in the local fixture.
- [A3. Record hosted qualification](stages/a3-record-hosted-qualification.md) — Record candidate-specific evidence in the first private staging slot.

[Merged fixture #377](https://github.com/aRustyDev/MaPi/pull/377) · [Earlier hosted baseline #360](https://github.com/aRustyDev/MaPi/pull/360) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
