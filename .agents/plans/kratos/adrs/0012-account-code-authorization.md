---
status: selected-for-qualification
qualification: open
date: 2026-12-08
---

# ADR 0012 · One-use authorization for account-code journeys

**Qualification owners** · Browser & Session, Engine and identity security, with Courier for delivery and Hydra for release denial. Named sign-off owner remains open.

**Decision question** · What durable authorization and settlement boundary should invitation activation, address verification and settings-only password reset use when the browser, current primary and delivery provider have separate lifecycles?

## Context and scope

The approved private synthetic staging profile adopts activation of an existing admin-provisioned account and restricts reset to eligible projects. Address verification requires its own selected journey. For the first stage 0014 hosted rehearsal it is deferred, and the route must stay disabled even by direct link. [Approved rehearsal scope](../../../../docs/src/adrs/kratos/launch-account-journeys.md#first-stage-0014-hosted-rehearsal) The 0014 contract requires one-time redemption, an unchanged foreign organization and no application access from a recovery continuation. Local stock and Worker PostgreSQL fixtures establish behavior for the tested code flows. Hosted frontend and provider evidence is still required. The question concerns the technical boundary for those journeys. General self-registration and broader settings require separate adoption. [Approved scope](../../../../docs/src/adrs/kratos/private-staging.md#approved-scope) · [0014 SPEC](../phase/0014-account-recovery/spec.md) · [Adoption #147](https://github.com/aRustyDev/MaPi/issues/147)

## Selected direction

Use the current Engine primary to validate the exact organization, project, identity, action, applicable address version and expiry. Browser & Session supplies scoped browser proof and enforces the release fence. Courier delivers only a committed Engine job. A provider result establishes a delivery outcome under the sender policy. Engine remains the authority for redemption and account state. [Invitation F09](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f09) · [Verification F11](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f11) · [Courier ADR 0007](0007-courier-leases-and-queue-settlement.md)

Use one Engine transaction for each supported redemption where the pinned Kratos behavior permits it. Commit code consumption, the corresponding Engine state change and its scoped receipt together. If a stock flow requires multiple durable writes, preserve the stock sequence and record progress durably. Read back the original owner state after interruption and withhold success until the required effects are verified. Cross-Worker session denial and provider delivery keep their own evidence. Qualify invitation activation independently of password reset. [Account journey gate](../delivery/implementation-tasks.md#gate-email)

For the first stage 0014 hosted rehearsal, use the multi-write fallback only if the pinned flow requires it and interruption recovery is proven after every durable write, including a lost reply after the final commit. Resume the original scoped operation against its owner. Withhold success, session issuance and protected access while the outcome is uncertain. An unproven boundary leaves this fallback unqualified. [Approved rehearsal decision](../../../../docs/src/adrs/kratos/launch-account-journeys.md#interrupted-invitation-redemption)

When an activation is interrupted and the browser does not return, a generated, project-scoped rehearsal operator may request reconciliation of the original operation. Engine alone reconciles it and keeps the account held until it verifies completion. The operator has no authority to complete activation or release the hold. [Approved rehearsal recovery decision](../../../../docs/src/adrs/kratos/launch-account-journeys.md#operator-requested-recovery-of-an-interrupted-activation)

After invitation expiry, Engine may finish only the original operation. It must verify both durable consumption before the cutoff for that scoped invitation and the account’s continued eligibility at completion. Missing, ambiguous or mismatched evidence keeps the account held. [Approved post-expiry recovery policy](../../../../docs/src/adrs/kratos/launch-account-journeys.md#finishing-an-activation-after-invitation-expiry)

For this rehearsal, Browser & Session may show activation confirmation only to the original browser flow after verifying its scoped proof and receiving Engine’s verified completion result for that operation. Confirmation is a read-only lookup. It issues no session or login handoff. Other flows receive generic sign-in guidance. [Approved browser confirmation policy](../../../../docs/src/adrs/kratos/launch-account-journeys.md#browser-confirmation-after-activation)

For the first stage 0014 hosted rehearsal, the generated invitee sets their first password while redeeming the invitation for the existing account. Replay cannot replace that credential. Activation creates no application session. Keep the activation session hook deferred and require a fresh sign-in with the password enrolled at redemption. [Approved sign-in policy](../../../../docs/src/adrs/kratos/launch-account-journeys.md#sign-in-after-invitation-activation)

Activation consumes the invitation for the existing identity and commits the scoped activation and receipt. Verification consumes the code against the current address version and updates only that address. Reset yields a short-lived continuation limited to password replacement. Application and Hydra authorization deny that continuation. On replacement, preserve denial of affected prior and racing sessions across the same identity's sibling projects, reconcile any pending grant cleanup, clear the continuation and require fresh sign-in. Use the approved public response policy for known and unknown recipients. Where upstream makes several durable writes, verify an equivalent settlement and repair boundary before acknowledging success. Read back the original outcome on an ambiguous retry, and apply the independent acknowledgment protocol only to the covered production profile. [Settings F10](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f10) · [Recovery F12](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f12) · [Session ADR 0005](0005-session-revocation-and-control-workflows.md) · [Journal ADR 0008](0008-independent-journal-and-replay-authority.md)

## Alternatives and consequences

| Option | Trade-off |
| --- | --- |
| Preserve stock staged operations with scoped receipts and reconciliation | Maximizes adapter parity. Requires the hold and readback to cover interruption between writes so an ambiguous outcome cannot release access. |
| Use an Engine transaction for each supported redemption and account mutation | Reduces intermediate durable states. Requires proof that the selected persistence path preserves the pinned stock restrictions and behavior. Cross-Worker fencing and mail still require independent evidence. |
| Qualify fewer journeys or projects at first | Reduces provider and session-race burden. Requires a recorded scope decision for any adopted journey that is omitted and a matching advertised route matrix. |

For the first stage 0014 hosted rehearsal, pin the effective pilot invitation lifetime and qualify expiry with separate unused invitations before and at or after the cutoff. Production lifetime remains open. [Approved expiry policy](../../../../docs/src/adrs/kratos/launch-account-journeys.md#invitation-lifetime)

## Open qualification gates

For sibling-project reset in the private MVP, Option 1 proposes one organization-scoped Engine credential owner per enrolled shared account. Verify the actual membership source, denial on unavailable freshness, and completion receipt after every required sibling confirms revocation. Hosted proof is required before accepting that reset case. [Sibling-reset proposal](0014-sibling-project-password-reset.md#qualification-experiments)

- For the first hosted 0014 rehearsal, demonstrate activation only in the project with the qualified 0013 invitation delivery receipt. Use sibling and foreign accounts as denial controls. Positive sibling activation remains open. [Approved activation scope](../../../../docs/src/adrs/kratos/launch-account-journeys.md#invitation-activation-scope) Pin the selected actions, frontend and 0013 sender/recipient evidence. Compare stock and retained frontend outcomes. Use two sibling projects and a foreign organization with the same synthetic identifier. [Browser gate](../delivery/implementation-tasks.md#task-hosted) · [Courier gate](../delivery/implementation-tasks.md#task-courier) · [#221](https://github.com/aRustyDev/MaPi/issues/221)
- Record the boundary used for each journey. Verify concurrent and repeated redemption, wrong scope, expiry, address replacement and generic public responses. Interrupt the selected transaction or each staged write boundary and lose the success reply. Independently verify the original receipt or a held outcome. Confirm one activation or verification, settings-only reset, denial of old credentials and affected sessions, continued foreign access and required fresh login. Exercise reset concurrently with sign-in or token release. Carry the selected results into the exact 0015 dossier. [Account journey gate](../delivery/implementation-tasks.md#gate-email) · [MVP handoff](../delivery/implementation-tasks.md#gate-mvp) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#225](https://github.com/aRustyDev/MaPi/issues/225)
- In the journaled production profile, restore an earlier eligible checkpoint and verify one-use state and session denial after replay. Route enablement follows the separately recorded release scope. [Recovery gate](../delivery/implementation-tasks.md#task-recovery) · [Public Edge ADR 0001](0001-public-edge-and-private-bindings.md)
