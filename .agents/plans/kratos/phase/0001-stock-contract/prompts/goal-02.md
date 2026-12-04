# 0001.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0001 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0001-stock-contract/PLAN.md and the current authoritative evidence.

Scope
Disposable stock controls, same synthetic identity shape and strategy flags, browser and native contract capture, normalized fixture and provenance.
Current run boundary · Carry forward · Read-only reference. Replay in a disposable stock fixture only if the release, flags or normalization changes.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · —. Checksum-verified stock binaries or images for both versions, the release pin ledger, using a disposable database and client/browser fixture. Use the same strategy flags, schema and identity shape on v1.3.1 and v26.2.0. Pin the v26.2.0 source used by downstream tests.

Tasks
- Pin both releases and fixtures. Verify checksum, configuration, seed identity and clean database setup.
- Replay browser initialize, read, submit and password denial with the same client. Capture native initialization and native JSON outcome separately.
- Normalize volatile IDs and sensitive values. Record the retained behavior and deliberate adapter differences from the same fixture.

Acceptance criteria
- Both stock versions have reproducible records for browser redirects, flow fields, CSRF, cookie attributes, wrong and correct password, and the native control.
- The manifest pins releases, fixture revision and profile. A rerun yields the same normalized outcomes or an explained version-specific difference.
- The version ledger maps each expected adapter difference to a stock observation and identifies v26.2.0 as the downstream oracle. Include the release checksums.

Stop point
Retain the reviewed ledger. A changed oracle reopens only affected comparisons.
```
