# 0009 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0009 — Hosted Hydra grant lifecycle.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0009-hydra-grant-lifecycle/. Replay earlier evidence only when needed to verify this stage.

Scope
Trusted authorization-code/session/grant mapping, MaPi login/consent integration, controlled post-commit pre-release hold, out-of-band revoke, cleanup retry/restart, adjacent grant isolation.
Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

Run status at the reviewed snapshot
Ready to prepare · Implement and review private controller adapters on disposable Hydra/Kratos data alongside 0007 and 0010. Hosted acceptance requires #133 evidence, verified private wiring and a reserved window.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0005,0006. 0005 contract, 0006 hosted pin, #133 issuer prerequisite, exact reviewed route-free test harness, explicit staging scope and independent issuer/DB verification. Obtain the applicable #133 hosted issuer qualification. Verify private case input/capabilities, real authorization-code grant and durable exact-grant mapping, shared SessionStore namespace, controller identity, independent token-output observer, adjacent grant, restoration adapter and teardown. Use the known browser baseline without waiting for final #143 closure.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- The losing refresh returns token-free invalid_grant, with permanent closure and scoped cleanup. Actual adjacent grant use succeeds, and foreign or unavailable authority fails closed.
- Before/after versions, migrations and scoped backing rows match the test contract. The permanent lifecycle behavior does not depend on test control. Capture successful ordinary issuance and cutoff semantics for #143.
- Prove ordering from the committed mint and held response through deployed Kratos revoke, live observation and a token-free invalid_grant. On restart and retry, only the target grant becomes unusable. A real same-subject/client neighbor refresh succeeds. MaPi-initiated revoke persists closure and cleanup intent before acknowledgment.

Failure criterion
Any stale token release, missing durable intent, unexpected grant mutation, broad fixture control, invalid public route, or inability to prove real hosted mint and revoke blocks the stage.

Stop point
If a receipt expires, scope changes, hold/release is ambiguous or cleanup is interrupted, let the hold expire closed, restore the fixture and reconcile the grant and neighbor before retrying. A synthetic controller transcript cannot close #142.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
