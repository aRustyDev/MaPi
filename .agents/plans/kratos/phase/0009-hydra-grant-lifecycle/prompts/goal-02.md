# 0009.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0009 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0009-hydra-grant-lifecycle/PLAN.md and the current authoritative evidence.

Scope
Trusted authorization-code/session/grant mapping, MaPi login/consent integration, controlled post-commit pre-release hold, out-of-band revoke, cleanup retry/restart, adjacent grant isolation.
Current run boundary · Ready to prepare · Implement and review private controller adapters on disposable Hydra/Kratos data alongside 0007 and 0010. Hosted acceptance requires #133 evidence, verified private wiring and a reserved window.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0005,0006. 0005 contract, 0006 hosted pin, #133 issuer prerequisite, exact reviewed route-free test harness, explicit staging scope and independent issuer/DB verification. Obtain the applicable #133 hosted issuer qualification. Verify private case input/capabilities, real authorization-code grant and durable exact-grant mapping, shared SessionStore namespace, controller identity, independent token-output observer, adjacent grant, restoration adapter and teardown. Use the known browser baseline without waiting for final #143 closure.

Tasks
- Pin real private Hydra, Kratos, app authority, relying party and databases. Review exact authorization-code admission and its persisted project/network/session/grant association.
- Exercise ordinary success and typed unauthenticated/unavailable paths. Verify that the isolated controller can hold only the named synthetic grant at the committed pre-release point.
- Hold after commit, commit a real Kratos Admin revoke, and resume through the live authority and fence. Verify zero token-bearing output and exact affected grant cleanup.
- Interrupt observation or cleanup, verify durable intent and use a controlled restart/retry. Query the owning store independently and prove a neighboring same-subject/client grant remains usable.

Acceptance criteria
- The losing refresh returns token-free invalid_grant, with permanent closure and scoped cleanup. Actual adjacent grant use succeeds, and foreign or unavailable authority fails closed.
- Before/after versions, migrations and scoped backing rows match the test contract. The permanent lifecycle behavior does not depend on test control. Capture successful ordinary issuance and cutoff semantics for #143.
- Prove ordering from the committed mint and held response through deployed Kratos revoke, live observation and a token-free invalid_grant. On restart and retry, only the target grant becomes unusable. A real same-subject/client neighbor refresh succeeds. MaPi-initiated revoke persists closure and cleanup intent before acknowledgment.

Stop point
If a receipt expires, scope changes, hold/release is ambiguous or cleanup is interrupted, let the hold expire closed, restore the fixture and reconcile the grant and neighbor before retrying. A synthetic controller transcript cannot close #142.
```
