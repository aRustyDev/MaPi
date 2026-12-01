# C-002 Browser adapter and authority contracts

[Inventory](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/01-login.md)

## Delivery

Verify the browser adapter against Kratos and Hydra on login, account eligibility and session races.

## Builds on

Use the [prior phase](../../phase/00-baseline/c-002-identity-adapter.md). Kratos and Hydra interface implementations.

## Implementation steps

1. Run the official component on two isolated HTTPS projects through the hosted login adapter and an independent Hydra relying party. Verify browser transitions, credential isolation, standard error and cancellation states and keyboard/mobile navigation. Reuse the login adapter issue and hosted RP evidence when artifacts match.
2. Exercise stale tabs, bfcache, cookie and CSRF expiry, revoked sessions, in-flight replies and backend unavailability on the composed browser candidate. Require authoritative readback or clear restart after an ambiguous handoff. Keep state owned by Kratos and Hydra.
3. Produce a supported journey matrix for signed-in profile, configured registration and any proposed passkey or recovery screen. Exercise the explicitly enabled set on the target adapter and hide unsupported actions. Record differences in return shapes and factor ownership. Scope expansion is an explicit product decision.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos. Return and session identity match the selected project. Cross-project calls fail. Error and cancel stay recoverable. Browser traces contain no backend or operator credential. Rendered branches and wire responses follow the selected policy. If concealment is required, known and unknown identifiers are indistinguishable in supported responses and timing stays within the reviewed acceptance budget.
- [W-005](../../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies. At most one authoritative session or grant outcome. Old replies do not repaint protected data after the revocation is observed. Recovery either rereads authorized state or restarts sign-in. New writes stop. In-flight outcomes are reconciled with the original authority. No queued mutation silently replays, no cached protected data hydrates, and valid fresh sign-in reads authoritative history.
- [W-006](../../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities. Supported actions show the approved validation and persisted readback. Unsupported actions have an explicit unavailable path. No browser-created parallel credentials.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos. Waits on [W-002](../../docs/github-issues.md#w-002) · [W-003](../../docs/github-issues.md#w-003). For hosted acceptance, the exact Hydra/Kratos composition and client adapter must be ready. Contract fixtures can run against isolated substitutes. [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143)
- [W-005](../../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies. Waits on [W-004](../../docs/github-issues.md#w-004). Verify authority-side revoke/grant behavior through the existing integration, then qualify browser effects here. [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143)
- [W-006](../../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities. Waits on [W-002](../../docs/github-issues.md#w-002) · [W-004](../../docs/github-issues.md#w-004). Limit hosted assertions to capabilities approved for the same Kratos-backed candidate. [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#143](https://github.com/aRustyDev/MaPi/issues/143)

**Open question** Same-origin API shapes and backend cancellation. **Delivery gate** Cross-authority acceptance in staging.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/c-002-identity-adapter.md) · [Frontend release and handoff](../../phase/03-release/c-002-identity-adapter.md)
