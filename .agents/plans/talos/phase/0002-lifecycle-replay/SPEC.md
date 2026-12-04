# W-002 specification · Lifecycle and trusted Admin replay

C-001, C-002, F-001 · [#195](https://github.com/aRustyDev/MaPi/issues/195)

## W-002-A · Prove transactional lifecycle and replay

The Talos project Durable Object owns issue, rotate and revoke. Plaintext is visible only on the original successful issue or rotate response.

**Observable contract**

- Exact same-owner replay is metadata-only with one effective commit. Other principals cannot recover it.
- Exactly one successor survives successful competing rotations. Rollback preserves consistent predecessor/successor state.
- Acknowledged revoke and zero-overlap predecessor denial persist across restart. Repeated fresh revoke follows the pinned contract.
- Identify one winning rotation, a single effective mutation for ambiguous replies, durable redacted receipts after restart and terminal old-key denial.

**Negative cases**

- A second secret, an unauthorized receipt, dual active successors, unexpected commit or stale allow fails.

**Example** An ambiguous rotation receipt identifies the existing successor. An operator uses the approved re-key process if the original secret is unavailable.

Local lifecycle and race matrix with redacted receipt evidence. [Stage plan and prompt](prompts/goal-a-prove-lifecycle-atomicity.md)

## W-002-B · Review the dedicated Admin grant and route

A valid browser session or permission to list Admins does not grant Talos lifecycle operations. The approved private path uses a dedicated project-scoped Keto lifecycle grant.

**Observable contract**

- A dedicated grant is required for each supported action. Missing, stale or mis-scoped authorization produces zero lifecycle mutations.
- Evidence and control entrypoints remain inaccessible to ordinary Admin and machine callers.
- Read each lifecycle action and receipt under its own scoped permission. A stale grant, another subject and an evaluator failure cannot mutate or disclose receipt metadata.

**Negative cases**

- Session-only allow, listing-grant reuse, principal substitution, leaked receipt metadata or unguarded ambiguous intent fails.

**Example** An Admin who can list Admins but lacks the lifecycle grant receives a deny for Talos issue and receipt recovery.

Scoped authority map, grant matrix and reviewed hosted replay prerequisites. [Stage plan and prompt](prompts/goal-b-review-admin-authorization.md)

## W-002-C · Verify hosted trusted Admin response loss

Use real synthetic Admin sessions and the dedicated project-scoped lifecycle grant on the approved isolated hosted profile.

**Observable contract**

- Real scoped Admin replay identifies the same committed operation, reveals no repeated secret and preserves deny after revoke.
- Journals prove retirement and grant removal. Protected before/after versions match.
- After socket loss, recover issue ID and Location without a secret, retain exactly one rotation successor, and observe 409 and verification denial on repeat revoke. Verify one measured success audit per operation, session logout, key retirement and grant withdrawal.

**Negative cases**

- Unexpected permission success or repeated disclosure fails the contract. A stale deployment, missing case or unresolved fixture leaves qualification on hold.

**Example** If a relay dies after issuing a key, recover the original audited intent through the same approved scope before considering another issue.

Hosted replay record, private cleanup journal and sanitized disposition. [Stage plan and prompt](prompts/goal-c-hosted-admin-replay.md)
