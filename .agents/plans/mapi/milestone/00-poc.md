# 00 · PoC

Carry forward the reproducible Nextgen comparison and the separate Hydra feasibility evidence. Preserve the closed milestone's original result.

[GitHub milestone #1](https://github.com/aRustyDev/MaPi/milestone/1) · [Historical MaPi plan](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/00-poc/roadmap.md)

## Exit gate

The pinned fixture identifies source, toolchains, hosted revision and observed password, session, audit, restart and scoped restore behavior. Hydra feasibility is limited to its recorded artifact and environment.

## Issue sequence

Verify the baseline and publish experiment evidence before selecting an Ory adoption path.

| Sequence | Existing issues and component gates |
| --- | --- |
| 1 | [#23](../docs/existing-work.md#issue-23), [#24](../docs/existing-work.md#issue-24), [#25](../docs/existing-work.md#issue-25), [#26](../docs/existing-work.md#issue-26), [#27](../docs/existing-work.md#issue-27), [#28](../docs/existing-work.md#issue-28) |
| 2 | [#128](../docs/existing-work.md#issue-128), [#136](../docs/existing-work.md#issue-136), [#137](../docs/existing-work.md#issue-137) |

Groups show planning order. Existing issues retain their own milestone, ownership and native dependencies. See [existing work](../docs/existing-work.md) for the issue inventory.

## Component inputs

Start with the pinned assessments for [ZITADEL](../zitadel/docs/assessment.md), [Hydra](../hydra/docs/assessment.md), [Kratos](../kratos/docs/assessment.md), [Keto](../keto/docs/assessment.md) and [Talos](../talos/docs/assessment.md). Capture their source, edition and candidate independently. The existing Phase 0 result remains the historical comparison lane. [Cross-workstream blockers](../docs/workstream-dependencies.md)

## Feature and capability phase plans

| Phase plan | Objective | Selected tracked work |
| --- | --- | --- |
| [F-001](../phase/00-poc/f-001-login-and-sessions.md) · Official ZITADEL login and session journeys | Reproduce the password and session baseline. | [#24](../docs/existing-work.md#issue-24), [#25](../docs/existing-work.md#issue-25) |
| [F-002](../phase/00-poc/f-002-bearer-issuer.md) · Bearer OIDC and independent relying parties | Record the Hydra-only execution and refresh race feasibility result. | [#128](../docs/existing-work.md#issue-128), [#136](../docs/existing-work.md#issue-136), [#137](../docs/existing-work.md#issue-137) |
| [F-004](../phase/00-poc/f-004-project-isolation.md) · Tenant provisioning, origin routing and project isolation | Reproduce isolated project provisioning and the baseline owner. | [#23](../docs/existing-work.md#issue-23), [#26](../docs/existing-work.md#issue-26) |
| [F-008](../phase/00-poc/f-008-audit-and-events.md) · Durable mutation audit, event history and retention | Establish that product mutation and audit share a commit. | [#25](../docs/existing-work.md#issue-25) |
| [F-011](../phase/00-poc/f-011-operating-and-recovery.md) · Portable operations, recovery, and release readiness | Record reproducible baseline and isolated bookmark recovery. | [#23](../docs/existing-work.md#issue-23), [#26](../docs/existing-work.md#issue-26), [#27](../docs/existing-work.md#issue-27), [#28](../docs/existing-work.md#issue-28) |
| [C-001](../phase/00-poc/c-001-worker-ingress-and-assets.md) · Worker ingress, Static Assets and scoped routing | Pin the original Worker entry and first hosted fixture. | [#23](../docs/existing-work.md#issue-23), [#26](../docs/existing-work.md#issue-26) |
| [C-002](../phase/00-poc/c-002-sqlite-owner-and-bridge.md) · Project owner, exact SQLite and transaction bridge | Establish commit and restore semantics. | [#25](../docs/existing-work.md#issue-25), [#27](../docs/existing-work.md#issue-27), [#32](../docs/existing-work.md#issue-32) |
| [C-003](../phase/00-poc/c-003-wasm-and-postgres.md) · Go/Wasm Worker runtimes and Postgres transaction affinity | Record Nextgen Wasm and hosted Hydra spike baselines. | [#23](../docs/existing-work.md#issue-23), [#31](../docs/existing-work.md#issue-31), [#128](../docs/existing-work.md#issue-128), [#136](../docs/existing-work.md#issue-136) |
| [C-004](../phase/00-poc/c-004-session-and-grant-fencing.md) · Session authority, refresh release and revocation fencing | Pin the session transition and scoped refresh-race baseline. | [#24](../docs/existing-work.md#issue-24), [#25](../docs/existing-work.md#issue-25), [#128](../docs/existing-work.md#issue-128), [#136](../docs/existing-work.md#issue-136) |
| [C-006](../phase/00-poc/c-006-compatibility-harness.md) · Pinned frontend and API differential evidence | Freeze the observable reference and evidence map. | [#23](../docs/existing-work.md#issue-23), [#24](../docs/existing-work.md#issue-24), [#28](../docs/existing-work.md#issue-28) |
| [C-009](../phase/00-poc/c-009-audit-and-durable-work.md) · Atomic audit, durable work and redelivery | Reproduce transactional audited mutation and isolated recovery. | [#25](../docs/existing-work.md#issue-25), [#27](../docs/existing-work.md#issue-27) |
| [C-011](../phase/00-poc/c-011-recovery-and-ownership.md) · Fenced migration, independent recovery and reopening | Establish the observed isolated recovery scope. | [#25](../docs/existing-work.md#issue-25), [#27](../docs/existing-work.md#issue-27) |
| [C-013](../phase/00-poc/c-013-artifact-provenance.md) · Reproducible candidate, pins and deployment provenance | Record reproducible local and hosted baseline artifacts. | [#23](../docs/existing-work.md#issue-23), [#26](../docs/existing-work.md#issue-26), [#28](../docs/existing-work.md#issue-28) |

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [Issue index](../docs/github-issues.md)
