# 0001 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0001 — Stock Kratos compatibility baseline.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0001-stock-contract/. Replay earlier evidence only when needed to verify this stage.

Scope
Disposable stock controls, same synthetic identity shape and strategy flags, browser and native contract capture, normalized fixture and provenance.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Carry forward · Read-only reference. Replay in a disposable stock fixture only if the release, flags or normalization changes.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs —. Checksum-verified stock binaries or images for both versions, the release pin ledger, using a disposable database and client/browser fixture. Use the same strategy flags, schema and identity shape on v1.3.1 and v26.2.0. Pin the v26.2.0 source used by downstream tests.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Both stock versions have reproducible records for browser redirects, flow fields, CSRF, cookie attributes, wrong and correct password, and the native control.
- The manifest pins releases, fixture revision and profile. A rerun yields the same normalized outcomes or an explained version-specific difference.
- The version ledger maps each expected adapter difference to a stock observation and identifies v26.2.0 as the downstream oracle. Include the release checksums.

Failure criterion
A missing pin, mixed strategy profile, raw credential material in the ledger, or a claimed difference without reproducible evidence leaves the stage open.

Stop point
Retain the reviewed ledger. A changed oracle reopens only affected comparisons.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
