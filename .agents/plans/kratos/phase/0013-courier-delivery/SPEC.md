# 0013 · Technical specification

## Contract

Prove durable owed-message delivery and bounded retries for email journeys approved for the selected pilot projects. The local scheduler and Queue consumer recover opaque wakeups via PostgreSQL and a durable sweep cursor. The consumer retries each claim. Fenced completion, coordination with stock courier, expiry/suspension at dispatch and provider outcome reconciliation still need proof.

## Scope and preconditions

PostgreSQL courier record, leased claim, opaque Queue wakeup, bounded reconciliation, provider reference/acknowledgment, expiry, suspension, retry and dead-letter handling.

0003/0004 contracts. For sending, a recorded approved test sender, permitted synthetic destinations, role boundary, suspension gate and authorized staging scope. Use a disposable network and fixture where the stock courier cannot independently dispatch the same job. For external sending verify the selected project, sender, recipient, provider retry/dedup contract and authority first.

### First hosted rehearsal message scope

Use only invitation jobs for generated, admin-provisioned accounts in the first hosted rehearsal. Verify that the scoped account already exists before creating its job. Exercise the provider lookup, deadline, parking and sender-handoff cases below with that message type. Record the invitation job and outcome using opaque references. Actual sender and recipient addresses, provider selection and live-send authorization remain open.

Hand the qualified delivery evidence to stage 0014 for its separate one-time activation check. Password-reset delivery belongs in a later rehearsal for a recovery-eligible project. [Approved scope](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#first-hosted-rehearsal-message-scope) · [Stage 0014 acceptance](../0014-account-recovery/SPEC.md#observable-behavior)

### Recipient alias and inbox checks

Use one controlled test inbox. Bind each generated, admin-provisioned invitee in the rehearsal project to its own exact allowlisted alias. Before submission, check that the job’s recipient is allowlisted and matches the intended invitee. [Approved inbox design](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#first-hosted-rehearsal-recipient-design)

- After separate live-send approval, use invitations for two generated invitees with distinct approved aliases. In the shared inbox, independently read the original recipient alias from delivery metadata for each message and match it to that invitee’s job. A provider acceptance or an inbox view that collapses both aliases to the base address cannot qualify delivery for stage 0014.
- Check an unlisted alias that routes to the same inbox and the other invitee’s allowlisted alias on the wrong job. Verify that both attempts stop before provider submission.
- Hand stage 0014 the project, invitee, job and inbox-evidence references plus the exact-match result. Keep raw addresses, message bodies and invitation codes out of reports and telemetry.

### Dedicated staging sender checks

For the first hosted rehearsal, use one generated From identity dedicated to the staging pilot project. Before sending, verify the selected provider’s sender verification record and the project’s effective sender binding. After separate live-send approval, compare the From address observed in the controlled inbox with the approved sender on the invitation job. Record the project, an opaque sender reference and the match result. [Approved sender design](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#dedicated-staging-sender)

Check that an invitation job from another project cannot use the pilot sender and that the pilot cannot substitute a shared sender. Verify zero provider submissions in both cases. During dispatcher handoff, verify the same From identity and one active dispatcher. [Handoff checks](#observable-behavior)

### Provider lookup

The first hosted rehearsal requires a provider that can look up submission status using the immutable dispatch reference persisted by Engine before the first send. The reference must remain usable when the original reply is lost and a replacement sender takes over. Exclude candidates that can look up status only by a message ID first returned in that reply. The provider, actual sender and recipient addresses, and live-send authorization still require approval. Hosted provider qualification remains open. [Approved provider requirement](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#first-hosted-rehearsal-provider-requirement)

After authorization, verify both results independently on the pinned provider.

| Lookup after losing the submission reply | Required Engine disposition |
| --- | --- |
| The provider confirms acceptance for the original reference | Record acceptance against the original job. Verify exactly one submission and one settled outcome. Inbox delivery requires separate evidence. |
| Lookup is unavailable, absent or inconclusive | Durably park the original job with an owner and next check. Verify zero automatic resubmissions, including after a duplicate wakeup, redrive or sender handoff. |

### Lookup credential checks

Bind a separate read-only provider credential to Courier for the first hosted rehearsal. After separate send authorization, use the known accepted invitation whose submission reply was lost. Disable sending for the pilot project and withdraw the dispatcher's send permission. Keep sending disabled while performing these checks. [Approved credential requirement](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#read-only-lookup-while-sending-is-disabled)

1. Verify the lookup credential’s effective provider permissions through a provider grant readback or a non-delivering authorization check. It must be unable to submit mail or change provider state. Record only opaque credential and version references.
2. With only that credential available, have Courier query the original dispatch reference across handoff and at the scheduled reconciliation deadline. Verify the accepted result against the original job and independently confirm that the provider recorded one submission.
3. Using the same credential, verify that the provider returns only status metadata for the exact reference and denies listing even within the pilot project. Exercise an unfiltered list and a prefix search where available. Verify that neither can disclose a submission and that the credential cannot retrieve a message body or invitation code. Use the positive exact lookup to distinguish a working credential from a blanket denial. Record only redacted outcomes. [Approved lookup scope](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#exact-dispatch-reference-only)
4. Exercise an unavailable or inconclusive lookup. Verify that Engine parks the job with its reference, owner and next check, with zero repeat submissions. A provider that requires re-enabling sending to establish the result fails qualification.

### Reconciliation deadline

Before the first hosted rehearsal, pin the schedule and the minimum lookup window it requires. Measure elapsed time from the original provider submission through the latest planned reconciliation check, including any scheduled restart, queue or DLQ redrive, or sender handoff. Record the deadline before sending. Keep the same start time and dispatch reference across those events. [Approved rehearsal window](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#rehearsal-lookup-deadline)

Use a known accepted submission whose reply was lost. At the scheduled deadline, query the original reference and independently verify that the provider still reports acceptance for that job. Record the submission time, lookup time, elapsed duration, redacted outcome and evidence of a single submission. An earlier positive lookup alone leaves this criterion open. If the deadline lookup is missing or inconclusive, the coverage check fails and Engine parks the unresolved job without resending. The duration comes from the rehearsal schedule. Production retention remains open.

## Observable behavior

- Durable enqueue survives lost wakeup, restart and duplicates. Stale leases cannot complete, expired/suspended jobs do not send on resume, and provider ambiguity is recorded without a false success.
- No message body, recipient or raw code enters telemetry. For in-scope hosted delivery, evidence names the approved provider profile and outcome separately from enqueue.
- Kill the consumer after provider acceptance and before acknowledgment. Recover via durable job ID with exactly one canonical recorded outcome, exercise DLQ and show that stale leases, suspension and expiry cannot produce automatic sends or double confirmation.
- Pause after `beginDispatch` returns `send` and before provider submission. Expire the lease or hold/suspend the lane, resume, and independently verify no provider submission from the paused invocation. In a separate case, hold after submission and lose the provider reply. Read back the original dispatch reference, reconcile the result or park it, and verify that the replacement sender makes zero repeat submissions while the outcome is uncertain. The approved boundary and drain evidence must cover the gap between local eligibility and provider submission. [Courier settlement ADR](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md#consequences-and-qualification)

## Denial and failure boundary

Lost eligible work, double confirmation, unapproved external send, stale-worker action, or unknown debug data blocks the selected courier journey. No real recipient data, unsupported routes, unapproved senders, raw identifiers in Queue payloads, or assumptions of provider exactly-once delivery.

## Reference scenario

A lost sender reply records an ambiguous dispatch under the same message ID. Query the original dispatch reference. Record the verified outcome or park the job. Independently verify zero automatic resubmissions, including with the same provider key.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos private staging adoption decision](../../../../../docs/src/adrs/kratos/private-staging.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
