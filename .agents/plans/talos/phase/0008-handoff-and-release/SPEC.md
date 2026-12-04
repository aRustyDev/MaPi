# W-008 specification · Authority handoff and release decision

C-002, C-003, C-004, F-001, F-003, F-004 · [#201](https://github.com/aRustyDev/MaPi/issues/201)

## W-008-A · Rehearse fenced cutover and rollback

Only one project authority can admit lifecycle writes across cutover, and rollback still accounts for acknowledgments made after handoff.

**Observable contract**

- Both directions prove one authorized writer and preserve every scoped acknowledgment, revoked key, retained permission and independent project boundary.
- An unverified transfer leaves admission unavailable. Rollback preserves terminal state and audit history.
- Reject stale rollback, resolve the admitted mutation exactly once and require fresh authorization for queued checks. Verify one writer, highest acknowledged generation and preserved audit in each direction.

**Negative cases**

- A stale or dual writer, missing mutation, lost revoke, unverifiable rollback or public exposure blocks handoff.

**Example** A revoked key after cutover still denies if authority rolls back after reconciliation and a new generation.

Rehearsal timeline, protected authority/rollback evidence and unresolved gap list. [Stage plan and prompt](prompts/goal-a-rehearse-cutover-and-rollback.md)

## W-008-B · Record the Talos release go or hold

Talos hands evidence to the combined MaPi release. #131/#152 own port and ingress, while #185/#188/#189 own wider readiness and rollout decisions.

**Observable contract**

- A current named-owner disposition links the exact build and sufficient evidence to every Talos gate and sends unresolved release dependencies to their owners.
- A Talos GO has no missing required evidence, and broader release authority stays with the MaPi program.
- Link every Talos release gate to an exact artifact and accountable owner. Record any blocker and who can clear it.

**Negative cases**

- Unowned rollback, stale scope or pin, incomplete evidence or publication without authority makes the result HOLD.

**Example** A Talos go with an approved cohort can become an input to #189. The broader rollout has its own decision.

Release go/hold memo, redacted approval record and MaPi handoff. [Stage plan and prompt](prompts/goal-b-record-release-go-or-hold.md)
