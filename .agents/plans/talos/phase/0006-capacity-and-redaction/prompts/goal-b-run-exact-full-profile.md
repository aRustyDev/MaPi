# W-006-B · Run full load and held-revocation probes

W-006 / W-006-B · MVP · [#199](https://github.com/aRustyDev/MaPi/issues/199)

**Execution scope** Private synthetic staging

**Evidence at the planning snapshot** The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

**Dispatch** BLOCKED · approved window, reviewed in-load probe integration and launch-time preflight. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The successor fixture authenticates the exact accepted admission build and uses an exclusive protected journal. Control probes must be attributable apart from scheduled traffic.

[Private held load runbook](../../../../../../src/workers/machine-held-app/LOAD.md) · [talos-load-runner.mjs](../../../../../../scripts/talos-load-runner.mjs) · [talos-admission-runner.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-admission-runner.md) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Goals

- Run the original full-capacity profile and required failure probes, preserving honest denominators and cleanup.

## Non-goals

- Benchmarking an unsigned successor or mixing versions
- Counting an interrupted or small diagnostic as the full gate

## Prerequisites

- Accepted predecessor handoffs [W-005-D](../../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md), [W-006-A](../../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md).
- Require verified W-005-D, reviewed W-006-A, explicit workload and telemetry window, same-pin tracing-disabled audit evidence with its fixtures retired, reconciled prior journals and a ready observer. Select the successor fixture and continuity monitor.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Run the version-pinned verifier and capture journaled creation of exactly the 7,000/3,000 synthetic keys. Execute 100 total scheduled arrivals/s for the full 30 minutes with the intended split.
2. Record per-slot results and both deadline/concurrency misses. Run independent fresh and held stale revoke probes in both projects during load, tagging control observations apart from normal workload.
3. Monitor version and traffic continuity. Drain after stopping admissions. Verify postflight and retire keys and grants through the journal-bound, authenticated target. Perform scoped reconciliation for any ambiguous operation before another run.

## Acceptance criteria

- [ ] A candidate full run has the required profile and schedule, traceable attempts and misses, valid continuity/postflight checks and verified key/grant retirement.
- [ ] Fresh and stale-held denial after acknowledgments is independently visible and rejected cases produce zero unauthorized effects.
- [ ] Reconcile all 180,000 slots to attempts plus misses, and attempts to successes plus errors, including drain. In both projects record hold, revoke acknowledgment, first fresh denial and released stale denial. Correlate injected failures with the authorized same-pin isolated effects matrix. Retain strict result, owner observations, pre/post inventories, uninterrupted deployment history and cleanup.

## Failure criteria

- Version drift, incomplete schedule, stale allow, missing fault proof or unverified cleanup prevents qualification. Preserve the failed run and its reason.

## Example

52,605 concurrency misses would be recorded as misses even if all requests that reached the handler stayed correctly authorized.

## Reproduction entry points

Use the explicit runbook prerequisites and an authorized private profile. Allocate separate fresh protected paths for aggregate and per-slot evidence. This command selects the successor profile. Use the matching historical selector when the reviewed run qualifies that historical profile. Follow the runbook to capture the before and after deployment pin, actual lifecycle interval, and continuity evidence.

```sh
MAPI_TALOS_LOAD_FIXTURE_REVISION="$(git rev-parse HEAD)" \
  node scripts/talos-load-runner.mjs src/workers/machine-held-app/load-successor-fixture.mjs \
  --schedule-evidence "$TALOS_AGGREGATE_EVIDENCE" --slot-evidence "$TALOS_SLOT_EVIDENCE"
```

## Outputs and stop point

Deliver protected schedule and protocol results, journals, continuity record and held-revocation evidence.

Start the relays only after the commitment and window are verified. If driver preflight fails, stop before fixture mutations. On mid-run failure stop new traffic, retain schedule and phase labels, and reconcile through the same verified profile. On success, stop after verified postflight and cleanup. A saved schedule alone cannot qualify.

Send the outcome, including FAIL or HOLD, to [W-006-D](../../../phase/0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md).

## Copyable agent prompt

```text
Run stage W-006-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Run full load and held-revocation probes. Lane: Private synthetic staging.
Workstream: W-006 / GitHub #199. Planning snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6. Use the reviewed run tooling revision from the launch manifest.
Dispatch at review: BLOCKED · approved window, reviewed in-load probe integration and launch-time preflight.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The successor fixture authenticates the exact accepted admission build and uses an exclusive protected journal. Control probes must be attributable apart from scheduled traffic.

Goals:
- Run the original full-capacity profile and required failure probes, preserving honest denominators and cleanup.

Out of scope:
- Benchmarking an unsigned successor or mixing versions
- Counting an interrupted or small diagnostic as the full gate

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-005-D, W-006-A.
- Require verified W-005-D, reviewed W-006-A, explicit workload and telemetry window, same-pin tracing-disabled audit evidence with its fixtures retired, reconciled prior journals and a ready observer. Select the successor fixture and continuity monitor.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Run the version-pinned verifier and capture journaled creation of exactly the 7,000/3,000 synthetic keys. Execute 100 total scheduled arrivals/s for the full 30 minutes with the intended split.
2. Record per-slot results and both deadline/concurrency misses. Run independent fresh and held stale revoke probes in both projects during load, tagging control observations apart from normal workload.
3. Monitor version and traffic continuity. Drain after stopping admissions. Verify postflight and retire keys and grants through the journal-bound, authenticated target. Perform scoped reconciliation for any ambiguous operation before another run.

Acceptance:
- A candidate full run has the required profile and schedule, traceable attempts and misses, valid continuity/postflight checks and verified key/grant retirement.
- Fresh and stale-held denial after acknowledgments is independently visible and rejected cases produce zero unauthorized effects.
- Reconcile all 180,000 slots to attempts plus misses, and attempts to successes plus errors, including drain. In both projects record hold, revoke acknowledgment, first fresh denial and released stale denial. Correlate injected failures with the authorized same-pin isolated effects matrix. Retain strict result, owner observations, pre/post inventories, uninterrupted deployment history and cleanup.

Failure conditions:
- Version drift, incomplete schedule, stale allow, missing fault proof or unverified cleanup prevents qualification. Preserve the failed run and its reason.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Protected schedule and protocol results, journals, continuity record and held-revocation evidence.
Stop point: Start the relays only after the commitment and window are verified. If driver preflight fails, stop before fixture mutations. On mid-run failure stop new traffic, retain schedule and phase labels, and reconcile through the same verified profile. On success, stop after verified postflight and cleanup. A saved schedule alone cannot qualify.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
