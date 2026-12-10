---
status: proposed
date: 2026-12-08
---

# Talos ADR 0011 · Disposition of an unsealed reservation after primary loss

**Decision** · Open.

**Proposed decision owners** · Recovery, Authority and MaPi Owner jointly. Security reviews custody and writer exclusion. The release owner approves the supported recovery scope and objective.

## Context

Recovery closes admission and records an exclusive reservation before Authority applies an operation. After loss of the primary, Recovery can have the reservation and prior head without the lost journal or verified redo. This state cannot settle the original nonce from absence. The current protocol permits reopen only after a safe disposition and permanent exclusion of the old writer, while the drill centers on recovering acknowledged operations and sealed tombstones. The missing decision is how to handle the unsealed in-flight operation under the supported fault model. [ADR 0009](0009-independent-recovery-and-one-writer-handoff.md) · [F09 transitions](../../../../docs/src/talos/recovery-protocol.md#settlement-and-reply-loss) · [W-007 SPEC](../phase/0007-replacement-primary-recovery/SPEC.md)

## Recommended option

After primary loss, hold the project and permanently exclude the old writer, including its delayed apply and seal calls. If authenticated independent evidence proves the reserved operation never advanced the head and no eligible acknowledgment or externally visible effect escaped, restore through the last verified head. On the isolated replacement, seal a cancellation tombstone for the original operation ID and nonce. MaPi Owner verifies that receipt and settles its pending barrier once. If a matching head advance already occurred, recover that operation's recorded outcome. Conflicting or incomplete evidence keeps the project held.

Treat a pending revoke as an explicit access decision under hold. If its target must remain blocked, obtain fresh authorization and seal a new revoke before reopening. The original nonce still resolves to its cancellation. Revisit independent pre-apply recording if the release scope requires unfinished operations to complete after primary loss.

## Options and trade-offs

| Option | Trade-off |
| --- | --- |
| Restore through the last provable head and seal a terminal disposition for the original nonce on the isolated replacement after permanent writer exclusion. | Can bound the interruption without recovering an unacknowledged local write. Requires independent proof that no seal or eligible acknowledgment escaped, an agreed treatment of staged effects, an ordered tombstone and once-only Owner settlement. |
| Make sufficient deterministic operation data recoverable outside the primary before allowing local apply. | May let Recovery finish the same operation after loss. Adds independent writes and custody, expands retained data, and still requires writer exclusion and proof of a single effect. Raw credentials and fresh secrets remain outside the artifact. |
| Hold uncertain reserved operations for separate incident resolution. | Preserves safety with the existing evidence shape. The owners must explicitly define whether this fault falls outside the measured reopen objective and which independently authenticated evidence can eventually clear the hold. |

## Evidence and decision criteria

The W-007 charter must name the evidence and approvers for cancellation and continued hold. Exercise loss before local commit, after commit but before head advance, and after head advance with a lost reply. Prove permanent writer exclusion, once-only settlement, preserved acknowledgments and the pending-revoke disposition. A supported case must meet the 60-minute verified-reopen objective. An ambiguous case must keep the scope held until independently resolved. [TADR-03 qualification task](../delivery/adr-resolution.md#qualify-unsealed-reservation) · [W-007](../phase/0007-replacement-primary-recovery/SPEC.md) · [#200](https://github.com/aRustyDev/MaPi/issues/200)

## Local implementation evidence

The local replacement fixture exercised loss before and after commit, before and after head advance, and an explicit access decision for a cancelled pending revoke. Writer exclusion and approvals are modeled inputs. W-007-A still owns the disposition and fault scope. W-007-B must show independent proof, sealed acknowledgment survival and measured reopen on the exact replacement. [Results and W-007 handoff](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0011-local-evidence) · [TADR-03 focused run and remaining evidence](../../../../docs/reports/talos/tadr-03-local-qualification/index.md) · [W-007 candidate readiness](../../../../docs/reports/talos/tadr-03-candidate-readiness.md)
