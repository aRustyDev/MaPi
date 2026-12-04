# F-002 Password and browser self-service in Kratos Prototype

[Inventory row](../../FEATURES.md#f-002) · [Milestone](../../milestone/01-prototype.md)

## Delivery

- Freeze the MaPi browser-to-Kratos flow contract.

## Builds on

[Kratos PoC plan](../../phase/00-poc/f-002-password-browser.md) · [E-02](../../docs/assessment.md#e-02) · [E-03](../../docs/assessment.md#e-03). Pinned UI profile and approved #143 evidence.

## Implementation steps

1. Define the MaPi browser ingress contract, flow ID, cookie, CSRF, origin, return target and sanitized UI node mapping for the pinned ZITADEL frontend. Record supported alias and native-route differences before the official component integration.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004). Run the named normal browser and rejection fixtures. Verify the form carries a bound flow, error outcomes retain UI meaning, and unsafe requests create no session or handoff.
  - **Complete official password sign-in**. The flow creates one session in the right project. Browser state, CSRF, response error shape and return host match the adapter matrix.
  - **Reject the alias and cross-project variants**. The declared 4xx or controlled restart is observed without forwarding private routes, consuming the valid foreign flow, or issuing a session.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004) · after [W-001](../../docs/github-issues.md#w-001), [W-003](../../docs/github-issues.md#w-003) · Existing related work [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147).

Open question. Exact ZITADEL flow nodes and verifier capacity.

## Other milestones for this item

[Kratos PoC](../../phase/00-poc/f-002-password-browser.md) · [Kratos MVP](../../phase/02-mvp/f-002-password-browser.md)

The [local owner binding proof](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-owner-binding-local.md) covers scoped stock PostgreSQL lookup; Unicode normalization and hosted binding remain open.
