# Kratos plan architecture decisions

Plan decisions are recorded here. Explicit project approval for the recorded scope moves the canonical decision to the project ADR register (local source: `docs/src/adrs/README.md`).

The [December 8 ADR review](../reports/adr-review.md) records findings, dependencies and the evidence still required for adoption.

The [ADR extraction inventory](../../../../docs/reports/kratos/adr-extraction.md) maps the source choices to the existing approvals, proposals and open questions.

The [architecture gap register](../../../../docs/reports/kratos/adr-gap-register.md) traces sibling reset and token release ordering to the affected contracts and milestone gates.

<a id="existing-decisions"></a>

## Project decisions

Stage 0017 uses generated accounts to qualify compatible-password continuity and mandatory re-enrollment for incompatible or unverified credentials. Production cutover is open. [Development rehearsal password policy](../../../../docs/src/adrs/kratos/cohort-rehearsal-passwords.md)

The development audit rehearsal uses owner-held decision and effect receipts linked by operation ID, with generated requester, approver and read-only auditor identities. Production assignments and privileged-audit retention remain open. [Kratos ADR 0010](../../../../docs/src/adrs/kratos/0010-release-evidence-and-observability.md)

The first stage 0016 development rehearsal uses a database write fence and reconciles earlier commits through the seal. Recovery qualification is open. [Kratos ADR 0008](../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#decision-outcome)

The first isolated stage 0016 rehearsal covers loss of one PostgreSQL primary. The journal has independent release permissions and the shared account administrator is trusted. Recovery qualification is open. [Kratos ADR 0013](../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md)

The next private MVP capacity candidate uses stock WhoAmI on both lanes with the Reader deferred. Hosted 0010 preflight and 0011 sustained capacity remain open. [Kratos ADR 0006](../../../../docs/src/adrs/kratos/0006-optional-live-session-reader.md)

The owner approved the first Kratos-backed release’s journey matrix in #147. It governs what each qualified project may advertise and which journeys stay deferred. [Approved launch journeys](../../../../docs/src/adrs/kratos/launch-account-journeys.md)

On December 8, 2026, the project decision-maker approved reconcile-or-park and one active sender per lane for the private MVP. Stage 0013 still requires hosted provider and sender-handoff evidence. [Kratos ADR 0007](../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md)

On December 3, 2026, aRustyDev approved Kratos v26.2.0 for private synthetic staging with durable PostgreSQL, separated roles and stock native Argon2. The decision also scopes one-time activation to an admin-provisioned account and password reset to eligible projects. Its approval stops at the private staging boundary. [Approved private-staging ADR](../../../../docs/src/adrs/kratos/private-staging.md) · [Authority references](../AUTH.md) · [Account journey qualification](../phase/0014-account-recovery/SPEC.md)

Hydra owns release and grant closure. Its accepted refresh and revocation decision supplies the upstream contract. Kratos milestone 0009 still needs evidence for the hosted integration. [Hydra ADR 0004](https://github.com/aRustyDev/MaPi/blob/codex/hydra-microservice-design/docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md#decision-outcome)

## Decisions used by the plan

| Decision | Scope and supporting stages |
| --- | --- |
| [Plan ADR 0016 · Stock compatibility oracle](0016-stock-compatibility-oracle.md) | Stock comparison for 0001, bounded backend comparisons for 0002 and adapter parity for 0004. |
| [Plan ADR 0017 · Scoped identity creation and replay](0017-scoped-identity-create-receipts.md) | Atomic identity creation, owner mapping and replay in the 0003 native PostgreSQL Prototype. |
| [Plan ADR 0018 · Private operator identity reads](0018-private-operator-identity-reads.md) | Accepted private W-008 projection for 0008 and management traffic in 0010–0011. |

## Kratos plan decisions

ADR 0012 selects a design for qualification. The other records in this table are proposals for the target design. Each identifies the alternatives and the evidence needed for its own scope. Deployment, journal activation, restore, reopen and public cohort approval follow the separate gates in the [roadmap](../delivery/roadmap/phases.md) and [binding matrix](../delivery/roadmap/binding-matrix.md).

| Decision record | Binding scope | Qualification or adoption boundary |
| --- | --- | --- |
| [ADR 0001 · Public Edge and private service bindings](0001-public-edge-and-private-bindings.md) | B01–B03, B18–B20 | Exercise fixed private ingress first. Qualify public composition and rollback in 0018. Public activation has a separate decision. |
| [ADR 0002 · Project-scoped PostgreSQL authority](0002-project-lanes-and-sql-authority.md) | B02, B08, B11, B12, B18, B19 | Reject the foreign owner and prove separate roles and both pinned primary lanes. |
| [ADR 0003 · Engine-only native password verification](0003-native-password-verifier.md) | B09–B10 | Match stock Argon2 cost and verify overload denial and exact-image capacity. |
| [ADR 0004 · Retained frontend, one-use handoff and session fences](0004-browser-handoff-and-session-state.md) | B03–B05, B08 | Pin the retained UI and prove one-use exchange, partial failure and immediate local denial. |
| [ADR 0005 · Live Hydra release checks and durable close reconciliation](0005-session-revocation-and-control-workflows.md) | B06–B07, B12, B18–B21 | Exercise both Hydra release races and resume interrupted cleanup against the exact grant. |
| [ADR 0009 · Held restore, one-writer transfer and verified reopen](0009-held-restore-and-one-writer-cutover.md) | B07, B11–B12, B19–B20, B22, B25–B28 | 0016 verifies replay through the seal and a separately approved reopen. Its receipt gates the 0017 one-writer transfer and reversal rehearsal. |
| [ADR 0011 · Versioned contracts and state continuity across Worker releases](0011-versioned-contracts-and-stateful-release.md) | Versioned RPC, Queue and Workflow contracts and stateful bindings | Prove mixed-version calls, namespace continuity, one consumer and Workflow drain before retiring a release. |
| [ADR 0012 · One-use authorization for account-code journeys](0012-account-code-authorization.md) | Edge/B03 browser admission, B04–B05 browser state, B08 Engine, B09 Verifier and Courier delivery | **Selected for qualification.** Prefer one Engine transaction where stock parity permits and qualify staged settlement otherwise. Verify on the exact frontend and sender in 0014. |
| [ADR 0014 · Sibling-project password reset](0014-sibling-project-password-reset.md) | Engine credential ownership and sibling project sessions for enrolled shared accounts in the private MVP | **Proposed.** Option 1 recommends one organization-scoped Engine credential owner per account. Approval awaits [hosted stage 0014 qualification](0014-sibling-project-password-reset.md#qualification-experiments). |
| [ADR 0015 · Release ordering across Kratos and Hydra](0015-cross-owner-token-release-order.md) | B06–B07, direct Kratos revoke and Hydra-managed logout in the private MVP | **Proposed.** Option 1 recommends one durable authority for release and scoped closure. The December 9 reopening supersedes the private pilot reaffirmation. Approval awaits [hosted stage 0009 qualification](0015-cross-owner-token-release-order.md#qualification-experiments). |

<!-- OBS-v1 -->
## Worker observability acceptance

OBS-v1 is the portfolio development requirement. Retain stronger service-specific restrictions. Any prohibited signal needs a reviewed alternative with an owner, test receipt and review trigger. Existing proposed sink and release decisions keep their status. See [Kratos OBS-v1](../observability.md#dec-obs-v1).
