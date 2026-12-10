---
status: accepted
scope: next private MVP capacity candidate
qualification: open
date: 2026-12-08
---

# Kratos ADR 0006 · Stock WhoAmI and the optional scoped Reader

## Decision outcome

On December 8, 2026, the project decision-maker approved option A for the **next private MVP capacity candidate**. Use stock Kratos WhoAmI with the existing `highest_available` assurance policy on both project lanes. Defer the optional Reader. Its B23 Reader call, B24 database read and B29 cookie verifier stay outside this candidate’s serving path.

Instrument the stock candidate to distinguish session-read cost from password verification, database work and Go/Wasm memory use. Revisit the Reader as a separate candidate choice if the measurements identify session reads as a limiting cost. To qualify Option 1 for enrolled shared accounts, demonstrate that every enabled access path denies access when it cannot verify current membership, credential epoch and reset state. [Sibling reset proposal](../../../../.agents/plans/kratos/adrs/0014-sibling-project-password-reset.md#recommended-direction)

## Context

Two earlier 45-second hosted preflights hit memory limits and failed all 80 browser sign-ins. Neither established what share of the failure came from WhoAmI. Those results belong to their original builds. Stock preserves the current session policy and cookie-key custody while the team diagnoses the candidate. [Capacity evidence](../../../../.agents/plans/kratos/phase/0010-capacity-readiness/SPEC.md#contract)

## Alternatives and trade-offs

Option B would select a private Reader for qualification. Browser & Session would call a separate cookie verifier on B29 and pass the verified digest and scoped IDs to the Reader on B23. Only the verifier would hold the cookie-key ring. B24 would provide a cache-disabled connection and an execute-only routine on the current primary. Browser & Session would recheck its local fence and expiry before release.

The Reader could reduce read cost but introduces a service with key custody, a database routine and a set of versions that must roll back together. Under that design, only explicit unsupported proof allows per-call fallback to stock. An invalid cookie or unavailable B29 ends the check before B23. Stale generation, inactive session or an unavailable primary denies release. [Reader design](../../kratos/workers/live-session-reader.md#reader-compatibility-qualification)

## Consequences and qualification

**Hosted capacity qualification remains open.** Pin and instrument the corrected stock candidate. Stage 0010 must pass the full 45-second two-lane preflight with complete accounting, unchanged stock Argon2, immediate scoped revocation and a healthy neighbor. A passing preflight unlocks the 30-minute stage 0011 workload on the same serving versions, assurance policy and read path. [0010 acceptance](../../../../.agents/plans/kratos/phase/0010-capacity-readiness/SPEC.md#observable-behavior) · [0011 acceptance](../../../../.agents/plans/kratos/phase/0011-sustained-capacity/SPEC.md#observable-behavior)

If a later decision selects the Reader, record the B29 deployment owner and key custodian, the private target and caller grant, lane-scoped key versions, rotation overlap, retirement conditions and compatible B23/B24 versions. Before that candidate’s preflight, prove stock parity on both lanes, denial when B29 is unavailable and rollback to stock with target denial and neighbor success. Repeat parity after restore, schema change or transfer. [B29 custody gate](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b29-gate) · [Reader task](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-reader)
