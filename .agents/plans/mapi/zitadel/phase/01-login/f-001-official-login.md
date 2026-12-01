# F-001 Official login and RP return

[Inventory](../../FEATURES.md#f-001) · [Milestone](../../milestone/01-login.md)

## Delivery

Prove the official browser journey reaches the correct Hydra RP under the selected Kratos session.

## Builds on

Use the [prior phase](../../phase/00-baseline/f-001-official-login.md). Pinned web component and backend handoff interface.

## Implementation steps

1. Run the official component on two isolated HTTPS projects through the hosted login adapter and an independent Hydra relying party. Verify browser transitions, credential isolation, standard error and cancellation states and keyboard/mobile navigation. Reuse the login adapter issue and hosted RP evidence when artifacts match.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos. Return and session identity match the selected project. Cross-project calls fail. Error and cancel stay recoverable. Browser traces contain no backend or operator credential. Rendered branches and wire responses follow the selected policy. If concealment is required, known and unknown identifiers are indistinguishable in supported responses and timing stays within the reviewed acceptance budget.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos. Waits on [W-002](../../docs/github-issues.md#w-002) · [W-003](../../docs/github-issues.md#w-003). For hosted acceptance, the exact Hydra/Kratos composition and client adapter must be ready. Contract fixtures can run against isolated substitutes. [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143)

**Open question** Login challenge and renderable error equivalence. **Delivery gate** Hosted adapter and issuer acceptance.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/f-001-official-login.md) · [Frontend release and handoff](../../phase/03-release/f-001-official-login.md)
