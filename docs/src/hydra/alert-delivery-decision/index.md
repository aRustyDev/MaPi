# ADR 0015 decision packet · Who acknowledges a Hydra alert email?

**Accepted December 9, 2026.** Cloudflare email must reach the staffed duty mailbox selected by application on-call. The primary has 5 minutes to acknowledge. At 5 minutes without acknowledgment, email the secondary. At 10 minutes total without acknowledgment, escalate to the duty lead and hold the release. H18 and H21 each require verified mailbox receipt and an authenticated human acknowledgment on their own candidate. [Accepted ADR 0015](../../adrs/hydra/0015-operational-evidence-and-alert-delivery.md#decision-outcome)

The December 1 Stage drill produced a deduplicated caller-side memory-reset alert and a matching SQL preview. Cloudflare alert history showed no email dispatch in 30 minutes. An earlier disposable webhook received its own test alert. The ongoing destination, its staffed schedule, and an operator’s acknowledgment still need evidence. Issue #236 blocks Hydra operational qualification in #164. [Stage drill and support case](https://github.com/aRustyDev/MaPi/issues/236) · [Operational qualification](https://github.com/aRustyDev/MaPi/issues/164)

## Approved destination and response clock

Set the Cloudflare monitor’s email destination to a durable Hydra alert alias for the environment. Cloudflare Email Routing forwards that alias to an existing, verified duty mailbox monitored by the primary on shift. Label Stage drills clearly. Keep the actual alias, mailbox and roster in the protected runbook. Application on-call owns the acknowledgment record and escalation timer. The timer checks the record and uses Cloudflare Email Sending for escalation messages. Qualify its sender, recipients and behavior on delayed or duplicate messages before relying on it. [Cloudflare monitor destinations](https://developers.cloudflare.com/notifications/monitors/) · [Cloudflare Email Routing](https://developers.cloudflare.com/email-service/get-started/route-emails/) · [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/)

| Time from first receipt in the staffed mailbox | Required action and evidence |
| --- | --- |
| **T0** | Record the mailbox’s first received timestamp and a protected message reference for the incident. A repeat message for the same incident retains the original deadline. |
| **By T0 + 5 min** | The primary records an explicit acknowledgment under their own authenticated identity and takes triage. At five minutes without that entry, send a secondary email to a distinct responder. Capture send and mailbox receipt with the same incident reference. |
| **By T0 + 10 min** | The secondary must acknowledge by ten minutes total. On a miss, notify the duty incident lead by email. The release operator calls the lead through the separately maintained duty number and holds the affected release decision. Record any late acknowledgment. |

Score the primary and escalation drills separately. The reviewer needs an incident reference, timestamp and named human accepting triage. An automatic reply, read receipt or mail-server delivery event only establishes its own step.

<a id="sig-caller-reset"></a>**Measure delivery as well as response.** Record UTC for caller emission, monitor evaluation, email dispatch, routing outcome, mailbox receipt, escalation, human acknowledgment, first diagnostic action and recovery. Report emission-to-mailbox and emission-to-ack alongside the response clock. Before the drill, Hydra operations records the expected delivery window using the actual monitor cadence, ingestion lag and mail transit allowance. If the mailbox has no message by then, the release operator holds the delivery check and calls the duty lead. For missing dispatch, continue the Cloudflare support investigation linked from #236. For a dispatch with no mailbox receipt, inspect routing activity, recipient verification, bounces and quarantine. [H18 alert evidence row](../h18-hosted-runtime/evidence-matrix.md#gate-h18-alert)

<a id="gate-h18-alert-delivery"></a>
## H18 · Prove delivery on the signed Stage pair

1. Pin the admitted app ingress and private Issuer versions, approved fault window, monitor query and cadence, persistent destination, roster and escalation policy revision. Through the staged caller, emit the synthetic **caller-side memory-reset** signal specified by #236. Include an ordinary RPC failure as a control. Keep the drill outside the scored workload reset count. [H18 runbook](../h18-hosted-runtime/index.md)
2. Run a primary-acknowledgment case and a fresh case with the primary deliberately silent. For each, join the caller event to monitor evaluation, email dispatch, routing, mailbox receipt and human acknowledgment by incident reference and timestamps. On the second case, verify the secondary email was sent at five minutes, arrived in the designated mailbox and was acknowledged by ten. Record the first diagnostic query, recovery and closure. Retain redacted monitor, mail and acknowledgment records.
3. With a required authority unavailable, show protected work fails closed, readiness drops and health diagnostics remain accessible. Restore the dependency and verify readiness, safe settlement and neighbor continuity. On **each deployed version**, confirm Logs, Traces, Metrics, Issues and readable version-tagged Logpush records in private R2. Check allowed and denied readers, effective retention and safe marker redaction in every export, including alert email subjects and bodies. [H18 incident, archive and security checks](../h18-hosted-runtime/evidence-matrix.md#incidents-and-operator-delivery)

**H18 exit.** Hydra operations and application on-call attest the two incident timelines, observed times against the approved deadlines, archive readbacks and cleanup. Attach redacted evidence to #236 and carry its disposition into #164. A missing hop, unstaffed level, late acknowledgment or redaction failure holds the affected check. Record the owner and rerun on the repaired path. Independently authorized workload measurements may be reported while the alert gate is open. The MVP decision still needs the matching H17/H18 pair and the other H18 gates. [H18 decision sheet](../h18-hosted-runtime/evidence-matrix.md#gate-h18-decision)

<a id="gate-h21-alert-delivery"></a>
## H21 · Prove coverage through cutover and reversal

| What H21 must establish | Pass evidence on the selected composition |
| --- | --- |
| **Every deployed role has an operator.** | For the full W-004 handoff, map Edge routing, Session authority, Issuer release/revocation, Jobs backlog/DLQ and Control holds/stalled Workflows to their named responders and first queries. Exercise scoped failure and recovery per role. Demonstrate observable health, withheld admission on authority loss and safe resumption. [Per-role signals and responses](../../../../.agents/plans/hydra/docs/telemetry.md#five-worker-qualification-and-response) |
| **Version changes preserve visibility.** | Include predecessor, candidate and returning versions in monitor and Logpush selection before traffic moves. Probe before cutover, after forward transfer and after reversal. For every serving role/version, read the tagged record from private R2 and correlate Logs, Traces, Metrics and Issues. Verify access, retention, ingest lag and redaction of credentials, cookies, claims, private keys, raw URLs and referrers. Exercise a missing-archive alert and record acknowledgment. [Release archive gate](../stateful-release.md#promotion-sequence) |
| **The ongoing email route reaches the duty rotation.** | Repeat the caller-side alert and missed-primary escalation on the selected cohort with its actual monitor, Cloudflare email alias, verified mailbox, timer and roster. Match H18 inputs, record changes, and score mailbox delivery and authenticated acknowledgment against the signed deadlines. Restore drill settings, remove temporary recipients/readers, and verify that the permanent route and archive still work. [H21 operations evidence row](../h21-cutover-rollback/evidence-matrix.md#gate-h21-ops) |

**H21 exit.** The release reviewer records pass or hold for that exact cohort. A missing role, version, archive receipt or human acknowledgment holds operational clearance. The first Edge split remains Stage-only. A separately gated intermediate production cohort needs evidence for every deployed role and named operators for deferred responsibilities. H21 also needs H19, H20 and the writer transfer and reversal evidence. The application owner authorizes any later production movement or reopening separately. [H21 release scope](../h21-cutover-rollback/index.md#entry-and-rehearsal-scope)

## Owner handoff and outstanding evidence

Application on-call uses the [shift handoff checklist](on-call-handoff.md). Copy the [redacted evidence template](email-drill-evidence-template.md) into each stage’s execution report to score the mailbox, responder and escalation receipts.

| Owner | What to record |
| --- | --- |
| Application on-call | Select and verify the environment-specific alias and staffed duty mailbox. Name the primary, distinct secondary, duty lead and alternates in the protected roster. Confirm Stage drill and continuous Production coverage, timer ownership and authenticated acknowledgment records. |
| Hydra operations | Record the signal, expected monitor-to-mailbox delivery window, approved archive access and retention. Keep contacts, credentials and raw provider payloads in protected custody. |
| Release reviewer | Record separate H18 and H21 pass or hold decisions against actual mailbox receipt, named human acknowledgment and the approved deadlines. Record the last verified hop and rerun the affected check if evidence is missing or late. |
