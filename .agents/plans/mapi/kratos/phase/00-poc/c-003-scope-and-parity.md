# C-003 Network authority and contract verification in Kratos PoC

[Inventory row](../../CAPABILITIES.md#c-003) · [Milestone](../../milestone/00-poc.md)

## Delivery

- Record a Kratos version-differential contract fixture.

## Builds on

[E-02](../../docs/assessment.md#e-02) · [E-04](../../docs/assessment.md#e-04) · [E-05](../../docs/assessment.md#e-05) · [E-09](../../docs/assessment.md#e-09). Pinned client and candidate, trustworthy tenant lookup.

## Implementation steps

1. Freeze the stock v1.3.1 observation and compare it with OSS v26.2.0 using clean synthetic identities and identical browser clients. Save exact server/client pins, enabled strategies, normalized route results and baseline differences for the feasibility report.

## Acceptance evidence

- [W-001](../../docs/github-issues.md#w-001). Record a digest-backed fixture and replay instructions. The fixture distinguishes stock Kratos, the Wasm candidate and actual hosted evidence.
  - **Compare stock and candidate normal calls**. Retain the redirect and JSON outcomes, flow types, Cookie and CSRF contract, and any version difference in the ledger.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-001](../../docs/github-issues.md#w-001) · ready to start · Existing related work [#144](https://github.com/aRustyDev/mapi/issues/144).

Open question. Retained route and isolation behavior across candidates.

## Other milestones for this item

[Kratos Prototype](../../phase/01-prototype/c-003-scope-and-parity.md) · [Kratos MVP](../../phase/02-mvp/c-003-scope-and-parity.md)
