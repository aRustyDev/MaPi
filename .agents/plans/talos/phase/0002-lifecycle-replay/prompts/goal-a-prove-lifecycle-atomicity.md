# W-002-A · Prove transactional lifecycle and replay

W-002 / W-002-A · Prototype · [#195](https://github.com/aRustyDev/MaPi/issues/195)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay.

**Dispatch** REUSE · local lifecycle. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The Talos project Durable Object owns issue, rotate and revoke. Plaintext is visible only on the original successful issue or rotate response.

[talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/experiments/talos-poc/README.md) · [#195](https://github.com/aRustyDev/MaPi/issues/195)

## Goals

- Qualify issue idempotency, single-winner rotation, terminal revoke and restart on disposable storage.

## Non-goals

- Hosted administration and public qualification
- Primary-loss recovery and automatic reissue of secrets

## Prerequisites

- Accepted predecessor handoffs [W-001-B](../../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md).
- Pass W-001-B and use two projects plus two same-project Admin subjects in the fixtures.
- Match the edition, replay adapter and pinned two-project database fixture to the prototype report.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Drop a successful reply only after the fixture witnesses the committed outcome. Retry the exact canonical request and compare retained receipt, key ID, Location and audit.
2. Try changed input and a different same-project requester using the same idempotency reference. Repeat the reference in the other project.
3. Race two rotations, inject rollback mid-rotation, revoke and retry. Restart workerd with the same disposable store and verify terminal outcomes again.

## Acceptance criteria

- [ ] Exact same-owner replay is metadata-only with one effective commit. Other principals cannot recover it.
- [ ] Exactly one successor survives successful competing rotations. Rollback preserves consistent predecessor/successor state.
- [ ] Acknowledged revoke and zero-overlap predecessor denial persist across restart. Repeated fresh revoke follows the pinned contract.
- [ ] Identify one winning rotation, a single effective mutation for ambiguous replies, durable redacted receipts after restart and terminal old-key denial.

## Failure criteria

- A second secret, an unauthorized receipt, dual active successors, unexpected commit or stale allow fails.

## Example

An ambiguous rotation receipt identifies the existing successor. An operator uses the approved re-key process if the original secret is unavailable.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
node --test src/experiments/talos-poc/transport-loss.test.mjs
just -f src/experiments/talos-poc/.justfile verify
```

## Outputs and stop point

Deliver local lifecycle and race matrix with redacted receipt evidence.

Keep the local transaction evidence distinct from the hosted Admin grant and socket-loss evidence.

Eligible dependent stages after acceptance [W-002-B](../../../phase/0002-lifecycle-replay/prompts/goal-b-review-admin-authorization.md).

## Copyable agent prompt

```text
Run stage W-002-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Prove transactional lifecycle and replay. Lane: Local synthetic.
Workstream: W-002 / GitHub #195. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · local lifecycle.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The Talos project Durable Object owns issue, rotate and revoke. Plaintext is visible only on the original successful issue or rotate response.

Goals:
- Qualify issue idempotency, single-winner rotation, terminal revoke and restart on disposable storage.

Out of scope:
- Hosted administration and public qualification
- Primary-loss recovery and automatic reissue of secrets

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-001-B.
- Pass W-001-B and use two projects plus two same-project Admin subjects in the fixtures.
- Match the edition, replay adapter and pinned two-project database fixture to the prototype report.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Drop a successful reply only after the fixture witnesses the committed outcome. Retry the exact canonical request and compare retained receipt, key ID, Location and audit.
2. Try changed input and a different same-project requester using the same idempotency reference. Repeat the reference in the other project.
3. Race two rotations, inject rollback mid-rotation, revoke and retry. Restart workerd with the same disposable store and verify terminal outcomes again.

Acceptance:
- Exact same-owner replay is metadata-only with one effective commit. Other principals cannot recover it.
- Exactly one successor survives successful competing rotations. Rollback preserves consistent predecessor/successor state.
- Acknowledged revoke and zero-overlap predecessor denial persist across restart. Repeated fresh revoke follows the pinned contract.
- Identify one winning rotation, a single effective mutation for ambiguous replies, durable redacted receipts after restart and terminal old-key denial.

Failure conditions:
- A second secret, an unauthorized receipt, dual active successors, unexpected commit or stale allow fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Local lifecycle and race matrix with redacted receipt evidence.
Stop point: Keep the local transaction evidence distinct from the hosted Admin grant and socket-loss evidence.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
