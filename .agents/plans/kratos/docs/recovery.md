# Acknowledgment, recovery and cutover

A successful identity or credential mutation acknowledges the transaction that changed the canonical Kratos identity, schema version, or credential state. Store the MaPi project mapping and retry receipt with the scoped committing operation, or demonstrate an equivalent durable reconciliation boundary. A lost response is ambiguous. A successful session start acknowledges durable session state with its expiry. A rejected transaction must issue no usable credentials. A courier enqueue acknowledges the Postgres record and that work is owed, while provider acceptance and delivery are separate observations.

For MaPi-originated logout, acknowledge only after persisting closed fence and durable scoped cleanup intent and recording the Kratos result or an explicit pending state on an available authority. If Kratos rejects or is unavailable, do not report successful Kratos revocation. The MaPi fence still denies use. A direct Kratos revoke commits to Postgres first. Live checks cause MaPi to close the fence before access or token release and reconcile cleanup through the owning service. A standalone offline JWT remains bounded by its own expiry. [Session ownership](assessment.md#e-09)

## Proposed recovery requirement

| Fault | Authority and requirement |
| --- | --- |
| Worker reset or Hyperdrive disconnect | PostgreSQL commits and the MaPi fence survive. Read live state on recovery. Replay eligible mutations using the same project-scoped key or reconcile their status. |
| Loss of one supported PostgreSQL primary with verified WAL/replica continuity | Choose a verified provider configuration that preserves acknowledged critical security commits. Target RPO is zero lost acknowledged password, disable and revocation mutations. Proposed RTO is ≤60 minutes from detection and fencing to checked reopen. Provider tier and WAL continuity are unresolved until the drill passes. |
| Stale PITR, lost recovery chain or lost fence/control authority | Keep the affected cohort fenced. Reopen only after restoring and verifying accepted security state, fresh session epoch, and single-writer ownership. Treat loss of the primary plus its recovery data as outside the proposed recovery guarantee. |

Critical drill. Take a verified backup. Acknowledge a later password change, session revocation and identity disable in a synthetic cohort. Hold redacted receipts in an independent test driver. Lose the isolated primary, recover through the selected PostgreSQL failover or backup and verified WAL tail, and compare accepted mutation versions, ownership, session state and credential acceptance. The new password for the changed account works, its former password fails, and the separately disabled account and revoked sessions remain denied. Force a missing recovery segment and confirm the operator cannot reopen. Preserve authority scope and a fresh session generation when changing the serving database. [Recovery issue](github-issues.md#w-010)

## Cohort cutover

Import a versioned allowlist of stable identities and verified address state with an idempotent owner binding. Quarantine conflicts. For the stage 0017 development rehearsal, preserve a generated account’s password only when source format, destination verifier and security parameters have been qualified. Require re-enrollment for an incompatible or unverified credential. [Approved rehearsal policy](../../../../docs/src/adrs/kratos/cohort-rehearsal-passwords.md) Freeze writes, apply and compare a final delta, close old session epochs, then admit the approved cohort with one writer. Reversal reconciles post-switch acknowledged identity mutations and preserves deny decisions before re-enabling a prior authority. [Cutover rehearsal](github-issues.md#w-011)
