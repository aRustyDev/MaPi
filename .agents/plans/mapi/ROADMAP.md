# MaPi application roadmap

MaPi combines the ZITADEL Nextgen frontend with Hydra for OAuth2/OIDC, Kratos for identity and browser sessions, Keto for relationship authorization and Talos for API keys. MaPi Workers own origin routing, tenant binding, adapters and coordination. The existing Nextgen implementation supplies the comparison baseline and the session authority for the first Hydra issuer pilot.

## Issues ready to start in parallel

On December 1, 2026, these seven issues in the combined plan were open with no open GitHub blockers. Each has a deliverable that can start independently. The full five-component rollout still has eight open direct prerequisites. [Rollout decision #189](https://github.com/aRustyDev/MaPi/issues/189)

| Issue | Workstream | First deliverable |
| --- | --- | --- |
| [#186](https://github.com/aRustyDev/MaPi/issues/186) | Application | Inventory the artifacts and editions that will ship. Record distribution obligations and owners for security updates, rebuilds and rollback. |
| [#190](https://github.com/aRustyDev/MaPi/issues/190) | Hydra | Add a CI check that ties issuer test results to the source patch, Wasm digest and deployed Worker versions. Demonstrate that a changed artifact fails the check. |
| [#194](https://github.com/aRustyDev/MaPi/issues/194) | Talos | Identify the in-flight implementation commit, matching build and edition. Pin the API-key client calls and capture their observed responses. |
| [#202](https://github.com/aRustyDev/MaPi/issues/202) | Keto | Identify the active MaPi implementation and record its build, policy digest and migration revision. The candidate revision still needs evidence. |
| [#203](https://github.com/aRustyDev/MaPi/issues/203) | Keto | Capture expected allow, deny, mutation and pagination responses from the pinned upstream Keto client and server. This fixture can proceed while [#202](https://github.com/aRustyDev/MaPi/issues/202) locates the MaPi build. |
| [#212](https://github.com/aRustyDev/MaPi/issues/212) | Kratos | Replay the same sign-in flow against both pinned Kratos versions. Record differences in redirects, cookies, CSRF and flow responses. |
| [#215](https://github.com/aRustyDev/MaPi/issues/215) | ZITADEL | Pin the login and Console assets, select the supported browser routes and link each journey to existing proof or an outstanding test. |

## Remaining release gates

The table lists every open direct GitHub blocker for the five application release issues as of December 1, 2026. The ZITADEL handoff reaches the rollout decision through the cross-store recovery rehearsal, where operators verify that rolling back the frontend preserves backend revocations.

| Application gate | Open direct blockers |
| --- | --- |
| [Freeze the release matrix #185](https://github.com/aRustyDev/MaPi/issues/185) | [Hydra issuer profile #191](https://github.com/aRustyDev/MaPi/issues/191), [Talos build and edition #194](https://github.com/aRustyDev/MaPi/issues/194), [Keto candidate #202](https://github.com/aRustyDev/MaPi/issues/202), [Kratos identity ownership #214](https://github.com/aRustyDev/MaPi/issues/214), [ZITADEL frontend scope #215](https://github.com/aRustyDev/MaPi/issues/215). |
| [Review distribution and maintenance #186](https://github.com/aRustyDev/MaPi/issues/186) | None. The review can start alongside the component work. |
| [Qualify sustained multi-project operations #187](https://github.com/aRustyDev/MaPi/issues/187) | [Release matrix #185](https://github.com/aRustyDev/MaPi/issues/185), [Talos load and revocation freshness #199](https://github.com/aRustyDev/MaPi/issues/199), [Keto contention and isolation #208](https://github.com/aRustyDev/MaPi/issues/208), [Kratos workload measurements #227](https://github.com/aRustyDev/MaPi/issues/227), [hosted ZITADEL candidate #234](https://github.com/aRustyDev/MaPi/issues/234). |
| [Rehearse cross-store recovery #188](https://github.com/aRustyDev/MaPi/issues/188) | [Release matrix #185](https://github.com/aRustyDev/MaPi/issues/185), [Hydra production recovery #170](https://github.com/aRustyDev/MaPi/issues/170), [Talos revocation after restore #200](https://github.com/aRustyDev/MaPi/issues/200), [Keto grant recovery #209](https://github.com/aRustyDev/MaPi/issues/209), [Kratos security changes after failover #229](https://github.com/aRustyDev/MaPi/issues/229), [ZITADEL frontend rollback #235](https://github.com/aRustyDev/MaPi/issues/235). |
| [Decide on staged rollout and operator handoff #189](https://github.com/aRustyDev/MaPi/issues/189) | [Release matrix #185](https://github.com/aRustyDev/MaPi/issues/185), [distribution review #186](https://github.com/aRustyDev/MaPi/issues/186), [integrated operations #187](https://github.com/aRustyDev/MaPi/issues/187), [integrated recovery #188](https://github.com/aRustyDev/MaPi/issues/188), [Hydra handoff #193](https://github.com/aRustyDev/MaPi/issues/193), [Talos handoff #201](https://github.com/aRustyDev/MaPi/issues/201), [Keto handoff #211](https://github.com/aRustyDev/MaPi/issues/211), [Kratos handoff #232](https://github.com/aRustyDev/MaPi/issues/232). |

Hydra operational qualification [#164](https://github.com/aRustyDev/MaPi/issues/164) is waiting on alert delivery [#236](https://github.com/aRustyDev/MaPi/issues/236). The staging drill must trace a representative memory-reset alert through the configured monitor to acknowledgment by the designated on-call operator. Integrated operations uses this evidence for its alerting check. Live cutover requires separate authorization after the rollout review. [Hydra alert evidence](docs/workstream-dependencies.md#hydra-operator-alert-delivery)

## Component handoffs

| Workstream | Delivers to MaPi | Final handoff |
| --- | --- | --- |
| [ZITADEL](zitadel/ROADMAP.md) | Versioned login and Console, browser flows, selected management screens and frontend-only rollback. | [#235](https://github.com/aRustyDev/MaPi/issues/235) |
| [Hydra](hydra/ROADMAP.md) | Versioned issuer profile, project-scoped grants, rotation and promotion/reversal evidence. | [#193](https://github.com/aRustyDev/MaPi/issues/193) |
| [Kratos](kratos/ROADMAP.md) | Project identity and live session authority, browser adapter contract, recoverable security changes and one-writer handover. | [#232](https://github.com/aRustyDev/MaPi/issues/232) |
| [Keto](keto/ROADMAP.md) | Versioned policy, scoped delegation, complete administrator lists, receipts and recovery. | [#211](https://github.com/aRustyDev/MaPi/issues/211) |
| [Talos](talos/ROADMAP.md) | Scoped machine API keys, verified lifecycle and recovery, and authority handover. | [#201](https://github.com/aRustyDev/MaPi/issues/201) |

## Application milestones

Follow the [component milestones by application gate](docs/workstream-dependencies.md#component-milestones-by-application-gate) to find the evidence owner and the GitHub issue that accepts each handoff.

| Milestone | Outcome | Acceptance gate |
| --- | --- | --- |
| [00 · Baseline and component evidence](milestone/00-poc.md) | Carry forward the closed historical baseline and pin the five component contract lanes. | Record native, local, hosted and candidate-qualified evidence separately. Resolve open implementation or edition questions on their owning issues. |
| [01 · Runtime and ownership](milestone/01-prototype.md) | Qualify tenant routing, storage boundaries and scoped private adapters in parallel. | Verify exact component artifacts, authority and current-generation checks, and local or hosted fault evidence for the claimed boundary. |
| [02 · Hosted issuer pilot and browser integration](milestone/02-mvp.md) | Qualify Hydra with Nextgen sessions first. Integrate the Kratos-backed ZITADEL journey when its session authority and adapter qualify. | Two distinct approved projects and independent relying parties pass the declared profile. Run a separate two-origin Kratos composition with live revocation, approved disclosure rules and browser recovery. |
| [03 · Scoped Console and machine ingress](milestone/03-parity.md) | Qualify selected Console actions with Keto and Talos machine routes through the private permission adapter. | Render empty/list/detail, revocation and ambiguous grant outcomes on the actual Console. Machine requests require a current Talos key and a separate scoped resource allow. |
| [04 · Full composition and production decision](milestone/04-production.md) | Freeze the scope and artifacts, qualify mixed operations and cross-store recovery, then prepare the canary. | Use all five component handoffs and integrated evidence from existing issues #185–#189. Obtain separate cutover authorization before promotion. |

The issuer pilot uses its own narrower eligibility gate. Oathkeeper, a Talos Console UI, extra account factors, external IdPs and wider Nextgen parity stay in their existing optional scopes until selected. A narrower application release requires an explicit scope decision in the release matrix. [Workstream dependency register](docs/workstream-dependencies.md) · [Integrated release issues](docs/github-issues.md) · [Engineering plan](PLAN.md)
