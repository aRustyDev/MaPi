---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0016 · Which private callers and readers can coexist through a release?

## Context and problem statement

The service contract proposes a single propagated deadline, versioned capabilities and explicit failure outcomes. Edge, Session and Issuer already have reciprocal calls in the delivery plan. Production adds Queue envelopes and Workflow checkpoints with different retention windows. The first split needs a compatibility matrix for the actually admitted caller/receiver combinations. [Call contract](../../hydra/service-contracts.md#calls-versions-and-authority) · [Compatibility fixtures](../../hydra/service-contracts.md#compatibility-and-fixtures)

## Considered options

- Introduce a compatible reader before enabling the new writer, and keep the old reader until supported callers and pending references drain. This supports staggered rollout and requires version and retention evidence.
- For incompatible transitions, hold affected admission, drain or reconcile predecessors and activate the verified binding set together. This limits compatibility code and requires scoped downtime and a qualified reversal.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** Deploy readers for old and new versions before enabling a new producer. Keep old capabilities and readers through the last supported caller, outbox record, queued or dead-letter envelope and sleeping Workflow checkpoint. Hold and reconcile the affected scope through an incompatible cutover.

Propagate one absolute deadline. Measure the Stage trial budgets of 2 seconds for authority reads, 10 seconds for an online request and 30 seconds per administrative or cleanup step before choosing Production budgets. Reconcile a possibly committed write by its original operation ID. Never automatically retry a public token mint.

## Approval owners

The owners of each caller and receiver approve the version matrix, timeout and reconciliation semantics. The release operator approves measured budgets, reader retirement horizons and rollback pairings.

## Confirmation

- Exercise old producer/new reader, old reader while new writes are disabled, and an unsupported version. Verify the public RC1 errors and zero cross-scope writes. Expire a deadline before mutation and lose the reply after commit. Show a single durable effect and reconciliation by original ID.
- Roll back with pending outbox and Queue/dead-letter references and a sleeping Workflow checkpoint. Record a compatible reader or explicit reconciliation for each, and show the last outstanding reference has drained before removing its reader. [Session verifier task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-prototype-session) · [Runtime task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-runtime) · [W-001](../../../../.agents/plans/hydra/docs/github-issues.md#w-001) · [W-004](../../../../.agents/plans/hydra/docs/github-issues.md#w-004)
