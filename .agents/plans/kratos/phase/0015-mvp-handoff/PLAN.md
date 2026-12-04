# 0015 · MVP acceptance and pilot handoff · Standalone stage plan

**Milestone** MVP · **Work item** — · **Snapshot** Browser matrix, hosted grant race, full capacity and hosted outage remain open. · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#223](https://github.com/aRustyDev/MaPi/issues/223) · [#227](https://github.com/aRustyDev/MaPi/issues/227) · [#185](https://github.com/aRustyDev/MaPi/issues/185)

## Run status and parallel work

**Blocked.** Maintain a read-only evidence ledger in parallel if useful. Hold pilot sign-off until every required hosted gate has compatible receipts.

## Goal

Audit and publish the full Kratos MVP exit evidence on the exact selected candidate and issue the scoped pilot handoff.

## Scope

Artifact, topology, schema, frontend, session lifecycle, operator, capacity, outage, selected email and cleanup evidence with an independently reviewed requirement matrix. Read-only evidence audit until an authorized issue or release owner approves the recorded disposition.

## Non-goals

No promotion to production, no umbrella closure from partial tests, no adding unapproved account journeys, and no accept-as-is on open required gates.

## Prerequisites

- Stage inputs · [0006](../0006-private-staging/PLAN.md), [0007](../0007-hosted-browser/PLAN.md), [0008](../0008-operator-reads/PLAN.md), [0009](../0009-hydra-grant-lifecycle/PLAN.md), [0011](../0011-sustained-capacity/PLAN.md), [0012](../0012-origin-outage/PLAN.md) · [0013](../0013-courier-delivery/PLAN.md)/[0014](../0014-account-recovery/PLAN.md) for invitation and any project with qualified reset,  subject to a recorded scope decision.
- Reviewed handoff receipts from all required prerequisites, explicit #147 decision for each conditional journey, current GitHub issue/milestone state, and an independent reviewer. Identify the actual target cohort and whether its launch includes invitation and qualified reset. Pin one manifest for Workers, schema, browser, authority policy, verifier and topology. Record each evidence window and any replay decision.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

Private staging and operator reads were already proven on documented pins. Failed capacity preflight, hosted Hydra composition and outage evidence are separate requirements and must be reconciled against the exact selected candidate. Private staging approval and acceptance of the composed pilot are separate decisions.

## Example

Size, startup and browser smoke alone leave hosted capacity and Hydra race unresolved. The dossier shows each as a distinct gate with its evidence state.

## Steps and tasks

1. Build a requirement-by-requirement matrix that pins deployment, artifact, asset, schema, origin and acceptance test. Mark each row and cite a primary observation.
2. Reconcile any changed candidate, retest affected gates and verify cleaned fixture state. Keep proven time-limited evidence distinct from live and local observations.
3. Publish the dossier and update only supported issue acceptance. Obtain explicit scope/owner sign-off and hand the verified scope to the MaPi release consumer.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Every required gate is proven on the approved compatible candidate and reviewed independently. Conditional exclusions are recorded with rationale and routing remains private.
- [ ] The plan and issue links resolve, evidence is reproducible and redacted, and the owner can trace every proposed closure. Only then close the MVP milestone.
- [ ] List 0007, 0008, 0009, 0011, 0012 and each adopted 0013/0014 row with observed result, exact pins and reviewer. A distinct fault deployment must trace to the same reviewed artifact with its isolated bindings identified. An owner-approved scope change is needed to omit an adopted invitation.

## Failure criteria

Stale or incompatible pins, missing hosted fault/race or load proof, unapproved email, no independent evidence, or unknown cleanup means the pilot milestone remains open. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A candidate dossier, accepted issue status and a scoped identity pilot handoff.

Publish the first unresolved gate and its owner with the dossier in draft. Only a complete private pilot dossier can reach sign-off. Retain Nextgen for the first Hydra-only pilot.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0015 — MVP acceptance and pilot handoff.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0015-mvp-handoff/. Replay earlier evidence only when needed to verify this stage.

Scope
Artifact, topology, schema, frontend, session lifecycle, operator, capacity, outage, selected email and cleanup evidence with an independently reviewed requirement matrix.
Read-only evidence audit until an authorized issue or release owner approves the recorded disposition.

Run status at the reviewed snapshot
Blocked · Maintain a read-only evidence ledger in parallel if useful. Hold pilot sign-off until every required hosted gate has compatible receipts.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0006,0007,0008,0009,0011,0012 · 0013/0014 for invitation and any project with qualified reset, subject to a recorded scope decision. Reviewed handoff receipts from all required prerequisites, explicit #147 decision for each conditional journey, current GitHub issue/milestone state, and an independent reviewer. Identify the actual target cohort and whether its launch includes invitation and qualified reset. Pin one manifest for Workers, schema, browser, authority policy, verifier and topology. Record each evidence window and any replay decision.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Every required gate is proven on the approved compatible candidate and reviewed independently. Conditional exclusions are recorded with rationale and routing remains private.
- The plan and issue links resolve, evidence is reproducible and redacted, and the owner can trace every proposed closure. Only then close the MVP milestone.
- List 0007, 0008, 0009, 0011, 0012 and each adopted 0013/0014 row with observed result, exact pins and reviewer. A distinct fault deployment must trace to the same reviewed artifact with its isolated bindings identified. An owner-approved scope change is needed to omit an adopted invitation.

Failure criterion
Stale or incompatible pins, missing hosted fault/race or load proof, unapproved email, no independent evidence, or unknown cleanup means the pilot milestone remains open.

Stop point
Publish the first unresolved gate and its owner with the dossier in draft. Only a complete private pilot dossier can reach sign-off. Retain Nextgen for the first Hydra-only pilot.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Canonical MVP milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/02-mvp.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
- [Kratos approval and journey scope](https://github.com/aRustyDev/MaPi/issues/147)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
