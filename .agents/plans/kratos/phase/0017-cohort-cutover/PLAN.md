# 0017 · One-writer cohort migration and reversal · Standalone stage plan

**Milestone** Production · **Work item** W-011 · **Snapshot** One-writer rehearsal depends on 0016. · [#231](https://github.com/aRustyDev/MaPi/issues/231) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188)

## Run status and parallel work

**Blocked.** Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.

## Goal

Rehearse scoped identity import and one-writer authority transfer, including a clean reversal preserving acknowledged writes and denials.

## Scope

Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal. Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

## Non-goals

No whole-tenant migration, schema widening, silently rehashing unsupported credentials, dual writers, or live cutover outside an independently authorized decision.

## Prerequisites

- Stage inputs · [0016](../0016-recovery-failover/PLAN.md).
- 0016 recovery proof, approved synthetic cohort and mapping scope, reviewed credential continuity or re-enrollment policy, exact old/new candidate and rollback controls. Capture source/destination owner and schema, import manifest and quarantined conflicts, a durable final-delta watermark, both session epochs and a tested path for reversing one acknowledged destination change.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The stock session epoch and the MaPi fence scope are explicit. Moving data does not automatically transfer authorization or preserve valid legacy tokens.

## Example

An identity conflict enters quarantine while a compatible allowlisted identity moves once. A later change is reconciled during rollback before a writer reopens.

## Steps and tasks

1. Dry-run the versioned allowlist and compare mappings, schema and verified address state. Quarantine conflicts and exercise matching and changed-digest retries.
2. Freeze writes, import the verified final delta, reconcile receipts, advance or close the prior session generation, and admit only the reviewed synthetic cohort under one writer.
3. Commit a post-switch identity mutation, then reverse. Reconcile acknowledged writes and denies before restarting the old owner, or keep the cohort fenced.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- [ ] Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- [ ] An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.

## Failure criteria

Simultaneous writers, dropped receipts, plaintext exposure, unreviewed hashes, stale active sessions or widening the eligible cohort prevents movement. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Redacted cohort manifest, rehearsed reversal record, single-writer timing and handoff constraints for 0018.

A conflict can remain quarantined. If writer exclusivity or acknowledgment reconciliation is uncertain, leave the cohort fenced and stop before reopening either side.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0017 — One-writer cohort migration and reversal.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0017-cohort-cutover/. Replay earlier evidence only when needed to verify this stage.

Scope
Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal.
Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

Run status at the reviewed snapshot
Blocked · Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0016. 0016 recovery proof, approved synthetic cohort and mapping scope, reviewed credential continuity or re-enrollment policy, exact old/new candidate and rollback controls. Capture source/destination owner and schema, import manifest and quarantined conflicts, a durable final-delta watermark, both session epochs and a tested path for reversing one acknowledged destination change.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.

Failure criterion
Simultaneous writers, dropped receipts, plaintext exposure, unreviewed hashes, stale active sessions or widening the eligible cohort prevents movement.

Stop point
A conflict can remain quarantined. If writer exclusivity or acknowledgment reconciliation is uncertain, leave the cohort fenced and stop before reopening either side.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
