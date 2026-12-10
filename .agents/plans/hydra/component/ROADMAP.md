# MaPi Hydra conversion roadmap

Deliver the Hydra OAuth2/OIDC issuer as a component of MaPi. The MVP candidate runs pinned Hydra OSS in one SQLite-backed Durable Object per issuer. MaPi retains the ZITADEL frontend and uses Nextgen as the session authority. [MVP implementation plan](../phase/02-mvp/sqlite-issuer.md)

1. [Hydra Phase 0](../milestone/00-poc.md) records the completed functional spike and accepted adoption decision.
2. [Hydra Phase 1](../milestone/01-prototype.md) qualifies the private issuer integration and makes the selected candidate's evidence traceable.
3. [Hydra Phase 2](../milestone/02-mvp.md) qualifies the hosted bearer profile across isolated projects and independent relying parties. Exit requires H17 conformance and H18 operational evidence on identical serving versions.
4. [Hydra Phase 3](../milestone/03-production.md) verifies recovery, emergency key retirement, cutover and rollback. It produces an issuer-specific handoff for the application roadmap.

The [December 8 dispatch](../phase/INDEX.md) scopes H10–H12 to the accepted opaque Stage pair and retains the H13/H14 hold. The [ADR review follow-up](../delivery-roadmap/index.md#adr-review-decisions-and-qualification-order) records local-only H16 dispatch, permanent invalidation on client re-enrollment and the RC1 scoring allocation. The H16 and H17 qualification receipts remain outstanding.

Kratos owns the separate identity/session replacement track, Keto owns authorization, and Talos owns API keys. ZITADEL-only issuer planning is historical for this lane. Keep cross-component dependencies as interface expectations while the later application roadmap assembles the release. [Engineering plan](PLAN.md) · [Existing MaPi work](../docs/existing-work.md) · [New Hydra work](../docs/github-issues.md)

## Phase 2 qualification evidence

| Decision | What the component reviewer needs |
| --- | --- |
| **I11 placement**, if adopting a variant | A separate run ID, the two arm manifests and 12 ENROLL-04 results. Native A and variant B each need six witnessed passes covering code exchange, refresh and canonical GET UserInfo in both clear-first and decision-first order. Record final active B05 and policy order, then compare Issuer’s T08 release count or U05 read verdict with independent evidence of what the caller received. GET must have zero authorization writes. Adoption also requires the remaining I11 guardrails. [Placement ledger](../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#i11-placement-evidence) |
| **H18 release**, for every selected signed pair | A separate #135 release window with 97 scheduled observations, including 12 healthy sequential refreshes. Exclude I11 trials from release counts and latency. For each refresh require the original rotation and final Issuer release decision and count, plus the caller’s HTTP or transport outcome and full-body RC1 verdict under the same ID. A lost reply fails delivery even after a confirmed release. Stop the chain and reconcile the original attempt. [Release score sheet](../../../../docs/src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload) · [#135 tracking](../docs/existing-work.md#issue-135) |

Missing I11 results or unproven order leave placement inconclusive. A clear-first credential release or subject disclosure vetoes adoption. A deferred or inconclusive trial leaves the independently qualified native pair eligible for H18. An adopted variant needs all 97 release observations on its own signed pair. Join the H18 workload, incident and operator evidence to H17 before accepting the MVP. [Milestone exit criteria](../milestone/02-mvp.md#exit-gate)
