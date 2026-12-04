# 0017 · Stage notes

## Known considerations

The stock session epoch and the MaPi fence scope are explicit. Moving data does not automatically transfer authorization or preserve valid legacy tokens.

## Concrete scenario

An identity conflict enters quarantine while a compatible allowlisted identity moves once. A later change is reconciled during rollback before a writer reopens.

## Watch for

Simultaneous writers, dropped receipts, plaintext exposure, unreviewed hashes, stale active sessions or widening the eligible cohort prevents movement.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

A conflict can remain quarantined. If writer exclusivity or acknowledgment reconciliation is uncertain, leave the cohort fenced and stop before reopening either side.

[#231](https://github.com/aRustyDev/MaPi/issues/231) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188)
