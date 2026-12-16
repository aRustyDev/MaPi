# H15/W-002 signed bearer profile ADRs

On December 8, 2026 the project decision-maker selected four policies for `hydra-signed-bearer-v1`. This record covers the two enrolled relying parties and the two-Worker signed MVP. The project decision-maker approved RC1 and the corrected suite image on December 8. Stage enrollment inputs are outstanding.

The five original RC1 ADRs and three follow-up decisions are in the [project register](README.md). [ADR 0002](../../../../docs/src/adrs/hydra/0002-resource-audiences-and-live-authorization.md#decision-outcome) records the per-client UserInfo audience and live authorization policy.

| Accepted decision | Observable contract |
| --- | --- |
| RP signing-key purpose | JS and Go each authenticate a separately provisioned per-issuer inventory. Bind revision, issue/expiry times, kid, RSA public-key thumbprint and access/ID purpose. Cross-check published keys. Maximum inventory lifetime is 60 seconds, with one bounded refresh for an unknown kid. Exercise ≥60 seconds of prepublication and ≥330 seconds of old-key eligibility after switching. JWKS remains no-store. [ADR 0001](../../../../docs/src/adrs/hydra/0001-signed-token-format-and-keys.md#decision-outcome) |
| #133 refresh races | One settled rotation in a healthy race, zero reuse grace, zero or one released response. Close before release suppresses credentials. Release first permits one response, then authenticated reuse closes the grant. Delivery is measured separately. Refresh has a 24-hour rolling maximum bounded by session/grant eligibility. [ADR 0004](../../../../docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md#decision-outcome) |
| #133 revocation acknowledgment | For a recognized owned credential, empty 200 follows the Issuer's durable local grant closure. Uncertain mandatory lookup or closure yields 503. Acknowledgment can proceed during a Nextgen live-read outage if route and close authority remain healthy. Independent replay after older-snapshot restore is a production gate. [ADR 0004](../../../../docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md#decision-outcome) |
| #134 conformance | Hydra product cases, full Config OP discovery coverage and four independent JS/Go × origin A/B journeys. Retain GET-only authorization/UserInfo, confidential Basic and mandatory S256. Basic OP certification and full Core coverage are outside the MVP claim. [ADR 0003](../../../../docs/src/adrs/hydra/0003-public-routes-and-error-responses.md#decision-outcome) · [ADR 0005](../../../../docs/src/adrs/hydra/0005-conformance-and-h16-gate.md#official-suite-selection) |

<a id="approval-requested-before-h16"></a>
## H16 entry checklist

| Owner | RC1 disposition |
| --- | --- |
| Product and release | **Approved.** RC1 wire SHA-256 `29616749…`, 17-case SHA-256 `9729769d…`, official OIDF 5.3.4 linux/arm64 child manifest `187c5575…`. The approval and pin record (local source: `docs/reports/hydra/purpose-rp-pins.json`) binds full digests. |
| RP and conformance | Purpose-aware JS and Go revisions are pinned. Both exercise code and refresh on RC1 fixtures and reject incompatible native credentials from the predecessor after real consent. For H17 scoring, supply the two Stage issuer enrollments, four callback/client registrations and inventory trust references. [Adapter results and enrollment inputs](../../../../docs/reports/hydra/purpose-rp-local.md) |
| Issuer and release | **H08 matched.** Eight protected receipts on the exact opaque manifest cover two-project isolation, both refresh orders and SQLite settlement. The [case-by-case handoff](../../../../docs/reports/hydra/h16-entry.md#h08-receipt-crosswalk) identifies the new signed proof for every case. |

[Review packet and remaining decisions](../../../../docs/reports/hydra/h16-entry.md#release-decision)

H16 builds and qualifies separate signed bytes locally. Local-only dispatch is approved on the isolated inputs below. The under-55-MiB measurements and signed runtime results are H16 outputs. H14, hosted RP scoring, production journal/replay, and H19 emergency retirement have their own later gates. [H16 handoff](../phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md) · [Delivery tasks](../delivery/implementation-tasks.md#mvp)

The [ADR review](../../../../docs/reports/hydra/adr-review.md) records conflicts, dependencies and outstanding evidence for 0001–0016, including the separately approved Kratos-backed release order.

### Local dispatch and hosted enrollment

<a id="gate-h16-enrollment"></a>
**H16 dispatch · Accepted December 8, 2026.** Release and RP owners may dispatch local H16 with approved RC1 inputs, eight matching H08 receipts, pinned JS/Go adapters, two isolated issuer fixtures, four disposable registrations and issuer-specific fixture trust. H17 owns named Stage enrollment. [ADR 0017](../../../../docs/src/adrs/hydra/0017-local-only-h16-dispatch.md) · [Local dispatch and exit criteria](../phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md)

**H17 scoring · RP and Stage owners.** Before scoring, provide the two authorized issuer origins and project paths, four exact issuer/RP callback and client registrations with protected credential references, and authenticated inventory trust and retirement references for each issuer. H17 also requires accepted H14, a qualified RC1-native H16 manifest and a verified signed Stage deployment. [Enrollment acceptance](../delivery/implementation-tasks.md#task-h17-enrollment) · [Owner input list](../../../../docs/reports/hydra/purpose-rp-local.md#enrollment-needed-from-the-owner)

<a id="other-approvals-from-the-adr-review"></a>
### Accepted grant and scoring decisions

| Accepted decision and accountable roles | Evidence still required |
| --- | --- |
| <a id="gate-client-reenrollment"></a>**Permanent invalidation.** Product/identity and Issuer. [ADR 0018](../../../../docs/src/adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md) | At H16 prove the old generation stays ineligible even after restoring the same URI, fresh consent succeeds and neighboring grants remain eligible. Record ENROLL-01–07 separately from the frozen 17 cases. [Issuer checks](../delivery/implementation-tasks.md#task-mvp-live) |
| <a id="gate-h17-pkce"></a>**Supplemental module superseded for RC1.** Conformance owner. [ADR 0019](../../../../docs/src/adrs/hydra/0019-supplemental-s256-module.md) | H17 requires four independent S256 RP journeys, missing/plain challenge and bad-verifier denials, and two full Config OP discovery results on the verified signed deployment. [H17 scoring](../delivery/implementation-tasks.md#task-mvp-rps) |

## Approved Edge rollout scope

[ADR 0006](../../../../docs/src/adrs/hydra/0006-worker-split-and-release-selection.md) limits the first standalone Edge to Stage with the existing Session and Issuer writers. Before any intermediate production cohort, the release reviewer and application owner approve its [separate gate](../../../../docs/src/adrs/hydra/0006-worker-split-and-release-selection.md#intermediate-production-cohort-gate). Live movement and reopening are separate application-owner decisions.

## Accepted delivery policies

On December 9, 2026, the project decision-maker adopted the following policies and delegated candidate qualification to the owners in the [decision task map](../delivery/implementation-tasks.md#architecture-decisions-by-task).

| Project ADR | Decision |
| --- | --- |
| [0007 · Prototype namespace admission](../../../../docs/src/adrs/hydra/0007-prototype-namespace-admission.md) | Use a fresh exclusive namespace for a new synthetic cohort. Reuse requires verified lineage, migration and old-writer drain. |
| [0009 · Writer identity and transfer](../../../../docs/src/adrs/hydra/0009-writer-identity-and-transfer.md) | Fence each writer by role, release, scope and generation. Prove exclusion and drain before transfer or reversal. |
| [0010 · Cleanup delivery and settlement](../../../../docs/src/adrs/hydra/0010-cleanup-delivery-and-settlement.md) | Issuer owns cleanup progress. One Jobs consumer acknowledges terminal work or durable progress with a broker-accepted continuation. |
| [0011 · Operator commands and Workflows](../../../../docs/src/adrs/hydra/0011-operator-commands-and-workflows.md) | Qualify onboarding as the first automated family. Automating recovery or relocation requires a separate decision for each. |
| [0012 · Managed logout completion](../../../../docs/src/adrs/hydra/0012-managed-logout-completion.md) | Allow proof-bound logout retry within cookie validity. Identity/Security sets the cookie, proof and key lifetimes. |
| [0013 · Exact release evidence](../../../../docs/src/adrs/hydra/0013-exact-release-evidence.md) | Match the candidate and configuration in CI. Reuse an individual case only with identical dependencies, its original protected receipt and signed equivalence. |
| [0015 · Operational evidence and alert delivery](../../../../docs/src/adrs/hydra/0015-operational-evidence-and-alert-delivery.md) | Use Cloudflare email. Application on-call selects the mailbox and roster. From first mailbox receipt, escalate at 5 minutes to the secondary and at 10 minutes to the duty lead if nobody acknowledges. H18 and H21 require verified receipt and human acknowledgment. |
| [0016 · Private contract versions and deadlines](../../../../docs/src/adrs/hydra/0016-private-contract-versions-and-deadlines.md) | Deploy compatible readers first, propagate a single deadline and reconcile uncertain writes by original ID. Measure the trial budgets on Stage. |

## Proposed architecture decisions

| Plan ADR | Outstanding decision |
| --- | --- |
| [0014 · Emergency signer retirement](0014-emergency-signer-retirement.md) | The project decision-maker will decide the maximum acceptable offline exposure and criteria for scoped reopening after reviewing H19 measurements. Key and trust operators must identify the publisher, and both enrolled RP owners must attest their measured windows. The release reviewer records pass or hold against the resulting decision. Actual reopening requires separate authorization. |
| [0008 · Independent closure and recovery](0008-independent-closure-and-recovery.md) | The decision criteria are agreed. The Hydra recovery and application release owners must name the independent custodian and document the covered failure domain, oldest supported restore point, and acceptable data loss (RPO) and recovery time (RTO) for each acknowledgment class. The custodian attests custody. The project decision-maker must approve those specific terms at H20 before the release reviewer can accept the stronger recovery claim. |

[Prioritized gaps](../../../../docs/reports/hydra/adr-gap-register.md) · [Original extraction inventory](../../../../docs/reports/hydra/adr-extraction.md)

<!-- OBS-v1 -->
## Worker observability acceptance

OBS-v1 is the portfolio development requirement. Retain stronger service-specific restrictions. Any prohibited signal needs a reviewed alternative with an owner, test receipt and review trigger. Existing proposed sink and release decisions keep their status. See [Hydra OBS-v1](../observability.md#dec-obs-v1).
