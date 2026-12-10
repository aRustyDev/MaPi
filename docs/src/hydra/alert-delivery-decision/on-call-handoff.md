# Application on-call handoff for Hydra email drills

Application on-call selects the duty mailbox and roster. Use this checklist for each authorized drill window. At H18, identify the signed Stage ingress and Issuer pair. At H21, identify the selected cohort and the serving versions covered through transfer and reversal. Start a fresh evidence record for each stage. [ADR 0015](../../adrs/hydra/0015-operational-evidence-and-alert-delivery.md#decision-outcome) · [Redacted evidence template](email-drill-evidence-template.md)

## Before handing over the shift

- [ ] **Application on-call** records the environment, window and protected roster revision. Identify the primary, a different secondary, the duty lead, alternates and the release operator responsible for the phone call. The incoming operator confirms coverage through the window and can retrieve the independently maintained duty number.
- [ ] **Application on-call and the incoming primary** check the actual monitor’s email destination, Cloudflare Email Routing rule and verified forwarding destination for this environment. The primary opens the staffed mailbox under their own access and confirms where drill mail will appear. Record a protected reference to the configuration and mailbox checks. Actual receipt of the scored alert is a separate piece of evidence.
- [ ] **Application on-call** shows the incoming operator where a responder records authenticated acceptance of triage, who owns the escalation timer, and how the timer reads that record and emails the secondary and lead. Hand over any open incident with its original clock, current owner, next deadline and existing hold.
- [ ] **Hydra operations and the release operator** identify the release, monitor revision, expected emission-to-mailbox delivery window and evidence custodian. Prepare a distinct incident reference for each case. Agree who observes the timer and who records mailbox delivery, human acknowledgment and the call outcome. Record handoff acceptance with operator alias, UTC and protected receipt.

## During the drill

| When | Operator action |
| --- | --- |
| Before mailbox receipt | Trigger the authorized synthetic caller-side memory-reset signal through the staged caller and actual monitor. Record emission, evaluation, email dispatch and routing. If the expected delivery window expires with no mailbox receipt, leave T0 unset. The release operator calls the duty lead, holds the delivery check and records the last verified hop. |
| **T0 · First verified receipt in the staffed duty mailbox** | Capture the mailbox-received UTC and a protected receipt for this incident. Set both deadlines from T0. Duplicate mail, forwarding delays and a shift change keep the original clock. |
| **By T0 + 5 min · Primary** | The primary records authenticated acknowledgment and takes triage. Capture the acknowledgment UTC, responder alias and receipt. In the missed-primary case, deliberately withhold this acknowledgment and record the timer’s finding at five minutes. |
| **At T0 + 5 min · Secondary escalation** | If the primary has not acknowledged, verify Cloudflare sends the escalation email to the distinct secondary. Record send and actual mailbox receipt separately. The secondary acknowledges under their own identity by **T0 + 10 min total**. |
| **At T0 + 10 min · Duty lead** | If nobody has acknowledged, email the duty lead. The release operator calls the lead using the independent duty number and holds the affected release decision. Record the email, call time, who placed it, whether the lead answered, and the hold receipt. Preserve any later callback or acknowledgment with its actual time. |

## Hand back to the release reviewer

- [ ] Return a timeline for the primary case and a separate timeline for the missed-primary case. If the ten-minute branch occurred or was exercised in the authorized window, include the duty-lead call and hold evidence. Mark steps outside the observed branch with the reason.
- [ ] Application on-call and Hydra operations check the mailbox and authenticated acceptance receipts against the original deadlines. Record first diagnostic action, recovery, closure or outstanding hold, follow-up owner and rerun scope. Restore temporary drill settings and confirm the permanent route and roster still apply.
- [ ] Give the release reviewer the redacted record and protected evidence references. H18 needs its own signed-pair result. H21 repeats the checks on the selected cohort. Missing mailbox receipt, missing human acknowledgment or a missed required deadline leaves the affected gate held. [H18-ALERT](../h18-hosted-runtime/evidence-matrix.md#gate-h18-alert) · [H21-OPS](../h21-cutover-rollback/evidence-matrix.md#gate-h21-ops)
