---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0010 · When can Jobs settle or redrive a cleanup delivery?

## Context and problem statement

The Issuer owns closure, its outbox and cleanup cursor. Jobs receives bounded delivery references. The target describes per-message settlement and alarm rediscovery. Activation needs a decision on the consumer/version transition and the exact operator path when the broker message outlives its normal delivery window. [Jobs settlement](../../hydra/workers/jobs.md#settlement-and-dead-letter-handling) · [Post-commit flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/post-commit-jobs.md)

## Considered options

- Activate the Queue and Jobs based on durable issuer results. Acknowledge terminal results or an accepted continuation after durable progress. On an uncertain continuation, repeat the original reference. This offloads wakeups and preserves duplicate-safe cursor authority.
- Keep alarm-driven cleanup on an affected scope until reader, redrive and load evidence qualify the Queue path. This keeps the scope on the existing recovery mechanism and limits its cleanup capacity to measured alarm behavior.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** Keep closure, outbox, job cursor and terminal receipts in Issuer. Activate one Jobs consumer when the deployed readers and scoped redrive path qualify. Retain the issuer alarm to rediscover committed jobs after a lost enqueue. Jobs acknowledges each delivery on issuer-confirmed completion or staleness, or after a durable cursor advance and broker acceptance of its continuation.

Retry an uncertain result with the original job reference. Quarantine malformed or unsupported dead letters for explicit disposition. A scoped operator may redrive only the original job after checking Issuer status.

## Approval owners

Jobs and Issuer owners approve the consumer, settlement rules and envelope-reader horizon. The queue operations owner approves dead-letter access, reconciliation and redrive rights.

## Confirmation

- Run JOB-1 with a lost initial enqueue, duplicate deliveries, a lost issuer reply and ambiguous continuation sends. Verify alarm rediscovery, one durable cursor progression per work unit and no premature acknowledgment.
- Redrive after the alarm has already completed the job and with a still-pending job. Check terminal receipts, authorization, quarantine and retained evidence. Roll back the consumer with older envelopes pending in the queue and dead-letter queue. [Jobs task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-jobs) · [Transition register](../../../../.agents/plans/hydra/delivery/transitional-work.md) · [W-004](../../../../.agents/plans/hydra/docs/github-issues.md#w-004)
