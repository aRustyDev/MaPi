# W-004 stage notes

Combined local prototype evidence exists. #197 remained open in the issue snapshot.

## W-004-A

**Watch for** An allow at or after the boundary, implicit renewal, or dependency on a sweep fails.

**Resume from** [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md). **Review** [Stage fence](prompts/goal-a-verify-synchronous-expiry.md).

## W-004-B

**Watch for** A stale write to terminal eligibility, foreign-project change, unbounded flush or unaccounted mutation fails.

**Resume from** [W-004-A](../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md). **Review** [Stage fence](prompts/goal-b-delay-flush-across-restart.md).

Use dated entries for observed deviations, evidence gaps, follow-ups and the next safe action. Keep notes redacted. [Workstream plan](PLAN.md)
