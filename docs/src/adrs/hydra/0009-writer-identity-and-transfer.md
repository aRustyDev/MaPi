---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0009 · What evidence excludes all earlier writers through transfer?

## Context and problem statement

B20 exposes the current admitted writer and generation. The release runbook adds release-specific signed commands, owner-local barriers and a full drain before recovery or transfer. #589 covers namespace history and barrier clearance. The release packet still needs to identify who attests exclusion for each deployed predecessor, alarm, Queue consumer and Workflow instance. [Writer admission](../../hydra/stateful-release.md#writer-admission) · [Owner move flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/project-owner-move.md)

## Considered options

- Use owner-enforced writer credentials and generation checks on all supported versions. This permits uniform checks on delayed work and requires compatibility across all affected call and event paths.
- For a predecessor that lacks those checks, establish provider-backed exclusion, drain and verified readback while held. This supports legacy transitions and requires authenticated evidence of every earlier writer.
- Keep the scope held where exclusion cannot be proven. This bounds unsafe mutation and can delay reopening.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** Give each owning role and release a distinct writer credential. Enforce signed scope, operation and generation at the receiving authority and at the durable write. Recheck the current generation and local fence at irreversible release. Before transfer, install the persistent local barrier and collect a drain receipt from every affected owner. For a predecessor that cannot enforce the fence, require provider-backed exclusion and verified drain under hold.

Reverse after new writes only to a release that can read current state, receipts and pending work. Keep the affected scope held during an ambiguous or partial transfer until ownership is verified.

## Approval owners

Session, Issuer and Control owners attest credential custody, barrier state and last admitted work. The release operator verifies predecessor exclusion and both transfer directions for the H21 handoff.

## Confirmation

- Run RELEASE-1 with the previous binding forwarding to the new owner, an old command, delayed alarm, queued delivery and sleeping Workflow step. Prove that a retired command cannot gain current signing authority, and record one eligible writer for each scoped mutation.
- Interrupt transfer between owners, reconcile actual provider ownership and exercise reversal after new writes. Require refusal of stale operations, continuity for a neighboring project and a hold if the destination cannot read the ledger. Link the H19 and H20 receipts used by H21. [Cutover task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-transfer) · [Drain task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-writer-drain) · [W-004](../../../../.agents/plans/hydra/docs/github-issues.md#w-004)
