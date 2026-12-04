# 0017 · Technical specification

## Contract

Rehearse scoped identity import and one-writer authority transfer, including a clean reversal preserving acknowledged writes and denials. The stock session epoch and the MaPi fence scope are explicit. Moving data does not automatically transfer authorization or preserve valid legacy tokens.

## Scope and preconditions

Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal.

0016 recovery proof, approved synthetic cohort and mapping scope, reviewed credential continuity or re-enrollment policy, exact old/new candidate and rollback controls. Capture source/destination owner and schema, import manifest and quarantined conflicts, a durable final-delta watermark, both session epochs and a tested path for reversing one acknowledged destination change.

## Observable behavior

- Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.

## Denial and failure boundary

Simultaneous writers, dropped receipts, plaintext exposure, unreviewed hashes, stale active sessions or widening the eligible cohort prevents movement. No whole-tenant migration, schema widening, silently rehashing unsupported credentials, dual writers, or live cutover outside an independently authorized decision.

## Reference scenario

An identity conflict enters quarantine while a compatible allowlisted identity moves once. A later change is reconciled during rollback before a writer reopens.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
