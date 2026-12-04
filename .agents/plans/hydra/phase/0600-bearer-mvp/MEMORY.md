# Hosted bearer MVP · Stage memory

**Evidence reviewed December 4, 2026.** Candidate-specific results and unresolved requirements are recorded below.

| Stage | Dispatch and scope | Evidence or governing requirement |
| --- | --- | --- |
| [H15](prompts/goal-15-freeze-bearer-profile.md) | **Draft complete.** The proposed v0.1.0 profile includes zero or one HTTP release for one winning durable rotation, exact OIDF variants and mandatory S256. Acceptance requires the recorded #133 and #134 owner decisions. | [H15 bearer profile draft](../../../../../docs/src/reports/hydra-h15-bearer-profile.md) · [Winning rotation requirement](https://github.com/aRustyDev/MaPi/issues/133) · [Profile decision](https://github.com/aRustyDev/MaPi/issues/134) · [JWT experiment](../../../../../docs/src/reports/hydra-jwt-experiment.md) |
| [H16](prompts/goal-16-implement-live-bearer.md) | **Blocked.** Wait for the H15 approved profile and matching H08 inputs before changing the release build. | [JWT experiment](../../../../../docs/src/reports/hydra-jwt-experiment.md) · [Live bearer requirements](../../../mapi/hydra/phase/02-mvp/local-workstreams.md#public-bearer-and-revocation-implementation) |
| [H17](prompts/goal-17-hosted-bearer-conformance.md) | **Preparation only.** Pin the independent JS and Go fixtures locally now. Hosted scoring waits for H14, H16 and verified deployment of the signed candidate. | [MVP qualification](https://github.com/aRustyDev/MaPi/issues/134) · [Versioned contract](https://github.com/aRustyDev/MaPi/issues/191) |
| [H18](prompts/goal-18-hosted-runtime-mvp-review.md) | **Preparation only.** Map thresholds and failure diagnostics now. Scored load needs the approved hosted bearer candidate and its own window. MVP review also needs H17. | [Approved workload](https://github.com/aRustyDev/MaPi/issues/135) · [Alert dependency](../../../mapi/docs/workstream-dependencies.md#hydra-operator-alert-delivery) |

Record the result, artifact, environment, evidence link and remaining decision. Keep persistent evidence in the canonical reports. [MVP milestone](../../../mapi/hydra/milestone/02-mvp.md)
