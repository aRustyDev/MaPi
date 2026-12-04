# A · Build and candidate provenance · Stage memory

**Evidence reviewed December 4, 2026.** Candidate-specific results and unresolved requirements are recorded below.

| Stage | Dispatch and scope | Evidence or governing requirement |
| --- | --- | --- |
| [H01](prompts/goal-01-issuer-build.md) | **Evidenced locally.** Two clean source archives rebuilt the retained issuer Wasm byte for byte on one host using shared caches. | [Issuer rebuilds](../../../../../docs/src/reports/hydra-staging-review-local.md#issuer-wasm-rebuild) · [Build and ABI evidence](../../../../../docs/src/reports/hydra-mvp-build.md) |
| [H02](prompts/goal-02-service-pair-package.md) | **Evidenced locally.** Two clean Nextgen builds reproduced all three upload inventories using the rebuilt issuer, copied staging configs and the recorded empty-baseline epoch. | [Clean pair receipt](../../../../../docs/src/reports/hydra-clean-pair-rebuild.json) · [Rebuild method](../../../../../docs/src/reports/hydra-staging-review-local.md#service-pair-package-rebuild) |

Record the result, artifact, environment, evidence link and remaining decision. Keep persistent evidence in the canonical reports. [Build checkpoint](../../../../../docs/src/reports/hydra-mvp-build.md)
