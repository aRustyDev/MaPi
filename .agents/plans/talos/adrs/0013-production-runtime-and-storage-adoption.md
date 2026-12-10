---
status: proposed
---

# Talos ADR 0013 · Runtime and storage for the first Production cohort

**Decision question** · Should the first Production issued-key cohort run the pinned Talos OSS Go/Wasm profile with one SQLite Durable Object per project, and what cohort can it support?

**Scope and owner** · Authority, MaPi ingress and Recovery. Talos and MaPi release owners own the release disposition. Confirm the named approver for production runtime adoption through the adoption and release records. Project ADR 0001 approves the profile for private synthetic staging. Project ADR 0008 approves the workload for the qualified private deployment. [Project ADR 0001](../../../../docs/src/adrs/talos/0001-private-runtime-and-project-storage.md) · [Project ADR 0008](../../../../docs/src/adrs/talos/0008-exact-candidate-qualification.md)

**Decision order** · Use the pinned OSS profile as the working target while qualifying ADRs 0014 and 0017. Confirm the candidate and drill cohort after W-006-D. Decide Production adoption at W-008 after the recovery and release rehearsals. [Roadmap decision order](../ROADMAP.md#adr-decision-order)

## Proposal and rationale

Recommend pinned Talos OSS Go/Wasm with one SQLite Durable Object per project for the first measured Production cohort. This keeps synchronous lifecycle, audit and live eligibility under one project authority. A hot project still concentrates work on a single object, and independent Recovery adds remote latency and a write-fence interval. If the full profile misses its bounds, qualify a smaller cohort with separate measurements and approval, or hold adoption. [Feasibility assessment](../../../../docs/reports/talos/cloudflare-feasibility.md#verdict) · [Production target](../phase/03-production/spec.md)

## Alternatives and consequences

- Run private ingress over an upstream Talos deployment. This keeps the upstream runtime and shifts patching and storage operations to that deployment. It still needs an authorized edition and storage profile, project isolation, current-state verification, independent recovery and a fenced migration.
- Hold adoption until the Worker profile qualifies, or qualify a narrower cohort with its own measured limits and disposition. A smaller first cohort reduces the load assumption and bounds the rollout.

## Before approval

- **W-005-D and W-006** · The qualification owner verifies the OWNER commitment for the exact selected deployment. Use the approved workload and observation window. W-006-D needs candidate-matched SDK and hosted evidence, including hot-project load, p95, memory headroom, cold starts, zero false allows or effects from denied requests, and trace-independent audit. A reduced cohort requires measured limits and explicit owner acceptance. The private staging approval defines the workload. [Commitment gate](../delivery/implementation-tasks.md#gate-commitment) · [MVP gate](../delivery/implementation-tasks.md#gate-mvp) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199)
- **W-007** · After accepted W-006-D, record the candidate profile and drill cohort. Recovery and an independent reviewer must verify zero lost acknowledged access-affecting changes and reopen within 60 minutes for the approved primary-loss scope. [Recovery gate](../delivery/implementation-tasks.md#gate-recovery) · [W-007 · #200](https://github.com/aRustyDev/MaPi/issues/200)
- **W-008** · Repeat affected measurements with live Recovery, including the write-fence blackout, and prove one-writer cutover and reversal with the selected composition. Talos and MaPi release owners confirm the named adoption approver through #141 and record the edition, artifact, data revision, measured cohort and rollback owner. The Talos disposition feeds the separate MaPi rollout decision. [Release gate](../delivery/implementation-tasks.md#gate-production) · [Runtime adoption · #141](https://github.com/aRustyDev/MaPi/issues/141) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

## Local implementation evidence

The existing pinned native and workerd PoC passed the four-operation lifecycle and same-store SQLite checks. Offline W-006 scheduler tests and W-007 recovery models also passed. A new virtual cohort fixture exercises per-project saturation, exact-candidate and workload matching, reduced-cohort review and added Recovery overhead. [Cohort fixture results](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0013-local-evidence) Exact-candidate hosted capacity, replacement-primary proof and Production adoption remain open. [Local rerun and W-006–W-008 gate map](../../../../docs/reports/talos/adr-0013-evidence/index.md)
