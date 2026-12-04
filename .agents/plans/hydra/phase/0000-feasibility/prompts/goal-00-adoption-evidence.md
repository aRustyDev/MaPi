# H00 · Audit the adoption baseline

**Scope:** Review only. **Tracking:** F-001, F-002, F-004, C-001, C-003 · #136, #137. **Dispatch:** Recorded. The adoption owner recorded a go and patch ownership. The SQLite PoC and the historical hosted PostgreSQL results have separate artifact identities.

## Goal

Produce an evidence map for the completed PoC and the selected SQLite path.

## Non-goals

Implementing storage or promoting historical PostgreSQL/Nextgen-native evidence.

## Context and prerequisites

- Inspect the recorded Phase 0 decision, historical architecture and PoC evidence.
- PoC archive: `.agents/plans/.archive/mapi/hydra/phase/00-poc/postgresql-free-issuer.md`
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[PoC milestone](../../../../mapi/hydra/milestone/00-poc.md) · [SQLite Durable Object PoC](../../../../../../docs/src/reports/hydra-sqlite-do-poc.md) · [Repository and Codex source register](../../../refs/other-workers.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md)

[Adoption decision](https://github.com/aRustyDev/MaPi/issues/137) · [SQLite PoC](../../../../../../docs/src/reports/hydra-sqlite-do-poc.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Read the Phase 0 decision, archive and SQLite PoC. Map each claim to its artifact and environment, and carry only supported decisions forward.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the adoption evidence map from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Mark the SQLite architecture selection and the PoC scope recorded; leave hosted SQLite, reproducibility and recovery as distinct gates.

## Failure criteria

A PostgreSQL or native-issuer hosted run is used as the SQLite Prototype's evidence. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

A local S256 PoC supports feasibility; its run ID cannot be substituted for a hosted SQLite version ID.

## Stop point

Stop after recording the adoption evidence map and its disposition, or after documenting the missing prerequisite that prevents that handoff. The next consumers are [H01](../../0100-package/prompts/goal-01-issuer-build.md), [H03](../../0200-nextgen-authority/prompts/goal-03-authority-contract.md), [H05](../../0300-issuer-coordination/prompts/goal-05-atomic-mint-release.md), [H15](../../0600-bearer-mvp/prompts/goal-15-freeze-bearer-profile.md). A successor requires its own execution or review decision.

## Agent prompt

```text
Execute only H00 — Audit the adoption baseline — from .agents/plans/hydra/phase/0000-feasibility/prompts/goal-00-adoption-evidence.md.
Dispatch: Recorded. The adoption owner recorded a go and patch ownership. The SQLite PoC and the historical hosted PostgreSQL results have separate artifact identities.
Scope: Review only. Produce an evidence map for the completed PoC and the selected SQLite path.
Out of scope: Implementing storage or promoting historical PostgreSQL/Nextgen-native evidence.
Prerequisites: Recorded PoC and architecture evidence. PoC archive: .agents/plans/.archive/mapi/hydra/phase/00-poc/postgresql-free-issuer.md
Tasks: Read the Phase 0 decision, archive and SQLite PoC. Map each claim to its artifact and environment, and carry only supported decisions forward.
Accept only if: Mark the SQLite architecture selection and the PoC scope recorded; leave hosted SQLite, reproducibility and recovery as distinct gates.
Fail or block if: A PostgreSQL or native-issuer hosted run is used as the SQLite Prototype's evidence. State any missing prerequisite or permission explicitly.
Stop after recording the adoption evidence map and disposition. Include candidate and environment, redacted evidence, and unresolved cases. Do not start a successor.
```
