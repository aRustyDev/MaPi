# W-002-B · Review the dedicated Admin grant and route

W-002 / W-002-B · Prototype · [#195](https://github.com/aRustyDev/MaPi/issues/195)

**Execution scope** Local and read-only review

**Evidence at the planning snapshot** Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay.

**Dispatch** REUSE · dedicated grant. [Review evidence](../../../refs/mvp-evidence.md)

## Context

A valid browser session or permission to list Admins does not grant Talos lifecycle operations. The approved private path uses a dedicated project-scoped Keto lifecycle grant.

[README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/talos-admin/README.md) · [talos-private-staging.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-private-staging.md) · [#195](https://github.com/aRustyDev/MaPi/issues/195) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150)

## Goals

- Bind authenticated Admin identity, project ownership and the specific issue, rotate, revoke and receipt-recovery actions.

## Non-goals

- Designing a new Admin product or sharing a global operator credential
- Keto ownership changes beyond the scoped integration

## Prerequisites

- Accepted predecessor handoffs [W-002-A](../../../phase/0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md).
- Verify the grant selection and existing permission contract. Read the Talos Admin staging runbook and applicable #148/#150 decisions.
- Use the #195 deployment contract and #205 scoped permission evidence. The trusted Admin subject, project and action must come from the verified grant path.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Trace console session/operator identity through project routing, evaluator and named private Talos authority. Review the independent control and evidence bindings.
2. Test permit and deny for the lifecycle-specific grant, other caller, wrong project, stale grant, unavailable evaluator and machine credentials on the Admin lane.
3. Verify durable receipt ownership and that ambiguous intent fences competing owner operations until reconciliation.

## Acceptance criteria

- [ ] A dedicated grant is required for each supported action. Missing, stale or mis-scoped authorization produces zero lifecycle mutations.
- [ ] Evidence and control entrypoints remain inaccessible to ordinary Admin and machine callers.
- [ ] Read each lifecycle action and receipt under its own scoped permission. A stale grant, another subject and an evaluator failure cannot mutate or disclose receipt metadata.

## Failure criteria

- Session-only allow, listing-grant reuse, principal substitution, leaked receipt metadata or unguarded ambiguous intent fails.

## Example

An Admin who can list Admins but lacks the lifecycle grant receives a deny for Talos issue and receipt recovery.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
node --test src/workers/talos-admin/ingress.test.mjs src/workers/talos-admin/prepare-scope.test.mjs
```

## Outputs and stop point

Deliver scoped authority map, grant matrix and reviewed hosted replay prerequisites.

Reuse the matched route/grant evidence. Keep unattended production intent reconciliation under #373.

Eligible dependent stages after acceptance [W-002-C](../../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md).

## Copyable agent prompt

```text
Run stage W-002-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Review the dedicated Admin grant and route. Lane: Local and read-only review.
Workstream: W-002 / GitHub #195. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · dedicated grant.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
A valid browser session or permission to list Admins does not grant Talos lifecycle operations. The approved private path uses a dedicated project-scoped Keto lifecycle grant.

Goals:
- Bind authenticated Admin identity, project ownership and the specific issue, rotate, revoke and receipt-recovery actions.

Out of scope:
- Designing a new Admin product or sharing a global operator credential
- Keto ownership changes beyond the scoped integration

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-002-A.
- Verify the grant selection and existing permission contract. Read the Talos Admin staging runbook and applicable #148/#150 decisions.
- Use the #195 deployment contract and #205 scoped permission evidence. The trusted Admin subject, project and action must come from the verified grant path.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Trace console session/operator identity through project routing, evaluator and named private Talos authority. Review the independent control and evidence bindings.
2. Test permit and deny for the lifecycle-specific grant, other caller, wrong project, stale grant, unavailable evaluator and machine credentials on the Admin lane.
3. Verify durable receipt ownership and that ambiguous intent fences competing owner operations until reconciliation.

Acceptance:
- A dedicated grant is required for each supported action. Missing, stale or mis-scoped authorization produces zero lifecycle mutations.
- Evidence and control entrypoints remain inaccessible to ordinary Admin and machine callers.
- Read each lifecycle action and receipt under its own scoped permission. A stale grant, another subject and an evaluator failure cannot mutate or disclose receipt metadata.

Failure conditions:
- Session-only allow, listing-grant reuse, principal substitution, leaked receipt metadata or unguarded ambiguous intent fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Scoped authority map, grant matrix and reviewed hosted replay prerequisites.
Stop point: Reuse the matched route/grant evidence. Keep unattended production intent reconciliation under #373.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
