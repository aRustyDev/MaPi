# ADR 0013 · Recovery journal deployment and administrative isolation

## Decision outcome

The first stage 0016 rehearsal covers loss of one PostgreSQL primary. The private journal has separate release permissions and the shared account administrator remains trusted. [Canonical rehearsal decision](../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md#decision-outcome)

## Selected direction

The journal alone binds JournalState. The restoring Engine reads sealed replay pages. [Deployment and custody boundary](../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md#selected-direction)

## Open qualification gates

Recovery qualification remains open. Verify actual grants, independent custody and restore evidence before any checked reopen. [Required evidence](../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md#open-qualification-gates)
