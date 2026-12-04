# Talos authority and evidence boundaries

## Admission order

Trusted origin → project/tenant resolution → scoped Talos verification → required key scope → scoped Keto decision → final key generation and owner route fence → handler. An untrusted header, tenant hint or raw key does not own project selection. A generation checked earlier is insufficient for a held request at the final gate.

## Lifecycle state

The project Durable Object owns current key rows and scoped replay metadata. Authorize Admin mutations under the dedicated lifecycle grant. An ambiguous reply is a receipt/reconciliation problem. Keep raw secrets restricted to the original issue or rotate delivery. Generation-tagged maintenance cannot renew eligibility. In production, recover through the approved off-primary authority and one-writer generation fence.

## Evidence scopes

| Boundary | Evidence to carry forward | Change that invalidates it |
| --- | --- | --- |
| Upstream and local implementation | Source pin, route/SDK matrix and Wasm and toolchain manifest | Source, overlay, client, adapter or build change affecting the contract |
| Hosted functional | Live role versions, scope/bindings, negative cases, separate lanes and zero rejected effects | Drift in version allocation, namespace ownership, binding graph, credential rules or scope |
| Public attestation | Approved canonical #198 OWNER line authenticating the protected raw qualification bytes | Candidate or qualification/provenance change, ambiguous/wrong commenter or issue state |
| Hosted load | Pinned pre/postflight and continuity, approved profile/window, complete workload and cleanup | Deployment drift, changed schedule, missing telemetry or unverified fixture reconciliation |
| Production recovery | Recoverable preceding acknowledgment, verified log head, surviving key epoch, writer and generation | Changed fault model, unresolved authority, incomplete log or unverifiable lineage |

## Original plan sources

- The existing eight work IDs and native dependencies are listed in the repository issue index. The four original capability IDs C-001 through C-004 and four feature IDs F-001 through F-004 are preserved as cross-references. [Original issue index](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/github-issues.md) · [Capabilities](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/CAPABILITIES.md) · [Features](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/FEATURES.md)
- The prior roadmap and qualitative feasibility sources establish wording, build seams and ownership. [Existing Talos engineering plan](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/PLAN.md) · [conversion-map.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/conversion-map.md) · [assessment.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/assessment.md) · [Pinned Talos source specification](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/source-spec.md) · [Talos recovery protocol](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/recovery.md)
- Existing evidence has different pins and scopes. For qualification compare the exact manifest and underlying counters. [talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [talos-private-staging.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-private-staging.md) · [talos-machine-staging-preparation.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-machine-staging-preparation.md) · [talos-admission-runner.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-admission-runner.md) · [talos-local-memory-profile.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-local-memory-profile.md)

## Capability and feature crosswalk

| Existing ID | Primary fenced coverage | Qualification handoff |
| --- | --- | --- |
| C-001 · pinned release and route conformance | W-001, W-002, W-003 | Stable wire contract and reproducible artifact |
| C-002 · project-scoped authority | W-001 through W-008 as listed in the workstream index | Current authority and evidence retained at each boundary |
| C-003 · authorization and observability | W-005, W-006, W-008 | Zero-effects admission proof, actual measurements, and release redaction |
| C-004 · lifecycle fence and recovery | W-006, W-007, W-008 | Sustained held-revoke proof, sealed primary replacement and rollback |
| F-001 · issued-key lifecycle | W-001, W-002, W-007, W-008 | Atomic transitions, original-owner receipts and one-writer survival |
| F-002 · inventory | W-001, W-003 | Scoped metadata and pinned pagination |
| F-003 · machine request | W-004, W-005, W-006, W-007, W-008 | Expiry and revoke gates through controlled release |
| F-004 · expiry, last-used and operations | W-004, W-006, W-007, W-008 | Delayed-work control, qualified operations and recovery |

[Stage index](../phase/INDEX.md) · [Existing feature and capability sources](#original-plan-sources)
