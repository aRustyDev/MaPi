# 0014 · Technical specification

## Contract

Qualify approved one-time invitation, verification and password recovery outcomes on each eligible pilot project and document excluded journeys. The launch matrix adopts one-time activation of an existing admin-provisioned account. Reset applies only to projects with qualified recovery. Local stock/Worker PostgreSQL code flows supply the oracle. No hosted provider or frontend result follows from that local fixture.

## Scope and preconditions

Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence.

Name a pre-provisioned account, two sibling projects sharing its organization, and a foreign organization with the same synthetic login identifier. For hosted proof record the project decision, retained browser asset, enabled route and approved delivery receipt.

To qualify Option 1 for each enrolled shared account, pin the organization-scoped Engine credential owner and the source and revision of authorized sibling membership. Verify that a sibling unable to confirm current membership, credential epoch and reset state denies access for this identity. Interrupt after password replacement with one sibling unavailable. Observe the account held until the restricted continuation has been consumed and every required revocation is confirmed. Race a sign-in or token release against the hold, lose a completion reply, and resume the original operation. The component and pilot journey owners must verify both sibling denials and independent continuity for an unrelated account in the organization and a foreign organization using the same login string. Hosted qualification is open. Invitation activation retains its own gate. [Account-code authorization](../../adrs/0012-account-code-authorization.md) · [Reset proposal and qualification experiments](../../adrs/0014-sibling-project-password-reset.md#qualification-experiments)

### Standalone email-address verification

For the first hosted rehearsal, mark standalone email-address verification as deferred in each participating project’s journey matrix. On the pinned frontend, verify that no entry is advertised. Open the standalone verification route directly for a generated account and verify that it cannot start or complete verification. Independently check that the attempt created no verification job and left the account’s address-verification state unchanged. Record the project, candidate, route outcome and redacted readback. A hidden entry with a usable direct link fails the rehearsal. [Approved rehearsal scope](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#first-stage-0014-hosted-rehearsal)

### Invitation activation scope

Match the project and intended generated, admin-provisioned account to the qualified stage 0013 invitation delivery receipt. A missing or mismatched receipt blocks the positive activation case. Use opaque account, project and receipt references in the evidence. [Approved rehearsal scope](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#invitation-activation-scope) · [Stage 0013 handoff](../0013-courier-delivery/SPEC.md#first-hosted-rehearsal-message-scope)

1. Record the initial activation state of the intended account and the generated sibling-project and foreign-organization control accounts. Use the same synthetic login identifier in the foreign organization.
2. Attempt to redeem the intended invitation from each control scope before redeeming it in the intended project. Require both attempts to be denied. Independently verify that neither control account changed and that the intended invitation is still unconsumed.
3. Redeem in the project named by the receipt. Verify one activation of the existing account, no additional activation on replay, and unchanged control accounts. Record the positive result only for that project. Keep sibling activation open until its own receipt and positive rehearsal are available. Password-reset eligibility remains project-specific.

### Sign-in after activation

Start with the generated, admin-provisioned invitee signed out of the receipt’s project. Verify the account has no enrolled password. The invitee sets their first password while redeeming the invitation. Keep the activation session hook disabled. Independently read back one activation of the existing account and consumption of the invitation. Verify that the session owner created no application session, the browser received no redeemable login handoff, and protected access still requires sign-in.

Replay the consumed invitation with a different, valid generated password. Verify that protected access is still denied. Through the normal fresh password sign-in flow, verify that the password offered on replay fails and the password enrolled at redemption succeeds. Only the successful sign-in may grant access to the intended account in the receipt’s project. Record the activation, replay and sign-in outcomes separately using opaque references. Omit passwords, hashes and invitation codes from the evidence. [Approved rehearsal policy](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#sign-in-after-invitation-activation)

### Invitation expiry

Use the pilot candidate’s configured invitation lifetime. Before testing, record the receipt’s project, candidate revision, effective configuration source and exact duration with units. The numeric value is pending candidate readback. Keep expiry qualification open until the value is verified. [Approved rehearsal policy](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#invitation-lifetime)

Prepare two otherwise eligible, unused invitations for separate generated, admin-provisioned accounts without passwords in that project. For each, record the opaque invitation and delivery receipt references, issuance time, authoritative expiry and time of the redemption decision on the same clock. Verify each expiry matches the configured lifetime from issuance. Choose the closest distinguishable times on either side of the cutoff that the candidate clock can establish.

| First redemption attempt | Required independent observations |
| --- | --- |
| Just before its expiry | The first invitation activates only its intended account and enrolls its first password once. The browser has no application session until fresh password sign-in succeeds. |
| At or immediately after its expiry | The second invitation is unused when presented. Redemption is denied, its account stays inactive with no enrolled password, and no application session is created. |

Record both results independently of the consumed-invitation replay case. An ambiguous timestamp leaves that boundary unverified. Keep codes, passwords and bearer values out of the evidence. Production invitation lifetime remains open.

### Interrupted invitation redemption

Prefer one Engine transaction. If the pinned Kratos flow requires multiple writes, list its actual durable write boundaries in order. Identify how the owner records invitation consumption, first-password enrollment, activation and completion under the same scoped operation ID. [Approved fallback](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#interrupted-invitation-redemption)

1. Use a fresh generated invitee and invitation in the receipt’s project for each boundary. Interrupt immediately after that write, including after the final commit but before the success reply. Record the last confirmed write and the owner’s durable progress for the original operation.
2. While the owner cannot verify the outcome, withhold activation success. Verify that even the intended password cannot grant an application session or protected access while the account is held. Missing or conflicting evidence keeps the account held.
3. Resume the same operation using the original owner’s progress and receipt. After the final commit, recover the existing result without repeating any effects. Independently verify one consumed invitation, one enrollment of the original password, one activation and one matching completion receipt. Confirm replay cannot replace the credential and access still requires fresh sign-in.

Record one redacted result for each write boundary. A safe hold demonstrates denial during uncertainty. Qualifying the fallback also requires a demonstrated recovery to the verified result at every boundary. An untested or unresolved boundary leaves hosted qualification open.

### Operator-requested activation recovery

For the first hosted rehearsal, close the original browser after interrupting a partial activation and leave it closed. Verify that sign-in and protected access are denied. Have a generated rehearsal operator scoped to the receipt’s project request recovery by the original operation reference. Engine must check that the request is authorized for that scope and reconcile from its own durable progress. [Approved operator role](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#operator-requested-recovery-of-an-interrupted-activation)

- Repeat the request for the same operation. Independently verify one consumed invitation, one original password enrollment, one activation and one matching completion receipt. Only Engine may release the hold after it verifies those effects. Recovery issues no session or login handoff. Access requires fresh password sign-in.
- Request recovery with a generated operator from another project. Verify denial and unchanged owner state. With the authorized operator, exercise missing or conflicting evidence. Verify the account stays held and the operator cannot force completion or lift the hold.
- Record redacted request decisions and Engine outcomes linked to the original operation. An unresolved interruption keeps that write boundary unqualified. Browser confirmation remains a separate read-only check.

### Recovery across invitation expiry

For a staged activation, use separate generated invitees in the project with the 0013 delivery receipt. Compare Engine’s durable consumption time with the authoritative expiry on the same clock. Bind the evidence to the original invitation, organization, project, account and operation. A request received before the deadline cannot by itself establish consumption. [Approved recovery policy](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#finishing-an-activation-after-invitation-expiry)

| Operator requests recovery after expiry | Required Engine outcome |
| --- | --- |
| The invitation was durably consumed before expiry, the operation was interrupted, and the account remains eligible. | Recheck eligibility at completion and finish only the missing effects of that operation. Repeat the request and independently verify one consumption, one original password enrollment, one activation and one completion receipt. Recovery issues no session. |
| The account remains eligible, but Engine cannot prove matching consumption strictly before expiry. | Keep the partial operation held. Test a request started before expiry with no proven consumption before the cutoff, and evidence belonging to a different operation. Neither may advance activation. |
| Timely consumption is proven, but the account was disabled before recovery or current eligibility cannot be verified. | Keep the account held. Independently verify that recovery did not complete activation, issue a session or grant protected access. |

Record redacted owner evidence for each case. The [unused invitation checks](#invitation-expiry) still require denial of first redemption at or after expiry. Hosted qualification remains open.

### Browser confirmation after activation

Drop the success reply after the final commit for a generated invitee. From the original browser flow, request confirmation twice without resubmitting a password. Browser & Session must verify live proof of that project and flow’s original redemption operation. Engine must read its own completed receipt and match the organization, project, account and operation before the browser shows “Activation complete. Sign in.” [Approved confirmation policy](../../../../../docs/src/adrs/kratos/launch-account-journeys.md#browser-confirmation-after-activation)

- Compare owner state immediately before and after both reads. Invitation consumption, credential version, activation and the original receipt must stay unchanged. Check that neither read creates an application session or issues a redeemable login handoff. Protected access still requires fresh password sign-in.
- Try a new flow in the same browser, a copied invitation in another browser, a different project, an operation ID alone and missing or expired browser proof. Each gets the same generic sign-in guidance and learns nothing about the account’s activation status.
- With valid original-flow proof, check a pending operation, a missing or conflicting receipt and an unavailable Engine. Withhold confirmation and access while the outcome is uncertain. The confirmation request must never perform a repair or repeat a write. Record redacted outcomes. Hosted qualification remains open.

## Observable behavior

- An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

## Denial and failure boundary

Reusable recovery credential, user enumeration outside the approved policy, a valid old session after required revocation, unapproved provider use, or counting local smoke as hosted blocks the row. Public registration, arbitrary invitation-created users, unsupported password/history/MFA features and real user mail are excluded.

## Reference scenario

A valid reset grants permission to set a replacement password once. A replay cannot change the password or regain a prior application session.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [ZITADEL journey matrix and two-lane staging proof](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-synthetic-composition-local.md)
- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Kratos private staging adoption decision](../../../../../docs/src/adrs/kratos/private-staging.md)
