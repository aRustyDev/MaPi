# 0005.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0005 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0005-live-session-contract/PLAN.md and the current authoritative evidence.

Scope
Uncached WhoAmI, per-session DO fence, per-project session inventory, expiry, disable/re-enable, ambiguous logout and repeatable cleanup intent.
Current run boundary · Carry forward · Carry the stock WhoAmI and scope-fence baseline forward. Candidate-specific reader parity belongs in the 0010 repair fixture.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0004. 0003 owner and generation rules, 0004 browser flow, two local scope fixtures and controls for invalid and unavailable authority. Pin the authority and release policy, trusted owner/generation, expiry clock and independent stock Admin observer.

Tasks
- Exercise active, missing, expired, revoked, disabled, foreign and unavailable sessions. Recheck scope and exact session identity before release.
- Verify empty and paginated inventory. Hold an in-flight read through disable, direct revoke or scope-generation change and check its release guard.
- Replay an ambiguous logout and restart the local fence. Inspect durable cleanup intent and verify convergent, repeatable outcomes.

Acceptance criteria
- The first live read after a direct revoke denies the target and preserves an unrelated session. Unavailable has a distinct closed response.
- Inventory has exact scoped membership and empty results. Replay/restart leaves one durable cleanup intent and no stale release.
- Record distinct unauthenticated and unavailable results and the active MaPi-observed inventory boundary. Broader stock inactive inventory and concurrency-sensitive pagination have separate coverage under #330.

Stop point
Hand off the proved local scope. A different credential reader or assurance policy needs a new comparison before release.
```
