# C-002 Scoped browser and session admission in Kratos Prototype

[Inventory row](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/01-prototype.md)

## Delivery

- Freeze the MaPi browser-to-Kratos flow contract.
- Verify fresh session reads and scoped session inventory at the Kratos boundary.

## Builds on

[E-02](../../docs/assessment.md#e-02) · [E-05](../../docs/assessment.md#e-05) · [E-06](../../docs/assessment.md#e-06). Existing #142 and #143 provide implementation and hosted acceptance.

## Implementation steps

1. Define the MaPi browser ingress contract, flow ID, cookie, CSRF, origin, return target and sanitized UI node mapping for the pinned ZITADEL frontend. Record supported alias and native-route differences before the official component integration.
2. Extend the contract harness around identity state, session expiry, cache bypass, public self-session listing and private identity session listing. Define front-door responses for bad credentials versus unavailable authority.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004). Run the named normal browser and rejection fixtures. Verify the form carries a bound flow, error outcomes retain UI meaning, and unsafe requests create no session or handoff.
  - **Complete official password sign-in**. The flow creates one session in the right project. Browser state, CSRF, response error shape and return host match the adapter matrix.
  - **Reject the alias and cross-project variants**. The declared 4xx or controlled restart is observed without forwarding private routes, consuming the valid foreign flow, or issuing a session.
- [W-005](../../docs/github-issues.md#w-005). Run the matrix against two projects and observe exact positive/negative scope, list membership and pagination independently of point WhoAmI. The existing integration work owns the hosted Hydra race.
  - **Check current session outcomes without cache**. The live read grants only an active matching session. Revoked, expired and foreign produce no grant. Adapter distinguishes unauthenticated from unavailable and follows the private response contract.
  - **Repeat browser logout after a lost response**. The original session cannot return to active. Repeated logout creates no new authority or duplicate cleanup intent. Neighboring sessions remain usable.
  - **Read self-session and private identity lists**. The self-list excludes the current session and can return an empty array while WhoAmI succeeds. A known zero-session identity has an empty list. Filters and pagination expose only expected IDs in its own project.
  - **Race disable and re-enable against session work**. No stale allow or new credential escapes after the fence. Release semantics preserve already emitted results as historical. Recovery requires a fresh session and neighboring identities remain active.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004) · after [W-001](../../docs/github-issues.md#w-001), [W-003](../../docs/github-issues.md#w-003) · Existing related work [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147).
- [W-005](../../docs/github-issues.md#w-005) · after [W-003](../../docs/github-issues.md#w-003), [W-004](../../docs/github-issues.md#w-004) · Existing related work [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143).

Open question. BFF flow fields, cookie scope and failure distinctions.

## Other milestones for this item

[Kratos MVP](../../phase/02-mvp/c-002-browser-adapter.md)
