# 0018 · Production dossier and release handoff · Standalone stage plan

**Milestone** Production · **Work item** W-012 · **Snapshot** Component handoff awaits pilot, recovery and cohort evidence. · [#232](https://github.com/aRustyDev/MaPi/issues/232) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189)

## Run status and parallel work

**Blocked.** Defer signed release handoff until 0015–0017 complete. Evidence indexing can proceed read-only without consuming a staging lane.

## Goal

Deliver a release-consumable Kratos dossier with maintainer, security updates, validated rollback and explicit operational ownership.

## Scope

Exact source/artifact/schema/client/recovery provenance, compatibility, threat and outage evidence, telemetry and retention, patching/rebuild steps and owner sign-off. Read-only evidence audit until an authorized issue or release owner approves the recorded disposition.

## Non-goals

No automatic application rollout, claiming production approval, substituting a different candidate, or closing downstream work without its separate acceptance.

## Prerequisites

- Stage inputs · [0015](../0015-mvp-handoff/PLAN.md), [0016](../0016-recovery-failover/PLAN.md), [0017](../0017-cohort-cutover/PLAN.md).
- 0015 pilot dossier, 0016 and 0017 signed rehearsal receipts, exact release pins and the release-matrix and cross-store recovery consumers. Require the exact accepted cohort, signed pilot and rehearsal receipts, release-consumer acknowledgment path, port/security owner and supported source/toolchain/patch profile.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

aRustyDev owns the port and security updates per #147. Application rollout and cross-store recovery retain separate decisions and scopes.

## Example

A patched verifier or Worker changes the artifact pin and triggers impact review and gated replay before the dossier can claim it.

## Steps and tasks

1. Tie every claimed contract and gate to matching evidence and candidate identity. Include version lineage, supply chain/licensing handoff, platform limits and tested restoration controls.
2. Link escalation, security update, redaction/retention, alerts and patch/rollback/rebuild responsibilities. Check artifact and migration verification portability.
3. Hand off to #185/#188 and the rollout decision owner. Resolve component findings within scope and record downstream acknowledgments or open prerequisites.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Exact candidate dossier is reproducible, proof scope and limitations are explicit, and independent reviewers and the named owner sign off the component handoff.
- [ ] Release consumers have the compatibility, recovery, authority and rollback evidence required for their own decisions. All scoped open issues are correctly dispositioned.
- [ ] An independent reviewer can reproduce the profile, trace each gate to its exact evidence and distinguish the component verdict from the application decision in #185/#188/#189. Record aRustyDev's patch and security handoff.

## Failure criteria

Missing reviewer, unverified compatibility/recovery, owner mismatch, obsolete pin, undocumented dependency or implied production authorization prevents component closure. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A verified Kratos-only production handoff for MaPi release and recovery decision-makers.

If any receipt, reproducibility check or reviewer decision is missing, return the dossier with that field open. Stop at component handoff and await the separate rollout decision.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0018 — Production dossier and release handoff.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0018-production-handoff/. Replay earlier evidence only when needed to verify this stage.

Scope
Exact source/artifact/schema/client/recovery provenance, compatibility, threat and outage evidence, telemetry and retention, patching/rebuild steps and owner sign-off.
Read-only evidence audit until an authorized issue or release owner approves the recorded disposition.

Run status at the reviewed snapshot
Blocked · Defer signed release handoff until 0015–0017 complete. Evidence indexing can proceed read-only without consuming a staging lane.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0015,0016,0017. 0015 pilot dossier, 0016 and 0017 signed rehearsal receipts, exact release pins and the release-matrix and cross-store recovery consumers. Require the exact accepted cohort, signed pilot and rehearsal receipts, release-consumer acknowledgment path, port/security owner and supported source/toolchain/patch profile.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Exact candidate dossier is reproducible, proof scope and limitations are explicit, and independent reviewers and the named owner sign off the component handoff.
- Release consumers have the compatibility, recovery, authority and rollback evidence required for their own decisions. All scoped open issues are correctly dispositioned.
- An independent reviewer can reproduce the profile, trace each gate to its exact evidence and distinguish the component verdict from the application decision in #185/#188/#189. Record aRustyDev's patch and security handoff.

Failure criterion
Missing reviewer, unverified compatibility/recovery, owner mismatch, obsolete pin, undocumented dependency or implied production authorization prevents component closure.

Stop point
If any receipt, reproducibility check or reviewer decision is missing, return the dossier with that field open. Stop at component handoff and await the separate rollout decision.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
