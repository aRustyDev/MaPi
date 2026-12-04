# W-001-B · Compare native and Worker contracts

W-001 / W-001-B · PoC · [#194](https://github.com/aRustyDev/MaPi/issues/194)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** Pinned local evidence exists. #194 and the broader edition, adoption, and delivery trackers were open in the issue snapshot.

**Dispatch** REUSE · native/workerd contract. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The native CLI and generated SDK are the compatibility oracle. MaPi extends the private ingress and receipt contracts explicitly.

[Pinned Talos source specification](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/source-spec.md) · [README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/experiments/talos-poc/README.md) · [talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [#194](https://github.com/aRustyDev/MaPi/issues/194)

## Goals

- Prove canonical issue, list, detail, verify, rotate and revoke semantics and record route-shape differences.

## Non-goals

- Imported keys, general metadata edits, public JWKS and full Talos parity
- Production credentials and live traffic

## Prerequisites

- Accepted predecessor handoffs [W-001-A](../../../phase/0001-provenance-and-wire-contract/prompts/goal-a-pin-edition-and-build.md).
- Use the checked manifest and native oracle from W-001-A. Start disposable native SQLite and workerd with separate state.
- Use the W-001-A manifest and the matching two-project generated-SDK fixture.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Run the owning PoC verify recipe and record the actual SDK/CLI versions and commands exercised.
2. Compare status, Location, response envelopes, typed verify outcomes, and relevant state for each canonical operation.
3. Exercise wrong method, version, doubled slash and trailing slash with redirect handling disabled. Record oracle and candidate expectations and any deliberate difference.

## Acceptance criteria

- [ ] Six canonical operation cases and negative transport variants have stable, explainable results with no rejected mutations.
- [ ] Evidence records fixture scope and distinguishes source contracts from MaPi extensions.
- [ ] Cover all six real SDK operations. With redirects off, record the native doubled-slash redirect and the Worker 404 with zero mutation. Show zero overlap and immediate post-revoke denial.

## Failure criteria

- An unexplained difference, implicit write redirect, leaked fixture credential or unpinned run fails the stage.

## Example

Read a verify response’s typed validity and internal error in addition to its HTTP status.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
just -f src/experiments/talos-poc/.justfile verify
```

## Outputs and stop point

Deliver contract matrix, build hashes and verification report.

Carry forward the matching local matrix. Reopen only the changed wire or build cases.

Eligible dependent stages after acceptance [W-002-A](../../../phase/0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md), [W-003-A](../../../phase/0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md).

## Copyable agent prompt

```text
Run stage W-001-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Compare native and Worker contracts. Lane: Local synthetic.
Workstream: W-001 / GitHub #194. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · native/workerd contract.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The native CLI and generated SDK are the compatibility oracle. MaPi extends the private ingress and receipt contracts explicitly.

Goals:
- Prove canonical issue, list, detail, verify, rotate and revoke semantics and record route-shape differences.

Out of scope:
- Imported keys, general metadata edits, public JWKS and full Talos parity
- Production credentials and live traffic

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-001-A.
- Use the checked manifest and native oracle from W-001-A. Start disposable native SQLite and workerd with separate state.
- Use the W-001-A manifest and the matching two-project generated-SDK fixture.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Run the owning PoC verify recipe and record the actual SDK/CLI versions and commands exercised.
2. Compare status, Location, response envelopes, typed verify outcomes, and relevant state for each canonical operation.
3. Exercise wrong method, version, doubled slash and trailing slash with redirect handling disabled. Record oracle and candidate expectations and any deliberate difference.

Acceptance:
- Six canonical operation cases and negative transport variants have stable, explainable results with no rejected mutations.
- Evidence records fixture scope and distinguishes source contracts from MaPi extensions.
- Cover all six real SDK operations. With redirects off, record the native doubled-slash redirect and the Worker 404 with zero mutation. Show zero overlap and immediate post-revoke denial.

Failure conditions:
- An unexplained difference, implicit write redirect, leaked fixture credential or unpinned run fails the stage.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Contract matrix, build hashes and verification report.
Stop point: Carry forward the matching local matrix. Reopen only the changed wire or build cases.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
