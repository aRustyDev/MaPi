# 0014 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0014 — Conditional verification and recovery journeys.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0014-account-recovery/. Replay earlier evidence only when needed to verify this stage.

Scope
Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence.
Local and synthetic by default. External delivery depends on per-project journey, sender and recipient approval.

Run status at the reviewed snapshot
Ready to prepare · Prepare negative cases and cross-project fixtures locally alongside 0013, using synthetic code delivery. Hosted execution consumes the representative browser binding and 0013 sender proof.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0005 for local preparation · 0007 browser baseline and 0013 for adopted hosted journeys. Name a pre-provisioned account, two sibling projects sharing its organization, and a foreign organization with the same synthetic login identifier. For hosted proof record the project decision, retained browser asset, enabled route and approved delivery receipt.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

Failure criterion
Reusable recovery credential, user enumeration outside the approved policy, a valid old session after required revocation, unapproved provider use, or counting local smoke as hosted blocks the row.

Stop point
Keep an adopted invitation blocked if delivery is missing. Mark reset excluded only for a project without qualified recovery, with disabled route evidence. Hand each exact project/journey outcome to #143.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
