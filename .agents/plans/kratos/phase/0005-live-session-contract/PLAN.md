# 0005 · Live session authority and logout · Standalone stage plan

**Milestone** Prototype · **Work item** W-005 · **Snapshot** Local scoped lifecycle accepted (#219 closed) · [#219](https://github.com/aRustyDev/MaPi/issues/219) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#92](https://github.com/aRustyDev/MaPi/issues/92)

## Run status and parallel work

**Carry forward.** Carry the stock WhoAmI and scope-fence baseline forward. Candidate-specific reader parity belongs in the 0010 repair fixture.

## Goal

Prove current-state authorization, revoked and expired denial, scoped session inventory, and durable logout convergence in the local contract.

## Scope

Uncached WhoAmI, per-session DO fence, per-project session inventory, expiry, disable/re-enable, ambiguous logout and repeatable cleanup intent. Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

## Non-goals

Hosted grant race, Hydra issuer cutover, offline JWT invalidation outside the adopted TTL model and production single-writer migration are excluded.

## Prerequisites

- Stage inputs · [0003](../0003-identity-ownership/PLAN.md), [0004](../0004-browser-contract/PLAN.md).
- 0003 owner and generation rules, 0004 browser flow, two local scope fixtures and controls for invalid and unavailable authority. Pin the authority and release policy, trusted owner/generation, expiry clock and independent stock Admin observer.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

A release requires fresh Kratos session/identity state and the current MaPi scope. Acknowledged MaPi logout establishes durable close and cleanup intent. Direct Kratos revoke is observed on the next live authority read.

## Example

An expired row can remain marked active in storage. The authority denies it because expiry is checked separately.

## Steps and tasks

1. Exercise active, missing, expired, revoked, disabled, foreign and unavailable sessions. Recheck scope and exact session identity before release.
2. Verify empty and paginated inventory. Hold an in-flight read through disable, direct revoke or scope-generation change and check its release guard.
3. Replay an ambiguous logout and restart the local fence. Inspect durable cleanup intent and verify convergent, repeatable outcomes.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] The first live read after a direct revoke denies the target and preserves an unrelated session. Unavailable has a distinct closed response.
- [ ] Inventory has exact scoped membership and empty results. Replay/restart leaves one durable cleanup intent and no stale release.
- [ ] Record distinct unauthenticated and unavailable results and the active MaPi-observed inventory boundary. Broader stock inactive inventory and concurrency-sensitive pagination have separate coverage under #330.

## Failure criteria

Treating cached, missing or unavailable state as active, using a bare session ID as tenant scope, or acknowledging logout without a durable intent blocks qualification. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A live session and logout contract for hosted browser and Hydra tests, plus local restart and inventory evidence.

Hand off the proved local scope. A different credential reader or assurance policy needs a new comparison before release.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0005 — Live session authority and logout.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0005-live-session-contract/. Replay earlier evidence only when needed to verify this stage.

Scope
Uncached WhoAmI, per-session DO fence, per-project session inventory, expiry, disable/re-enable, ambiguous logout and repeatable cleanup intent.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Carry forward · Carry the stock WhoAmI and scope-fence baseline forward. Candidate-specific reader parity belongs in the 0010 repair fixture.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0003,0004. 0003 owner and generation rules, 0004 browser flow, two local scope fixtures and controls for invalid and unavailable authority. Pin the authority and release policy, trusted owner/generation, expiry clock and independent stock Admin observer.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- The first live read after a direct revoke denies the target and preserves an unrelated session. Unavailable has a distinct closed response.
- Inventory has exact scoped membership and empty results. Replay/restart leaves one durable cleanup intent and no stale release.
- Record distinct unauthenticated and unavailable results and the active MaPi-observed inventory boundary. Broader stock inactive inventory and concurrency-sensitive pagination have separate coverage under #330.

Failure criterion
Treating cached, missing or unavailable state as active, using a bare session ID as tenant scope, or acknowledging logout without a durable intent blocks qualification.

Stop point
Hand off the proved local scope. A different credential reader or assurance policy needs a new comparison before release.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Local Prototype evidence and requirements](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/01-prototype.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Prototype session inventory coverage](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-prototype-browser-sessions.md#remaining-gaps)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
