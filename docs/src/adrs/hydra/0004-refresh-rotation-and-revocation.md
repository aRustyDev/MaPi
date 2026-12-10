---
status: accepted
date: 2026-12-08
---

# ADR 0004 · What should strict refresh reuse and revocation acknowledge?

## Context and Problem Statement

The local opaque candidate settled one mutation in both observed healthy reuse schedules. It released zero or one responses depending on whether authenticated reuse closed the grant before the final response decision. Issue #133 requires a single winning rotation and denial after a close that precedes release. [Local race evidence](../../../reports/hydra/refresh-replay-local.md) · [W-002 tracking](../../../../.agents/plans/hydra/docs/github-issues.md#w-002)

## Decision Drivers

Preserve zero reuse grace and final release fencing. Keep grant-level revocation scoped to the authenticated client. Acknowledge only the applicable durability level. Measure offline exposure separately.

## Considered Options

- Promise a single settled rotation mutation in a healthy race and zero or one released responses, depending on close order.
- Promise that a healthy competing refresh always releases exactly one response, while preserving immediate denial after closure.
- Add a replay grace window to make simultaneous refreshes more likely to succeed.

## Decision Outcome

On December 8, 2026 the project decision-maker selected one settled rotation with zero or one releases and issuer-local durable acknowledgment for MVP.

- Refresh tokens are opaque, single-use and scoped to the issuer, client and exact grant. Issue them only for consented `offline_access`. Each successor expires at most 24 hours from its mint and is usable only while the grant and bound Nextgen session remain eligible. Keep zero expiry and reuse grace. A refresh scope parameter may be omitted or repeat the exact granted scope set. Reject an explicit differing set as `invalid_scope`. Sign a new access token and ID token and rotate the refresh token as one eligible response under ADRs 0001 and 0002.
- One uncontested, eligible refresh succeeds. In a healthy race on the same predecessor, at most one rotation mutation commits and exactly one settles if the candidate receives a valid initial request. If authenticated reuse commits closure before final release, the buffered response is suppressed. The reuse and the suppressed response return token-free `400 invalid_grant` when the result is known. If the first response decision precedes closure, one response can release. Reuse still returns `400 invalid_grant` and closes that exact grant. Successor refresh and live access fail after the close. Count durable mutation, released decision and HTTP delivery separately. Unknown disposition or unavailable required authority returns token-free `503` and uses the original attempt for settlement.
- Revocation requires successful, issuer-scoped Basic client authentication before token lookup. Accept one nonempty `token` and an optional `token_type_hint`, treated as advisory. Find an exact owned access or refresh credential and commit closure of its grant before successful acknowledgement. Apply the bounded cleanup after the close. Owner-authenticated repeats, truly unknown inputs, and credentials owned by another client or issuer under healthy and complete lookup return the same empty `200`. Leave foreign grants unchanged. Test signed access revocation through the pinned credential path, including a modified token that retains the original signature segment. Knowing a signature segment alone cannot close the grant.
- Use the owner-local, durable close acknowledgement for the two-Worker signed MVP. Revocation must still establish local denial if Nextgen is unavailable. Missing mandatory lookup or close authority returns `503`. Under any separately approved journaled profile, a recognized pending close returns `503` until the exact B18 durable receipt is confirmed. The original close ID is retained through retries, and cleanup can neither erase pending state nor upgrade it to success. B20 and B21 admission and restore requirements apply where that stronger profile is enabled.
- Managed logout closes the session's applicable grants before credential-dependent session deletion and acknowledgement. Check a neighboring session as well as a neighboring grant. Online denial after close follows ADR 0002. A cached offline verifier may accept an otherwise valid JWT until its declared expiry.

### Consequences

Clients can observe zero token responses when replay closes the grant first. They need to serialize refresh and handle terminal `invalid_grant`. H16 can reuse the two observed schedules as test designs. Those local outcomes come from opaque-candidate evidence and need rerunning on the retained signed package.

### Confirmation

Score an uncontested refresh, both deterministic race schedules, an uncontrolled race, signed access and opaque refresh revocation, an outage during closure, response loss/retry, managed logout and neighbor isolation. Qualify pending B18, deleted active-row lookup, independent receipt and held replay separately at H20 for the stronger production promise. [Proposed conformance cases](0005-conformance-and-h16-gate.md#hydra-conformance-cases) · [Issuer revocation contract](../../hydra/workers/issuer.md)

## Pros and Cons of the Options

- **Zero or one release** honors close order and matches the retained local evidence. The client-visible success count is weaker than an exactly-one response guarantee.
- **Exactly one release** improves refresh availability during contention. It needs a new qualified design that preserves close-before-release safety and explicit approval of its observable order.
- **Replay grace** can reduce reauthentication after request races. It weakens replay detection and conflicts with the MVP zero-grace requirement.

## More Information

### Handoff before H16

The [RC1 case crosswalk](../../../reports/hydra/h16-entry.md#h08-receipt-crosswalk) records the exact SQLite settlement receipts for #133 and the REUSE/REVOKE fixture revision. Record named reviewers against the [H16 entry checklist](../../../../.agents/plans/hydra/adrs/README.md#h16-entry-checklist). H16 uses a separate signed candidate. Known close-first returns token-free 400 invalid_grant. An indeterminate outcome remains pending for original-attempt reconciliation.

[RFC 7009](https://www.rfc-editor.org/rfc/rfc7009.html) · [Issuer stateful release](../../hydra/stateful-release.md)
