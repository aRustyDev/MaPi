# W-005-B · Freeze the exact private deployment

W-005 / W-005-B · MVP · [#198](https://github.com/aRustyDev/MaPi/issues/198)

**Execution scope** Read-only inventory and separately approved deployment

**Evidence at the planning snapshot** The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

**Dispatch** REUSE · private inventory, recheck on use. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The held profile has seven tracked Worker roles and scoped SQLite namespaces. The current active candidate may already match the reviewed build.

[INTEGRATED.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/INTEGRATED.md) · [Private held load runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md) · [talos-machine-staging-preparation.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-machine-staging-preparation.md) · [#198](https://github.com/aRustyDev/MaPi/issues/198)

## Goals

- Collect source/artifact/config provenance and a pinned live inventory for the exact held deployment.

## Non-goals

- Blind redeploys and public preview activation
- Sharing private identities or snapshots in an issue or PR

## Prerequisites

- Accepted predecessor handoffs [W-005-A](../../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).
- Use prior admission artifacts if exact and current. Confirm two ordered project scopes, slot ownership, protected materials and a scoped read-only inventory credential. Obtain separate authority before any live configuration change.
- Select the prepared-Keto/timing candidate from the protected handoff. Read all seven active version allocations, seven namespaces, service bindings, privacy settings and ordered scopes against its recorded inventory.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Validate worker role/version allocation, service graph, SQLite ownership, scope consistency, privacy settings and expected tracing/audit configuration.
2. If an approved successor is required, verify dry-run output and reviewed artifacts first. Treat each deployment change as an evidence boundary and retain the prior rollback reference.
3. Capture the pre-run protected inventory. Preserve any historical qualification byte for byte.

## Acceptance criteria

- [ ] The live target matches the candidate source, hashes, relevant bindings and protected fixture scope. The integrated matrix and cleanup have a reviewed execution window.
- [ ] Read-only inventory and deployment-write credentials are separately identified and scoped.
- [ ] Bind source, Wasm, config, observation flags and the before/after inventory to the same candidate. Merged instrumentation has hosted standing only if those versions contain it.

## Failure criteria

- A mismatch, extra route, missing scope, stranger deployment or unresolved manifest change blocks the replay.

## Example

A code merge alone never changes the qualifying deployment. A version allocation change makes a new candidate.

## Outputs and stop point

Deliver private provenance, pre-run inventory and exact replay readiness record.

Share one read-only pin result. On drift return to candidate selection and the affected W-005 checks before any fixture action.

Eligible dependent stages after acceptance [W-005-C](../../../phase/0005-hosted-admission/prompts/goal-c-run-integrated-hosted-matrix.md).

## Copyable agent prompt

```text
Run stage W-005-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Freeze the exact private deployment. Lane: Read-only inventory and separately approved deployment.
Workstream: W-005 / GitHub #198. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · private inventory, recheck on use.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The held profile has seven tracked Worker roles and scoped SQLite namespaces. The current active candidate may already match the reviewed build.

Goals:
- Collect source/artifact/config provenance and a pinned live inventory for the exact held deployment.

Out of scope:
- Blind redeploys and public preview activation
- Sharing private identities or snapshots in an issue or PR

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-005-A.
- Use prior admission artifacts if exact and current. Confirm two ordered project scopes, slot ownership, protected materials and a scoped read-only inventory credential. Obtain separate authority before any live configuration change.
- Select the prepared-Keto/timing candidate from the protected handoff. Read all seven active version allocations, seven namespaces, service bindings, privacy settings and ordered scopes against its recorded inventory.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Validate worker role/version allocation, service graph, SQLite ownership, scope consistency, privacy settings and expected tracing/audit configuration.
2. If an approved successor is required, verify dry-run output and reviewed artifacts first. Treat each deployment change as an evidence boundary and retain the prior rollback reference.
3. Capture the pre-run protected inventory. Preserve any historical qualification byte for byte.

Acceptance:
- The live target matches the candidate source, hashes, relevant bindings and protected fixture scope. The integrated matrix and cleanup have a reviewed execution window.
- Read-only inventory and deployment-write credentials are separately identified and scoped.
- Bind source, Wasm, config, observation flags and the before/after inventory to the same candidate. Merged instrumentation has hosted standing only if those versions contain it.

Failure conditions:
- A mismatch, extra route, missing scope, stranger deployment or unresolved manifest change blocks the replay.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Private provenance, pre-run inventory and exact replay readiness record.
Stop point: Share one read-only pin result. On drift return to candidate selection and the affected W-005 checks before any fixture action.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
