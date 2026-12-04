# W-004-A · Verify synchronous expiry and revocation

W-004 / W-004-A · Prototype · [#197](https://github.com/aRustyDev/MaPi/issues/197)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** Combined local prototype evidence exists. #197 remained open in the issue snapshot.

**Dispatch** REUSE · synchronous expiry. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Expiry and revoke decisions come from current authoritative state and trusted time. A sweep updates inventory or retention independently.

[Pinned Talos source specification](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/source-spec.md) · [talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [#197](https://github.com/aRustyDev/MaPi/issues/197)

## Goals

- Set deterministic before, at and after expiry expectations and hold all maintenance while verifying.

## Non-goals

- Expiry grace-period changes and new background persistence
- Hosted performance qualification

## Prerequisites

- Accepted predecessor handoffs [W-002-C](../../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md).
- Use W-002 terminal-state and W-003 metadata evidence. Fix a synthetic clock and document boundary precision.
- Use the fixed clock, held sweep and terminal control from the local prototype.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Issue a bounded TTL key and record the expected inclusive expiry comparison from the pinned verifier.
2. Disable or hold sweeps, verify before and at or after the documented boundary, and repeat with terminal revoke and replacement.
3. Capture current status, decision and owner effects without exporting credentials.

## Acceptance criteria

- [ ] The first expired check under the documented clock denies before any sweep. Terminal predecessors deny independently.
- [ ] The verification lane does not write to renew or unblock a key.
- [ ] Show a valid pre-expiry control and the first denial at expiry while persisted status is still active. Acknowledged revoke remains terminal.

## Failure criteria

- An allow at or after the boundary, implicit renewal, or dependency on a sweep fails.

## Example

Keep the expiry alarm delayed past the cutoff and show the key already denies.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
just -f src/experiments/talos-poc/.justfile verify
```

## Outputs and stop point

Deliver clock and terminal-state matrix with synthetic timestamps.

Carry the clock and observed boundary into W-004-B.

Eligible dependent stages after acceptance [W-004-B](../../../phase/0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md).

## Copyable agent prompt

```text
Run stage W-004-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Verify synchronous expiry and revocation. Lane: Local synthetic.
Workstream: W-004 / GitHub #197. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · synchronous expiry.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Expiry and revoke decisions come from current authoritative state and trusted time. A sweep updates inventory or retention independently.

Goals:
- Set deterministic before, at and after expiry expectations and hold all maintenance while verifying.

Out of scope:
- Expiry grace-period changes and new background persistence
- Hosted performance qualification

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-002-C, W-003-B.
- Use W-002 terminal-state and W-003 metadata evidence. Fix a synthetic clock and document boundary precision.
- Use the fixed clock, held sweep and terminal control from the local prototype.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Issue a bounded TTL key and record the expected inclusive expiry comparison from the pinned verifier.
2. Disable or hold sweeps, verify before and at or after the documented boundary, and repeat with terminal revoke and replacement.
3. Capture current status, decision and owner effects without exporting credentials.

Acceptance:
- The first expired check under the documented clock denies before any sweep. Terminal predecessors deny independently.
- The verification lane does not write to renew or unblock a key.
- Show a valid pre-expiry control and the first denial at expiry while persisted status is still active. Acknowledged revoke remains terminal.

Failure conditions:
- An allow at or after the boundary, implicit renewal, or dependency on a sweep fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Clock and terminal-state matrix with synthetic timestamps.
Stop point: Carry the clock and observed boundary into W-004-B.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
