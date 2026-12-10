---
status: accepted
scope: private MVP provider submission and sender handoff
qualification: open
date: 2026-12-08
---

# Kratos ADR 0007 · SQL delivery jobs, opaque wakeups and fenced sends

## Decision outcome

On December 8, 2026, the project decision-maker approved option A, **reconcile or park**, for the private MVP. Each project lane has one active sender. Engine records an immutable dispatch reference before the first submission. If that submission may have reached the provider, Courier looks up the original reference and Engine records the verified outcome. If lookup is unavailable or inconclusive, Engine durably parks the job for an authorized operator. Uncertainty never authorizes an automatic resend, including a retry with the same provider key. A new lease, duplicate Queue wakeup, DLQ redrive or sender replacement preserves that rule.

Before switching senders, stop new admissions to the old sender. Verify that a paused sender whose lease expired or whose lane is held or suspended cannot start a provider submission. Independently account for each outstanding attempt before enabling the replacement. An already submitted request can settle after the hold. Preserve its original reference and assign an owner to each unresolved parked job.

### First hosted rehearsal message scope

On December 9, 2026, the project decision-maker approved invitations as the only message type for the first stage 0013 hosted Courier rehearsal. An administrator provisions each generated test account before its invitation job is created. Use invitation jobs for all provider acceptance, lost-reply, parking and sender-handoff cases. The sender and recipient designs are recorded below. Actual addresses, provider selection and live-send authorization remain open.

Stage 0013 records the Courier outcome. Stage 0014 separately verifies that redeeming an invitation activates the existing account exactly once. Password-reset delivery requires a separate rehearsal for a recovery-eligible project. [Stage 0013 message scope](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#first-hosted-rehearsal-message-scope) · [Approved account journeys](launch-account-journeys.md)

### First hosted rehearsal recipient design

Use one controlled test inbox for the first stage 0013 hosted rehearsal. Assign each generated invitee a distinct alias and allowlist that exact address for its invitation. The inbox must preserve the original recipient alias on delivery so a reviewer can match the invitation to the intended account even though all aliases route to the same inbox. Record the match using opaque references. Actual recipient addresses still require approval. [Stage 0013 inbox checks](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#recipient-alias-and-inbox-checks)

### Dedicated staging sender

Use one generated staging sender identity as the outgoing From address, dedicated to the pilot project for the first stage 0013 hosted rehearsal. Keep this identity bound to the project when dispatch passes from the stock sender to Courier. Only one dispatcher may send for the project at a time. The actual sender address, provider selection and live-send authorization remain open. [Stage 0013 sender checks](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#dedicated-staging-sender-checks)

### First hosted rehearsal provider requirement

On December 9, 2026, the project decision-maker required the first stage 0013 hosted Courier provider to support status lookup by the original dispatch reference that Engine records before submission. Courier must be able to query that reference even if it receives none of the submission reply. A provider ID available only in the lost reply cannot satisfy this requirement. A provider without this lookup capability is ineligible for the first hosted rehearsal.

Once separately authorized, demonstrate a confirmed provider acceptance and an inconclusive lookup. Engine records verified acceptance in the first case and parks the job in the second. Neither case triggers another submission. Actual sender and recipient addresses, provider selection, live-send authorization and hosted provider qualification remain open. [Stage 0013 provider checks](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#provider-lookup)

### Read-only lookup while sending is disabled

For the first stage 0013 hosted rehearsal, Courier requires a separate provider credential with read-only access to submission status. It must work by the original dispatch reference while sending is disabled, including during dispatcher handoff. A provider qualifies only if it enforces the lookup credential’s inability to submit mail and permits lookup through the planned reconciliation deadline. An inconclusive lookup leaves the job parked without resubmission. Provider selection and live-send authorization remain open. [Stage 0013 lookup credential checks](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#lookup-credential-checks)

### Exact dispatch reference only

For the first stage 0013 hosted rehearsal, the provider must allow Courier’s lookup credential to read only submission status metadata for the exact original dispatch reference supplied by Engine. The provider must deny listing submissions, including within the pilot project, and deny searches that enumerate matches. The credential cannot retrieve message bodies or invitation codes. A provider that grants listing to this credential is ineligible even if Courier never uses it. Provider selection and live-send authorization remain open. [Stage 0013 lookup checks](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#lookup-credential-checks)

### Rehearsal lookup deadline

On December 9, 2026, the project decision-maker approved lookup coverage through the latest planned reconciliation check for the first stage 0013 hosted rehearsal. Before the run, record the elapsed time from the original submission to the latest scheduled check, including checks after a restart, queue redrive or sender handoff. Those events preserve the original reference and clock. Qualify the window by looking up a known accepted submission by that reference at the deadline. A shorter demonstrated window leaves the provider unqualified for this schedule. Production retention remains open. [Stage 0013 deadline check](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#reconciliation-deadline)

## Context and trade-offs

A committed delivery job can lose its Queue wakeup. The recipient and one-use invitation or recovery code are sensitive. The Queue carries an opaque job reference, and a sweep can safely republish it. After a possible provider submission, repeating the provider request has a different consequence: the recipient could receive a duplicate.

Option B would allow automatic resubmission of the identical request under a proven provider deduplication guarantee. It could reduce delays but would depend on evidence for the exact request and retry window across restart and sender replacement. Option A accepts a possible delay or operator intervention when the provider cannot establish the outcome.

## Binding and settlement design

Engine owns the job, lease, payload, dispatch marker and disposition. Courier Cron invokes the per-lane Sweep DO on B14. It scans opaque IDs through B13 and advances its cursor after B15 accepts every wakeup on the page. Only the invocation receiving a fresh B13 `beginDispatch` result of `send` may start the initial B17 call under live authority. On an ambiguous result the next invocation reconciles or parks. B16 transfers exhausted Queue retries to the DLQ. For redrive, Control calls Engine on B12. The next sweep republishes only work Engine finds eligible. Queue acknowledgment follows a durable terminal, parked or verified no-op disposition. [Courier contract](../../kratos/workers/courier.md#delivery-settlement-and-dead-letter-handling) · [Binding matrix](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#courier)

Prototype uses a scoped database adapter and synthetic provider. Qualify the Engine port before retiring that adapter. The proposed production journal profile adds an independent disposition receipt before Queue acknowledgment and retains its own qualification gate. [Journal ADR](../../../../.agents/plans/kratos/adrs/0008-independent-journal-and-replay-authority.md)

## Consequences and qualification

**Hosted provider qualification remains open at stage 0013.** Courier, Engine and sender release owners must pin the project, provider, sender, permitted synthetic recipient and serving versions. Fence the stock sender. Verify both interruption schedules independently:

- Pause after initial send authorization but before submission. Expire the lease or hold the lane, resume the invocation and observe zero provider submissions.
- Interrupt after provider acceptance and lose the reply. Restart or replace the sender. Verify that only the original reference is queried, Engine records the verified outcome or parks the job, and no second submission occurs. Include duplicate wakeup, DLQ redrive and drain of the old sender.

Retain the independent provider readback or parked disposition, its owner and its next check. Hosted stage 0014 invitation acceptance consumes the qualified delivery receipt and the browser baseline. [Stage 0013 SPEC](../../../../.agents/plans/kratos/phase/0013-courier-delivery/SPEC.md#observable-behavior) · [Account journey gate](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#gate-email)
