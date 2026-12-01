# C-003 Network authority and contract verification in Kratos Prototype

[Inventory row](../../CAPABILITIES.md#c-003) · [Milestone](../../milestone/01-prototype.md)

## Delivery

- Define and verify the Kratos identity ownership and schema contract.
- Freeze the MaPi browser-to-Kratos flow contract.
- Verify fresh session reads and scoped session inventory at the Kratos boundary.

## Builds on

[Kratos PoC plan](../../phase/00-poc/c-003-scope-and-parity.md) · [E-02](../../docs/assessment.md#e-02) · [E-04](../../docs/assessment.md#e-04) · [E-05](../../docs/assessment.md#e-05) · [E-09](../../docs/assessment.md#e-09). Pinned client and candidate, trustworthy tenant lookup.

## Implementation steps

1. Make a verified MaPi project route derive one Kratos network/database ownership scope and a versioned identity schema. Specify a stable mapping from MaPi identity to Kratos identity and persist versioned mutation keys with each committable scoped administrative operation.
2. Define the MaPi browser ingress contract, flow ID, cookie, CSRF, origin, return target and sanitized UI node mapping for the pinned ZITADEL frontend. Record supported alias and native-route differences before the official component integration.
3. Extend the contract harness around identity state, session expiry, cache bypass, public self-session listing and private identity session listing. Define front-door responses for bad credentials versus unavailable authority.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003). Compare two projects with the same external identifiers, repeat one mapping operation after an ambiguous response, and verify stable owner, conflict behavior and cardinality from direct scoped inspection.
  - **Retry a scoped operator mutation**. The matching scoped retry returns the original identity and one receipt. Different body conflicts, other owners receive independent outcomes and no cross-project identity.
  - **Reject the invalid identity schema**. Return the classified schema error and leave identities and ownership mappings unchanged.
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

- [W-003](../../docs/github-issues.md#w-003) · after [W-001](../../docs/github-issues.md#w-001), [W-002](../../docs/github-issues.md#w-002) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#138](https://github.com/aRustyDev/mapi/issues/138), [#147](https://github.com/aRustyDev/mapi/issues/147).
- [W-004](../../docs/github-issues.md#w-004) · after [W-001](../../docs/github-issues.md#w-001), [W-003](../../docs/github-issues.md#w-003) · Existing related work [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147).
- [W-005](../../docs/github-issues.md#w-005) · after [W-003](../../docs/github-issues.md#w-003), [W-004](../../docs/github-issues.md#w-004) · Existing related work [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143).

Open question. Retained route and isolation behavior across candidates.

## Other milestones for this item

[Kratos PoC](../../phase/00-poc/c-003-scope-and-parity.md) · [Kratos MVP](../../phase/02-mvp/c-003-scope-and-parity.md)
