---
status: proposed
date: 2026-12-08
---

# ADR 0001 · Public Edge and private service bindings

**Review owners** · Edge, Control and release owners

**Bindings** · B01–B03, B18–B20

## Context

The retained frontend needs one stable origin while private browser, credential and operator capabilities change independently. The PoC exercises stock HTTP. Prototype and private MVP use fixed private ingress. The private staging approval already limits the hosted surface. [Staging authority](../AUTH.md) · [Routing contract](../delivery/roadmap/binding-matrix.md#b01)

## Decision outcome

Expose only Edge to public HTTPS in the production target. Behind it run private Browser & Session, Engine, Password Verifier, Courier and Control, with a private Reader only for an approved profile. Edge admits the reviewed origin, path and method, resolves the lane through B02 at Control, then forwards on B03. Browser & Session independently resolves the current scope and generation at Control over B02 before acting. Qualify both callers against Control’s B19-backed registry before replacing private ingress. The `kratos.release` Flagship setting may choose among compatible, prebound targets in that environment. Pin assets and selection for the flow. Control retains writer-generation authority. Operator access uses a separately authenticated private B18 channel.

## Alternatives and trade-offs

A single routed Worker would place public request handling alongside mutation and provider credentials. Arbitrary target selection from a flag would widen the set of reachable owners. Fixed private ingress remains a viable baseline and rollback target while public composition is qualified.

## Consequences and qualification

The split adds RPC compatibility and release coordination. Carry trusted scope and generation in versioned contracts, deduplicate mutations by operation and read back the original owner after a lost reply. In milestone 0018, exercise mixed versions, route parity and compatible asset rollback. Retire the prior composition only after flows, retries and rollback references drain. The public cohort needs its own decision. [Edge SPEC](../../../../docs/src/kratos/workers/edge.md#production) · [Service contracts](../../../../docs/src/kratos/service-contracts.md#shared-envelope-and-results) · [Composition gate](../delivery/implementation-tasks.md#gate-composition)
