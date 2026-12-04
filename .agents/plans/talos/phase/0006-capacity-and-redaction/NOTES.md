# W-006 stage notes

The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

## W-006-A

**Watch for** Unbounded or unauthenticated live operations, missing cold/SQL/cost telemetry, imprecise targets, or unreviewed scheduler semantics block the run.

**Resume from** [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md). **Review** [Stage fence](prompts/goal-a-prepare-capacity-evidence.md).

## W-006-B

**Watch for** Version drift, incomplete schedule, stale allow, missing fault proof or unverified cleanup prevents qualification. Preserve the failed run and its reason.

**Resume from** [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md), [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md). **Review** [Stage fence](prompts/goal-b-run-exact-full-profile.md).

## W-006-C

**Watch for** Redaction failure, missing durable lifecycle readback, uncertain measurement scope or unreconciled audit keys prevents stage acceptance.

**Entry** Offline now. Live capture after [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md), [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md). Finalize after W-006-B returns its window and cleanup. **Review** [Stage fence](prompts/goal-c-collect-redaction-and-runtime.md).

## W-006-D

**Watch for** An unapproved reduction, metric substitution, missing exact build/audit evidence, or an attempted GO with a failed hard fence blocks release.

**Resume from** [W-006-B](../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md). **Review** [Stage fence](prompts/goal-d-decide-mvp-capacity-gate.md).

Use dated entries for observed deviations, evidence gaps, follow-ups and the next safe action. Keep notes redacted. [Workstream plan](PLAN.md)
