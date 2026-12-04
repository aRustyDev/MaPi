# Production readiness and handoff · Specification

Verify the independent authorities survive the declared loss domain. Production routing and reopening have their own approvals. [Production milestone](../../../mapi/hydra/milestone/03-production.md)

| Stage | Observable acceptance |
| --- | --- |
| [H19](prompts/goal-19-emergency-key-retirement.md) | Online staleness and offline expiry satisfy the approved boundaries; independent evidence ties key, verifier, candidate and time window to W-003. |
| [H20](prompts/goal-20-independent-recovery.md) | Acknowledged online revocation cannot resurrect after restore, neighboring issuer remains available, absent independent evidence keeps the cohort held, and offline expiry is charted separately. |
| [H21](prompts/goal-21-cutover-handoff.md) | Both transition directions have a single-writer proof, reversible decision gates and signed-off conditions. Production movement/reopen remains an explicit application-owner decision. |

Use the failure criteria and stop point in each stage. Preserve the [shared invariants](../../SPEC.md) and [trust boundaries](../../refs/boundaries.md).
