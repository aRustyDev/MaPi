---
status: accepted
date: 2026-12-04
---

# Talos ADR 0008 · Qualification tied to the serving deployment

**Decision scope** · On December 4, 2026, aRustyDev approved the workload for private synthetic staging. Run #199 on the exact #198 deployment after #195 and #198 pass.

Bind integrated admission and capacity evidence to the same served Worker versions, namespaces, bindings and synthetic projects. W-005 qualifies the credential and failure matrix. Its verified OWNER commitment identifies the exact candidate for W-006. A prior build’s commitment or an offline measurement cannot qualify a changed serving path. [Candidate commitment rules](../../../../.agents/plans/talos/phase/0005-hosted-admission/spec.md) · [Evidence and its reuse limits](../../../../.agents/plans/talos/refs/mvp-evidence.md)

The approved W-006 profile uses 10,000 synthetic keys across two projects, 100 scheduled verifications per second for 30 minutes and a 70/30 request split. Verify fresh and held denials, absence of rejected effects, and durable audit with tracing off alongside the capacity measurements. A smaller release cohort requires an explicit decision on its measured results. Approval of the workload establishes what to run. Capacity acceptance and production release remain separate gates. [Owner’s workload decision](https://github.com/aRustyDev/MaPi/issues/145#issuecomment-7402681393) · [W-006 acceptance criteria](../../../../.agents/plans/talos/phase/0006-capacity-and-redaction/spec.md)
