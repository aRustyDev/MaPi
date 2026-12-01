# 03 · Compatibility and Ory adoption

Complete the approved ZITADEL-facing compatibility matrix, retaining the pinned Nextgen fallback and comparison lane while qualifying the planned Ory backend authorities.

[GitHub milestone #4](https://github.com/aRustyDev/MaPi/milestone/4) · [Historical MaPi plan](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/03-parity/roadmap.md)

## Exit gate

The approved surface has source and observable acceptance evidence on a hosted build. Record Kratos, Keto and Talos decisions, authoritative scopes and the optional Oathkeeper result. Complete #111 independently for any full shipped Nextgen claim.

## Issue sequence

Agree the client contract, prove integrations and supporting authorities, and then close only the achieved compatibility claims.

| Sequence | Existing issues and component gates |
| --- | --- |
| 1 | [#60](../docs/existing-work.md#issue-60), [#61](../docs/existing-work.md#issue-61), [#62](../docs/existing-work.md#issue-62), [#66](../docs/existing-work.md#issue-66) |
| 2 | [#67](../docs/existing-work.md#issue-67), [#68](../docs/existing-work.md#issue-68), [#74](../docs/existing-work.md#issue-74), [#75](../docs/existing-work.md#issue-75), [#89](../docs/existing-work.md#issue-89), [#92](../docs/existing-work.md#issue-92), [#95](../docs/existing-work.md#issue-95), [#99](../docs/existing-work.md#issue-99), [#102](../docs/existing-work.md#issue-102) |
| 3 | [#104](../docs/existing-work.md#issue-104), [#105](../docs/existing-work.md#issue-105), [#106](../docs/existing-work.md#issue-106), [#107](../docs/existing-work.md#issue-107), [#108](../docs/existing-work.md#issue-108), [#109](../docs/existing-work.md#issue-109), [#110](../docs/existing-work.md#issue-110), [#111](../docs/existing-work.md#issue-111) |
| 4 | [#129](../docs/existing-work.md#issue-129), [#130](../docs/existing-work.md#issue-130), [#131](../docs/existing-work.md#issue-131), [#139](../docs/existing-work.md#issue-139), [#141](../docs/existing-work.md#issue-141), [#144](../docs/existing-work.md#issue-144), [#147](../docs/existing-work.md#issue-147), [#149](../docs/existing-work.md#issue-149), [#150](../docs/existing-work.md#issue-150), [#151](../docs/existing-work.md#issue-151), [#153](../docs/existing-work.md#issue-153) |

Groups show planning order. Existing issues retain their own milestone, ownership and native dependencies. See [existing work](../docs/existing-work.md) for the issue inventory.

## Selected Console and machine routes

Resolve the scoped identity projection in [#223](https://github.com/aRustyDev/MaPi/issues/223) · [#228](https://github.com/aRustyDev/MaPi/issues/228) and the Keto Admin contract in [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#207](https://github.com/aRustyDev/MaPi/issues/207) · [#233](https://github.com/aRustyDev/MaPi/issues/233). Machine ingress in [#198](https://github.com/aRustyDev/MaPi/issues/198) consumes the scoped policy proof in [#205](https://github.com/aRustyDev/MaPi/issues/205). [#230](https://github.com/aRustyDev/MaPi/issues/230) is the optional Talos Console UI decision. [Cross-workstream blockers](../docs/workstream-dependencies.md)

## Feature and capability phase plans

| Phase plan | Objective | Selected tracked work |
| --- | --- | --- |
| [F-001](../phase/03-parity/f-001-login-and-sessions.md) · Official ZITADEL login and session journeys | Close approved frontend journeys over the selected identity backend. | [#89](../docs/existing-work.md#issue-89), [#90](../docs/existing-work.md#issue-90), [#92](../docs/existing-work.md#issue-92), [#108](../docs/existing-work.md#issue-108) |
| [F-003](../phase/03-parity/f-003-identity-lifecycle.md) · Accounts, registration, recovery classification and passkeys | Ship the approved account and session journeys through the ZITADEL frontend. | [#51](../docs/existing-work.md#issue-51), [#52](../docs/existing-work.md#issue-52), [#88](../docs/existing-work.md#issue-88), [#89](../docs/existing-work.md#issue-89) |
| [F-004](../phase/03-parity/f-004-project-isolation.md) · Tenant provisioning, origin routing and project isolation | Preserve project, origin and ownership semantics under integrated management. | [#68](../docs/existing-work.md#issue-68), [#69](../docs/existing-work.md#issue-69), [#70](../docs/existing-work.md#issue-70), [#71](../docs/existing-work.md#issue-71) |
| [F-005](../phase/03-parity/f-005-console-and-admin.md) · ZITADEL Console, operator workflow, API, CLI and SDKs | Integrate pinned Console, API, CLI and SDK surfaces adopted by MaPi. | [#53](../docs/existing-work.md#issue-53), [#54](../docs/existing-work.md#issue-54), [#55](../docs/existing-work.md#issue-55), [#56](../docs/existing-work.md#issue-56) |
| [F-006](../phase/03-parity/f-006-delegated-authorization.md) · Delegated authorization and project/team ownership | Qualify the tenant-scoped permission adapter and reviewed Keto path. | [#57](../docs/existing-work.md#issue-57), [#66](../docs/existing-work.md#issue-66), [#67](../docs/existing-work.md#issue-67), [#69](../docs/existing-work.md#issue-69) |
| [F-007](../phase/03-parity/f-007-external-providers.md) · Google and generic OIDC provider sign-in | Prove real external IdP journeys behind an approved egress path. | [#58](../docs/existing-work.md#issue-58), [#65](../docs/existing-work.md#issue-65), [#86](../docs/existing-work.md#issue-86), [#94](../docs/existing-work.md#issue-94) |
| [F-008](../phase/03-parity/f-008-audit-and-events.md) · Durable mutation audit, event history and retention | Deliver scoped event history and selected retention, export and background work. | [#59](../docs/existing-work.md#issue-59), [#63](../docs/existing-work.md#issue-63), [#64](../docs/existing-work.md#issue-64), [#99](../docs/existing-work.md#issue-99) |
| [F-009](../phase/03-parity/f-009-api-keys.md) · Scoped API-key administration and verification | Qualify the supported Talos storage edition and API key lifecycle. | [#131](../docs/existing-work.md#issue-131), [#139](../docs/existing-work.md#issue-139), [#141](../docs/existing-work.md#issue-141), [#145](../docs/existing-work.md#issue-145) |
| [F-010](../phase/03-parity/f-010-webhooks-and-delivery.md) · Signed webhook and selected async delivery | Qualify signed inbound webhooks and selected delivery. | [#101](../docs/existing-work.md#issue-101), [#102](../docs/existing-work.md#issue-102), [#103](../docs/existing-work.md#issue-103), [#151](../docs/existing-work.md#issue-151) |
| [F-012](../phase/03-parity/f-012-optional-iap.md) · Optional Oathkeeper route policy | Decide whether to enable Oathkeeper for selected protected routes. | [#153](../docs/existing-work.md#issue-153) |
| [C-001](../phase/03-parity/c-001-worker-ingress-and-assets.md) · Worker ingress, Static Assets and scoped routing | Compose public Console and API routes. | [#61](../docs/existing-work.md#issue-61), [#62](../docs/existing-work.md#issue-62), [#104](../docs/existing-work.md#issue-104), [#105](../docs/existing-work.md#issue-105) |
| [C-002](../phase/03-parity/c-002-sqlite-owner-and-bridge.md) · Project owner, exact SQLite and transaction bridge | Connect scoped owner commits to delegated state. | [#67](../docs/existing-work.md#issue-67), [#75](../docs/existing-work.md#issue-75), [#76](../docs/existing-work.md#issue-76) |
| [C-004](../phase/03-parity/c-004-session-and-grant-fencing.md) · Session authority, refresh release and revocation fencing | Qualify the approved Kratos session authority and browser adaptation. | [#92](../docs/existing-work.md#issue-92), [#128](../docs/existing-work.md#issue-128), [#129](../docs/existing-work.md#issue-129), [#133](../docs/existing-work.md#issue-133) |
| [C-005](../phase/03-parity/c-005-credentials-and-keys.md) · Issuer keys, credentials and independent custody | Choose custody and storage for selected components. | [#81](../docs/existing-work.md#issue-81), [#131](../docs/existing-work.md#issue-131), [#139](../docs/existing-work.md#issue-139), [#141](../docs/existing-work.md#issue-141) |
| [C-006](../phase/03-parity/c-006-compatibility-harness.md) · Pinned frontend and API differential evidence | Run native/Worker differential cases across integrated frontend and tooling. | [#60](../docs/existing-work.md#issue-60), [#61](../docs/existing-work.md#issue-61), [#62](../docs/existing-work.md#issue-62), [#88](../docs/existing-work.md#issue-88) |
| [C-007](../phase/03-parity/c-007-tenant-permission-adapter.md) · Tenant-scoped permission adapter and commit authority | Qualify authoritative policy decisions and scoped changes. | [#66](../docs/existing-work.md#issue-66), [#67](../docs/existing-work.md#issue-67), [#69](../docs/existing-work.md#issue-69), [#70](../docs/existing-work.md#issue-70) |
| [C-008](../phase/03-parity/c-008-bounded-provider-egress.md) · Bounded external provider egress and callback state | Qualify the private hosted provider and remote-schema boundary. | [#58](../docs/existing-work.md#issue-58), [#65](../docs/existing-work.md#issue-65), [#77](../docs/existing-work.md#issue-77), [#86](../docs/existing-work.md#issue-86) |
| [C-009](../phase/03-parity/c-009-audit-and-durable-work.md) · Atomic audit, durable work and redelivery | Integrate authoritative audit and asynchronous work handling. | [#59](../docs/existing-work.md#issue-59), [#63](../docs/existing-work.md#issue-63), [#64](../docs/existing-work.md#issue-64), [#99](../docs/existing-work.md#issue-99) |
| [C-010](../phase/03-parity/c-010-telemetry-and-envelopes.md) · Redacted traces, metrics, alerts and load envelope | Complete product-versus-operational observability for the integrated surface. | [#64](../docs/existing-work.md#issue-64), [#99](../docs/existing-work.md#issue-99), [#100](../docs/existing-work.md#issue-100), [#110](../docs/existing-work.md#issue-110) |
| [C-012](../phase/03-parity/c-012-api-key-and-iap-boundary.md) · Talos lifecycle and optional selected-route IAP | Qualify API-key storage and optional IAP edge behavior. | [#131](../docs/existing-work.md#issue-131), [#139](../docs/existing-work.md#issue-139), [#141](../docs/existing-work.md#issue-141), [#145](../docs/existing-work.md#issue-145) |

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [Issue index](../docs/github-issues.md)
