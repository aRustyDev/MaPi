# Hosted bearer MVP · Workstream plan

## Goal

Freeze and implement the signed bearer profile, then qualify it using independent relying parties, conformance and runtime limits.

## Non-goals

Production cutover or a Basic OP certification claim without evidence.

## Context

Profile design is ready while the Prototype issuer is held. The isolated JWT experiment emitted an empty audience. H16 depends on the approved contract. H17 conformance and H18 measurements share the qualified signed deployment and use separate load windows. [Winning rotation requirement](https://github.com/aRustyDev/MaPi/issues/133) · [Profile decision](https://github.com/aRustyDev/MaPi/issues/134) · [JWT experiment](../../../../../docs/src/reports/hydra-jwt-experiment.md)

## Stage sequence

| Stage | Prerequisites | Required handoff | Dispatch |
| --- | --- | --- | --- |
| [H15](prompts/goal-15-freeze-bearer-profile.md) · Freeze the bearer and conformance profile | [H00](../0000-feasibility/prompts/goal-00-adoption-evidence.md) | versioned bearer matrix and conformance decision | Ready in parallel |
| [H16](prompts/goal-16-implement-live-bearer.md) · Implement and locally prove the selected signed bearer surface | [H08](../0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md), [H15](prompts/goal-15-freeze-bearer-profile.md) | release manifest and local profile/regression matrix | Blocked |
| [H17](prompts/goal-17-hosted-bearer-conformance.md) · Qualify the hosted profile with two independent RPs | [H14](../0500-hosted-prototype/prompts/goal-14-prototype-review.md), [H16](prompts/goal-16-implement-live-bearer.md) | hosted profile and conformance matrix with RP pins | Preparation only |
| [H18](prompts/goal-18-hosted-runtime-mvp-review.md) · Measure hosted runtime and review MVP | H14 and H16 for scored load, [H17](prompts/goal-17-hosted-bearer-conformance.md) for final review | runtime report and reviewer-recorded MVP decision | Preparation only |

## Acceptance, failure and stop

Review the workstream when the listed outputs and the [H18](prompts/goal-18-hosted-runtime-mvp-review.md) exit are dispositioned. An unresolved safety, authorization or artifact mismatch holds dependent execution. Link the candidate, evidence and applicable reviewer for each row. Stop at the workstream evidence and return the next eligible stage. [Master plan](../../PLAN.md)
