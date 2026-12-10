---
status: proposed
scope: private Kratos-backed pilot
qualification: open
date: 2026-12-09
---

# Kratos ADR 0015 · Release ordering across Kratos and Hydra

<a id="decision-outcome"></a>

## Recommended direction

**Proposed. Option 1 (previously Option A) is recommended for the private Kratos-backed MVP pending hosted stage 0009 qualification.** For each exact session and mapped grant, one durable authority orders Hydra token-release eligibility and every in-scope session or grant closure, including direct Kratos operator revoke and Hydra-managed logout. The first irreversible decision at that authority determines the order. Hydra retains the tokens and records the corresponding issuer-local decision. HTTP delivery is observed separately.

| Order at the shared authority | Required outcome for the racing refresh |
| --- | --- |
| Closure wins | Suppress the buffered response. Return token-free `400 invalid_grant`. |
| Release wins | One response may be delivered. Closure blocks subsequent live use of the affected grant. |
| The order cannot be verified | Return token-free `503` and reconcile the original attempt, including after a lost reply or restart. |

The neighboring grant for the same subject and client stays usable. Kratos session and Hydra issuer owners share responsibility for qualification. Engine participates for direct primary revoke. The private application-local logout receipt continues to describe its own scope. [Logout and revocation receipts](../../../../docs/src/kratos/service-contracts.md#logout-and-revocation-receipts) · [Hydra's issuer contract](https://github.com/aRustyDev/MaPi/blob/codex/hydra-microservice-design/docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md#decision-outcome)

**Decision history.** The project approved Option 1 on December 8, 2026, reopened the decision pending hosted qualification, and later reaffirmed it for the private pilot. On December 9, 2026, the project reopened ADR 0015 again. This reopening supersedes the private pilot reaffirmation. The project decision-maker can reconsider approval after the Kratos session, Engine and Hydra issuer owners review the hosted stage 0009 results.

## Context and alternatives

A fresh Kratos status read over B06 can return active while a direct revoke is about to commit. Hydra can already have minted and buffered the response. A shared decision point gives release and closure a durable order even in that interval. It adds an online dependency and requires idempotent reconciliation if a decision reply is lost. [Kratos ADR 0005](0005-session-revocation-and-control-workflows.md) · [Browser and session contract](../../../../docs/src/kratos/service-contracts.md#browser-and-session-wire-behavior)

| Alternative considered | Trade-off |
| --- | --- |
| Option 2 · Require participating writers to obtain an issuer-side closure receipt | Reuses Hydra's ordering but adds latency and an issuer dependency to close completion. Direct writers that bypass the barrier would need another mechanism or an explicit change of scope. |
| Option 3 · Keep the B06 read and issuer-local fence with a narrower guarantee | Preserves the existing call shape but permits a release after an intervening direct revoke. This would require a narrower stage 0009 contract. |

## Evidence and decision criteria

**Hosted stage 0009 qualification is open.** Identify the deployed serialization mechanism, participating writers, exact session-to-grant mapping, decision receipt and retry behavior on the pinned private Kratos/Hydra pair. Exercise both winning orders, including a pause before B06 and a pause after an active B06 reply but before the irreversible release decision. Cover direct primary revoke, managed logout, missing mapping, unavailable authority and a lost reply across restart.

Independently observe the shared decision, primary closure, issuer decision, actual response and subsequent live use. Verify neighbor continuity and the applicable route-specific receipts. Stage 0009 acceptance requires these hosted results. [Stage 0009 SPEC](../phase/0009-hydra-grant-lifecycle/spec.md) · [Hydra task](../delivery/implementation-tasks.md#task-hydra) · [Gap register](../../../../docs/reports/kratos/adr-gap-register.md#finding-hydra-release-order) · [MVP handoff](../delivery/implementation-tasks.md#gate-mvp)

### Qualification experiments

Qualify the shared durable decision point (Option 1) on one pinned private Kratos/Hydra pair using the authenticated 0009 fixture. Establish a valid ordinary refresh and two grants for the same subject and client on separate active sessions. Record exact route and authority pins. Use deterministic pauses and independently read the primary close, shared ordering record, issuer decision and token-bearing response count. Retain only redacted references and outcome counts. [Stage 0009 task](../phase/0009-hydra-grant-lifecycle/plan.md#steps-and-tasks)

| Experiment | Pass criteria |
| --- | --- |
| **Close wins.** Stage a real refresh for grant A. First pause after an active B06 reply and before the irreversible release decision, complete a direct Admin revoke and resume Hydra. Repeat with the revoke before B06. | The primary receipt and release record establish that revoke won. The losing refresh yields token-free `400 invalid_grant` on known closure, with zero token-bearing responses. Grant A subsequently fails managed live use and refresh. The same-subject/client neighbor still refreshes successfully. |
| **Release wins.** Let the exact attempt cross the irreversible decision point, hold HTTP delivery, then revoke. Compare against an uncontested healthy attempt. | The healthy attempt succeeds. The winning attempt has one durable release decision and at most one token-bearing response. The successor fails managed live use and refresh after closure. Independent observations distinguish settled rotation, release authorization and bytes delivered, including when the response is lost. |
| **Unknown outcome and restart.** Lose the decision reply, interrupt Hydra before issuer settlement, restart and reconcile the original attempt. Repeat with B06 unavailable and with an unresolved grant mapping. Exercise pending local logout and managed logout with a missing close receipt. | An unknown outcome returns token-free `503`. Reconciliation settles the same attempt without a second rotation or release. An outage alone cannot permanently close a grant. Local logout can report local denial with upstream cleanup pending. Managed logout confirms success only after durable close receipts for the applicable grants. The neighbor remains usable. |

**Private MVP qualification gate.** The Kratos session and Hydra issuer owners, with the Engine owner for direct revoke, review a route-by-route account of the participating writers, ordering point, acknowledgment, retry and outage behavior. Require evidence for both winning orders and ambiguous settlement on the same candidate pair, including the actual out-of-band primary revoke after an active B06 reply. An unobserved ordering point or a writer that bypasses it keeps 0009 open. The accepted Nextgen-backed issuer result supplies the expected issuer behavior. The composed candidate supplies the integration proof for the pilot. [Hydra task](../delivery/implementation-tasks.md#task-hydra) · [MVP handoff](../delivery/implementation-tasks.md#gate-mvp) · [Gap register](../../../../docs/reports/kratos/adr-gap-register.md#finding-hydra-release-order) · [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#142](https://github.com/aRustyDev/MaPi/issues/142)
