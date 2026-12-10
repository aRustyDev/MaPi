# Hydra email drill evidence template

**Blank record.** Copy the sections from *Stage and handoff* through *Stage reviewer disposition* into the stage’s redacted execution report under `docs/reports/hydra/`. Use one report per candidate and stage. Repeat the case section for each incident or rerun and retain the original verdict. The [worked examples](#worked-examples) illustrate how to fill and score the timelines. [On-call handoff checklist](on-call-handoff.md) · [Approved response clock](../../adrs/hydra/0015-operational-evidence-and-alert-delivery.md#decision-outcome)

Use role aliases and opaque receipt references that an authorized reviewer can resolve in protected custody. Keep real addresses, names, phone numbers, raw message IDs, headers, bodies, call records, provider exports, credentials, and identifying payloads out of the shared report. A reviewer with protected access must be able to verify which named human acknowledged.

## Stage and handoff

| Field | Redacted entry |
| --- | --- |
| Stage, gate, environment, authorized UTC window | [H18-ALERT or H21-OPS] · [environment alias] · [start/end] |
| Candidate and scope | H18 · [signed manifest and both serving version refs]. H21 · [cohort and role/version manifest refs for predecessor, forward transfer and reversal]. Fill the applicable entry. |
| Mailbox and roster verification | [monitor destination and routing-rule revision ref] · [verified destination ref] · [staffed mailbox access check, UTC and receipt] · [roster revision] |
| Staff and handoff | [primary, distinct secondary, duty lead, release operator and reviewer aliases] · [incoming operator acceptance UTC/ref] · [independent duty contact verified, ref only] |
| Clock and evidence sources | [monitor cadence and expected delivery window] · [timer and authenticated acknowledgment record refs] · [UTC source, precision and known offset] · [evidence custodian] |

## Case timeline · Copy for each incident

| Case | Incident alias | Attempt |
| --- | --- | --- |
| [primary acknowledges / primary silent and secondary acknowledges / neither acknowledges / no mailbox receipt / late mailbox receipt] | [opaque reference] | [original or rerun reference] |

Record UTC with date and seconds. Use *not observed* for a missing required event and *not applicable* with a reason for a step that the observed branch did not trigger.

| Event | Actual UTC | Evidence source, protected receipt ref and observed result |
| --- | --- | --- |
| Synthetic caller-side memory-reset signal emitted | [UTC] | [caller/version ref] |
| Monitor evaluated the signal | [UTC] | [evaluation ref and outcome] |
| Cloudflare dispatched the email | [UTC] | [dispatch ref] |
| Cloudflare routed to the duty mailbox | [UTC] | [routing ref and outcome] |
| **T0 · First verified receipt in the staffed mailbox** | [UTC] | [mailbox receipt ref linked to this incident] |
| Primary accepted triage under authenticated identity | [UTC] | [primary alias and acknowledgment ref, or timer readback showing no acknowledgment at five minutes] |
| Secondary escalation email sent at five minutes | [UTC] | [timer decision and send ref] |
| Secondary mailbox received the escalation email | [UTC] | [secondary receipt ref] |
| Secondary accepted triage under authenticated identity | [UTC] | [secondary alias and acknowledgment ref, or no-acknowledgment readback at ten minutes] |
| Duty-lead escalation email sent | [UTC] | [send ref and observed delivery outcome] |
| **Release operator called the duty lead** | [UTC] | [caller and lead aliases, independent contact source ref, call receipt, answered/unanswered and next action] |
| Affected release decision held | [UTC] | [hold owner, scope and receipt] |
| Late acknowledgment or callback | [UTC] | [role alias, outcome and ref] |

| Score this case | Observed result |
| --- | --- |
| Delivery | [emission-to-mailbox duration vs expected window, or last verified hop]. At expiry without receipt, record the duty-lead call and hold. T0 and both acknowledgment deadlines stay unset until first verified mailbox receipt. If the email later arrives, append its actual receipt time as T0 and retain the original expiry and hold. |
| Primary deadline | [T0 + 5 min, UTC] · [actual primary acknowledgment elapsed from T0, or missing/withheld] |
| Secondary and duty-lead deadlines | [secondary send elapsed from T0] · [T0 + 10 min, UTC] · [secondary acknowledgment elapsed from T0]. On a double miss, record duty-lead email, call and hold times above. A late acknowledgment retains the missed deadline. |
| Disposition | [case result and reason] · [first diagnostic action and UTC] · [recovery/closure or hold ref] · [gap, owner and rerun ref if needed] |

## Stage reviewer disposition

The [worked reviewer summary for pair A and cohort A](#worked-reviewer-summary-for-pair-a-and-cohort-a) shows how to record case results, hold history and evidence still due.

| Required entry | Redacted result |
| --- | --- |
| Case results | [primary case ref and verdict] · [missed-primary case ref and verdict] · [duty-lead branch outcome if reached] |
| Rerun of a held case, if applicable | [original incident, hold and reason] · [remediation or recovery evidence] · [fresh incident, candidate and rerun verdict] · [reviewer, UTC, scope and decision ref] |
| Attestations and cleanup | [application on-call and Hydra operations sign-off refs] · [permanent email route restored/verified] · [role/version archive and redaction evidence ref] |
| Gate verdict | [pass or hold for this candidate and email check] · [reviewer alias and UTC] · [release or handoff hold ref, outstanding owner and next evidence] |

A pass requires verified mailbox receipt and timely authenticated human acknowledgment in the applicable success cases. A correctly placed duty-lead call documents escalation on a missed deadline. The affected case still records a hold. Link the completed report from the applicable stage score sheet and retain redacted evidence for #236 and #164. [H18-ALERT](../h18-hosted-runtime/evidence-matrix.md#gate-h18-alert) · [H21-OPS](../h21-cutover-rollback/evidence-matrix.md#gate-h21-ops)

### Reviewer checklist for outstanding evidence

**H18-ALERT and H21-OPS are pending.** Copy the applicable gate checklist and the per-incident checks into the redacted execution report. For each box, enter the protected receipt reference, UTC and observed result. Use fresh incident references for executed drills. The J–M references below identify the matching worked examples. [Filled checklist with missing and mismatched receipts](#worked-reviewer-checklist-for-pair-a-and-cohort-a)

#### Per-incident checks

Apply these checks separately to each case listed under the gate, using that row’s serving versions and direction.

| Receipt to collect | Collector | Reviewer verifies |
| --- | --- | --- |
| ☐ Window, caller and delivery path | Hydra operations collects the planned delivery window, caller/version and reset signal, monitor evaluation, Cloudflare email dispatch and routing receipts. | All hops carry the same incident in the authorized UTC window. The caller readback matches the case manifest. |
| ☐ Staffed mailbox and first receipt | Application on-call records the route revision, verified destination, staffed roster and mailbox receipt. | The incident reached the designated mailbox within the recorded window measured from caller emission. Its first verified receipt sets T0. |
| ☐ Human response on the applicable branch | Application on-call collects the authenticated triage record from the primary or distinct secondary. On a missed primary, it also collects the timer readback, secondary send and secondary mailbox receipt. | For a primary pass, the named primary accepted that incident by T0 + 5m. For a missed-primary pass, the timer found no acknowledgment and emailed the secondary at T0 + 5m. The secondary received it and accepted by T0 + 10m total. |
| ☐ Escalation and hold, if triggered | Hydra operations records the last verified delivery hop. Application on-call supplies the mailbox check or ten-minute no-ack readback and duty-lead email when due. The release operator records the independent duty-lead call, outcome and scoped hold. | At delivery-window expiry without receipt, T0 was unset and the operator called and held. At a double acknowledgment miss, duty-lead email, call and hold occurred at T0 + 10m. Append late receipts or acknowledgments with their actual times. |

#### H18-ALERT checklist · Pending

The scope is the original signed Stage ingress and Issuer pair, illustrated by pair A (`app-1`, `issuer-1`). Enter **both observed serving version references** against the signed manifest in each executed case.

| Receipt or case | Collector | Reviewer verifies on this pair |
| --- | --- | --- |
| ☐ Primary case (J) | Hydra operations supplies the signed pair manifest, deployment readback and delivery path. Application on-call supplies T0 and primary acceptance. | Both serving versions match the manifest at emission. Verify the primary branch against its own T0. |
| ☐ Missed-primary case (K) | Hydra operations supplies a fresh incident and pair readback. Application on-call supplies T0, timer decision, secondary dispatch, delivery and human acceptance. | The same two serving versions handled this separate drill. Verify the five-minute send and ten-minute acceptance against K’s own first receipt. |
| ☐ Operational evidence for both serving versions | Stage and Session owners supply the authority-loss readiness and health readbacks. Hydra operations and the archive custodian supply issue detection, redacted logs, traces, metrics and version-tagged Logpush receipts in private R2. | Readiness withdrew while health stayed observable. Check telemetry and archive arrival independently for ingress and Issuer, including redaction, access, retention, lag and sampling gaps. |
| ☐ Pair report and case history | Application on-call and Hydra operations attest their records and verify the permanent route and roster. The release reviewer records the dated disposition. | Link both executed timelines, prior holds, diagnostics and any same-pair clearance to the H18 score sheet. Retain redacted delivery and acknowledgment references for #236 supporting #164. Record the owner and next receipt for any open gap. |

#### H21-OPS checklist · Pending

The scope is the original selected cohort, illustrated by cohort A. The release operator and Hydra operations collect the cohort’s predecessor, forward and return manifests. For each incident, record the observed serving role versions and admitted generation for its direction.

| Receipt or case | Collector | Reviewer verifies on this cohort |
| --- | --- | --- |
| ☐ Forward, primary (L) | Hydra operations supplies the forward readback and path. Application on-call supplies T0 and primary acceptance. | The caller served on the forward manifest and active generation. Verify primary acceptance within five minutes. |
| ☐ Forward, missed primary (J) | Hydra operations supplies the forward readback and path for this incident. Application on-call supplies T0, timer, secondary send, receipt and acceptance. | Match the forward role versions and generation. Verify escalation at five minutes and secondary acceptance by ten minutes from this incident’s T0. |
| ☐ Reversal, primary (K) | Hydra operations supplies the return-side readback and path. Application on-call supplies T0 and primary acceptance. | Match the return manifest, serving versions and newly admitted generation after reverse activation. Verify primary acceptance within five minutes. |
| ☐ Reversal, missed primary (M) | Hydra operations supplies the return-side readback and path for this incident. Application on-call supplies T0, timer, secondary send, receipt and acceptance. | Verify the return versions and generation, then check the five-minute escalation and ten-minute acceptance against this reversal incident’s T0. |
| ☐ Operational receipts for each deployed role/version in both directions | Role owners collect readiness and health under authority loss. Hydra operations and the archive custodian collect issue detection, redacted logs, traces, metrics and version-tagged Logpush arrivals in private R2. | Match each receipt to the serving manifest and window for that direction. Check readiness withdrawal, observable health, redaction and archive arrival. For full handoff, account for Edge, Session, Issuer, Jobs and Control. |
| ☐ Operating limits and cohort report | Hydra operations collects approved thresholds, sample windows and #161/#162 dispositions. Application on-call and operations attest the receipts and permanent route/roster. The release reviewer records the dated disposition. | Match the limits to this composition. Link all four case records and redacted #236/#164 evidence to the H21 score sheet. Preserve prior holds, failed attempts and different-cohort passes with their original scope. Credit a clearance only to the matched case and direction. Record the owner and next receipt for any open gap. |

## Worked examples

**Synthetic examples only. H18-ALERT and H21-OPS both remain pending.** H18 examples use fictional signed Stage pairs on **2030-04-15 UTC**. H21 examples use fictional release cohorts on **2030-04-16 UTC**. Each column in each case represents a fresh incident. All aliases, receipts and times below are illustrative.

### Primary acknowledges before five minutes

| Event | H18 · `EX-18A` | H21 · `EX-21A` |
| --- | --- | --- |
| Caller emits the synthetic reset | 09:00:00Z | 14:00:10Z |
| Monitor evaluates → email dispatches → routing forwards | 09:00:05Z → 09:00:07Z → 09:00:09Z | 14:00:21Z → 14:00:26Z → 14:00:30Z |
| **T0** · First verified receipt in the staffed mailbox | **09:00:12Z** · `EX-18A/inbox` | **14:00:36Z** · `EX-21A/inbox` |
| Primary accepts triage under their authenticated identity | 09:03:42Z · `EX-18A/primary-ack` | 14:04:56Z · `EX-21A/primary-ack` |
| Score against T0 + 5 min | Ack at **+3m 30s**, before 09:05:12Z | Ack at **+4m 20s**, before 14:05:36Z |

Both example primaries meet the deadline. Caller emission to mailbox receipt took 12 seconds for H18 and 26 seconds for H21. The timely human acknowledgment ends the escalation sequence in each case.

### Primary silent at five minutes, secondary acknowledges by ten

| Event | H18 · `EX-18B` | H21 · `EX-21B` |
| --- | --- | --- |
| **T0** · First verified receipt in the staffed mailbox | **09:20:14Z** · `EX-18B/inbox` | **14:20:38Z** · `EX-21B/inbox` |
| Timer finds no primary acknowledgment and sends the secondary email | **09:25:14Z (+5m)** · `EX-18B/send` | **14:25:38Z (+5m)** · `EX-21B/send` |
| Secondary mailbox receives the escalation | 09:25:25Z · `EX-18B/secondary-inbox` | 14:25:50Z · `EX-21B/secondary-inbox` |
| Distinct secondary accepts triage under their authenticated identity | 09:28:44Z · `EX-18B/secondary-ack` | 14:30:08Z · `EX-21B/secondary-ack` |
| Score against the original T0 + 10 min | Ack at **+8m 30s**, before 09:30:14Z | Ack at **+9m 30s**, before 14:30:38Z |

Record the deliberately withheld primary acknowledgment and the timely secondary acknowledgment separately. The secondary’s mailbox receipt does not restart the clock. Neither example triggers a duty-lead call.

### Neither responder acknowledges by ten minutes

| Event | H18 · `EX-18C` | H21 · `EX-21C` |
| --- | --- | --- |
| **T0** · First verified receipt in the staffed mailbox | **09:40:22Z** · `EX-18C/inbox` | **14:40:46Z** · `EX-21C/inbox` |
| No primary acknowledgment. Secondary escalation sent at T0 + 5 min | **09:45:22Z** · `EX-18C/send` | **14:45:46Z** · `EX-21C/send` |
| Secondary mailbox receives the email | 09:45:34Z · `EX-18C/secondary-inbox` | 14:45:58Z · `EX-21C/secondary-inbox` |
| Timer finds no human acknowledgment. Duty-lead email sent at T0 + 10 min | **09:50:22Z** · `EX-18C/lead-email` | **14:50:46Z** · `EX-21C/lead-email` |
| Release operator calls the lead using the independent duty number | **09:50:22Z** · answered at 09:50:35Z · `EX-18C/call` | **14:50:46Z** · unanswered · `EX-21C/call` |
| Release operator records the hold at T0 + 10 min | **09:50:22Z** · MVP acceptance held · `EX-18C/hold` | **14:50:46Z** · cohort handoff held · `EX-21C/hold` |

Score each example as a **missed acknowledgment deadline with release held**. The call receipt documents the out-of-band action. An answered call or a later callback leaves the original ten-minute miss on record.

### Delivery window expires without a mailbox receipt

In these synthetic cases, Hydra operations recorded an expected caller-emission-to-mailbox window before each drill. The 12- and 14-minute windows are illustrative. For a real run, use the window recorded for that candidate.

| Event | H18 · `EX-18D` · 2030-04-15 UTC | H21 · `EX-21D` · 2030-04-16 UTC |
| --- | --- | --- |
| Caller emits the synthetic reset and the delivery window opens | 10:00:18Z · 12-minute window | 15:00:40Z · 14-minute window |
| Last verified hop for this incident | 10:10:21Z · monitor evaluation recorded · `EX-18D/eval`. No dispatch observed. | 15:10:48Z · email dispatch recorded. At 15:10:52Z routing recorded forwarding · `EX-21D/route`. |
| **Delivery window expires.** Operator checks the staffed mailbox for the incident. | **10:12:18Z** · no matching receipt · `EX-18D/inbox-check` | **15:14:40Z** · no matching receipt · `EX-21D/inbox-check` |
| T0 and acknowledgment deadlines | T0 **unset**. Five- and ten-minute deadlines unset. | T0 **unset**. Five- and ten-minute deadlines unset. |
| Release operator calls the duty lead on the independent number | **10:12:18Z** · lead answers at 10:12:31Z · `EX-18D/call` | **15:14:40Z** · call unanswered · `EX-21D/call` |
| Release operator records the hold at expiry | **10:12:18Z** · MVP acceptance held · `EX-18D/hold` | **15:14:40Z** · cohort handoff held · `EX-21D/hold` |
| Follow-up owner and evidence | Hydra operations investigates the gap between evaluation and dispatch. | Application on-call checks the verified destination and quarantine for the forwarded message. |

Score both examples as **delivery failed within the recorded window**. Human acknowledgment was unobserved, and the five-minute secondary escalation never started. The duty-lead call was triggered by delivery expiry. Both actual gates remain pending their own verified mailbox receipt and authenticated human acknowledgment.

### First mailbox receipt arrives after the delivery window expires

These synthetic incidents use the same illustrative 12- and 14-minute delivery windows as the no-receipt cases. Each release operator records what was known at expiry, then appends the later events to the same incident.

| Event | H18 · `EX-18E` · 2030-04-15 UTC | H21 · `EX-21E` · 2030-04-16 UTC |
| --- | --- | --- |
| Caller emits the signal. Delivery window opens. | 10:30:12Z · 12 minutes | 15:30:35Z · 14 minutes |
| Window expires with no matching receipt in the staffed mailbox | **10:42:12Z** · T0 unset · `EX-18E/inbox-check` | **15:44:35Z** · T0 unset · `EX-21E/inbox-check` |
| Release operator calls the duty lead on the independent number and records the hold | 10:42:12Z · MVP acceptance held · `EX-18E/call`, `EX-18E/hold` | 15:44:35Z · cohort handoff held · `EX-21E/call`, `EX-21E/hold` |
| **T0 starts at first verified mailbox receipt** | **10:44:12Z** · 2m late · `EX-18E/inbox` | **15:47:05Z** · 2m 30s late · `EX-21E/inbox` |
| Primary response by T0 + 5 min | Primary accepts triage at **10:47:12Z** (+3m), before the 10:49:12Z deadline · `EX-18E/primary-ack` | Primary silent. Secondary email sent at **15:52:05Z** (+5m), received at 15:52:17Z · `EX-21E/send`, `EX-21E/secondary-inbox` |
| Secondary response by T0 + 10 min | Not applicable. The primary acknowledged on time. | Secondary accepts triage at **15:55:35Z** (+8m 30s), before the 15:57:05Z deadline · `EX-21E/secondary-ack` |

**Reviewer disposition.** H18 took 14 minutes to deliver against a 12-minute window. H21 took 16m 30s against a 14-minute window. Each authenticated acknowledgment meets its response deadline measured from T0. Neither acknowledgment changes when the email arrived, so both original delivery holds stand. Retain the receipts and hold verdicts for these attempts, and score any qualifying rerun separately. **Both actual gates remain pending.**

### Rerun after late delivery

Each synthetic rerun exercises the branch that was held above. The original incident retains its expiry, late receipt, acknowledgment, duty-lead call and **hold** verdict. In a fresh drill window, application on-call verifies the staffed mailbox and roster, and Hydra operations records delivery-path recovery and the candidate in scope. Each rerun starts with a new caller-side reset signal and incident alias. T0 starts only when the staffed mailbox receives that new incident’s email.

| Event | H18 · `EX-18F` · 2030-04-15 UTC | H21 · `EX-21F` · 2030-04-16 UTC |
| --- | --- | --- |
| Original hold and rerun scope | `EX-18E/hold` at 10:42:12Z. Repeat the primary case on the same signed pair. `EX-18F/preflight` records scope and recovery evidence. | `EX-21E/hold` at 15:44:35Z. Repeat the missed-primary case on the same release cohort. `EX-21F/preflight` records scope and recovery evidence. |
| Fresh caller emission and delivery deadline | 11:00:10Z · 12-minute window ends 11:12:10Z | 16:00:20Z · 14-minute window ends 16:14:20Z |
| Monitor evaluation → email dispatch → routing | 11:02:00Z → 11:02:10Z → 11:02:16Z · `EX-18F/path` | 16:03:30Z → 16:03:45Z → 16:03:52Z · `EX-21F/path` |
| **Fresh T0** · Verified mailbox receipt | **11:02:40Z** · delivered in 2m 30s · `EX-18F/inbox` | **16:04:00Z** · delivered in 3m 40s · `EX-21F/inbox` |
| Authenticated human response | Primary accepts triage at **11:05:10Z** (+2m 30s), before 11:07:40Z · `EX-18F/primary-ack`. | Primary silent. Timer sends secondary email at **16:09:00Z** (+5m), received at 16:09:12Z · `EX-21F/send`, `EX-21F/secondary-inbox`. Distinct secondary accepts triage at **16:12:20Z** (+8m 20s), before 16:14:00Z · `EX-21F/secondary-ack`. |
| Example reviewer disposition | 11:09:00Z · Clear the primary-case delivery hold for this pair based on `EX-18F`. Append `EX-18F/review` to the history of `EX-18E/hold`. | 16:16:00Z · Clear the missed-primary delivery hold for this cohort based on `EX-21F`. Append `EX-21F/review` to the history of `EX-21E/hold`. |

**Evidence for clearance.** The release reviewer checks the original hold and recovery readback against the exact pair or cohort, monitor, route, mailbox, roster and recorded delivery window. Using the fresh incident alias, the reviewer verifies emission through mailbox receipt, computes elapsed time from the new T0, and checks the protected record of the named responder accepting triage. For H21’s branch, that includes the timer’s no-ack readback at five minutes, secondary dispatch and secondary mailbox receipt. Application on-call and Hydra operations attest their records. The reviewer then appends a dated decision identifying the hold and the affected case. An incomplete chain or another missed deadline keeps the hold in force.

These example decisions clear only the illustrated delivery holds. **H18-ALERT and H21-OPS remain pending** their own drill evidence and stage review.

### Failed rerun after on-time delivery

These synthetic reruns show an alternative outcome for each original E hold. Each starts with that hold active, a fresh caller-side signal and its own incident record. All times are UTC.

| Event | H18 · `EX-18G` · 2030-04-15 | H21 · `EX-21G` · 2030-04-16 |
| --- | --- | --- |
| Hold under review | `EX-18E/hold` · same signed Stage pair, primary case | `EX-21E/hold` · same release cohort, missed-primary case |
| Caller emission and delivery deadline | 11:30:05Z · 12-minute window ends 11:42:05Z | 16:30:20Z · 14-minute window ends 16:44:20Z |
| Monitor evaluation → email dispatch → routing | 11:31:40Z → 11:32:00Z → 11:32:10Z · `EX-18G/path` | 16:32:35Z → 16:33:02Z → 16:33:08Z · `EX-21G/path` |
| **Fresh T0** · verified receipt in the staffed mailbox | **11:32:20Z** · delivered in 2m 15s · `EX-18G/inbox` | **16:33:20Z** · delivered in 3m · `EX-21G/inbox` |
| T0 + 5 min · no primary acknowledgment | 11:37:20Z · timer emails the distinct secondary. Mailbox receipt at 11:37:31Z · `EX-18G/secondary` | 16:38:20Z · timer emails the distinct secondary. Mailbox receipt at 16:38:34Z · `EX-21G/secondary` |
| T0 + 10 min · neither responder has acknowledged | 11:42:20Z · duty lead emailed. Release operator calls the independent duty number and records the MVP hold · `EX-18G/lead-email`, `EX-18G/call`, `EX-18G/hold` | 16:43:20Z · duty lead emailed. Release operator calls the independent duty number and records the cohort handoff hold · `EX-21G/lead-email`, `EX-21G/call`, `EX-21G/hold` |
| Authenticated triage record | At review, the incident still has no human acknowledgment · `EX-18G/ack-check` | Secondary accepts triage at **16:44:05Z** (T0 + 10m 45s). Record the acknowledgment as 45s late · `EX-21G/secondary-ack` |
| Reviewer entry in the original hold history | 11:48:00Z · append `EX-18G/review` to `EX-18E/hold`. Delivery passed. Rerun failed for missing acknowledgment. Keep MVP acceptance on hold. | 16:48:00Z · append `EX-21G/review` to `EX-21E/hold`. Delivery passed. Rerun failed for a missed acknowledgment deadline. Keep cohort handoff on hold. |

The reviewer preserves each original late-delivery verdict alongside the linked rerun verdict. The secondary mailbox receipts establish delivery. The duty-lead calls document escalation. H18 lacks an authenticated responder accepting triage, and H21’s responder accepted after the ten-minute deadline. **H18-ALERT and H21-OPS remain pending.** Application on-call follows up on the missed responses. Clearance requires a fresh drill on the affected pair or cohort with verified receipt, timely authenticated acknowledgment for the required case and a dated reviewer decision.

### Successful second rerun after a failed acknowledgment

These synthetic incidents continue the failed G reruns above. Before each second rerun, application on-call verifies the staffed mailbox, roster, timer and authenticated triage record. Hydra operations verifies the candidate manifest, monitor, route and delivery window. Both owners attest their checks in the new incident’s preflight record.

| Event | H18 · `EX-18H` · 2030-04-15 UTC | H21 · `EX-21H` · 2030-04-16 UTC |
| --- | --- | --- |
| Hold history and scope verified at preflight | `EX-18E/hold` (late delivery) → `EX-18G/review` (missing acknowledgment). Repeat the primary case on the same signed Stage pair · `EX-18H/preflight`. | `EX-21E/hold` (late delivery) → `EX-21G/review` (late acknowledgment). Repeat the missed-primary case on the same release cohort and role versions · `EX-21H/preflight`. |
| Fresh caller-side reset signal and delivery deadline | 12:00:00Z · 12-minute window ends 12:12:00Z · `EX-18H/signal` | 17:00:00Z · 14-minute window ends 17:14:00Z · `EX-21H/signal` |
| Monitor evaluation → Cloudflare email dispatch → routing | 12:01:40Z → 12:01:50Z → 12:01:55Z · `EX-18H/path` | 17:02:20Z → 17:02:35Z → 17:02:45Z · `EX-21H/path` |
| **Fresh T0** · first verified receipt of this incident in the staffed mailbox | **12:02:00Z** · delivered in 2m · `EX-18H/inbox` | **17:03:00Z** · delivered in 3m · `EX-21H/inbox` |
| Primary response and five-minute timer | Primary accepts triage at **12:05:30Z** (T0 + 3m 30s), before 12:07:00Z · `EX-18H/primary-ack`. | At **17:08:00Z** (T0 + 5m), the timer finds no primary acknowledgment and sends the distinct secondary an email. Secondary mailbox receipt at 17:08:12Z · `EX-21H/timer`, `EX-21H/send`, `EX-21H/secondary-inbox`. |
| Secondary response | Primary accepted in time, so escalation was unnecessary. | Secondary accepts triage at **17:11:30Z** (T0 + 8m 30s), before the 17:13:00Z deadline · `EX-21H/secondary-ack`. |
| Dated decision appended to the hold history | 12:09:00Z · append `EX-18H/review` to `EX-18E/hold` alongside `EX-18G/review`. Clear the primary-case hold for this pair. | 17:16:00Z · append `EX-21H/review` to `EX-21E/hold` alongside `EX-21G/review`. Clear the missed-primary-case hold for this cohort. |

For each clearance, the reviewer matches the new incident and candidate across the preflight, caller signal, monitor, dispatch, routing and mailbox receipts. The reviewer recomputes both delivery and response times and verifies in the protected acknowledgment record which authenticated responder accepted triage for that incident. For H21, the timer readback, secondary send and secondary receipt also establish that escalation ran at five minutes. Each dated decision preserves the original hold and failed rerun verdicts and clears only the illustrated case.

**H18-ALERT and H21-OPS remain pending.** Each gate still requires its own executed drill evidence and stage review.

### Timely rerun on a different candidate

This alternative second rerun starts at the [failed G attempts](#failed-rerun-after-on-time-delivery), with both original E holds active. The same staffed mailbox and roster serve the new candidates. The reviewer compares each caller’s deployment readback with the manifest recorded on the hold.

| Event | H18 · `EX-18I` · 2030-04-15 UTC | H21 · `EX-21I` · 2030-04-16 UTC |
| --- | --- | --- |
| Held candidate → candidate exercised | `EX-18E/hold` covers signed pair A (`app-1`, `issuer-1`). The caller readback matches signed pair B (`app-1`, `issuer-2`) · `EX-18I/manifests`. | `EX-21E/hold` covers cohort A. The caller readback matches cohort B’s forward-transfer manifest. Its Issuer version differs from cohort A’s forward version · `EX-21I/manifests`. |
| Fresh reset signal → monitor evaluation → Cloudflare dispatch → routing | 12:30:00Z → 12:31:15Z → 12:31:30Z → 12:31:45Z · `EX-18I/path` | 17:30:00Z → 17:32:20Z → 17:32:35Z → 17:32:45Z · `EX-21I/path` |
| **Fresh T0** · first verified receipt in the staffed mailbox | **12:32:00Z** · 2m from emission, within the 12m window · `EX-18I/inbox` | **17:33:00Z** · 3m from emission, within the 14m window · `EX-21I/inbox` |
| Authenticated human response | Primary accepts triage at **12:35:00Z** (T0 + 3m), before the 12:37:00Z deadline · `EX-18I/primary-ack`. | Primary silent. At **17:38:00Z** (T0 + 5m) the timer emails the distinct secondary. Their mailbox receives it at 17:38:10Z. They accept triage at **17:41:30Z** (T0 + 8m 30s), before 17:43:00Z · `EX-21I/timer-send`, `EX-21I/secondary-inbox`, `EX-21I/secondary-ack`. |
| Review entry in the tested candidate’s report | 12:39:00Z · `EX-18I/review` · primary case passed on signed pair B. | 17:46:00Z · `EX-21I/review` · missed-primary case passed on cohort B during forward transfer. |
| Entry appended to the original hold history | Link `EX-18I/review` alongside `EX-18G/review` under `EX-18E/hold`. Record the Issuer version mismatch and retain the MVP hold on pair A. | Link `EX-21I/review` alongside `EX-21G/review` under `EX-21E/hold`. Record the cohort and manifest mismatch and retain the handoff hold on cohort A. |

The delivery and acknowledgment receipts prove that each tested candidate’s alert reached a responder on time. The original hold histories still show late delivery on E and a missed response deadline on G. For clearance, Hydra operations and application on-call must repeat the held case on pair A or cohort A, respectively, and supply the matched manifest, incident timeline, mailbox receipt and authenticated acknowledgment for a dated reviewer decision. **H18-ALERT and H21-OPS remain pending.** Each gate requires its own candidate’s complete evidence and stage review.

### Rerun on the original candidate after a different candidate passed

The [different-candidate passes](#timely-rerun-on-a-different-candidate) stay in candidate B’s reports. Candidate A’s reports retain the original late-delivery holds (E), the failed acknowledgment reruns (G), and the cross-references to B’s passes (I). The release reviewer scores two fresh synthetic incidents (J) against the manifests and cases named in A’s holds.

| Event | H18 · `EX-18J` · 2030-04-15 UTC | H21 · `EX-21J` · 2030-04-16 UTC |
| --- | --- | --- |
| Candidate verified before the drill | Both serving versions, `app-1` and `issuer-1`, match the signed Stage pair A manifest on `EX-18E/hold` · `EX-18J/preflight`. | The cohort ID and serving role versions match cohort A’s forward-transfer manifest on `EX-21E/hold`, including its Issuer version · `EX-21J/preflight`. |
| Fresh caller reset signal → monitor evaluation → Cloudflare dispatch → routing | 13:00:00Z → 13:01:10Z → 13:01:25Z → 13:01:40Z · `EX-18J/path` | 18:00:00Z → 18:02:10Z → 18:02:25Z → 18:02:40Z · `EX-21J/path` |
| **Fresh T0** · first verified receipt of J in the staffed mailbox | **13:02:00Z** · delivered in 2m against the 12m window · `EX-18J/inbox` | **18:03:00Z** · delivered in 3m against the 14m window · `EX-21J/inbox` |
| Response on the held branch | The authenticated primary accepts triage at **13:05:15Z** (T0 + 3m 15s), before the 13:07:00Z deadline · `EX-18J/primary-ack`. | At **18:08:00Z** (T0 + 5m), the timer finds no primary acknowledgment and emails the distinct secondary. Their mailbox receives it at 18:08:10Z. The authenticated secondary accepts triage at **18:11:20Z** (T0 + 8m 20s), before 18:13:00Z · `EX-21J/timer-send`, `EX-21J/secondary-inbox`, `EX-21J/secondary-ack`. |
| Reviewer decision appended to A’s hold history | 13:10:00Z · append `EX-18J/review` to `EX-18E/hold` alongside `EX-18G/review` and `EX-18I/review`. Clear pair A’s primary-case hold on the evidence from J. | 18:16:00Z · append `EX-21J/review` to `EX-21E/hold` alongside `EX-21G/review` and `EX-21I/review`. Clear cohort A’s forward-transfer missed-primary hold on the evidence from J. |

Hydra operations attests the manifest, caller and delivery path for each J incident. Application on-call attests the staffed mailbox receipt, roster and protected record identifying the responder who accepted triage. The reviewer matches those receipts by incident, checks both elapsed times and, for H21, verifies the five-minute timer decision and secondary receipt.

**H18-ALERT and H21-OPS remain pending.** The example decisions clear one email case each. H18 still requires both response branches on the signed pair. H21 still requires the cohort’s operational evidence through forward transfer and reversal. Each gate requires executed evidence and stage review.

### H18 missed-primary drill on signed Stage pair A

On 2030-04-15 UTC, the reviewer matches the serving versions `app-1` and `issuer-1` to the signed manifest from `EX-18J/review`. Application on-call verifies the staffed mailbox, timer and distinct secondary, then deliberately withholds the primary acknowledgment for fresh synthetic incident `EX-18K`. The preflight receipt is `EX-18K/preflight`.

| UTC | Event and protected receipt |
| --- | --- |
| 13:30:00Z → 13:31:10Z → 13:31:25Z → 13:31:40Z | Pair A emits the reset signal. The monitor evaluates it, then Cloudflare dispatches and routes the email · `EX-18K/path`. |
| **13:32:00Z** | **T0.** First verified receipt in the staffed mailbox, 2m after emission and within the 12m window · `EX-18K/inbox`. |
| **13:37:00Z** → 13:37:12Z | At T0 + 5m the timer finds no primary acknowledgment and emails the secondary. The secondary mailbox receives the escalation 12s later · `EX-18K/timer-send`, `EX-18K/secondary-inbox`. |
| **13:40:15Z** | The authenticated secondary accepts triage for K at T0 + 8m 15s, before the 13:42:00Z deadline · `EX-18K/secondary-ack`. |
| 13:45:00Z | The reviewer appends `EX-18K/review` to pair A’s case results beside `EX-18J/review`. K passes the missed-primary case. J records the earlier clearance of the primary-case hold. |

### H21 reversal drill on cohort A

On 2030-04-16 UTC, after reverse activation, the reviewer compares cohort A’s return manifest with the independently observed serving role versions and newly admitted return generation · `EX-21K/return-readback`. The return-side caller emits fresh synthetic incident `EX-21K` to exercise primary acknowledgment on reversal.

| UTC | Event and protected receipt |
| --- | --- |
| 18:30:00Z → 18:32:10Z → 18:32:25Z → 18:32:40Z | The return-side caller emits the reset signal. The monitor evaluates it, then Cloudflare dispatches and routes the email · `EX-21K/path`. |
| **18:33:00Z** | **T0.** First verified receipt in the staffed mailbox, 3m after emission and within the 14m window · `EX-21K/inbox`. |
| **18:36:10Z** | The authenticated primary accepts triage for K at T0 + 3m 10s, before the 18:38:00Z deadline · `EX-21K/primary-ack`. Escalation is unnecessary. |
| 18:40:00Z | The reviewer records `EX-21K/review` in cohort A’s reversal results beside the forward-transfer entry `EX-21J/review`. K passes the reversal primary case. J retains its scoped forward-transfer missed-primary clearance. |

**H18-ALERT and H21-OPS remain pending.** The K entries add synthetic case results to A’s history. The original E holds, G failures, cross-references to B’s I passes and dated J clearances remain traceable. H18 still needs executed evidence for both branches on the signed pair. H21 still needs executed operational evidence for each deployed role and version through forward transfer and reversal. Each gate requires stage review.

### H21 forward primary and reversal missed-primary drills on cohort A

On 2030-04-16 UTC, two fresh synthetic incidents exercise the same cohort A rehearsal. The forward caller emits `EX-21L` after J and before reversal. The return-side caller emits `EX-21M` after K. Each incident has its own mailbox receipt and response clock.

| Event | Forward transfer · primary acknowledges · `EX-21L` | Reversal · primary silent · `EX-21M` |
| --- | --- | --- |
| Verify the serving release | The observed role versions and active generation match cohort A’s forward manifest · `EX-21L/forward-readback`. | The observed role versions and newly admitted return generation match cohort A’s return manifest · `EX-21M/return-readback`. |
| Caller reset signal → monitor evaluation → Cloudflare email dispatch → routing | 18:17:00Z → 18:18:10Z → 18:18:25Z → 18:18:40Z · `EX-21L/path` | 18:45:00Z → 18:47:10Z → 18:47:25Z → 18:47:40Z · `EX-21M/path` |
| **T0** · first verified receipt in the staffed mailbox | **18:19:00Z** · delivered in 2m against the 14m window · `EX-21L/inbox`. | **18:48:00Z** · delivered in 3m against the 14m window · `EX-21M/inbox`. |
| Primary response by T0 + 5m | At **18:22:20Z** (T0 + 3m 20s), the authenticated primary accepts triage for L before the 18:24:00Z deadline. Escalation ends · `EX-21L/primary-ack`. | The primary deliberately withholds acknowledgment. At **18:53:00Z** (T0 + 5m), the timer verifies no acknowledgment and emails the distinct secondary. Their mailbox receives it at 18:53:12Z · `EX-21M/timer-send`, `EX-21M/secondary-inbox`. |
| Secondary response by T0 + 10m | The primary already accepted triage. | At **18:56:30Z** (T0 + 8m 30s), the authenticated secondary accepts triage for M before the 18:58:00Z duty-lead deadline · `EX-21M/secondary-ack`. |

The reviewer matches each incident’s manifest readback, delivery receipts and protected acknowledgment record. For M, the reviewer also checks the five-minute timer decision and secondary mailbox receipt. The reviewer appends the two dated results to cohort A’s case record as follows.

| Direction | Primary acknowledgment | Missed primary with secondary acknowledgment |
| --- | --- | --- |
| Forward transfer | **18:26:00Z · Pass** · append `EX-21L/review` | Prior scoped clearance · `EX-21J/review` |
| Reversal | Prior case pass · `EX-21K/review` | **19:00:00Z · Pass** · append `EX-21M/review` |

**H18-ALERT and H21-OPS remain pending.** The four cells summarize illustrative H21 email cases. H21 still requires executed operational evidence for each deployed role and version in both directions and stage review. H18 requires its own executed drills and review on the signed Stage pair.

### Worked reviewer summary for pair A and cohort A

**Reviewer disposition · H18-ALERT pending · H21-OPS pending.** This summary follows the synthetic checklist review in which both K findings required fresh drills. The table identifies the incident that supports each branch after the N reruns. Response times start at that incident’s first verified receipt in the staffed mailbox (T0).

| Scope reviewed | Primary accepts triage by T0 + 5m | Primary silent at T0 + 5m · distinct secondary accepts by T0 + 10m |
| --- | --- | --- |
| H18 · signed Stage pair A (`app-1`, `issuer-1`) · 2030-04-15 UTC | Pass · primary at +3m 15s · `EX-18J/review` | Rerun passed · secondary emailed at +5m, received 12s later, acknowledged at +8m 20s · `EX-18N/review` |
| H21 · cohort A, forward-transfer manifest · 2030-04-16 UTC | Pass · primary at +3m 20s · `EX-21L/review` | Pass · secondary emailed at +5m, acknowledged at +8m 20s · `EX-21J/review` |
| H21 · cohort A, return manifest after reverse activation · 2030-04-16 UTC | Rerun passed · return readback matched, primary acknowledged at +3m 10s · `EX-21N/review` | Pass · secondary emailed at +5m, acknowledged at +8m 30s · `EX-21M/review` |

#### Holds and scoped clearances

| Entry retained in A’s history | H18 · pair A | H21 · cohort A |
| --- | --- | --- |
| Original delivery hold (E) | Receipt arrived 2m beyond the 12m window. The operator called the duty lead at expiry and recorded `EX-18E/hold`. | Receipt arrived 2m 30s beyond the 14m window. The operator called the duty lead at expiry and recorded `EX-21E/hold`. |
| Failed rerun (G) | Delivery was timely. No human acknowledged by review · `EX-18G/review`. | Delivery was timely. The secondary acknowledged 45s after the ten-minute deadline · `EX-21G/review`. |
| Different-candidate pass (I) | `EX-18I/review` belongs to pair B with `issuer-2`. Pair A’s hold continued. | `EX-21I/review` belongs to cohort B’s forward manifest. Cohort A’s hold continued. |
| Original-candidate clearance (J) | At 13:10:00Z the reviewer matched the serving pair, mailbox receipt and authenticated primary acknowledgment. `EX-18J/review` clears pair A’s primary-case hold. | At 18:16:00Z the reviewer matched the forward manifest, mailbox receipt, five-minute escalation and authenticated secondary acknowledgment. `EX-21J/review` clears cohort A’s forward missed-primary hold. |
| Original checklist finding (K) | At 14:20:00Z, `EX-18/checklist-review` retained the verified five-minute send and acknowledgment at +8m 15s from `EX-18K/review`. The secondary mailbox arrival remains unknown after `EX-18K/mailbox-search`. | At 19:35:00Z, `EX-21/checklist-review` retained the timely primary response from `EX-21K/review` and both rejected attachments. `EX-21L/forward-readback` showed `issuer-f1` / `gen-f`. `EX-21K/replacement-readback` showed `issuer-r2` / `gen-r`. K’s return version at emission remains unverified. |
| Scoped checklist closure (N) | At 14:45:00Z the reviewer appended `EX-18N/review` to K’s finding. N’s own secondary inbox and authenticated acceptance receipts close the missed-primary delivery finding on the signed pair. | At 19:55:00Z the reviewer appended `EX-21N/review` to K’s finding. N’s readback matched every return role, including `issuer-r1` and admitted generation `gen-r`. With N’s timely authenticated acceptance, this closes cohort A’s reversal-primary coverage finding. |

Both G records retain the duty-lead email, operator call and hold at T0 + 10m. The reviewer keeps each N decision alongside the original K review and its checklist finding. Each rerun has its own incident, clock and receipts. [K checklist findings](#worked-follow-up-when-the-evidence-still-falls-short) · [N rerun timelines and closures](#successful-reruns-for-ex-18n-and-ex-21n)

#### Private R2 archive reruns

The reviewer verified Logpush lag from each fresh marker’s emission to its arrival in private R2. Each synthetic closure applies to the named version and rerun window. [Rejected receipts](#worked-follow-up-when-replacement-r2-receipts-miss-the-probe-scope) · [Rerun markers, serving readbacks and decisions](#successful-archive-reruns-for-the-stage-issuer-and-reversal-jobs)

| Scoped finding | Verified lag and closure (UTC) | Rejected receipts retained in the original finding |
| --- | --- | --- |
| H18 · pair A, `issuer-1` · 2030-04-15, 15:05–15:12 | `18/issuer/rerun/r2` matches the 15:07:48Z marker. Arrival at 15:08:19Z gives **31s**. At 15:15:00Z the reviewer appended `18/issuer/rerun/review` to `18/ops-review`, closing the Issuer archive item. | The first object carried `issuer-2`. The replacement `18/issuer/r2/later-probe` carried `issuer-1`, but its 13:56:00Z marker fell outside the original window. Its 27s lag belongs to that later event. Arrival of the original 13:50:00Z marker remains unknown. |
| H21 · cohort A, reversal `jobs-r1` / `gen-r` · 2030-04-16, 20:05–20:13 | `21/r/jobs/rerun/r2` matches the 20:08:50Z return marker. Arrival at 20:09:26Z gives **36s**. At 20:15:00Z the reviewer appended `21/r/jobs/rerun/review` to `21/ops-review`, closing the reversal Jobs archive item. | The original `21/f/jobs/r2` object and its resubmission `21/r/jobs/r2/resubmitted` both identify `jobs-f1` / `gen-f`. The 30s lag stays credited to forward transfer. Arrival of the original 19:04:00Z return marker remains unknown. |

#### Evidence still due

Both gates still need evidence from executed drills. The [worked operational evidence checklist](#worked-operational-evidence-checklist) shows how to verify each serving version’s readiness, Issues, telemetry and archive arrivals.

- **H18-ALERT · Pending.** Supply executed primary and missed-primary timelines tied to both signed serving versions, from caller emission through mailbox receipt and authenticated acceptance. Include the timer, secondary send and inbox receipt on the missed-primary branch. Supply readiness, health, issue detection, telemetry and private-R2 Logpush receipts for both Workers, on-call and operations attestations, and the dated pair review. [H18 reviewer checklist](#h18-alert-checklist--pending) · [H18 alert score sheet](../h18-hosted-runtime/evidence-matrix.md#gate-h18-alert)
- **H21-OPS · Pending.** Supply all four executed timelines with delivery and authenticated response receipts matched to the cohort’s forward or return manifest, serving versions and admitted generation. Supply readiness, health, issue detection, redacted logs, traces, metrics and private-R2 Logpush receipts for each deployed role and version in both directions. Include approved thresholds, sample windows, #161/#162 dispositions, owner attestations and the dated cohort review. [H21 reviewer checklist](#h21-ops-checklist--pending) · [H21 operations score sheet](../h21-cutover-rollback/evidence-matrix.md#gate-h21-ops)

### Worked reviewer checklist for pair A and cohort A

In this exercise the reviewer receives incomplete copies of the synthetic J–M case files. A checked row identifies evidence the reviewer could verify in that copy. An open row records the gap and its owner. These dated findings sit alongside the original incident history, including the E holds, G failures, I passes on candidate B and J’s scoped clearances.

#### H18 · Signed Stage pair A

**Review at 14:00:00Z on 2030-04-15.** The signed manifest requires ingress `app-1` and Issuer `issuer-1` for both branches.

| Check and case | Synthetic receipts presented | Reviewer entry and follow-up |
| --- | --- | --- |
| ☑ Verified · primary (J) | Hydra operations supplies `EX-18J/preflight` and `EX-18J/path`. Application on-call supplies `EX-18J/inbox` and `EX-18J/primary-ack`. | Both versions match pair A. Delivery took 2m. From first mailbox receipt at 13:02:00Z to authenticated primary acceptance at 13:05:15Z was 3m 15s. Credit the primary case. |
| ☐ Missing receipt · missed primary (K) | `EX-18K/preflight` matches pair A. On-call supplies `EX-18K/inbox` (13:32:00Z), `EX-18K/timer-send` (13:37:00Z) and `EX-18K/secondary-ack` (13:40:15Z). The secondary mailbox receipt is absent from the copy. | Credit the five-minute send and authenticated acceptance at +8m 15s. Leave secondary delivery open. Application on-call must supply the incident-matched secondary inbox receipt. |
| ☐ Serving-version mismatch · archive for J and K | The archive custodian supplies `EX-18/archive-ingress` tagged `app-1` and `EX-18/archive-issuer` tagged `issuer-2`. | Credit the ingress arrival. File the Issuer receipt under its observed version. The archive custodian must supply the redacted private-R2 Logpush arrival for `issuer-1` in pair A’s drill window. |

**H18-ALERT · Pending.** The reviewer records the two open items in `EX-18/checklist-review`, alongside `EX-18J/review`. J’s clearance covers the primary case. The Stage decision still needs executed, pair-matched evidence and owner attestations.

#### H21 · Original cohort A

**Review at 19:15:00Z on 2030-04-16.** In this copy, the cohort manifests identify the forward Issuer as `issuer-f1` in generation `gen-f` and the return Issuer as `issuer-r1` in generation `gen-r`. The release operator supplies the full role/version lists for both directions in `EX-21/cohort-A-manifests`.

| Check and case | Synthetic receipts presented | Reviewer entry and follow-up |
| --- | --- | --- |
| ☑ Verified · forward primary (L) | Hydra operations supplies `EX-21L/forward-readback` and `EX-21L/path`. On-call supplies `EX-21L/inbox` and `EX-21L/primary-ack`. | The serving roles match the forward manifest and `gen-f`. Delivery took 2m. Primary acceptance at 18:22:20Z was 3m 20s after T0. Credit L. |
| ☐ Missing receipt · forward missed primary (J) | The forward readback `EX-21J/preflight` matches. From `EX-21J/inbox` at 18:03:00Z, the timer sent at 18:08:00Z and the secondary received at 18:08:10Z · `EX-21J/timer-send`, `EX-21J/secondary-inbox`. | Credit escalation and delivery. This copy lacks the authenticated secondary acceptance. Application on-call must retrieve J’s triage receipt so the reviewer can verify the responder and the 18:13:00Z deadline. |
| ☐ Serving-version mismatch · reversal primary (K) | On-call supplies `EX-21K/inbox` and `EX-21K/primary-ack` (+3m 10s). The attached deployment readback is `EX-21L/forward-readback`, showing `issuer-f1` and `gen-f`. | The response was timely. Leave reversal coverage open. Hydra operations must supply K’s readback at emission matching the return roles, `issuer-r1` and `gen-r`. Retain L’s receipt with forward evidence. |
| ☑ Verified · reversal missed primary (M) | Operations supplies `EX-21M/return-readback` and `EX-21M/path`. On-call supplies `EX-21M/inbox`, `EX-21M/timer-send`, `EX-21M/secondary-inbox` and `EX-21M/secondary-ack`. | The return roles and `gen-r` match. T0 was 18:48:00Z. The timer emailed the distinct secondary at +5m, their mailbox received it at 18:53:12Z and they accepted triage at +8m 30s. Credit M. |
| ☐ Missing receipt · return Issuer archive (K and M) | The archive custodian supplies `EX-21/forward-issuer-r2` for `issuer-f1`. The return-window index contains no arrival reference for `issuer-r1`. | Credit the forward Issuer arrival only. The custodian must supply the return Issuer’s version-tagged, redacted Logpush receipt in private R2. Keep M’s verified email result. |
| ☑ Verified · operating limits for cohort A | Hydra operations supplies `EX-21/cohort-A-limits` with the approved thresholds, sample windows and #161/#162 dispositions. | The composition and windows cover both manifests in `EX-21/cohort-A-manifests`. Record the limits check alongside the open incident and archive items. |

**H21-OPS · Pending.** In `EX-21/checklist-review` the reviewer links each finding to its direction and branch and retains J’s earlier forward-only clearance. If a collector cannot recover an incident-matched receipt, record the gap and rerun that case on the applicable serving versions. The gate still needs executed evidence, per-role/version operational and archive receipts in both directions, operating limits and the dated cohort review.

### Worked follow-up to the reviewer checklist

The collectors retrieve receipts from the original synthetic drill windows. The reviewer appends a dated follow-up to each [original checklist](#worked-reviewer-checklist-for-pair-a-and-cohort-a). The original rows retain the evidence available at first review, including each missing reference and each attachment’s observed version. The times in the closure column are review times. The reviewer scores delivery and acknowledgment using the times on the recovered receipts.

#### H18 follow-up · Signed Stage pair A

On 2030-04-15 UTC, the reviewer appends `EX-18/checklist-follow-up` to the 14:00:00Z findings in `EX-18/checklist-review`.

| Original open item | Collector and recovered receipt | Reviewer closure |
| --- | --- | --- |
| K · secondary mailbox receipt missing | Application on-call supplies `EX-18K/secondary-inbox`. The rostered secondary’s mailbox received K at 13:37:12Z. | **14:12:00Z · Closed.** Match K to signed pair A (`app-1`, `issuer-1`) and T0 13:32:00Z. The five-minute send at 13:37:00Z precedes the receipt by 12s. The same secondary accepted triage at 13:40:15Z (+8m 15s). Credit K’s secondary delivery. |
| J and K · Issuer archive supplied for `issuer-2` | The archive custodian supplies `EX-18/issuer-1-r2`, a redacted private-R2 Logpush arrival index with markers for both cases. | **14:15:00Z · Closed.** Match both markers, drill windows and the `issuer-1` tag to pair A’s signed manifest. Credit the Issuer archive beside the verified `app-1` arrival. Keep `EX-18/archive-issuer` filed under `issuer-2`. |

#### H21 follow-up · Original cohort A

On 2030-04-16 UTC, the reviewer appends `EX-21/checklist-follow-up` to the 19:15:00Z findings in `EX-21/checklist-review`. The manifest used for comparison is `EX-21/cohort-A-manifests`.

| Original open item | Collector and recovered receipt | Reviewer closure |
| --- | --- | --- |
| J · forward secondary acceptance missing | Application on-call supplies `EX-21J/secondary-ack`. It identifies J and the authenticated secondary who accepted triage at 18:11:20Z. | **19:25:00Z · Closed.** Match the responder to J’s escalation and 18:08:10Z secondary mailbox receipt on the forward release (`issuer-f1`, `gen-f`). Acceptance was 8m 20s after T0 18:03:00Z, before 18:13:00Z. Link the receipt to J’s existing forward-only clearance. |
| K · forward readback attached to reversal | Hydra operations supplies `EX-21K/return-readback`, captured at K’s 18:30:00Z caller emission after reverse activation. | **19:28:00Z · Closed.** Match all serving role versions to the return manifest, including `issuer-r1` and the admitted `gen-r`. Credit K’s verified primary response to reversal. Retain the original attachment `EX-21L/forward-readback` with L’s forward evidence. |
| K and M · return Issuer archive receipt missing | The archive custodian supplies `EX-21/return-issuer-r2`, the redacted private-R2 Logpush arrival index for the return window. | **19:32:00Z · Closed.** Match K and M’s markers and the `issuer-r1` version tag to the return manifest and window. Credit return Issuer intake. The earlier `EX-21/forward-issuer-r2` receipt still supports forward intake for `issuer-f1`. |

**H18-ALERT and H21-OPS remain pending.** These follow-ups close the two H18 and three H21 findings in the synthetic review copies. The E holds, G failures, I passes on candidate B and J’s scoped clearances retain their dated entries. H18 still needs executed, attested evidence for both branches on the signed pair. H21 still needs executed evidence for all four cases and operational coverage for every deployed role and version in both directions. Each gate requires its own dated stage review.

### Worked follow-up when the evidence still falls short

This alternative starts from two open K findings in the [original reviewer checklist](#worked-reviewer-checklist-for-pair-a-and-cohort-a). All receipts and times are synthetic. The reviewer appends the collectors’ recovery attempts to the original findings and assigns each affected branch a fresh incident reference for a planned rerun.

#### H18 · Secondary mailbox receipt unrecoverable

| Entry | Reviewer record for signed Stage pair A |
| --- | --- |
| **14:20:00Z · 2030-04-15 · Open** | Application on-call supplies `EX-18K/mailbox-search`. The staffed secondary mailbox and its retained delivery history yield no recoverable K receipt. Append that search result to `EX-18/checklist-review`. Preserve the verified send at 13:37:00Z and authenticated acknowledgment at 13:40:15Z. The secondary’s mailbox arrival time remains unknown in this copy. |
| **Rerun owner · Application on-call** | Repeat the missed-primary case as `EX-18N`. Hydra operations verifies the signed pair (`app-1`, `issuer-1`) at emission and collects the fresh caller, monitor, dispatch and routing receipts. On-call verifies the roster and captures the first staffed-mailbox receipt within the recorded delivery window as N’s T0. |
| **What closes the item** | The reviewer must match N’s incident and serving pair across the receipts, verify that the timer found no primary acknowledgment and emailed the distinct secondary at T0 + 5m, and inspect both the secondary mailbox receipt and that responder’s authenticated acceptance by T0 + 10m. Append a dated clearance for N’s missed-primary case to K’s finding. K retains its missing-receipt verdict. |

#### H21 · Replacement readback still has the wrong Issuer version

| Entry | Reviewer record for original cohort A |
| --- | --- |
| **19:35:00Z · 2030-04-16 · Open** | Hydra operations submits `EX-21K/replacement-readback` for K’s reversal window. It shows `gen-r` but serving version `issuer-r2`. The return manifest in `EX-21/cohort-A-manifests` requires `issuer-r1`. Append the rejected replacement and the observed and expected versions to `EX-21/checklist-review`. Retain the first attachment (`EX-21L/forward-readback`, `issuer-f1` / `gen-f`) and K’s timely primary response. Reversal coverage remains open. |
| **Rerun owner · Hydra operations** | Repeat the reversal primary case as `EX-21N` in the cohort’s authorized return window. The release operator supplies the return manifest. Operations captures the independent serving readback at the fresh caller emission and the delivery path. Application on-call collects N’s first staffed-mailbox receipt and authenticated primary acknowledgment. |
| **What closes the item** | The reviewer must match the cohort, reversal direction, all serving role versions (including `issuer-r1`) and admitted return generation (`gen-r`) at N’s emission. Verify delivery within the recorded window and primary acceptance by T0 + 5m from N’s first receipt. Append the dated reversal-primary clearance to K’s finding with N’s receipt references. Both rejected attachments retain their observed versions. |

**H18-ALERT and H21-OPS remain pending.** Both reruns await execution. A later case clearance would sit alongside the earlier scoped decisions. Each gate still requires its complete stage evidence and dated review.

### Successful reruns for EX-18N and EX-21N

These synthetic reruns follow the two open K findings above. Each N receipt belongs to a fresh caller signal. The reviewer uses the first verified receipt of that signal in the staffed mailbox as the new T0.

#### EX-18N · Missed primary on signed Stage pair A

Application on-call owns the 2030-04-15 UTC rerun and verifies the staffed mailbox and distinct secondary on the duty roster. Hydra operations records the 12-minute delivery window and matches the serving ingress `app-1` and Issuer `issuer-1` to pair A’s signed manifest at emission · `EX-18N/preflight`.

| UTC | Fresh evidence and reviewer entry |
| --- | --- |
| 14:30:00Z → 14:31:10Z → 14:31:25Z → 14:31:40Z | Caller emits the reset signal. The monitor evaluates it, then Cloudflare dispatches and routes the email · `EX-18N/path`. |
| **14:32:00Z** | **T0.** The staffed mailbox receives N, 2m after emission · `EX-18N/inbox`. |
| **14:37:00Z** → **14:37:12Z** | At T0 + 5m the timer finds no primary acknowledgment and emails the secondary. On-call captures the secondary’s mailbox receipt 12s later · `EX-18N/timer-send`, `EX-18N/secondary-inbox`. |
| **14:40:20Z** | The same secondary accepts triage under their authenticated identity at T0 + 8m 20s, before 14:42:00Z · `EX-18N/secondary-ack`. |
| **14:45:00Z · Scoped finding closed** | The reviewer appends `EX-18N/review` to the 14:20:00Z K finding in `EX-18/checklist-review`. N proves secondary delivery and timely acceptance on pair A. K’s mailbox arrival stays recorded as unknown, alongside its verified send, acknowledgment and `EX-18K/mailbox-search`. |

#### EX-21N · Primary acknowledgment on cohort A’s reversal

Hydra operations owns the 2030-04-16 UTC rerun in cohort A’s authorized return window. The release operator supplies `EX-21/cohort-A-manifests`. At caller emission, an independent readback matches every serving role version to the return manifest, including `issuer-r1`, and confirms admitted generation `gen-r` · `EX-21N/return-readback`.

| UTC | Fresh evidence and reviewer entry |
| --- | --- |
| 19:45:00Z → 19:47:10Z → 19:47:25Z → 19:47:40Z | The return-side caller emits the reset signal. The monitor evaluates it, then Cloudflare dispatches and routes the email · `EX-21N/path`. |
| **19:48:00Z** | **T0.** Application on-call verifies N’s first staffed-mailbox receipt, 3m after emission and within the 14m window · `EX-21N/inbox`. |
| **19:51:10Z** | The authenticated primary accepts triage for N at T0 + 3m 10s, before 19:53:00Z · `EX-21N/primary-ack`. |
| **19:55:00Z · Scoped finding closed** | The reviewer appends `EX-21N/review` to the 19:35:00Z K finding in `EX-21/checklist-review`. N establishes reversal-primary coverage on cohort A. K retains its timely response, the rejected `EX-21L/forward-readback` (`issuer-f1`, `gen-f`) and the rejected `EX-21K/replacement-readback` (`issuer-r2`, `gen-r`). |

**H18-ALERT and H21-OPS remain pending.** These entries close only the two illustrated checklist findings. H18 still requires executed, attested evidence on the signed pair. H21 still requires executed evidence across both directions and all deployed role versions. Each gate needs its own dated stage review.

### Worked operational evidence checklist

All observations and receipt references below are synthetic. The reviewer first matches the release operator’s signed manifest to an independent readback at probe time. For H21 the match includes cohort, direction and admitted generation. Each row has a protected receipt index. For example, `18/app/ready` identifies the readiness receipt in `18/app`. A checked cell credits only that receipt family for the listed role, version and window.

| Receipt in each index | Collector | What the reviewer checks |
| --- | --- | --- |
| `ready` · health and admission | H18 Stage and Session owners, or the H21 role owner | Compare probes before, during and after scoped authority loss. During loss, health remains observable, readiness withdraws, and a caller or consumer witnesses protected work being refused or paused. Verify recovery against restored authority and a healthy neighboring scope. |
| `issue` · detection | Hydra operations | Match a controlled fault on the serving version to a timestamped Issues occurrence. Open its grouped issue, verify the role, failure family and sample window, and compare the recovery observation. Record any grouping across versions and credit only the matching occurrence. |
| `signals` · logs, traces and metrics | Hydra operations with the role owner | Find the redacted outcome in persisted logs and follow a sampled trace to the relevant service call or durable step. Compare the version-filtered metric delta with the complete caller or consumer outcomes in the window. Record units, denominator, sampling and query gaps. Keep marker IDs in the evidence record and use bounded dimensions for metrics. |
| `r2` · private Logpush arrival | Archive custodian | Use an authorized reader to inspect the landed object and match its redacted event to the marker, script, serving version and event UTC. Record arrival UTC and lag. Check selected fields against the redaction policy, effective retention, and both permitted and denied access. Keep object keys and raw records in protected custody. |

#### H18 · Signed Stage pair A

**2030-04-15, 13:47–13:55 UTC.** The operational probe runs outside the scored workload. `18/pair-readback` matches ingress `app-1` and Issuer `issuer-1`. The caller observes healthy refresh before the fault, token-free `503 temporarily_unavailable` during authority loss, and successful refresh after the owner reconciles the original attempt and restores authority. The neighbor stays available. [H18 readiness](../h18-hosted-runtime/evidence-matrix.md#gate-h18-readiness) · [H18 archive](../h18-hosted-runtime/evidence-matrix.md#gate-h18-archive)

| Serving role and receipt index | Readiness | Issue detection | Logs, traces and metrics | Private R2 |
| --- | --- | --- | --- | --- |
| Ingress `app-1` · `18/app` | ☑ Caller sees admission withdraw and recover. Health responds throughout. | ☑ Ingress fault occurrence matches `app-1`. | ☑ Redacted caller log and ingress span agree with one 503 in three refresh probes. | ☑ Marker emitted 13:50:00Z, present in private R2 at 13:50:24Z. Version and field checks pass. |
| Issuer `issuer-1` · `18/issuer` | ☑ Owner records authority unavailable, zero releases for the refused attempt and restored readiness. | ☑ Issuer fault occurrence matches `issuer-1`. | ☑ Owner outcome log, authority-call span and one refusal in the same window agree. | ☐ Submitted object contains `issuer-2`. Custodian owes an arrival for `issuer-1` covering this marker and window. |

At 13:50:00Z the caller’s refusal coincides with the authority failure in `18/issuer/signals`. In `18/issuer/issue` the reviewer opens the grouped issue and finds its `issuer-1` occurrence at 13:50:02Z. The issuer trace reaches the failed authority call, and the version-filtered outcomes count one refused refresh. In `18/app/r2` the custodian reads back the approved ingress marker and outcome fields, confirms the synthetic sensitive value was stripped, verifies the retention rule, and records a denied read from outside the custodian role.

**Reviewer entry · 14:00:00Z.** Append `18/ops-review` with the observed `issuer-2` tag and the expected `issuer-1` tag. Credit ingress archive lag of 24s. Leave the Issuer archive check open until the custodian supplies a matching object. The example email clearances retain their original scope.

#### H21 · Cohort A through forward transfer and reversal

This example uses the full five-role composition. On **2030-04-16 UTC**, the reviewer matches the independent serving readbacks to `EX-21/cohort-A-manifests`. The forward probe window is **18:26:30–18:29:30** under `gen-f`. The return probe window is **19:02:00–19:10:00** under `gen-r`. Each cell below draws on that row’s own receipt index. The readiness column records the held operation while the role remains healthy, followed by recovery under the admitted generation. [H21 operations score sheet](../h21-cutover-rollback/evidence-matrix.md#gate-h21-ops)

| Direction · serving role/version | Receipt index | Readiness | Issue detection | Logs, traces and metrics | Private R2 marker arrival (UTC) |
| --- | --- | --- | --- | --- | --- |
| Forward · Edge `edge-f1` | `21/f/edge` | ☑ Protected request refused, then admitted | ☑ Route fault | ☑ Caller status, binding span, refusal count | ☑ 18:27:21Z |
| Forward · Session `session-f1` | `21/f/session` | ☑ Session operation held, then resumed | ☑ Authority fault | ☑ Owner outcome, lookup span, error count | ☑ 18:27:24Z |
| Forward · Issuer `issuer-f1` | `21/f/issuer` | ☑ Credential release fenced, then admitted | ☑ Release fault | ☑ Decision log, authority span, release count | ☑ 18:27:25Z |
| Forward · Jobs `jobs-f1` | `21/f/jobs` | ☑ Due work paused, then resumed | ☑ Continuation fault | ☑ Settlement log, consumer span, backlog age | ☑ 18:27:30Z |
| Forward · Control `control-f1` | `21/f/control` | ☑ Held step waited, then resumed | ☑ Workflow fault | ☑ Hold log, step span, pending count | ☑ 18:27:32Z |
| Reversal · Edge `edge-r1` | `21/r/edge` | ☑ Return caller refused, then admitted | ☑ Route fault | ☑ Caller status, binding span, refusal count | ☑ 19:04:20Z |
| Reversal · Session `session-r1` | `21/r/session` | ☑ Return owner held, then resumed | ☑ Authority fault | ☑ Owner outcome, lookup span, error count | ☑ 19:04:22Z |
| Reversal · Issuer `issuer-r1` | `21/r/issuer` | ☑ Return release fenced, then admitted | ☑ Release fault | ☑ Decision log, authority span, release count | ☑ 19:04:26Z |
| Reversal · Jobs `jobs-r1` | `21/r/jobs` | ☑ Due work paused, then resumed | ☑ Continuation fault | ☑ Settlement log, consumer span, backlog age | ☐ Forward object for `jobs-f1` supplied |
| Reversal · Control `control-r1` | `21/r/control` | ☑ Return step waited, then resumed | ☑ Workflow fault | ☑ Hold log, step span, pending count | ☑ 19:04:31Z |

**Reviewer entry · 19:12:00Z.** Forward markers were emitted at 18:27:00Z and return markers at 19:04:00Z. For example, the Issuer arrivals show 25s lag for `issuer-f1` and 26s for `issuer-r1`. In `21/ops-review` the reviewer credits five forward and four return archive receipts. The Jobs issue and telemetry receipts match `jobs-r1`, but the submitted archive object belongs to `jobs-f1` in the forward window. The custodian must supply the redacted return marker for `jobs-r1` from private R2. The reviewer would append that receipt and its observed lag to the open return row.

**H18-ALERT and H21-OPS remain pending.** Real gate review still requires executed receipts and owner attestations for the exact signed pair or cohort, the applicable email drills, and dated reviewer decisions. H21 also needs the approved thresholds, sample windows and #161/#162 dispositions for the selected composition.

### Worked follow-up for the two private R2 archive findings

The archive custodian supplies two synthetic receipts from objects that landed during the [original probe windows](#worked-operational-evidence-checklist). For each, the reviewer uses an authorized private-R2 readback to match the archived script, serving version, marker and event UTC to the probe. The receipt also records the approved field set, redaction check, effective retention and permitted and denied access checks. Lag runs from marker emission to object arrival. The later review time dates the closure.

| Scoped archive item | Custodian receipt and reviewer verification | Decision appended to the original finding |
| --- | --- | --- |
| **H18 · Issuer on signed Stage pair A** · 2030-04-15 UTC | `18/issuer/r2/issuer-1-arrival` contains the redacted Issuer marker from `18/issuer/signals`. Its `issuer-1` tag matches `18/pair-readback` for `app-1` and `issuer-1`. The marker was emitted at **13:50:00Z** and the object arrived at **13:50:27Z**, both within 13:47–13:55 UTC. Observed Logpush lag is **27s**. | **14:10:00Z · Issuer archive item closed.** Append `18/ops-review/issuer-closure` and the receipt to the 14:00:00Z finding in `18/ops-review`. Retain the original attachment with its observed `issuer-2` tag and its rejection for pair A. The pair now has two verified archive arrivals in this example. |
| **H21 · Jobs on cohort A’s reversal** · 2030-04-16 UTC | `21/r/jobs/r2/jobs-r1-arrival` contains the return marker from `21/r/jobs/signals`. The reviewer matches `jobs-r1` to the return manifest and serving readback under `gen-r`. The marker was emitted at **19:04:00Z** and the object arrived at **19:04:34Z**, both within the 19:02:00–19:10:00 UTC reversal window. Observed Logpush lag is **34s**. | **19:20:00Z · Reversal Jobs archive item closed.** Append `21/ops-review/jobs-return-closure` and the receipt to the 19:12:00Z finding in `21/ops-review`. Preserve the mismatch and keep `21/f/jobs/r2` credited to `jobs-f1` under `gen-f` at 18:27:30Z. The example now covers five forward and five return archive arrivals. |

**H18-ALERT and H21-OPS remain pending.** These dated decisions close the two synthetic archive items. Each gate still requires executed evidence on the matched release, applicable email drills, owner attestations and a dated stage review.

### Worked follow-up when replacement R2 receipts miss the probe scope

This alternative starts with the two open rows in the [original operational checklist](#worked-operational-evidence-checklist). All times and receipts are synthetic. The reviewer appends each replacement to the original finding, including the observed event and arrival times.

| Review entry | What the submitted object proves | What stays open |
| --- | --- | --- |
| **H18 · 2030-04-15 14:12:00Z** | The custodian supplies `18/issuer/r2/later-probe` tagged `issuer-1`. Its marker was emitted at **13:56:00Z** and landed at **13:56:27Z**, a lag of **27s** for that later event. The signed pair’s probe window ended at **13:55:00Z**. The expected marker in `18/issuer/signals` was emitted at **13:50:00Z**. | Append **Open · Issuer archive** to `18/ops-review`. Retain both the first object tagged `issuer-2` and the later, correctly tagged object. Arrival and lag for the 13:50:00Z Issuer marker are still unknown. Ingress keeps its verified arrival. |
| **H21 · 2030-04-16 19:22:00Z** | The replacement attachment `21/r/jobs/r2/resubmitted` resolves to `21/f/jobs/r2`. It records a `jobs-f1` event under `gen-f` at **18:27:00Z** and arrival at **18:27:30Z**. Its **30s** lag belongs to forward transfer. Reversal requires `jobs-r1` under `gen-r` and the **19:04:00Z** return marker within **19:02:00–19:10:00 UTC**. | Append **Open · reversal Jobs archive** to `21/ops-review` and retain both submissions with their forward attribution. Return Jobs lag is still unknown. The reviewer credits five forward and four return archive arrivals. |

| Scoped rerun | Accountable owner and evidence to collect | Reviewer closure criterion |
| --- | --- | --- |
| **H18 · Issuer archive on pair A** | **Hydra operations owns the probe rerun.** The Issuer owner confirms `app-1` and `issuer-1` against the signed pair at emission. In a recorded Stage window outside the scored workload, operations emits a fresh Issuer marker and records its UTC. The archive custodian supplies the matching private-R2 receipt. | Match the landed marker and script/version to the emission inside the rerun window. Verify the redacted fields, record object arrival UTC and compute lag from that marker. Append the dated clearance for the Issuer archive row to `18/ops-review`, retaining both rejected objects. |
| **H21 · Jobs archive on cohort A’s reversal** | **The Jobs owner runs the return-side probe.** The release operator confirms the authorized return window, manifest and admitted generation. Hydra operations records the independent `jobs-r1` / `gen-r` readback and fresh Jobs marker at emission. The archive custodian supplies the return object’s private-R2 receipt. | Match cohort A, reversal direction, serving version, generation and in-window marker to the return readback. Verify the archived marker and redacted fields, then compute lag from its emission and object arrival UTC. Append a dated closure to the return Jobs row in `21/ops-review` and preserve the forward receipt and its existing credit. |

For either item, the custodian could also recover the exact original in-window marker and document its actual arrival and lag. The reviewer checks authorized access and retention for the evidence used for closure. **H18-ALERT and H21-OPS remain pending.** The two archive items await qualifying receipts, and each gate still requires its executed evidence, attestations and stage review.

### Successful archive reruns for the Stage Issuer and reversal Jobs

These synthetic reruns continue the [two open archive findings](#worked-follow-up-when-replacement-r2-receipts-miss-the-probe-scope). Each owner records a fresh marker and serving readback. The archive custodian supplies a protected receipt from the landed private R2 object. The reviewer compares the marker, script, version and event UTC with the source record, checks redaction, access and retention, and calculates lag from emission to object arrival.

| Rerun and scope | Fresh marker and matching private R2 receipt | Scoped reviewer decision |
| --- | --- | --- |
| **H18 · Signed Stage pair A** · 2030-04-15, 15:05–15:12 UTC, outside the scored workload. Hydra operations runs the probe. The Issuer owner confirms `app-1` and `issuer-1` at emission in `18/issuer/rerun/readback`. | At **15:07:48Z** operations emits `18/issuer/rerun/marker`. The custodian supplies `18/issuer/rerun/r2`, which contains that marker, event UTC and the `issuer-1` tag. The object landed at **15:08:19Z**. Both timestamps fall inside the new window. Lag is **31s**. | **15:15:00Z · Issuer archive finding closed.** Append `18/issuer/rerun/review` to the 14:12:00Z entry in `18/ops-review`. Retain the first `issuer-2` object and the rejected `18/issuer/r2/later-probe` from 13:56:00Z. The arrival of the original 13:50:00Z marker remains unknown. |
| **H21 · Cohort A, reversal** · 2030-04-16, 20:05–20:13 UTC. The Jobs owner runs the return probe. The release operator confirms the authorized window and return manifest. Hydra operations independently reads back `jobs-r1` and the admitted `gen-r` at emission in `21/r/jobs/rerun/readback`. | At **20:08:50Z** the return-side Jobs probe emits `21/r/jobs/rerun/marker`. The custodian supplies `21/r/jobs/rerun/r2`, which matches the marker, event UTC and `jobs-r1` on cohort A’s return readback. The object landed at **20:09:26Z**. Both timestamps fall inside the return window. Lag is **36s**. | **20:15:00Z · Reversal Jobs archive finding closed.** Append `21/r/jobs/rerun/review` to the 19:22:00Z entry in `21/ops-review`. Retain `21/r/jobs/r2/resubmitted` and the `21/f/jobs/r2` object it referenced. Its 30s lag stays credited to `jobs-f1` under `gen-f`. Arrival of the original 19:04:00Z return marker remains unknown. |

**H18-ALERT and H21-OPS remain pending.** Each closure credits the named archive item for its rerun window. Both gates still require executed evidence, owner attestations and dated stage review.
