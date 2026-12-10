---
status: accepted
---

# Account journeys for the first Kratos-backed release

aRustyDev recorded the launch matrix in #147 and confirmed it when approving private synthetic staging on December 3. Kratos owns identity, credential, flow and session state. The official ZITADEL frontend advertises a journey only after it is enabled and verified for the project. A disabled journey must also be unavailable by direct link. [Owner’s launch matrix](https://github.com/aRustyDev/MaPi/issues/147) · [Staging approval and remaining gates](https://github.com/aRustyDev/MaPi/issues/147#issuecomment-7399925678)

| Journey | Approved scope | Deferred or excluded |
| --- | --- | --- |
| Provisioning and activation | An authorized administrator provisions the account within scope. A single-use email invitation activates that existing account. | Public self-registration and account creation during redemption. |
| Password and sessions | Password sign-in, sign-out, expiry, live validation, scoped session listing and revocation. | Step-up authentication and the legacy session-upgrade API. |
| Password reset | On a project with qualified recovery, a one-time code sent to the registered recovery email permits only password replacement. A successful reset revokes prior sessions for that identity and requires fresh sign-in. | Admin-set passwords, password-history APIs and a password-reuse guarantee. |
| Passkeys | Deferred until after launch. | The later scope covers existing users adding, using and removing their own passkeys with password fallback. |

Nextgen remains the session authority for the first Hydra-only pilot. Stage 0007 verifies the official frontend, 0013 and 0014 qualify the adopted email journeys, and 0015 assembles the evidence for the Kratos-backed pilot. Production cutover requires separate authorization. [Private staging profile](private-staging.md) · [Hosted browser contract](../../../../.agents/plans/kratos/phase/0007-hosted-browser/SPEC.md) · [MVP handoff](../../../../.agents/plans/kratos/phase/0015-mvp-handoff/SPEC.md)

## First stage 0014 hosted rehearsal

On December 9, 2026, the project decision-maker deferred standalone email-address verification for this rehearsal. Keep its entry hidden in the retained frontend and its route disabled, including when opened by direct link. Record the denial in the project’s journey matrix. One-time invitation activation of an existing admin-provisioned account has its own qualification gate. Hosted qualification remains open. [Stage 0014 route checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#standalone-email-address-verification)

### Invitation activation scope

Only the project identified by the qualified stage 0013 invitation delivery receipt may demonstrate successful activation in the first stage 0014 hosted rehearsal. Use generated, admin-provisioned accounts. A sibling project in the same organization and a foreign organization supply control accounts. Attempts in both scopes must be denied and leave their accounts unchanged. Redeeming the invitation in the intended project must activate its existing account exactly once. Positive sibling activation remains open for separate delivery and activation evidence. [Stage 0014 activation checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#invitation-activation-scope)

### Sign-in after invitation activation

In the first stage 0014 hosted rehearsal, the generated, admin-provisioned invitee starts without a password and sets their first password when redeeming the invitation. Redemption activates the existing account once. Replaying the invitation with a different password leaves the enrolled password unchanged. Activation creates no application session. Access requires a fresh sign-in through the normal password flow with the password enrolled at redemption. The session hook that could sign the invitee in automatically is deferred. Hosted qualification remains open. [Stage 0014 sign-in checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#sign-in-after-activation)

### Invitation lifetime

For the first stage 0014 hosted rehearsal, use the effective invitation lifetime configured for the pinned pilot project. Record the numeric duration, unit and configuration source in the run manifest before testing. Use separate, unused invitations to verify successful redemption just before expiry and denial at or after expiry. The numeric pilot setting is awaiting candidate readback. Production invitation lifetime and hosted qualification remain open. [Stage 0014 expiry checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#invitation-expiry)

### Interrupted invitation redemption

Prefer one Engine transaction for invitation consumption, first-password enrollment, activation and the completion receipt. For the first stage 0014 hosted rehearsal, a pinned Kratos flow that requires multiple durable writes qualifies only after recovery of the original operation is demonstrated after each write. Withhold success and block access for the invitee while the outcome is uncertain. Confirm exactly one completed activation with the original credential before permitting fresh password sign-in. Hosted qualification remains open. [Interruption checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#interrupted-invitation-redemption)

### Browser confirmation after activation

For the first stage 0014 hosted rehearsal, only the original browser flow may show “Activation complete. Sign in.” Browser & Session must verify live proof tying that flow to the project and redemption operation. Engine must then verify its matching completion receipt. A copied invitation, operation ID or new flow in the same browser gives only generic sign-in guidance. If Engine cannot verify completion, withhold confirmation and keep the existing access hold while the outcome is uncertain. Reading confirmation repeats no writes and issues no session or login handoff. The invitee must sign in separately with the enrolled password. [Stage 0014 confirmation checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#browser-confirmation-after-activation)

### Operator-requested recovery of an interrupted activation

If the invitee leaves after a partial activation, a generated rehearsal operator scoped to the pilot project may request recovery of the original redemption operation. Engine checks its durable progress, reconciles only that operation and keeps the account held until it verifies the completed effects and matching receipt. The operator cannot supply a replacement password, mark the activation complete or lift the hold. Recovery issues no session. The original-browser confirmation rule and fresh sign-in requirement still apply. Hosted qualification remains open. [Stage 0014 recovery checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#operator-requested-activation-recovery)

### Finishing an activation after invitation expiry

For the first stage 0014 hosted rehearsal, Engine may finish the original interrupted activation after expiry only when its durable record proves that it consumed that invitation strictly before expiry for the same organization, project, account and operation. Engine must also verify that the account is still eligible for activation in that project when it completes the operation. If either check fails or is uncertain, Engine keeps the account held. The deadline for first redemption still applies. Recovery grants no session and requires fresh password sign-in after verified completion. [Stage 0014 cutoff checks](../../../../.agents/plans/kratos/phase/0014-account-recovery/SPEC.md#recovery-across-invitation-expiry)
