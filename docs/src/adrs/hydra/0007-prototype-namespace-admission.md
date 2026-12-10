---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0007 · Which evidence admits the next issuer namespace?

## Context and problem statement

H10 and H11 have first-release and bounded history dispositions for the retained opaque Stage pair. A new, reused or transferred namespace needs its own evidence. A provider readback shows present ownership and configuration. Startup must also account for admitted work and possible earlier writers. [Stage dispositions](../../../../.agents/plans/hydra/delivery-roadmap/index.md#stage-dispositions) · [Startup flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/issuer-startup.md)

## Considered options

- Initialize a newly allocated namespace after proving its creation path and exclusivity. This reduces legacy state complexity and supplies no evidence for upgrading existing grants.
- Reuse or transfer an existing namespace after qualifying a real predecessor and verifying the selected drain and migration path. This preserves continuity and requires complete lineage and stale-event checks.
- Leave uncertain namespaces held and qualify on an isolated new composition. This preserves a safe hold while deferring continuity evidence.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** Use a demonstrably fresh, exclusive issuer namespace for a new synthetic Prototype cohort. Keep bootstrap admission closed until creation, identity and exclusivity can be verified. For an upgrade or transfer that must preserve grants, admit the existing namespace only after a real predecessor migration and an acknowledged drain. Hold a namespace with uncertain lineage.

The retained opaque pair’s H10 first-release and H11 bounded-history dispositions apply only to that pair.

## Approval owners

The Issuer and release owners submit the lineage and drain records for the exact candidate. The independent Stage reviewer approves admission for the identified namespace.

## Confirmation

- For fresh allocation, join provider creation and no-transfer history, applied migration, deployed versions, class and effective bindings. Identify any earlier handler or event source and show when the closed barrier was cleared.
- For continuity, rehearse the authentic predecessor on disposable state. Verify existing synthetic grants and isolation after migration and restart. Replay a stale event and attempt incomplete drain. Require the barrier to stay closed and protected rows to remain unchanged until the reviewed drain completes. [Namespace task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-prototype-history) · [Drain task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-writer-drain) · [#589](https://github.com/aRustyDev/MaPi/issues/589)
