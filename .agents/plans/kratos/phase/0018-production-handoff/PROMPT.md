# 0018 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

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
