# W-002-C · Verify hosted trusted Admin response loss

W-002 / W-002-C · Prototype · [#195](https://github.com/aRustyDev/MaPi/issues/195)

**Execution scope** Private synthetic staging

**Evidence at the planning snapshot** Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay.

**Dispatch** REUSE · hosted #195. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Use real synthetic Admin sessions and the dedicated project-scoped lifecycle grant on the approved isolated hosted profile.

[README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/talos-admin/README.md) · [talos-private-staging.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-private-staging.md) · [#195](https://github.com/aRustyDev/MaPi/issues/195)

## Goals

- Verify response loss for issue, rotation and revoke with the exact hosted owners and verify retirement.

## Non-goals

- Public deployment, ad hoc grant creation on another environment and primary-loss recovery

## Prerequisites

- Accepted predecessor handoffs [W-002-B](../../../phase/0002-lifecycle-replay/prompts/goal-b-review-admin-authorization.md).
- Require exact versions, two protected synthetic projects, verified local relays, approved mutation window and cleanup authority. Reuse already-accepted equivalent evidence when applicable.
- Use the closed #195 report for its two synthetic projects, three real Admin sessions, dedicated grants and exact deployment. Repeat only if a changed boundary invalidates that proof.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Preflight the private bindings, capability scope, journal and real Admin sessions. Run the documented response-loss cases in controlled order.
2. Compare same-owner replay, another Admin, cross-project reuse and the first verification after acknowledged revoke. Confirm the two-rotation race yields exactly one active successor.
3. Recover ambiguous intents, retire disposable keys and clear temporary grants. Record resulting generations, outcome counts and approved redacted evidence.

## Acceptance criteria

- [ ] Real scoped Admin replay identifies the same committed operation, reveals no repeated secret and preserves deny after revoke.
- [ ] Journals prove retirement and grant removal. Protected before/after versions match.
- [ ] After socket loss, recover issue ID and Location without a secret, retain exactly one rotation successor, and observe 409 and verification denial on repeat revoke. Verify one measured success audit per operation, session logout, key retirement and grant withdrawal.

## Failure criteria

- Unexpected permission success or repeated disclosure fails the contract. A stale deployment, missing case or unresolved fixture leaves qualification on hold.

## Example

If a relay dies after issuing a key, recover the original audited intent through the same approved scope before considering another issue.

## Outputs and stop point

Deliver hosted replay record, private cleanup journal and sanitized disposition.

Accept the scoped hosted record on matching evidence. An ambiguous intent or incomplete cleanup stays fenced for reconciliation.

Eligible dependent stages after acceptance [W-004-A](../../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md), [W-005-A](../../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).

## Copyable agent prompt

```text
Run stage W-002-C for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Verify hosted trusted Admin response loss. Lane: Private synthetic staging.
Workstream: W-002 / GitHub #195. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · hosted #195.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Use real synthetic Admin sessions and the dedicated project-scoped lifecycle grant on the approved isolated hosted profile.

Goals:
- Verify response loss for issue, rotation and revoke with the exact hosted owners and verify retirement.

Out of scope:
- Public deployment, ad hoc grant creation on another environment and primary-loss recovery

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-002-B.
- Require exact versions, two protected synthetic projects, verified local relays, approved mutation window and cleanup authority. Reuse already-accepted equivalent evidence when applicable.
- Use the closed #195 report for its two synthetic projects, three real Admin sessions, dedicated grants and exact deployment. Repeat only if a changed boundary invalidates that proof.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Preflight the private bindings, capability scope, journal and real Admin sessions. Run the documented response-loss cases in controlled order.
2. Compare same-owner replay, another Admin, cross-project reuse and the first verification after acknowledged revoke. Confirm the two-rotation race yields exactly one active successor.
3. Recover ambiguous intents, retire disposable keys and clear temporary grants. Record resulting generations, outcome counts and approved redacted evidence.

Acceptance:
- Real scoped Admin replay identifies the same committed operation, reveals no repeated secret and preserves deny after revoke.
- Journals prove retirement and grant removal. Protected before/after versions match.
- After socket loss, recover issue ID and Location without a secret, retain exactly one rotation successor, and observe 409 and verification denial on repeat revoke. Verify one measured success audit per operation, session logout, key retirement and grant withdrawal.

Failure conditions:
- Unexpected permission success or repeated disclosure fails the contract. A stale deployment, missing case or unresolved fixture leaves qualification on hold.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Hosted replay record, private cleanup journal and sanitized disposition.
Stop point: Accept the scoped hosted record on matching evidence. An ambiguous intent or incomplete cleanup stays fenced for reconciliation.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
