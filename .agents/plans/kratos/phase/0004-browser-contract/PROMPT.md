# 0004 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0004 — Retained browser adapter.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0004-browser-contract/. Replay earlier evidence only when needed to verify this stage.

Scope
Project and Origin validation, method/path matrix, flow ownership, redirects, cookie and CSRF boundaries, accepted password flow and recovery from interrupted submit.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Carry forward · Reuse the local route matrix. A changed component, Origin rule or browser adapter can be replayed independently of hosted stages.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0001,0003. 0001 version ledger, 0003 owner contract, the verified @zitadel/components 0.7.0 standalone asset and independent local project fixtures. Record the retained component bytes and hash, two trusted origins, and separate cookie jars. Keep a stock control and capture both ends of an interrupted submit.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Both official component sign-ins create a session only in the correct scope, with the expected cookie and return behavior.
- Each negative route has a typed denial or controlled retry. No successful unauthorized release, unsafe redirect or unintended upstream dispatch occurs.
- For denied and interrupted flows, record the HTTP outcome, absence of a released usable cookie and fresh-flow recovery. Track unreleased stock sessions after an admission change separately under #306.

Failure criterion
An open redirect, cross-project cookie or flow acceptance, reused interrupted flow, unexpected admin forwarding or an unpinned frontend asset blocks handoff.

Stop point
Hand off the local route contract. Refer any backing-session cleanup gap to #306 before claiming that stronger property.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
