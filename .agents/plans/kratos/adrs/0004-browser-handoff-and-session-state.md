---
status: proposed
date: 2026-12-08
---

# ADR 0004 · Retained frontend, one-use handoff and session fences

**Review owners** · Browser & Session and Engine owners

**Bindings** · B03–B05, B08

## Context

The retained ZITADEL frontend expects particular redirects, cookie attributes, flow errors and CSRF behavior. Kratos owns a stock session while MaPi also needs an origin-bound flow and an immediately closable app handle. Exchange crosses two DOs and SQL. [Browser wire contract](../../../../docs/src/kratos/service-contracts.md#browser-and-session-wire-behavior)

## Decision outcome

Use Browser DO for the scoped flow alias, nonce, handoff digest and protected flow jar. Session DO owns handle/continuation digests, protected session jar or reference, epoch, close fence and cleanup intent. Engine commits canonical session/device state. Release a handle only after the one-use exchange and required commits succeed. Capture the identity epoch before credential submission. Check the scoped identity and epoch against fresh WhoAmI before minting a continuation. On exchange, consume it once under the correct nonce and recheck the live session and local fence before release. An ambiguous submit or partially consumed handoff requires owner readback or a fresh flow. Close the local fence and persist intent atomically on logout.

## Alternatives and trade-offs

Passing stock cookies directly to the app would expose upstream bearer material and distribute revocation checks across callers. Treating the two DOs as a single transaction would allow a partially completed exchange to appear usable. The adapter takes on expiry, retry and key-retention work to keep that boundary explicit.

## Consequences and qualification

Milestones 0004–0005 require two origins, a foreign owner, copied-flow and CSRF denial, no usable handle on partial exchange, and immediate denial after revoke with a healthy neighbor. Pin the hosted frontend before applying that evidence to the pilot. One-time invitation activates the existing provisioned identity. Settings-only reset applies only to eligible projects and requires sibling-session invalidation. [Browser SPEC](../../../../docs/src/kratos/workers/browser-session.md#prototype) · [Adopted account journeys](../phase/0014-account-recovery/spec.md) · [Binding matrix](../delivery/roadmap/binding-matrix.md#b04)
