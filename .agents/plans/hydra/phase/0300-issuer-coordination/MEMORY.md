# C · Issuer transaction and fences · Stage memory

**Evidence reviewed December 4, 2026.** Candidate-specific results and unresolved requirements are recorded below.

| Stage | Dispatch and scope | Evidence or governing requirement |
| --- | --- | --- |
| [H05](prompts/goal-05-atomic-mint-release.md) | **Evidenced locally.** Receipt linkage, rollback and release fencing have local witnesses. Bind each case to its specific module and harness. | [Receipt matching](../../../../../docs/src/reports/hydra-access-receipt-local.md) · [Closed-fence correction](../../../../../docs/src/reports/hydra-fence-fix-local.md) |
| [H06](prompts/goal-06-rotation-and-revocation.md) | **Evidenced locally.** Local tests cover both strict-reuse orderings and exact revocation among 128 grants. The owner approved one durable winner with zero or one HTTP releases under the two contested orderings. H16 passed both orderings and 128-grant isolation on its exact signed pair in local workerd. Hosted confirmation remains open. | [Signed local cases](../../../../../docs/src/reports/hydra-h16-signed-bearer-local.md#verification-and-evidence) · [Replay orderings](../../../../../docs/src/reports/hydra-refresh-replay-local.md) · [128-grant result](../../../../../docs/src/reports/hydra-staging-review-local.md#local-behavior) · [Winning rotation requirement](https://github.com/aRustyDev/MaPi/issues/133) |
| [H07](prompts/goal-07-unknown-attempt-recovery.md) | **Evidenced locally.** Local cutoff, uncertain attempts and post-commit fault cases have receipts. Hosted old-event exclusivity is open. | [Reservation and cutoff](../../../../../docs/src/reports/hydra-mvp-settlement.md) · [Post-commit faults](../../../../../docs/src/reports/hydra-staging-review-local.md#local-behavior) |

Record the result, artifact, environment, evidence link and remaining decision. Keep persistent evidence in the canonical reports. [Mint settlement and barrier design](../../../../../docs/src/reports/hydra-mvp-settlement.md)
