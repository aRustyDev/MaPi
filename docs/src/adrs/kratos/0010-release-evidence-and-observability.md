---
status: accepted
scope: development privileged-action audit rehearsal
qualification: open
date: 2026-12-09
---

# Kratos ADR 0010 · Candidate-specific release evidence and redacted telemetry

**Review owners** · Component, release and observability owners

**Bindings** · All deployed Workers and enabled bindings

## Context

A healthy process can still lack an authorized writer, a usable key or a reachable primary. A sampled trace also cannot prove every scheduled login ran or that a provider effect settled. A release needs diagnostic signals and independent records of the user-visible outcome. [Observability contract](../../kratos/observability.md)

## Decision outcome

On December 9, 2026, the project decision-maker approved owner-held receipts linked by a stable, opaque operation ID for the development privileged-action audit rehearsal. The authorizing service durably records the request and its allow or deny decision. For a state change, the executing service records the actual outcome under the same ID. For an authority transition, link the signed decision and independently read back the resulting owner state. Approval alone supplies evidence of authorization. Completion requires the matching effect receipt.

Use distinct generated development identities for the requester, approver and read-only auditor. Scope each service writer to its own records. The auditor can read and verify the restricted evidence but cannot change it, replay an action or authorize a transition. Production assignments and privileged-audit retention remain open.

## Surrounding telemetry design

The broader release design proposes the following controls. Enable Workers Logs, Traces and Issues from the first Worker deployment in each environment. Distinguish health from readiness for the requested action. Bind redacted logs, trace links and bounded metrics to the release and operation. Use account-level Logpush to private per-environment R2 with archive credentials outside the Workers. Keep a complete, integrity-protected audit of privileged actions and decisions with restricted custody. Owner, journal and provider receipts establish settlement and recovery. Sampled traces and the R2 diagnostic archive serve incident investigation. Verify archive delivery and sentinel redaction, including automatic request, exception and Issues fields. Each alert has an owner, diagnostic query, runbook action and staging test.

## Alternatives and trade-offs

The alternative considered for the development rehearsal was a separate append-only audit store populated by the owners. It offers a single query surface and would require additional tests for missing, delayed and duplicate publications. The selected design verifies records where decisions and effects are committed.

Giving each Worker an archive write credential would widen custody and complicate release isolation. Inferring completion from sampled traces misses unobserved attempts. Per-candidate counters, independent readbacks and an archive delivery probe add work but expose missing coverage.

## Consequences and qualification

With diagnostic Logpush delivery interrupted, compare the fixture's expected operation IDs with independent reads of the owning services. For an approved action, verify the decision, the effect receipt and the resulting state. For a denial, verify the denial receipt and that the owner state did not change. Exercise an approved request without a confirmed effect and verify that it is reported as incomplete. In an isolated fixture, omit or alter a required receipt and verify that the auditor detects the discrepancy. The rehearsal evidence and production qualification remain open.

Privileged-action audit integrity and completeness are independent of the R2 diagnostic delivery and alert tests. Before 0018, the Control, observability and release owners approve the record by action class, writer and independent reader, custody and retention, and the verification and restore procedure. Require independent positive and negative evidence against the selected policy. [Audit qualification](../../kratos/observability.md#privileged-action-audit-qualification)

Pass the 45-second 0010 preflight before the unchanged 30-minute 0011 candidate run. Match the isolated 0012 outage and healthy control to that candidate for W-009. Requalify affected gates when code, schema, binding, verifier, policy or assets change. Validate alert delivery, clearance and synthetic redaction before handoff. Each test window ends with cleanup readback or a named unresolved effect, retention dependency and next check. Account for all scheduled calls, including misses, independently of sampled traces. The 0011 gate sets limits of 55 MiB per Worker, 750 ms startup and 3.5 s warm sign-in p95, with unchanged Argon2 and zero CPU, memory or overload errors. Keep the healthy load window separate from the 0012 fault. Diagnostic sampling, retention and alert thresholds are release settings. [Capacity criteria](../../../../.agents/plans/kratos/phase/0011-sustained-capacity/spec.md#observable-behavior) [Operations gate](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-operations) · [Cleanup evidence](../../../../.agents/plans/kratos/delivery/transitional-work.md#cleanup-task-dependencies-and-evidence)
