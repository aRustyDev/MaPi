---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0011 · Which operator actions can a Workflow safely resume?

## Context and problem statement

Control proposes durable scoped intent and stable Workflow IDs. Session and Issuer own mutations and receipts. The production activation sequence must determine which proven owner operations gain automation and how existing runs cross a version change. [Control API](../../hydra/workers/control.md#service-binding-api-and-callers) · [Private Control flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/private-control.md)

## Considered options

- Keep recovery and relocation as manual scoped operations until authority, replay and rollback have been rehearsed. This limits automated reach and retains operator effort.
- After owner proof, orchestrate by stable IDs, versioned intent and explicitly referenced receipts. Resume compatible instances against the original intent. Pin or drain incompatible instances. This can make routine operations repeatable and requires checkpoint compatibility evidence.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** Automate scoped issuer onboarding first, once the Session and Issuer commands have durable receipts. Control records versioned, authorized intent before starting a stable Workflow instance. Each step rechecks scope and generation and reconciles the original owner result after an uncertain reply. Pin or drain runs whose checkpoints a successor cannot read.

Keep recovery and relocation operator-led. Automating either family requires a separate project decision after its manual owner actions, independent approvals and reversal path qualify. If delivery of a one-time secret is lost, authorize retirement and reissue or quarantine the credential. Status and checkpoints carry only nonsecret commitments and outcomes.

## Approval owners

Control, Session and Issuer owners approve the command family, reader versions and replay semantics. The release operator signs off on the allowed automation and rollback procedure for that family.

## Confirmation

- Run ADMIN-1, lose the Workflow-start reply and interrupt after each accepted owner action. Resume by the original ID and compare owner receipts. Conflicting arguments or stale generations must fail without additional effects.
- Leave one owner prepared and confirm activation remains held. Reverse with a sleeping predecessor step. Demonstrate compatible resume or a pinned drain, and verify the lost-secret procedure without exposing the credential in status, logs or checkpoints. [Scoped commands](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-commands) · [Workflow task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-workflows) · [W-004](../../../../.agents/plans/hydra/docs/github-issues.md#w-004)
