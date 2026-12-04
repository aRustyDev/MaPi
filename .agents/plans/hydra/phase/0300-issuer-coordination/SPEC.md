# C · Issuer transaction and fences · Specification

Track durable attempts and black-box OAuth outcomes as separate case observations. [Mint settlement and barrier design](../../../../../docs/src/reports/hydra-mvp-settlement.md)

| Stage | Observable acceptance |
| --- | --- |
| [H05](prompts/goal-05-atomic-mint-release.md) | A failed commit leaves no released response; the committed attempt is correlated to the exact token signature digest and live grant/session epoch before release. |
| [H06](prompts/goal-06-rotation-and-revocation.md) | Uncontested refresh succeeds. In the healthy eight-way race exactly one mutation commits, zero or one response releases, durable release receipts agree with the wire count, and reuse closes the chain. Order replay before and after release. Among 128 grants, only the target closes, the other 127 survive and a neighbor refreshes. |
| [H07](prompts/goal-07-unknown-attempt-recovery.md) | Code and refresh fail closed after a lost reply. Keep a potentially executable reservation pending. Only a proven exclusive handler generation and the eligible cutoff permit terminalization. Show bounded cursor progress and idempotent cleanup after duplicate alarms and restart. |

Use the failure criteria and stop point in each stage. Preserve the [shared invariants](../../SPEC.md) and [trust boundaries](../../refs/boundaries.md).
