# 0017 · Product requirements

## Outcome

Rehearse scoped identity import and one-writer authority transfer, including a clean reversal preserving acknowledged writes and denials.

## In scope

Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal.

## Out of scope

No whole-tenant migration, schema widening, silently rehashing unsupported credentials, dual writers, or live cutover outside an independently authorized decision.

## Release criteria

- [ ] Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- [ ] Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- [ ] An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Redacted cohort manifest, rehearsed reversal record, single-writer timing and handoff constraints for 0018.

## Disposition

A conflict can remain quarantined. If writer exclusivity or acknowledgment reconciliation is uncertain, leave the cohort fenced and stop before reopening either side.

[#231](https://github.com/aRustyDev/MaPi/issues/231) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188)
