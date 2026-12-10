---
status: proposed
---

# Talos ADR 0017 · Independent telemetry and diagnostic archive

**Decision question** · Which production signals, independent checks and archive policy give operators diagnosable failure evidence without exposing protected request data?

**Scope and owner** · All deployed Talos Workers and required gauge producers. Observability owns publication and monitoring, each service owns readiness, and Security and cost owners review archive access and retention. The named production policy approver is open. Transaction-local audit has its own contract. [ADR 0007](0007-transactional-audit-and-export.md) · [Telemetry runbook](../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation)

**Decision order** · Prepare the telemetry and independent observer in parallel with ADR 0014. Settle redaction, protected access and candidate attribution before the W-006 window. Approve the Production settings before W-008 enablement. [Roadmap decision order](../ROADMAP.md#adr-decision-order)

## Proposal and rationale

Recommend structured terminal outcomes at full coverage, independent expected probes, and a script- and field-allowlisted Logpush archive in private R2 for each environment. Use Issues and version metadata. Compare expected, observed and archived probes to tell an idle Worker from a missing producer or an archive outage. Keep lifecycle audit independently readable with tracing off. Use the proposed 100% tracing for controlled Stage/Dev runs and treat 10% Production tracing as a starting estimate to review after measurement. Archive retention proposals are 30 days Production and seven days Stage/Dev. [Telemetry runbook](../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation) · [F14 flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/control-and-evidence.md) · [Disclosure boundaries](../../../../docs/diagrams/talos-cloudflare/flow-analysis/data-and-security.md#boundaries-and-failure-behavior)

## Alternatives and consequences

- Use provider logs and Issues alone. This reduces copies and operational overhead and shortens the independent evidence window.
- Archive only bounded production canaries and aggregates. This reduces storage and exposure and makes rare candidate-specific failure analysis less precise. Independent probes still detect missing observations.

## Before approval

- **W-006 preflight and observation** · Observability and service owners agree the event allowlist, protected access, release attribution and expected probe schedule. Live observation waits for matching W-005-D and the approved window. Verify healthy idle behavior and exercise TEL-1 and TEL-2 firing and clearing on the exact candidate for each deployed Worker and required producer as applicable. Record owner, query and action for each alert. Verify redaction with synthetic sentinels and read durable lifecycle audit with tracing off. [Observability task](../delivery/implementation-tasks.md#task-observability) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199)
- **W-008 Production enablement** · Measure volume, delivery lag, cost and diagnostic coverage. Observability and service owners supply the evidence. Security and cost owners review archive access, allowlist, sampling and retention. Name the Production policy approver and record the settings they authorize. Recheck role alerts and archive delivery on the exact release. [Qualification gates](../../../../docs/src/talos/stateful-release.md#qualification-gates) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

## Local implementation evidence

The pinned telemetry tools passed synthetic collector checks for parser behavior, redaction summaries and version/window attribution. The local monitor fixture also distinguished a missing producer heartbeat from archive delivery failure and verified three-probe clearing, candidate attribution and redaction. The hosted monitor, Logpush delivery and Production policy approvals remain open. [Monitor fixture and W-series handoff](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0017-local-evidence) [Rerun and gate evidence](../../../../docs/reports/talos/adr-0014-0017-evidence/index.md#adr-0017-gates)
