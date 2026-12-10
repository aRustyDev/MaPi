# 0017 · Technical specification

## Contract

Rehearse scoped identity import and one-writer authority transfer, including a clean reversal preserving acknowledged writes and denials. The stock session epoch and the MaPi fence scope are explicit. Moving data does not automatically transfer authorization or preserve valid legacy tokens.

## Scope and preconditions

Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal.

Require the 0016 recovery receipt, a manifest verified against the approved transfer cohort, pinned source and destination candidates, and approved rollback controls. Record each owner and schema, the redacted import manifest and quarantined conflicts, the final-delta watermark, and both session epochs.

### Transfer cohort

Only two allowlisted generated accounts may move. Verify that both belong exclusively to the same project and that each stable source identity maps to the intended destination owner in that scope. Exercise one account on each credential path below. Keep a separate mapping collision quarantined on both legs. Exclude shared accounts.

Use a sibling-project account and a foreign-organization account as controls. The foreign account shares a synthetic login identifier with a mover. Compare the imported and reversed account sets with the allowlist. For each control, an independent generated observer verifies the same owner, fresh sign-in with its original credential and continued use of its pre-transfer session before the move, after the move and after reversal. Any change to a control fails the rehearsal. [Approved rehearsal scope](../../../../../docs/src/adrs/kratos/cohort-rehearsal-passwords.md#transfer-cohort)

### Credential qualification

For the stage 0017 development rehearsal, use generated accounts with verified ownership. One account must prove a fresh destination sign-in with its existing password after verifying compatibility of the hash format, verifier behavior and security parameters. For an incompatible or unverified credential, verify that the imported account cannot sign in until re-enrollment completes and that its newly enrolled password works. Keep a mapping collision quarantined. Record credential format, policy and verification results using opaque account references. Omit passwords and hash values.

### Planned reversal

1. Change a cohort member’s password at the destination and capture the acknowledgment. An independent generated observer must then verify a fresh destination sign-in with the changed password. Missing acknowledgment or failed verification stops the reversal.
2. A separate generated approver authorizes reversal after that readback. Hold the cohort, fence the destination writer and reconcile its acknowledged changes through the final watermark. Keep the cohort held if either writer exclusivity or reconciliation cannot be verified.
3. Record a distinct reopen decision before enabling the original writer. Independently verify fresh sign-in there with the changed password, denial of the superseded password, denial of pre-transfer and pre-reversal cohort sessions, and continued access for the controls.

Preserve the ordered redacted acknowledgment, sign-in result, authorizations and post-reversal checks. Production cutover remains open. [Approved development reversal trigger](../../../../../docs/src/adrs/kratos/cohort-rehearsal-passwords.md#planned-reversal)

## Observable behavior

- Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- Demonstrate both credential paths and preservation of every acknowledged scoped change on reversal. Keep the cohort fenced if reconciliation is incomplete.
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
