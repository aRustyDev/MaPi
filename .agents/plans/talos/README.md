# MaPi Talos fenced workstream plans

**Current dispatch** W-005-D private commitment review, W-006-A local load preparation and W-006-C offline observation planning can run in parallel. [Stage-by-stage readiness](phase/INDEX.md) · [MVP evidence used](refs/mvp-evidence.md)

This package turns the eight existing Talos workstreams into **21 standalone Markdown stages**. Each stage contains context, goals, non-goals, prerequisites, steps, an example, acceptance and failure criteria, a stop point and a copyable agent prompt. This is a planning and handoff package dated December 4, 2026.

[Browse individual stages](phase/INDEX.md) · [Read the program plan](PLAN.md) · [Check authorizations](AUTH.md)

- [W-001 · Provenance and wire contract](phase/0001-provenance-and-wire-contract/PLAN.md) · [#194](https://github.com/aRustyDev/MaPi/issues/194) · PoC
- [W-002 · Lifecycle and trusted Admin replay](phase/0002-lifecycle-replay/PLAN.md) · [#195](https://github.com/aRustyDev/MaPi/issues/195) · Prototype
- [W-003 · Project-scoped inventory and cursors](phase/0003-scoped-inventory/PLAN.md) · [#196](https://github.com/aRustyDev/MaPi/issues/196) · Prototype
- [W-004 · Expiry and maintenance fencing](phase/0004-expiry-and-maintenance/PLAN.md) · [#197](https://github.com/aRustyDev/MaPi/issues/197) · Prototype
- [W-005 · Integrated admission and exact deployment proof](phase/0005-hosted-admission/PLAN.md) · [#198](https://github.com/aRustyDev/MaPi/issues/198) · MVP
- [W-006 · Hosted capacity, freshness, and redaction](phase/0006-capacity-and-redaction/PLAN.md) · [#199](https://github.com/aRustyDev/MaPi/issues/199) · MVP
- [W-007 · Replacement-primary recovery](phase/0007-replacement-primary-recovery/PLAN.md) · [#200](https://github.com/aRustyDev/MaPi/issues/200) · Production
- [W-008 · Authority handoff and release decision](phase/0008-handoff-and-release/PLAN.md) · [#201](https://github.com/aRustyDev/MaPi/issues/201) · Production

## Relationship to existing plans

The requested destination is `mapi/.agents/plans/talos/`. The existing roadmap remains the source for W-001–W-008, the F/C mapping and issue dependencies. This package adds execution fences and keeps those IDs. Source snapshot MaPi `a96b87ca140c94911a764d72041d80c1b0745ff6`. Verify current branch, issue state and live profile before execution. [Existing Talos roadmap](https://github.com/aRustyDev/MaPi/tree/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos)

A heading marked evidence exists refers to the cited artifact. It does not automatically close its tracker or qualify a different deployment. A completed review or document is not authorization to deploy, publish or run the next stage.

## How to use

Open the [index](INDEX.md), select a workstream, then open its first ready stage. The source repo and protected staging artifacts remain where their owners maintain them. The package contains links and sanitized context. Use the Markdown files individually or extract the archive from the MaPi repository root.
