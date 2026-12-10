---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0015 · Where does an operator confirm a release-critical failure?

## Context and problem statement

Hydra needs to know when a named operator has taken responsibility for a release-critical alert. In the December 1 Stage drill, the caller-side memory-reset signal matched a log query, but the provider history showed no email dispatch in the observation window. An earlier disposable webhook receipt applied to that test destination. The release reviewer needs evidence from the staffed mailbox and the responder. [Alert history and dependency](../../../../.agents/plans/mapi/docs/workstream-dependencies.md#hydra-operator-alert-delivery) · [Issue #236](https://github.com/aRustyDev/MaPi/issues/236)

## Considered options

- Deliver the monitor alert through Cloudflare Email Service to a persistent duty mailbox and record the responder’s authenticated acknowledgment against the incident.
- Introduce a separate alert relay. That option adds a delivery hop whose availability, redaction and receipt would need independent qualification.

## Decision outcome

**Accepted on December 9, 2026.** Use Cloudflare Email Service for release-critical Hydra alerts. Route each environment’s monitor email through its Hydra alias to a verified, staffed MaPi duty mailbox. **T0 is the first verified receipt in that mailbox.** Duplicate or delayed copies keep the original clock.

| Time from T0 | Required action |
| --- | --- |
| By 5 minutes | The primary acknowledges under their authenticated identity and takes triage. If no acknowledgment is recorded at five minutes, send the secondary email to a distinct responder. |
| By 10 minutes total | On the escalation branch, the secondary acknowledges the same incident by ten minutes from T0. If nobody has acknowledged, email the duty incident lead. The release operator also calls the lead using the independently maintained duty number and holds the affected release decision. |

Measure caller emission to mailbox receipt separately. If the mailbox has no message by the expected delivery window, the release operator holds the delivery check and calls the duty lead. Record the last verified hop. A late acknowledgment stays visible as a missed deadline.

## Approval owners

The project decision-maker delegates **mailbox and roster selection to application on-call**. Application on-call selects and verifies the environment-specific alias and mailbox, assigns the primary, distinct secondary, duty lead and alternates, and maintains the protected roster, timer and acknowledgment record. Hydra operations owns the monitor signal, expected delivery window, redaction, archive access and retention. The release reviewer scores the evidence on the exact candidate. [Operational evidence and response](../../../../.agents/plans/hydra/docs/telemetry.md#five-worker-qualification-and-response)

## Confirmation

- **H18 · Signed Stage pair.** Send the synthetic caller-side memory-reset signal through the actual monitor. Join evaluation, dispatch, routing, duty mailbox receipt and a named human’s authenticated acknowledgment by incident reference and UTC timestamps. Exercise both a primary acknowledgment and a deliberately silent primary with secondary email at five minutes and secondary acknowledgment by ten. Missing mailbox receipt, a missing human acknowledgment or a missed required deadline holds MVP acceptance. [H18 alert score sheet](../../hydra/h18-hosted-runtime/evidence-matrix.md#gate-h18-alert)
- **H21 · Selected release cohort.** Repeat the email delivery and acknowledgment cases on the actual monitor, mailbox, timer and roster for the cohort. Require per-role, per-version evidence through forward transfer and reversal. The full handoff covers Edge, Session, Issuer, Jobs and Control. Missing required receipts or a missed deadline holds operational clearance. [H21 operations score sheet](../../hydra/h21-cutover-rollback/evidence-matrix.md#gate-h21-ops)
- At both gates, verify observable health when authority loss removes readiness, issue detection, redacted Logs, Traces and Metrics, and version-tagged Logpush intake in private R2 for each deployed role. Keep contacts, credentials, claims and signing material out of shared evidence. Attach the redacted email and acknowledgment receipts to #236 for #164. [Decision packet and drill procedure](../../hydra/alert-delivery-decision/index.md) · [Operations task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-operations)
