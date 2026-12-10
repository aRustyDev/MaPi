---
status: proposed
scope: private MVP enrolled shared accounts
qualification: open
date: 2026-12-09
---

# Kratos ADR 0014 · Credential ownership and reset across sibling projects

**Status** · Proposed. Option 1 is recommended for sibling-project password reset in the private MVP’s enrolled shared accounts, pending hosted stage 0014 qualification.

**Decision history** · The project approved Option 1 on December 8, 2026 and reopened it on December 9. The project decision-maker will reconsider approval after the qualification owners review the hosted results.

**Qualification owners** · The Kratos component owner and the pilot recovery journey owner review the hosted results with Engine, Browser & Session and Control. The release record should name the person who can approve a change to journey scope.

## Context

ADR 0002 places an independent PostgreSQL authority lane in each pilot project. Stage 0014 requires a qualified reset to replace the password once, deny prior sessions in both sibling projects, require fresh sign-in and preserve a foreign organization with the same identifier. F12 describes an Engine commit and a local fence. ADR 0012 covers the code authorization and settlement boundary. The local code-flow tests supply the stock baseline. The hosted tests below must demonstrate cross-lane denial and recovery after partial completion. [Lane authority](0002-project-lanes-and-sql-authority.md#decision-outcome) · [Account-code ADR](0012-account-code-authorization.md) · [F12 ledger](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f12) · [0014 requirements](../phase/0014-account-recovery/spec.md#observable-behavior)

<a id="decision-outcome"></a>

## Recommended direction

**Option 1 gives each enrolled shared account one organization-scoped Engine credential owner.** Resolve each project membership to one stable identity within its organization before submitting a password. The designated Engine credential owner stores the password hash and a credential epoch that advances on replacement. Each project owns its sessions, binds them to the epoch at issuance, and checks membership, the current epoch and reset state at admission and release. A project that cannot establish freshness denies access for that identity. This introduces a shared availability dependency for enrolled siblings and would create an exception to ADR 0002’s project-lane rule for credential ownership in this scope. Qualify the stock and any selected Reader paths on the actual project configuration. [Lane authority](0002-project-lanes-and-sql-authority.md) · [Session wire behavior](../../../../docs/src/kratos/service-contracts.md#browser-and-session-wire-behavior)

**Denial starts** when the credential owner durably accepts a valid one-use redemption and places the account in reset. During the hold, only the short-lived password-replacement privilege is usable. Record the stable organization and identity keys, the membership authority and the authorized sibling membership revision. New or changed membership must observe the hold before it can admit access. **Reset completes** when the replacement credential and advanced epoch are durable, the restricted continuation is consumed, and all required sibling session revocations are confirmed. A password commit followed by an unavailable sibling leaves the original operation pending, with the account held. On recovery, reconcile the original receipt and complete the outstanding revocations before reporting success.

Option 2 would require a durable admission fence in every participating lane before changing the password, including a rule for membership changes during that work. Option 1 gives each eligible project the same denial point even if a sibling is offline. An access path that bypasses the credential owner keeps the affected hosted reset case open. Removing an enrolled journey would require a separate scope decision.

## Options and trade-offs

| Option | Trade-off |
| --- | --- |
| 1 · Give an eligible shared account one organization-scoped credential owner and let authorized sibling sessions consult its current credential epoch. | One writer decides the new credential and shared epoch. The design adds a common availability dependency, changes owner resolution, and needs proof of isolation at each project and organization boundary. |
| 2 · Keep independently bound project session lanes and coordinate a scoped reset across the participating owners. Use one designated password writer and a durable fence and completion receipt for each participating lane. | Preserves the independent session stores. A partial transition needs recoverable enumeration, retries and fail-closed admission while any required lane remains unconfirmed. This option needs explicit rules for sign-in and credential verification in each sibling after the reset. |
| 3 · Limit reset eligibility to projects whose approved topology already proves the required sibling outcome. | Allows the rest of the approved invitation flow to proceed. Unsupported topologies stay ineligible, with an explicit journey-scope decision when any adopted row would be removed. |

## Evidence and decision criteria

### Qualification experiments

Run on authorized synthetic accounts behind private ingress. Pin the frontend, approved sender and delivery receipt, both project databases, credential-owner binding, session/Reader policy and Worker versions. Observe owner and sibling receipts independently and keep passwords, codes, cookies, and token bodies out of the transcript. [Stage 0014 task](../phase/0014-account-recovery/plan.md#steps-and-tasks)

| Experiment | Pass criteria |
| --- | --- |
| **Ownership and isolation.** Enroll one pre-provisioned shared account in sibling projects A and B. Add an unrelated account in the same organization and a foreign account with the same login string. Reset through A with the retained frontend. Repeat redemption and try an expired or wrong-scope code. | A and B resolve the same credential writer through verified membership. One replacement, one epoch advance and one completion receipt occur. After completion the old password and old sessions fail in both siblings, and the new password permits fresh sign-in in each authorized project. Both controls keep access. Invalid or replayed codes cause no extra change. The recovery continuation permits only password settings and public known/unknown request outcomes remain uniform. |
| **Racing admission.** Pause a B sign-in after verifying the old password and before releasing the handle. Place the account in reset in A and resume B. Repeat with an already-issued session, a staged Hydra response and each enabled read path, including the Reader if selected. | Every release decision after the durable reset hold denies stale access. A handle released before the cutoff fails its next managed live check. Neither the old credential nor the settings-only continuation can authorize application or Hydra access during the hold. Use the 0009 release-order evidence for the composed token case. [ADR 0015 experiments](0015-cross-owner-token-release-order.md#qualification-experiments) |
| **Partition, membership change and retry.** Disconnect B from the owner. Interrupt after redemption and, in a separate run, after the password commit but before sibling confirmation. Drop a completion reply, restart the coordinator and retry by the same operation ID. Change membership during one held run. | B denies access when it cannot establish freshness. The committed replacement with missing confirmations remains pending. Newly admitted siblings must enforce the current hold or epoch. Replay resumes the outstanding work, and a completed retry returns the original receipt without another credential change. Independently verify the final membership revision, both sibling denials and uninterrupted control-account access. |

**Hosted qualification gate.** The Kratos component and pilot journey owners review the per-topology writer, membership source, denial point, completion receipt and redacted results for every applicable row. An unverified sibling, access-path bypass or ambiguous completion keeps the affected reset row open. Invitation activation has its own gate. For a production journal claim, also restore an eligible earlier checkpoint and independently verify one-use state, the new credential and continued denial of old sessions. [Journey gate](../delivery/implementation-tasks.md#gate-email) · [MVP handoff](../delivery/implementation-tasks.md#gate-mvp) · [Gap register](../../../../docs/reports/kratos/adr-gap-register.md#finding-sibling-reset) · [#225](https://github.com/aRustyDev/MaPi/issues/225) · [#147](https://github.com/aRustyDev/MaPi/issues/147)
