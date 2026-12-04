# 0018.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0018 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0018-production-handoff/PLAN.md and the current authoritative evidence.

Scope
Exact source/artifact/schema/client/recovery provenance, compatibility, threat and outage evidence, telemetry and retention, patching/rebuild steps and owner sign-off.
Current run boundary · Blocked · Defer signed release handoff until 0015–0017 complete. Evidence indexing can proceed read-only without consuming a staging lane.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0015,0016,0017. 0015 pilot dossier, 0016 and 0017 signed rehearsal receipts, exact release pins and the release-matrix and cross-store recovery consumers. Require the exact accepted cohort, signed pilot and rehearsal receipts, release-consumer acknowledgment path, port/security owner and supported source/toolchain/patch profile.

Tasks
- Tie every claimed contract and gate to matching evidence and candidate identity. Include version lineage, supply chain/licensing handoff, platform limits and tested restoration controls.
- Link escalation, security update, redaction/retention, alerts and patch/rollback/rebuild responsibilities. Check artifact and migration verification portability.
- Hand off to #185/#188 and the rollout decision owner. Resolve component findings within scope and record downstream acknowledgments or open prerequisites.

Acceptance criteria
- Exact candidate dossier is reproducible, proof scope and limitations are explicit, and independent reviewers and the named owner sign off the component handoff.
- Release consumers have the compatibility, recovery, authority and rollback evidence required for their own decisions. All scoped open issues are correctly dispositioned.
- An independent reviewer can reproduce the profile, trace each gate to its exact evidence and distinguish the component verdict from the application decision in #185/#188/#189. Record aRustyDev's patch and security handoff.

Stop point
If any receipt, reproducibility check or reviewer decision is missing, return the dossier with that field open. Stop at component handoff and await the separate rollout decision.
```
