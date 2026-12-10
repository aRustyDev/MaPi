---
status: accepted
scope: stage 0017 development rehearsal
qualification: open
date: 2026-12-09
---

# Transfer cohort and password continuity for the stage 0017 development rehearsal

## Transfer cohort

On December 9, 2026, the project decision-maker approved a versioned allowlist of two generated accounts owned exclusively by one project for the first rehearsal. One exercises password continuity and one exercises mandatory re-enrollment. Verify each account’s organization, project and stable source-to-destination identity mapping before admitting it. Quarantine a separate fixture with a conflicting mapping and exclude it from both transfers. Shared accounts are outside the cohort.

Use a generated account in a sibling project and another in a foreign organization as controls. Give the foreign control the same synthetic login identifier as a cohort member. Before transfer, verify each control’s owner, fresh sign-in and existing session. An independent generated observer repeats those checks after transfer and again after reversal. Ownership must stay unchanged, the same credential must still work, and the existing session must remain valid. Neither control may appear in the import, final delta or reversal. Record opaque references and results only.

## Password continuity

On December 9, 2026, the project decision-maker approved option A for allowlisted generated accounts with verified ownership. Preserve an existing password by importing its hash only when the source format, destination verifier behavior and security parameters are proven compatible on the pinned candidates. An incompatible or unverified credential requires password re-enrollment before destination sign-in. An identity ownership conflict stays quarantined.

Re-enrolling every account would simplify import and leave password continuity untested. The selected policy exercises both paths. Use separate generated accounts to demonstrate fresh sign-in with a compatible password and mandatory re-enrollment for an unproven credential. Reject old cohort sessions after transfer and reversal. Keep passwords and hash values out of the evidence.

## Planned reversal

On December 9, 2026, the project decision-maker approved a planned reversal for the first stage 0017 rehearsal. After the destination acknowledges a cohort member’s password change, an independent generated observer verifies a fresh destination sign-in with the changed password. A separate generated approver may then authorize the reversal. A missing acknowledgment or failed sign-in stops the reversal before authority moves.

Fence the destination writer and reconcile its acknowledged changes through the final watermark while the cohort is held. Reopening the original writer requires independent proof of both and a distinct reopen decision. Incomplete proof keeps the cohort held. After reopening, independently verify that the changed password works at the original owner, the superseded password fails, and old cohort sessions stay denied.

Stage 0017 requires the stage 0016 recovery receipt, a manifest verified against the approved scope, rollback controls and one-writer proof in both directions. Rehearsal qualification and production cutover approval remain open. [Stage 0017 SPEC](../../../../.agents/plans/kratos/phase/0017-cohort-cutover/SPEC.md) · [Transfer and reversal design](../../../../.agents/plans/kratos/adrs/0009-held-restore-and-one-writer-cutover.md)
