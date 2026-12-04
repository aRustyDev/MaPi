# W-006-D · Decide the capacity and MVP gate

W-006 / W-006-D · MVP · [#199](https://github.com/aRustyDev/MaPi/issues/199)

**Execution scope** Evidence review and scoped owner disposition

**Evidence at the planning snapshot** The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

**Dispatch** BLOCKED · current #199 measurement. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Prior full and small profile results are evidence, with capacity and latency misses carried forward. A smaller pilot is a diagnostic until a named owner approves a measured cohort limit.

[Existing Talos engineering plan](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/PLAN.md) · [talos-admission-runner.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-admission-runner.md) · [talos-local-memory-profile.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-local-memory-profile.md) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Goals

- Produce a reviewable W-006 disposition against the default full-profile thresholds or an explicitly approved evidence-backed cohort.

## Non-goals

- Implicit cohort downgrades or treating merged code as hosted capacity
- Production handoff before the MVP gate passes

## Prerequisites

- Review outcomes from [W-006-B](../../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md).
- Receive the W-006-B and W-006-C outcomes, including partial or failed records. A HOLD can be recorded immediately on missing inputs. GO requires a complete applicable evidence set.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Roll up latency, errors, false allows, achieved rate, cold start and revocation order, memory headroom, build size, SQL/storage and cost. Explain unmeasured items.
2. Compare the full run to agreed bounds. If it misses, preserve result and choose targeted remediation with requalification or a separate measured-cohort study and explicit owner decision.
3. Update W-006 and the roadmap with exact Go or Hold, approved limits if any, and follow-up tasks. Use accepted public evidence only when authorized.

## Acceptance criteria

- [ ] W-006 passes only with supported hosted evidence for the agreed thresholds or a specific approved measured cohort and zero false allows/rejected mutations.
- [ ] Every acceptance criterion has a current artifact and a known authority. A measured breach yields FAIL for that profile and keeps the release on HOLD. Missing or unauthenticated evidence yields HOLD.
- [ ] Compare achieved 100/s, warm regional p95 ≤150 ms, ≥25% memory headroom, the proposed 55 MiB uncompressed bundle target and zero false allows/rejected effects. Explain p99, errors, startup, SQL and cost. Any reduced cohort needs its own measured limits and explicit owner acceptance.

## Failure criteria

- An unapproved reduction, metric substitution, missing exact build/audit evidence, or an attempted GO with a failed hard fence blocks release.

## Example

A fully completed 3/s diagnostic can inform a proposed cap. It cannot turn a failed 100/s result into the full-profile pass.

## Outputs and stop point

Deliver decision memo, report links, and explicit release bounds or remediation list.

Retain HOLD for the timing build until new evidence supports GO. The 900/900 historical diagnostic at 299.6 ms p95 supplies no accepted cohort. Stop before W-007 on an unmet gate.

Eligible dependent stages after acceptance [W-007-A](../../../phase/0007-replacement-primary-recovery/prompts/goal-a-design-acknowledgement-and-fence.md).

## Copyable agent prompt

```text
Run stage W-006-D for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Decide the capacity and MVP gate. Lane: Evidence review and scoped owner disposition.
Workstream: W-006 / GitHub #199. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: BLOCKED · current #199 measurement.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Prior full and small profile results are evidence, with capacity and latency misses carried forward. A smaller pilot is a diagnostic until a named owner approves a measured cohort limit.

Goals:
- Produce a reviewable W-006 disposition against the default full-profile thresholds or an explicitly approved evidence-backed cohort.

Out of scope:
- Implicit cohort downgrades or treating merged code as hosted capacity
- Production handoff before the MVP gate passes

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Receive recorded outcomes from: W-006-B, W-006-C.
- Receive the W-006-B and W-006-C outcomes, including partial or failed records. A HOLD can be recorded immediately on missing inputs. GO requires a complete applicable evidence set.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Roll up latency, errors, false allows, achieved rate, cold start and revocation order, memory headroom, build size, SQL/storage and cost. Explain unmeasured items.
2. Compare the full run to agreed bounds. If it misses, preserve result and choose targeted remediation with requalification or a separate measured-cohort study and explicit owner decision.
3. Update W-006 and the roadmap with exact Go or Hold, approved limits if any, and follow-up tasks. Use accepted public evidence only when authorized.

Acceptance:
- W-006 passes only with supported hosted evidence for the agreed thresholds or a specific approved measured cohort and zero false allows/rejected mutations.
- Every acceptance criterion has a current artifact and a known authority. A measured breach yields FAIL for that profile and keeps the release on HOLD. Missing or unauthenticated evidence yields HOLD.
- Compare achieved 100/s, warm regional p95 ≤150 ms, ≥25% memory headroom, the proposed 55 MiB uncompressed bundle target and zero false allows/rejected effects. Explain p99, errors, startup, SQL and cost. Any reduced cohort needs its own measured limits and explicit owner acceptance.

Failure conditions:
- An unapproved reduction, metric substitution, missing exact build/audit evidence, or an attempted GO with a failed hard fence blocks release.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Decision memo, report links, and explicit release bounds or remediation list.
Stop point: Retain HOLD for the timing build until new evidence supports GO. The 900/900 historical diagnostic at 299.6 ms p95 supplies no accepted cohort. Stop before W-007 on an unmet gate.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
