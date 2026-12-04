# Production readiness and handoff · Stage memory

**Evidence reviewed December 4, 2026.** Candidate-specific results and unresolved requirements are recorded below.

| Stage | Dispatch and scope | Evidence or governing requirement |
| --- | --- | --- |
| [H19](prompts/goal-19-emergency-key-retirement.md) | **Blocked.** After H18, run the signer exercise alongside H20 only with isolated signers, verifiers and state. | [Signer retirement](https://github.com/aRustyDev/MaPi/issues/192) |
| [H20](prompts/goal-20-independent-recovery.md) | **Blocked.** After H18, run recovery alongside H19 only in a separate restore domain with independently controlled evidence. | [Recovery requirements](../../../mapi/hydra/docs/recovery.md) |
| [H21](prompts/goal-21-cutover-handoff.md) | **Blocked.** Both H19 and H20 receipts and a scoped single-writer rehearsal are required for the application-owner handoff. | [Production handoff](https://github.com/aRustyDev/MaPi/issues/193) |

Record the result, artifact, environment, evidence link and remaining decision. Keep persistent evidence in the canonical reports. [Production milestone](../../../mapi/hydra/milestone/03-production.md)
