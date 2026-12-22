---
status: accepted
date: 2026-12-22
---

# Talos ADR 0018 · Registry lifetime and durable authorization

The Talos qualification owner approved this criterion for W-005-D and W-006 on 2026-12-22. The exact deployment and workload requirements of ADR 0008 remain in force. [Admission and commitment #198](https://github.com/aRustyDev/MaPi/issues/198) · [Capacity #199](https://github.com/aRustyDev/MaPi/issues/199)

## Decision

Allow the Registry process to be reconstructed only when both projects independently report the same reconstruction and both authority owners stay live throughout. Require continuous authorization and complete traffic accounting. Keep separate verdicts for strict process lifetime, durable authorization and traffic. Always retain the original strict exit code and history, including missed slots. Do not poll or add keepalives to prevent reconstruction.

An instance can be replaced without a change in authority. Conversely, an unchanged boot identifier alone cannot establish permission continuity. Require all of the following on the same serving candidate and observation window.

- Authenticate source, artifacts, serving versions, bindings, namespaces, projects and policy revision against the protected deployment and exact OWNER commitment.
- Read independent before and after evidence from both owners. Verify boot identity, generation, routes, schema, alarm state and lifecycle audits. Follow every archive page and check the audit interval for gaps, duplicates or changes outside the expected operations. Connection-local SQLite counters cannot establish continuity across boots.
- Exercise valid and invalid requests, fresh and held denials after revoke, dependency failures and post-drain recovery. Require zero stale allows and zero unauthorized effects.
- Account for each scheduled arrival through drain. Any miss, unexplained result or missing evidence fails the affected window. A later repeat has its own verdict.

## Consequences

A restarted authority owner, disagreeing boot reports, unverified readback or unexpected state change blocks acceptance. Preserve the failure, restore independent visibility and rerun the affected checks. A changed composition requires fresh qualification. Earlier failed runs retain their verdicts.

The local comparator supplies diagnostic evidence only. W-005-D still requires independent protected archive and deployment verification. Hosted W-006 requires that handoff, an approved window and a separate preflight. Its full profile remains 10,000 keys across two projects, 70/30 traffic, 100 verifications per second for 30 minutes, 180,000 slots, warm p95 at most 150 ms and at least 25% memory headroom. This approval grants no hosted execution, reduced cohort or release.
