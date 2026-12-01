# C-004 Fault coverage, telemetry and release reversibility

[Inventory](../../CAPABILITIES.md#c-004) · [Milestone](../../milestone/01-login.md)

## Delivery

Capture lost response, revocation and feature-capability probes with redacted receipts.

## Builds on

Use the [prior phase](../../phase/00-baseline/c-004-evidence-lifecycle.md). Exact artifacts and synthetic fixtures.

## Implementation steps

1. Exercise stale tabs, bfcache, cookie and CSRF expiry, revoked sessions, in-flight replies and backend unavailability on the composed browser candidate. Require authoritative readback or clear restart after an ambiguous handoff. Keep state owned by Kratos and Hydra.
2. Produce a supported journey matrix for signed-in profile, configured registration and any proposed passkey or recovery screen. Exercise the explicitly enabled set on the target adapter and hide unsupported actions. Record differences in return shapes and factor ownership. Scope expansion is an explicit product decision.

## Acceptance evidence

- [W-005](../../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies. At most one authoritative session or grant outcome. Old replies do not repaint protected data after the revocation is observed. Recovery either rereads authorized state or restarts sign-in. New writes stop. In-flight outcomes are reconciled with the original authority. No queued mutation silently replays, no cached protected data hydrates, and valid fresh sign-in reads authoritative history.
- [W-006](../../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities. Supported actions show the approved validation and persisted readback. Unsupported actions have an explicit unavailable path. No browser-created parallel credentials.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-005](../../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies. Waits on [W-004](../../docs/github-issues.md#w-004). Verify authority-side revoke/grant behavior through the existing integration, then qualify browser effects here. [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143)
- [W-006](../../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities. Waits on [W-002](../../docs/github-issues.md#w-002) · [W-004](../../docs/github-issues.md#w-004). Limit hosted assertions to capabilities approved for the same Kratos-backed candidate. [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#143](https://github.com/aRustyDev/MaPi/issues/143)

**Open question** Hosted observability and rollback compatibility. **Delivery gate** Reconcile authoritative reads before manual sign-off.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/c-004-evidence-lifecycle.md) · [Hosted Console and scoped administration](../../phase/02-console/c-004-evidence-lifecycle.md) · [Frontend release and handoff](../../phase/03-release/c-004-evidence-lifecycle.md)
