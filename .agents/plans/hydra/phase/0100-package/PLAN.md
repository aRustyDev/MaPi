# A · Build and candidate provenance · Workstream plan

## Goal

Produce reproducible release bytes and a retained, measured pair that downstream stages can identify.

## Non-goals

Auth behavior, namespace decisions, or Cloudflare writes.

## Context

Two clean-archive issuer builds matched the retained Wasm. Two same-host pair builds reproduced all upload modules using the supplied issuer and normalized empty baseline. [Clean pair receipt](../../../../../docs/src/reports/hydra-clean-pair-rebuild.json) · [Rebuild method](../../../../../docs/src/reports/hydra-staging-review-local.md#service-pair-package-rebuild)

## Stage sequence

| Stage | Prerequisites | Required handoff | Dispatch |
| --- | --- | --- | --- |
| [H01](prompts/goal-01-issuer-build.md) · Reproduce the fixture-free issuer build | [H00](../0000-feasibility/prompts/goal-00-adoption-evidence.md) | issuer build receipt and ABI inventory | Evidenced locally |
| [H02](prompts/goal-02-service-pair-package.md) · Package and retain the service pair | [H01](prompts/goal-01-issuer-build.md) | candidate manifest, protected retained pair and no-bundle size receipt | Evidenced locally |

## Acceptance, failure and stop

Review the workstream when the listed outputs and the [H02](prompts/goal-02-service-pair-package.md) exit are dispositioned. An unresolved safety, authorization or artifact mismatch holds dependent execution. Link the candidate, evidence and applicable reviewer for each row. Stop at the workstream evidence and return the next eligible stage. [Master plan](../../PLAN.md)
