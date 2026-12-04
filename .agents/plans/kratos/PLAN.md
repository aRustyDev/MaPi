# Kratos orchestration plan

## Goal

Reach a reviewed, reproducible private identity pilot on the exact Kratos candidate, then rehearse production recovery and produce the release handoff.

## Work unit

One stage owns a named contract or an acceptance gate, an observable result, and a stop point. A stage may read preceding evidence and deliver its own changes. Its downstream stage receives a reviewed handoff tied to the exact candidate and environment. Make each hosted mutation and dependency visible in the stage record.

Select work from the [parallel schedule](ROADMAP.md) and check the [reviewed MVP evidence](refs/mvp-review.md) before reserving a hosted window. A partial stage can release its independent local work while its hosted prerequisites remain open.

## Execution

1. Re-read the [source inventory](refs/sources.md) and [stage index](phase/INDEX.md). Determine the current state from repository, provider and issue sources. Historical results supply evidence, especially for already accepted work.
2. Schedule independent edges from the [roadmap](ROADMAP.md) in parallel. Use isolated branches and separate fixtures. Serialize writes to shared staging resources and preserve the exact candidate during each evidence window.
3. Keep implementation cycles short. Land narrow reviewed PRs when their exact heads and checks pass and the stage has authority for a merge. Track a non-blocking problem in the existing work item or a follow-up when GitHub writes are authorized. Continue the stage.
4. Pass the evidence receipt below to a reviewer. Blocking findings require a fix or a recorded incomplete state. The reviewer checks the current head and the behavior the tests actually exercise.
5. Stop at the declared stage boundary. Move to the next stage only under its own invocation and applicable authorization. Close GitHub work only when every applicable criterion has exact evidence.

## Suggested team model

When the operator explicitly starts orchestration, use Sol 6.2 to coordinate. Prefer Terra 6.1 for implementation and use Sol 6.2 when the work benefits from it. Use independent Sol 6.2 reviewers and Astra 6.2 for higher-complexity reviews when needed. Keep one owner for a shared hosted mutation, active test run or credential scope.

## Evidence handoff

| Field | Required content |
| --- | --- |
| Scope | Stage ID, work item, allowed environment, actual operation and authorization source |
| Candidate | Repository revision, upstream pin, artifact and asset digests, active versions/traffic, schema and migration ledger where relevant |
| Verification | Exact check, fixture version, expected and observed outcomes, independent readback and limitations |
| Safety | Data scope, fail-closed or rollback behavior and physical cleanup result |
| Disposition | Gate state, reviewer, affected downstream stage and any same-candidate replay required |

## Acceptance or failure

A reported pass needs evidence for each stage criterion. Local, hosted synthetic and production-like results carry distinct scopes. A failed gate is a deliverable when it states the exact observation, reconciles cleanup and describes the reviewable prerequisite to resume. A failing or unmeasured gate remains open on the milestone.

[Authority](AUTH.md) · [Orchestrator prompt](templates/prompts/orchestrate.md) · [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
