# F-002 Session status, browser lifecycle and logout

[Inventory](../../FEATURES.md#f-002) · [Milestone](../../milestone/01-login.md)

## Delivery

Prove browser state, one-time handoff, logout and active or revoked session behavior in two separate projects.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Kratos session and Hydra revocation contracts.

## Implementation steps

1. Run the official component on two isolated HTTPS projects through the hosted login adapter and an independent Hydra relying party. Verify browser transitions, credential isolation, standard error and cancellation states and keyboard/mobile navigation. Reuse the login adapter issue and hosted RP evidence when artifacts match.
2. Exercise stale tabs, bfcache, cookie and CSRF expiry, revoked sessions, in-flight replies and backend unavailability on the composed browser candidate. Require authoritative readback or clear restart after an ambiguous handoff. Keep state owned by Kratos and Hydra.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos. Return and session identity match the selected project. Cross-project calls fail. Error and cancel stay recoverable. Browser traces contain no backend or operator credential. Rendered branches and wire responses follow the selected policy. If concealment is required, known and unknown identifiers are indistinguishable in supported responses and timing stays within the reviewed acceptance budget.
- [W-005](../../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies. At most one authoritative session or grant outcome. Old replies do not repaint protected data after the revocation is observed. Recovery either rereads authorized state or restarts sign-in. New writes stop. In-flight outcomes are reconciled with the original authority. No queued mutation silently replays, no cached protected data hydrates, and valid fresh sign-in reads authoritative history.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos. Waits on [W-002](../../docs/github-issues.md#w-002) · [W-003](../../docs/github-issues.md#w-003). For hosted acceptance, the exact Hydra/Kratos composition and client adapter must be ready. Contract fixtures can run against isolated substitutes. [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143)
- [W-005](../../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies. Waits on [W-004](../../docs/github-issues.md#w-004). Verify authority-side revoke/grant behavior through the existing integration, then qualify browser effects here. [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143)

**Open question** Cross-tab state and ambiguous replies. **Delivery gate** Session and grant epoch proof.

## Related milestones

[Frontend release and handoff](../../phase/03-release/f-002-browser-session.md)
