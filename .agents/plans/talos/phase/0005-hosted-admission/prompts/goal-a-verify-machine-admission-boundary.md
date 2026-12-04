# W-005-A · Verify the machine admission boundary locally

W-005 / W-005-A · MVP · [#198](https://github.com/aRustyDev/MaPi/issues/198)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

**Dispatch** REUSE · local admission. [Review evidence](../../../refs/mvp-evidence.md)

## Context

MaPi selects origin/project and resolves the trusted tenant. Talos verifies the same-project key. MaPi compares route scope and calls the approved Keto adapter before the owner rechecks key generation. Oathkeeper is off.

[talos-machine-route.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-machine-route.md) · [README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/experiments/talos-machine-composition/README.md) · [permission-adapter.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reference/permission-adapter.md) · [#152](https://github.com/aRustyDev/MaPi/issues/152) · [#205](https://github.com/aRustyDev/MaPi/issues/205)

## Goals

- Prove exact route, pre-dispatch authorization, credential boundaries and fail-closed behavior in an isolated real composition.

## Non-goals

- A public Talos entrypoint, Oathkeeper enablement and broad mutation endpoints
- Changing ownership of protected project/tenant context or Keto policy

## Prerequisites

- Accepted predecessor handoffs [W-002-C](../../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md), [W-004-B](../../../phase/0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md).
- Load W-002 through W-004 accepted evidence and the #146/#148/#150/#152 integration contracts. In parallel, verify the #205 scoped OPL oracle and the exact prepared Keto evaluator evidence.
- Use the real scoped Keto adapter from #205 with Oathkeeper disabled and the W-002 through W-004 handoffs.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Trace root routing into Talos, required scope, Keto resource permission and final key/owner checks.
2. Run the existing local workerd composition with two projects. Add cases only for uncovered entrypoint, boundary or state effects.
3. Check invalid/mixed/foreign/wrong-scope keys, permission denial, unavailable bindings, first fresh deny and held stale deny after revoke. Confirm separate credential lanes and provisioned owner isolation.

## Acceptance criteria

- [ ] Only the fully authorized same-project machine request reaches the handler. The final generation check follows delegated permission and precedes dispatch.
- [ ] Rejected paths show zero handler starts and protected-store mutations. Fault-control actions and intended audit counts are measured separately.
- [ ] Test the real owner final gate after policy evaluation. Capture both owners and registry on denials. For the separate #487 cold local fixture, malformed credentials deny and valid-shaped uninitialized lookups return unavailable. Compare schema, SQLite change count, alarm and last-used scheduling before/after.

## Failure criteria

- A decision cache authorizes stale access, raw credentials reach Keto, a failed dependency allows dispatch or evidence counters are missing.

## Example

A held request has a prior successful verification, then sees a revoked generation at the final owner gate and is denied.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
node --test worker/machine-ingress.test.js worker/permission-adapter.test.js
node src/experiments/talos-machine-composition/test-local.mjs
```

## Outputs and stop point

Deliver local matrix with independent observation points and reviewed #205 evidence.

Reuse the scoped composition. Experimental local denial or performance results need their own artifact attribution.

Eligible dependent stages after acceptance [W-005-B](../../../phase/0005-hosted-admission/prompts/goal-b-freeze-private-deployment.md), [W-006-A](../../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md).

## Copyable agent prompt

```text
Run stage W-005-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Verify the machine admission boundary locally. Lane: Local synthetic.
Workstream: W-005 / GitHub #198. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · local admission.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
MaPi selects origin/project and resolves the trusted tenant. Talos verifies the same-project key. MaPi compares route scope and calls the approved Keto adapter before the owner rechecks key generation. Oathkeeper is off.

Goals:
- Prove exact route, pre-dispatch authorization, credential boundaries and fail-closed behavior in an isolated real composition.

Out of scope:
- A public Talos entrypoint, Oathkeeper enablement and broad mutation endpoints
- Changing ownership of protected project/tenant context or Keto policy

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-002-C, W-003-B, W-004-B.
- Load W-002 through W-004 accepted evidence and the #146/#148/#150/#152 integration contracts. In parallel, verify the #205 scoped OPL oracle and the exact prepared Keto evaluator evidence.
- Use the real scoped Keto adapter from #205 with Oathkeeper disabled and the W-002 through W-004 handoffs.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Trace root routing into Talos, required scope, Keto resource permission and final key/owner checks.
2. Run the existing local workerd composition with two projects. Add cases only for uncovered entrypoint, boundary or state effects.
3. Check invalid/mixed/foreign/wrong-scope keys, permission denial, unavailable bindings, first fresh deny and held stale deny after revoke. Confirm separate credential lanes and provisioned owner isolation.

Acceptance:
- Only the fully authorized same-project machine request reaches the handler. The final generation check follows delegated permission and precedes dispatch.
- Rejected paths show zero handler starts and protected-store mutations. Fault-control actions and intended audit counts are measured separately.
- Test the real owner final gate after policy evaluation. Capture both owners and registry on denials. For the separate #487 cold local fixture, malformed credentials deny and valid-shaped uninitialized lookups return unavailable. Compare schema, SQLite change count, alarm and last-used scheduling before/after.

Failure conditions:
- A decision cache authorizes stale access, raw credentials reach Keto, a failed dependency allows dispatch or evidence counters are missing.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Local matrix with independent observation points and reviewed #205 evidence.
Stop point: Reuse the scoped composition. Experimental local denial or performance results need their own artifact attribution.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
