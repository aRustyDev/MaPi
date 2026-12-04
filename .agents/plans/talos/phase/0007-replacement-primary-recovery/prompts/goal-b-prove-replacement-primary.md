# W-007-B · Prove replacement-primary survival

W-007 / W-007-B · Production · [#200](https://github.com/aRustyDev/MaPi/issues/200)

**Execution scope** Isolated recovery drill

**Evidence at the planning snapshot** Open. Local restart and hosted MVP verification do not prove survival after primary loss.

**Dispatch** DEFERRED · recovery design and drill grant. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Protect the independent backup/log and key authority while simulating loss of one disposable project primary. Separate project B verifies isolation.

[Talos recovery protocol](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/recovery.md) · [#200](https://github.com/aRustyDev/MaPi/issues/200) · [#188](https://github.com/aRustyDev/MaPi/issues/188)

## Goals

- Verify zero lost acknowledged access-affecting writes and a verified reopen within the approved time bound.

## Non-goals

- Faulting customer data or destroying the independent log/backup
- Activating an unverified replacement

## Prerequisites

- Accepted predecessor handoffs [W-007-A](../../../phase/0007-replacement-primary-recovery/prompts/goal-a-design-acknowledgement-and-fence.md).
- Require owner-approved exact drill scope, sealed receipt oracle, rollback controls and reviewed restoration destination.
- Require W-007-A, explicit isolated drill authority and independent post-backup receipts for a revoke and a separate rotation to narrower scope.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Take a verified base snapshot. Acknowledge a later revoke and narrow-scope rotation. Capture independent redacted receipts, fence the original writer and isolate the primary loss.
2. Restore snapshot and authenticated ordered redo to the replacement. Prove both old credentials deny and only retained scope allows. Verify before and after controlled reopen alongside independent project B.
3. Invoke negative drills for corrupt or missing redo, inaccessible key epoch and stale generation. Confirm unavailable without dispatch. Record overhead, restore time, writer transitions and all cleanup.

## Acceptance criteria

- [ ] RPO is zero acknowledged access-affecting mutations under the scoped fault. Detection and fence-to-verified-reopen evidence meets 60 minutes at the approved cohort scope.
- [ ] Missing or invalid authority keeps admission closed. No resurrection, mis-scope, dual writer or neighbor effect.
- [ ] Compare restored generations and receipts, both old credentials denied, only retained scope admitted, neighbor unchanged, zero lost acknowledgments and detection/fence-to-verified-reopen within 60 minutes.

## Failure criteria

- Any resurrected key, wrong scope, unverified acknowledgment, an unsafe reopen, missed RTO, or unexplained mutation fails.

## Example

The key revoked after the base backup still denies after the replacement is reopened from verified redo.

## Outputs and stop point

Deliver protected drill evidence and redacted RPO/RTO disposition.

If a receipt, epoch or redo segment cannot be proved, keep admission closed. Record the failure and isolated cleanup before handoff.

Eligible dependent stages after acceptance [W-008-A](../../../phase/0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md).

## Copyable agent prompt

```text
Run stage W-007-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Prove replacement-primary survival. Lane: Isolated recovery drill.
Workstream: W-007 / GitHub #200. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: DEFERRED · recovery design and drill grant.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Protect the independent backup/log and key authority while simulating loss of one disposable project primary. Separate project B verifies isolation.

Goals:
- Verify zero lost acknowledged access-affecting writes and a verified reopen within the approved time bound.

Out of scope:
- Faulting customer data or destroying the independent log/backup
- Activating an unverified replacement

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-007-A.
- Require owner-approved exact drill scope, sealed receipt oracle, rollback controls and reviewed restoration destination.
- Require W-007-A, explicit isolated drill authority and independent post-backup receipts for a revoke and a separate rotation to narrower scope.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Take a verified base snapshot. Acknowledge a later revoke and narrow-scope rotation. Capture independent redacted receipts, fence the original writer and isolate the primary loss.
2. Restore snapshot and authenticated ordered redo to the replacement. Prove both old credentials deny and only retained scope allows. Verify before and after controlled reopen alongside independent project B.
3. Invoke negative drills for corrupt or missing redo, inaccessible key epoch and stale generation. Confirm unavailable without dispatch. Record overhead, restore time, writer transitions and all cleanup.

Acceptance:
- RPO is zero acknowledged access-affecting mutations under the scoped fault. Detection and fence-to-verified-reopen evidence meets 60 minutes at the approved cohort scope.
- Missing or invalid authority keeps admission closed. No resurrection, mis-scope, dual writer or neighbor effect.
- Compare restored generations and receipts, both old credentials denied, only retained scope admitted, neighbor unchanged, zero lost acknowledgments and detection/fence-to-verified-reopen within 60 minutes.

Failure conditions:
- Any resurrected key, wrong scope, unverified acknowledgment, an unsafe reopen, missed RTO, or unexplained mutation fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Protected drill evidence and redacted RPO/RTO disposition.
Stop point: If a receipt, epoch or redo segment cannot be proved, keep admission closed. Record the failure and isolated cleanup before handoff.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
