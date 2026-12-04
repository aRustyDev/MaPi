# W-004-B · Fence delayed maintenance and restart

W-004 / W-004-B · Prototype · [#197](https://github.com/aRustyDev/MaPi/issues/197)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** Combined local prototype evidence exists. #197 remained open in the issue snapshot.

**Dispatch** REUSE · deterministic restart. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Last-used flushes and retention sweeps are bounded and generation-tagged. The project Durable Object owns current lifecycle rows.

[telemetry.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/telemetry.md) · [talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [#197](https://github.com/aRustyDev/MaPi/issues/197)

## Goals

- Prove delayed work cannot update another project, restore terminal eligibility or cross a generation fence.

## Non-goals

- Guaranteeing lossless usage counters
- Recovery after primary replacement and retention policy redesign

## Prerequisites

- Accepted predecessor handoffs [W-004-A](../../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md).
- Take the fixed-clock fixture from W-004-A. Use disposable persistent storage and instrument scoped metadata effects.
- Use the W-004-A control plus a held batch, injected scheduling failure, one missing key and a second project.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Queue last-used or expiry work, revoke or replace the prior key, then release stale work after a restart with the same store.
2. Exercise cross-project and missing-row cases, capped processing and ordinary successful metadata flush where supported.
3. Compare lifecycle rows, terminal verify, per-project counters and mutation counts. Document allowable last-used loss or lag.

## Acceptance criteria

- [ ] Delayed work is bounded and checks current project, generation and row identity.
- [ ] A restart preserves terminal state, no stale job changes eligibility, and only intentionally eligible scoped metadata updates occur.
- [ ] Verify recovery on the next eligible verify and the deterministic flush after restart. Only the active control advances; revoked, missing and neighboring rows remain unchanged.

## Failure criteria

- A stale write to terminal eligibility, foreign-project change, unbounded flush or unaccounted mutation fails.

## Example

A queued old-generation last-used event cannot make a revoked predecessor active or update the replacement.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
just -f src/experiments/talos-poc/.justfile verify
```

## Outputs and stop point

Deliver restart and delayed-work evidence with documented limits and W-004 disposition.

Record automatic hosted alarm delivery and its overhead as unmeasured under #197. Keep local deterministic restart scoped to the prototype.

Eligible dependent stages after acceptance [W-005-A](../../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).

## Copyable agent prompt

```text
Run stage W-004-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Fence delayed maintenance and restart. Lane: Local synthetic.
Workstream: W-004 / GitHub #197. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · deterministic restart.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Last-used flushes and retention sweeps are bounded and generation-tagged. The project Durable Object owns current lifecycle rows.

Goals:
- Prove delayed work cannot update another project, restore terminal eligibility or cross a generation fence.

Out of scope:
- Guaranteeing lossless usage counters
- Recovery after primary replacement and retention policy redesign

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-004-A.
- Take the fixed-clock fixture from W-004-A. Use disposable persistent storage and instrument scoped metadata effects.
- Use the W-004-A control plus a held batch, injected scheduling failure, one missing key and a second project.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Queue last-used or expiry work, revoke or replace the prior key, then release stale work after a restart with the same store.
2. Exercise cross-project and missing-row cases, capped processing and ordinary successful metadata flush where supported.
3. Compare lifecycle rows, terminal verify, per-project counters and mutation counts. Document allowable last-used loss or lag.

Acceptance:
- Delayed work is bounded and checks current project, generation and row identity.
- A restart preserves terminal state, no stale job changes eligibility, and only intentionally eligible scoped metadata updates occur.
- Verify recovery on the next eligible verify and the deterministic flush after restart. Only the active control advances; revoked, missing and neighboring rows remain unchanged.

Failure conditions:
- A stale write to terminal eligibility, foreign-project change, unbounded flush or unaccounted mutation fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Restart and delayed-work evidence with documented limits and W-004 disposition.
Stop point: Record automatic hosted alarm delivery and its overhead as unmeasured under #197. Keep local deterministic restart scoped to the prototype.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
