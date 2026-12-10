---
status: proposed
date: 2026-12-08
---

# ADR 0005 · Live Hydra release checks and durable close reconciliation

**Review owners** · Browser & Session, Control, Engine and Hydra issuer owners

**Bindings** · B06–B07, B12, B18–B21

## Context

A token can be minted while its response is still held. Kratos session closure can race release, and the caller can lose a reply after revocation or after a Workflow starts. Hydra already owns the issuer’s grant/release decision and its own race contract. [Hydra revocation ADR](https://github.com/aRustyDev/MaPi/blob/codex/hydra-microservice-design/docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md) · [Session checks](../delivery/roadmap/binding-matrix.md#b06)

## Decision outcome

Hydra calls Browser & Session for fresh scoped status over B06 and applies its own final release fence. Session DO records closure and cleanup intent. Control’s scheduled sweep pages pending closes by lane over B07, records durable intent, and starts or resumes the stable B20 reconciliation instance. Its authorized steps confirm canonical revoke at Engine over B12, reconcile any exact issuer/client/grant over B21, and settle the original intent over B07 using receipt references. Browser logout takes effect locally when the fence and intent commit. Upstream cleanup can remain pending. The reconciler keeps a missing owner receipt pending and preserves the closed fence after settlement. For a direct operator revoke, the serving pilot follows its approved primary-commit policy. The journaled profile requires both the Engine commit and its independent append receipt. [Acknowledgment classes](../../../../docs/src/kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix)

## Alternatives and trade-offs

A single best-effort notification can disappear between committing the close and starting the Workflow. Revoking every grant for a subject/client could close a healthy neighboring grant. The scoped ledger and sweep add readback and retained-state costs in exchange for bounded, recoverable cleanup.

## Consequences and qualification

Bind the composed routes and outcomes to the [logout receipt matrix](../../../../docs/src/kratos/service-contracts.md#logout-and-revocation-receipts). A locally closed handle can coexist with pending issuer cleanup. Hydra manages its own grant closure and logout acknowledgment. The private MVP proposal in [ADR 0015](0015-cross-owner-token-release-order.md) defines the behavior to qualify for a revoke after B06.

Hosted 0009 requires 0005, a pinned 0006 candidate, a signed browser baseline and Hydra #133. Exercise both race orders, a lost start, a lost settlement reply and a healthy same-subject/client neighbor. Unknown mappings stay pending. Remove fixture drivers after independent owner readbacks. Keep the sweep and pending intents through Workflow owner changes. [Control SPEC](../../../../docs/src/kratos/workers/control.md#mvp) · [Hydra gate](../delivery/implementation-tasks.md#task-hydra)
