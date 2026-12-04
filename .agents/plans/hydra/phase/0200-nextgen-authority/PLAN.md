# B · Nextgen session authority · Workstream plan

## Goal

Verify live Nextgen ownership, session and generation at the private interface and deny stale or unavailable authority.

## Non-goals

Kratos replacement or a project-owner relocation.

## Context

Exact local workerd evidence uses real Nextgen. Keep stale owner, route generation and actual UI versus direct SDK-style coverage legible. [Real Nextgen authority evidence](../../../../../docs/src/reports/hydra-live-authority-local.md)

## Stage sequence

| Stage | Prerequisites | Required handoff | Dispatch |
| --- | --- | --- | --- |
| [H03](prompts/goal-03-authority-contract.md) · Bound the Nextgen session verifier | [H00](../0000-feasibility/prompts/goal-00-adoption-evidence.md) | verifier contract and local integration evidence | Evidenced locally |
| [H04](prompts/goal-04-nextgen-login-consent.md) · Bind browser login and consent to the issuer | [H03](prompts/goal-03-authority-contract.md) | browser challenge and logout contract case report | Evidenced locally |

## Acceptance, failure and stop

Review the workstream when the listed outputs and the [H04](prompts/goal-04-nextgen-login-consent.md) exit are dispositioned. An unresolved safety, authorization or artifact mismatch holds dependent execution. Link the candidate, evidence and applicable reviewer for each row. Stop at the workstream evidence and return the next eligible stage. [Master plan](../../PLAN.md)
