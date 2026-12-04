# 0001 · Stock Kratos compatibility baseline · Standalone stage plan

**Milestone** PoC · **Work item** W-001 · **Snapshot** Stock differential accepted (#212 closed) · [#212](https://github.com/aRustyDev/MaPi/issues/212) · [#144](https://github.com/aRustyDev/MaPi/issues/144)

## Run status and parallel work

**Carry forward.** Read-only reference. Replay in a disposable stock fixture only if the release, flags or normalization changes.

## Goal

Freeze a replayable browser and native password contract for stock Kratos v1.3.1 and v26.2.0 and identify which differences MaPi must adapt.

## Scope

Disposable stock controls, same synthetic identity shape and strategy flags, browser and native contract capture, normalized fixture and provenance. Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

## Non-goals

Worker implementation, live account changes, external IdP and public native-route enablement belong to other stages.

## Prerequisites

- Stage inputs · —.
- Checksum-verified stock binaries or images for both versions, the release pin ledger, using a disposable database and client/browser fixture. Use the same strategy flags, schema and identity shape on v1.3.1 and v26.2.0. Pin the v26.2.0 source used by downstream tests.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The stock differential compares redirects, normalized cookie attributes, flow type and nodes, CSRF, success and typed failure. Native observations are an upstream control. The MaPi browser-only route policy is a deliberate boundary.

## Example

Browser initialization redirects to the configured login route. Native initialization records its distinct JSON flow and is documented as oracle-only.

## Steps and tasks

1. Pin both releases and fixtures. Verify checksum, configuration, seed identity and clean database setup.
2. Replay browser initialize, read, submit and password denial with the same client. Capture native initialization and native JSON outcome separately.
3. Normalize volatile IDs and sensitive values. Record the retained behavior and deliberate adapter differences from the same fixture.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Both stock versions have reproducible records for browser redirects, flow fields, CSRF, cookie attributes, wrong and correct password, and the native control.
- [ ] The manifest pins releases, fixture revision and profile. A rerun yields the same normalized outcomes or an explained version-specific difference.
- [ ] The version ledger maps each expected adapter difference to a stock observation and identifies v26.2.0 as the downstream oracle. Include the release checksums.

## Failure criteria

A missing pin, mixed strategy profile, raw credential material in the ledger, or a claimed difference without reproducible evidence leaves the stage open. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A redacted, replayable version differential and adapter expectations for 0002, 0003 and 0004.

Retain the reviewed ledger. A changed oracle reopens only affected comparisons.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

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

## References

- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
- [Stock version differential fixture and run instructions](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md#compare-the-stock-versions)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
