# 02 · MVP

Run official login, operator flows and an approved issuer with two hosted projects and independent relying parties.

[GitHub milestone #3](https://github.com/aRustyDev/MaPi/milestone/3) · [Historical MaPi plan](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/02-mvp/roadmap.md)

## Exit gate

Record the Hydra decision and exact candidate. Verify hosted isolation, mandatory S256 and the declared official conformance result, rollover, live session revocation, usability, operator recovery and measured runtime before pilot authorization.

## Issue sequence

Resolve issuer selection and profile, then gather hosted client, component and operator evidence for pilot sign-off.

| Sequence | Existing issues and component gates |
| --- | --- |
| 1 | [#37](../docs/existing-work.md#issue-37), [#38](../docs/existing-work.md#issue-38), [#39](../docs/existing-work.md#issue-39), [#40](../docs/existing-work.md#issue-40), [#41](../docs/existing-work.md#issue-41), [#42](../docs/existing-work.md#issue-42) |
| 2 | [#128](../docs/existing-work.md#issue-128), [#132](../docs/existing-work.md#issue-132), [#133](../docs/existing-work.md#issue-133), [#161](../docs/existing-work.md#issue-161), [#162](../docs/existing-work.md#issue-162), [#163](../docs/existing-work.md#issue-163), [#164](../docs/existing-work.md#issue-164) |
| 3 | [#43](../docs/existing-work.md#issue-43), [#44](../docs/existing-work.md#issue-44), [#45](../docs/existing-work.md#issue-45), [#46](../docs/existing-work.md#issue-46), [#47](../docs/existing-work.md#issue-47), [#48](../docs/existing-work.md#issue-48), [#49](../docs/existing-work.md#issue-49), [#134](../docs/existing-work.md#issue-134), [#135](../docs/existing-work.md#issue-135) |
| 4 | [#50](../docs/existing-work.md#issue-50) |

Groups show planning order. Existing issues retain their own milestone, ownership and native dependencies. See [existing work](../docs/existing-work.md) for the issue inventory.

## Two hosted candidates

Run the Hydra-only issuer pilot with Nextgen sessions using [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#134](https://github.com/aRustyDev/MaPi/issues/134) · [#135](https://github.com/aRustyDev/MaPi/issues/135) · [#191](https://github.com/aRustyDev/MaPi/issues/191). Qualify the subsequent Kratos-backed ZITADEL journey through [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#219](https://github.com/aRustyDev/MaPi/issues/219) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222). Keep issuer and browser-session evidence attributed to the authority that was exercised. Keto and Talos can advance in parallel. [Cross-workstream blockers](../docs/workstream-dependencies.md)

## Feature and capability phase plans

| Phase plan | Objective | Selected tracked work |
| --- | --- | --- |
| [F-001](../phase/02-mvp/f-001-login-and-sessions.md) · Official ZITADEL login and session journeys | Qualify the official login for the hosted pilot. | [#35](../docs/existing-work.md#issue-35), [#36](../docs/existing-work.md#issue-36), [#44](../docs/existing-work.md#issue-44), [#47](../docs/existing-work.md#issue-47) |
| [F-002](../phase/02-mvp/f-002-bearer-issuer.md) · Bearer OIDC and independent relying parties | Qualify the selected bearer implementation for two hosted projects. | [#39](../docs/existing-work.md#issue-39), [#40](../docs/existing-work.md#issue-40), [#41](../docs/existing-work.md#issue-41), [#42](../docs/existing-work.md#issue-42) |
| [F-004](../phase/02-mvp/f-004-project-isolation.md) · Tenant provisioning, origin routing and project isolation | Prove operator provisioning and tenant separation on the hosted pilot. | [#37](../docs/existing-work.md#issue-37), [#38](../docs/existing-work.md#issue-38), [#44](../docs/existing-work.md#issue-44), [#49](../docs/existing-work.md#issue-49) |
| [F-005](../phase/02-mvp/f-005-console-and-admin.md) · ZITADEL Console, operator workflow, API, CLI and SDKs | Qualify the minimal hosted operator workflow. | [#35](../docs/existing-work.md#issue-35), [#37](../docs/existing-work.md#issue-37), [#38](../docs/existing-work.md#issue-38), [#46](../docs/existing-work.md#issue-46) |
| [F-011](../phase/02-mvp/f-011-operating-and-recovery.md) · Portable operations, recovery, and release readiness | Qualify operator readiness and rollout safeguards for the selected pilot candidate. | [#46](../docs/existing-work.md#issue-46), [#48](../docs/existing-work.md#issue-48), [#49](../docs/existing-work.md#issue-49), [#50](../docs/existing-work.md#issue-50) |
| [C-001](../phase/02-mvp/c-001-worker-ingress-and-assets.md) · Worker ingress, Static Assets and scoped routing | Qualify pilot ingress and public readiness. | [#35](../docs/existing-work.md#issue-35), [#38](../docs/existing-work.md#issue-38), [#44](../docs/existing-work.md#issue-44), [#46](../docs/existing-work.md#issue-46) |
| [C-003](../phase/02-mvp/c-003-wasm-and-postgres.md) · Go/Wasm Worker runtimes and Postgres transaction affinity | Qualify hosted Hydra and transaction behavior for the selected pilot. | [#49](../docs/existing-work.md#issue-49), [#132](../docs/existing-work.md#issue-132), [#133](../docs/existing-work.md#issue-133), [#135](../docs/existing-work.md#issue-135) |
| [C-004](../phase/02-mvp/c-004-session-and-grant-fencing.md) · Session authority, refresh release and revocation fencing | Qualify token release and session authority on the pilot. | [#36](../docs/existing-work.md#issue-36), [#39](../docs/existing-work.md#issue-39), [#40](../docs/existing-work.md#issue-40), [#44](../docs/existing-work.md#issue-44) |
| [C-005](../phase/02-mvp/c-005-credentials-and-keys.md) · Issuer keys, credentials and independent custody | Qualify issuer keys and custody for the isolated pilot. | [#39](../docs/existing-work.md#issue-39), [#44](../docs/existing-work.md#issue-44), [#45](../docs/existing-work.md#issue-45), [#48](../docs/existing-work.md#issue-48) |
| [C-006](../phase/02-mvp/c-006-compatibility-harness.md) · Pinned frontend and API differential evidence | Qualify the declared pilot profile and login journeys. | [#35](../docs/existing-work.md#issue-35), [#36](../docs/existing-work.md#issue-36), [#41](../docs/existing-work.md#issue-41), [#42](../docs/existing-work.md#issue-42) |
| [C-010](../phase/02-mvp/c-010-telemetry-and-envelopes.md) · Redacted traces, metrics, alerts and load envelope | Qualify targeted readiness and redacted hosted signals. | [#46](../docs/existing-work.md#issue-46), [#49](../docs/existing-work.md#issue-49), [#50](../docs/existing-work.md#issue-50), [#135](../docs/existing-work.md#issue-135) |
| [C-011](../phase/02-mvp/c-011-recovery-and-ownership.md) · Fenced migration, independent recovery and reopening | Qualify the candidate recovery and invalidation runbook. | [#44](../docs/existing-work.md#issue-44), [#48](../docs/existing-work.md#issue-48), [#50](../docs/existing-work.md#issue-50), [#135](../docs/existing-work.md#issue-135) |
| [C-013](../phase/02-mvp/c-013-artifact-provenance.md) · Reproducible candidate, pins and deployment provenance | Record exact hosted pilot provenance. | [#49](../docs/existing-work.md#issue-49), [#50](../docs/existing-work.md#issue-50), [#132](../docs/existing-work.md#issue-132), [#135](../docs/existing-work.md#issue-135) |

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [Issue index](../docs/github-issues.md)
