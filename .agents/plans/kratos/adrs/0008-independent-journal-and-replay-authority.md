# ADR 0008 · Independent acknowledgment evidence and Engine-only replay

## Decision outcome

For the first stage 0016 development rehearsal, PostgreSQL fences covered writes at commit. An old-generation writer cannot commit after the fence takes effect. Engine reconciles earlier commits through the journal seal. [Approved rehearsal decision](../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#decision-outcome)

The same rehearsal keeps generated key versions in a separate development key service. The restoring Engine receives access scoped to the approved restore operation. [Development key decision](../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#development-recovery-key-service)

## Consequences and qualification

Recovery qualification remains open. Verify both orderings on the pinned database and independently reconcile the journal before any reopen decision. [Stage 0016 fence criteria](../phase/0016-recovery-failover/SPEC.md#database-write-fence) · [Journal and replay design](../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#journal-and-replay-design) · [Qualification gates](../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#consequences-and-qualification)
