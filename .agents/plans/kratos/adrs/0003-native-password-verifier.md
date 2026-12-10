---
status: proposed
date: 2026-12-08
---

# ADR 0003 · Engine-only native password verification

**Review owners** · Engine and Password Verifier owners

**Bindings** · B09–B10

## Context

Imported hashes carry their encoded algorithm parameters. A runtime change that weakens those parameters or confuses an unavailable verifier with a password mismatch changes login behavior. Private staging already selected stock native Argon2. This record covers the proposed service boundary and its promotion. [Stage baseline](../AUTH.md) · [Verifier SPEC](../../../../docs/src/kratos/workers/password-verifier.md#stage-specifications)

## Decision outcome

Engine alone calls the private verifier to compare or generate. Only the verifier binds the native Container DO. Bound input, concurrency and deadline, restrict egress and keep the password and selected hash in request memory during that call. Engine retains the encoded hash in its own SQL transaction. Compare returns match, mismatch or unavailable. Cancellation, overload and native failures deny issuance and stay distinguishable from a wrong password in diagnostics. Generate returns the encoded hash on success. Preserve the public login response against account enumeration.

## Alternatives and trade-offs

Running Argon2 in the Engine isolate avoids a service call but couples authentication cost to the memory budget of the SQL owner. Moving the credential store to the verifier would give a compute-only service durable access to identities. The native boundary preserves stock compatibility and adds a resource-limited dependency.

## Consequences and qualification

Compare stock and generated hashes at unchanged cost in both PoC Engine profiles. Verify cancellation, overload and failure without session issuance. At MVP measure the exact image and Engine under the full 0011 workload. Drain old calls and retain support for persisted hash formats through image rollback. [Binding gates](../delivery/roadmap/binding-matrix.md#b09-gate) · [Verifier qualification](../delivery/tasks/production.md#task-production-password-verifier)
