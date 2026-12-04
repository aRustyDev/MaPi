# W-005-C · Run the integrated private hosted matrix

W-005 / W-005-C · MVP · [#198](https://github.com/aRustyDev/MaPi/issues/198)

**Execution scope** Private synthetic staging

**Evidence at the planning snapshot** The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

**Dispatch** REUSE · private timing-build pass. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The #198 matrix covers machine, Admin, OAuth and the approved signed GitHub Ping in synthetic project A. The three drivers share observation stores and run serially.

[INTEGRATED.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/INTEGRATED.md) · [talos-machine-staging-preparation.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-machine-staging-preparation.md) · [#198](https://github.com/aRustyDev/MaPi/issues/198)

## Goals

- Prove integrated admission and durable effects on the exact two-project profile before any benchmark.

## Non-goals

- A #199 load schedule and publication of raw qualification artifacts
- Extending the approved webhook to other providers or effects

## Prerequisites

- Accepted predecessor handoffs [W-005-B](../../../phase/0005-hosted-admission/prompts/goal-b-freeze-private-deployment.md).
- Require live pre-run pin, explicit synthetic run scope, local-only authenticated relays, independent owner/registry snapshots, reviewed Ping hook and protected cleanup journals.
- Use the matched W-005-B inventory and the protected timing-build case reports and cleanup. A changed deployment or material configuration requires a new serial replay.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Run the machine admission matrix, the GitHub Ping matrix and the credential-lane matrix in the runbook’s order. Exercise receipt-correlated outages and the held revoke sequence.
2. Check OAuth invalid-client behavior and Admin/machine lane separation. Check invalid and duplicate signed Ping cases per the runbook and verify one durable deduplicated receipt in project A.
3. Reconcile all disposable keys/grants and verify the before/after live inventories match. Retain raw scope only in the protected area.

## Acceptance criteria

- [ ] Two isolated hosted projects enforce same-project key, scope and permission. After acknowledged revoke both fresh and held stale requests deny.
- [ ] Denied, ambiguous, revoked and unavailable paths have zero rejected handler starts and zero durable mutations in the specified observed stores.
- [ ] Admin, OAuth and Ping pass independently. Ping has exactly one expected deduplicated durable receipt.
- [ ] On the documented matrix check 2 allows, 12 ordinary denials, 8 fresh and 2 held denials, and 4 receipt-correlated dependency failures. Confirm independent zero rejected effects, both real Admin paths, OAuth exchange/isolation and one deduplicated project-A Ping. Native bad-client rate-budget accounting is expected.

## Failure criteria

- An allow with missing authority, unproven held ordering, nonzero rejected effects, cleanup failure, changed pin or incomplete credential-lane evidence blocks qualification.

## Example

Hold an authorized request at the final check, acknowledge revoke, deny the first fresh request, then release and deny the stale held request.

## Reproduction entry points

Use the explicit runbook prerequisites and an authorized private profile. Execute only the command for this stage.

```sh
node src/workers/machine-held-app/run-admission.mjs --private-held-outage
node src/workers/machine-held-app/webhook-hosted.mjs --private-integrated-staging
node src/workers/machine-held-app/run-credential-lanes.mjs --private-integrated-staging
```

## Outputs and stop point

Deliver private case/effect matrix, reconciled journals and before/after exact inventory.

Reuse the verified private results on the same pin. Preserve exact raw bytes. Hand only the protected qualification and its provenance to W-005-D.

Eligible dependent stages after acceptance [W-005-D](../../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md).

## Copyable agent prompt

```text
Run stage W-005-C for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Run the integrated private hosted matrix. Lane: Private synthetic staging.
Workstream: W-005 / GitHub #198. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · private timing-build pass.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The #198 matrix covers machine, Admin, OAuth and the approved signed GitHub Ping in synthetic project A. The three drivers share observation stores and run serially.

Goals:
- Prove integrated admission and durable effects on the exact two-project profile before any benchmark.

Out of scope:
- A #199 load schedule and publication of raw qualification artifacts
- Extending the approved webhook to other providers or effects

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-005-B.
- Require live pre-run pin, explicit synthetic run scope, local-only authenticated relays, independent owner/registry snapshots, reviewed Ping hook and protected cleanup journals.
- Use the matched W-005-B inventory and the protected timing-build case reports and cleanup. A changed deployment or material configuration requires a new serial replay.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Run the machine admission matrix, the GitHub Ping matrix and the credential-lane matrix in the runbook’s order. Exercise receipt-correlated outages and the held revoke sequence.
2. Check OAuth invalid-client behavior and Admin/machine lane separation. Check invalid and duplicate signed Ping cases per the runbook and verify one durable deduplicated receipt in project A.
3. Reconcile all disposable keys/grants and verify the before/after live inventories match. Retain raw scope only in the protected area.

Acceptance:
- Two isolated hosted projects enforce same-project key, scope and permission. After acknowledged revoke both fresh and held stale requests deny.
- Denied, ambiguous, revoked and unavailable paths have zero rejected handler starts and zero durable mutations in the specified observed stores.
- Admin, OAuth and Ping pass independently. Ping has exactly one expected deduplicated durable receipt.
- On the documented matrix check 2 allows, 12 ordinary denials, 8 fresh and 2 held denials, and 4 receipt-correlated dependency failures. Confirm independent zero rejected effects, both real Admin paths, OAuth exchange/isolation and one deduplicated project-A Ping. Native bad-client rate-budget accounting is expected.

Failure conditions:
- An allow with missing authority, unproven held ordering, nonzero rejected effects, cleanup failure, changed pin or incomplete credential-lane evidence blocks qualification.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Private case/effect matrix, reconciled journals and before/after exact inventory.
Stop point: Reuse the verified private results on the same pin. Preserve exact raw bytes. Hand only the protected qualification and its provenance to W-005-D.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
