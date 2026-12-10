<a id="app-talos"></a>
# Talos TADR-03 local qualification

December 8, 2026. The focused ADR 0011 recovery journal suite passed **seven tests**. The fixture exercised when an unsealed operation stays held or receives a sealed cancellation, when an advanced head requires settlement of the original outcome, and how a pending revoke affects reopening. This is local model evidence for TADR-03. ADR 0011 remains **proposed**. [ADR 0011](../../../../.agents/plans/talos/adrs/0011-unsealed-reservation-after-primary-loss.md) · [TADR-03 qualification task](../../../../.agents/plans/talos/delivery/adr-resolution.md#qualify-unsealed-reservation)

<a id="local-run"></a>
## Local run

Ran from the MaPi root on Darwin arm64 with Node `v26.14.0`. The working tree base was `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. The digests identify the fixture files present in that working tree. Each test creates a fresh synthetic project and neighbor. The fixture drops primary state while retaining an in-memory checkpoint catalog, SHA-256-linked redo, head and settlement records. Writer generation, exclusion proof and scoped approvals are modeled. The command exited 0 with 7 passed, 0 failed, 0 skipped and 0 cancelled. Experiment README (local source: `src/experiments/talos-adr-contracts/README.md`)

```sh
node --test --test-reporter=tap src/experiments/talos-adr-contracts/recovery-journal.test.mjs
```

| Tested input | SHA-256 |
| --- | --- |
| Recovery journal model (local source: `src/experiments/talos-adr-contracts/recovery-journal.mjs`) | `2e387145f45329d4159a38165d184846057244469aa86104f251344b5b4159fe` |
| Recovery journal tests (local source: `src/experiments/talos-adr-contracts/recovery-journal.test.mjs`) | `d8b0992711b0c4453fb05d03e37b5f377b2633751ec74c53dfac7db635115299` |

| Case | Observed result |
| --- | --- |
| <a id="gate-unsealed-loss"></a> **Loss before local commit, after local commit, and after redo append with the head unchanged.** Three tests. | **Passed.** Restore required modeled writer exclusion. After restore the old generation could neither apply nor advance the head, the original nonce remained unresolved, and admission stayed held. Exact cancellation settled the original nonce and survived a second modeled primary loss. Wrong-scope, wrong-action and stale-head inputs were refused at their respective checks. The earlier acknowledged revoke still denied after reopening and the neighbor remained eligible. |
| <a id="gate-pending-revoke"></a> **Pending revoke after cancellation.** | **Passed.** The target could become eligible only with an explicit allow-restored decision. In the keep-blocked case, reopen refused until a fresh, replacement-scoped revoke under a new nonce advanced the head and settled. The original receipt remained cancelled and the target denied on reopen. |
| <a id="gate-follow-up-loss"></a> **Second primary loss before the follow-up revoke advanced the head.** | **Passed.** After replacement, the fixture refused cancellation of the follow-up and refused reopening even with a request to allow the restored key. The target stayed unavailable. |
| <a id="gate-advanced-head"></a> **Head advanced and the original reply was lost.** | **Passed.** Restore found the matching head and refused cancellation. Settlement under the original nonce returned the same applied receipt on repeat. Separate reopen approval was required. Both revoked keys denied afterward and the neighbor remained eligible. |
| <a id="gate-unverified-tail"></a> **Changed checkpoint, corrupt redo or missing acknowledged tail.** | **Passed.** Restore, settlement and reopen refused. The affected project stayed unavailable and the neighbor remained eligible. |

## What still needs W-007

| Stage | Outstanding evidence |
| --- | --- |
| <a id="gate-w007a-charter"></a> **W-007-A · Recovery charter.** | After accepted W-006-D, pin the candidate and the independently surviving fault domains. Recovery, Authority and MaPi Owner must name the authoritative proof that the old writer and queued calls are fenced out, that the original operation never advanced the head, and that no eligible acknowledgment or externally visible effect escaped. Define who can authorize the original cancellation, verify the signed receipt, settle the Owner barrier and approve reopen. Specify the disposition for pending revokes, including interruption of the follow-up revoke, and which cases are within the timed reopen objective. [W-007-A specification](../../../../.agents/plans/talos/phase/0007-replacement-primary-recovery/spec.md#w-007-a--design-acknowledgments-and-recovery-fencing) |
| <a id="gate-w007b-replacement"></a> **W-007-B · Exact replacement drill.** | Repeat the loss intervals on a disposable primary and isolated replacement with the actual Authority and Owner stores, independent Recovery Control, authenticated checkpoint and redo, and usable custody keys. Independently observe the durable head, original and follow-up receipts, old-writer refusal at apply and seal, once-only Owner settlement, and the separate reopen approval tied to the replacement and current head. Prove prior acknowledged revokes remain effective, the full acknowledgment-class and retained-scope checks pass, the neighbor stays usable, and missing or conflicting evidence holds through restart and retries. Record zero lost acknowledged access-affecting mutations and verified reopen within 60 minutes from detection and fencing for the approved scope. A safe hold beyond the deadline is a missed reopen for an included case. Attach protected evidence and drill closeout. [W-007-B specification](../../../../.agents/plans/talos/phase/0007-replacement-primary-recovery/spec.md#w-007-b--prove-replacement-primary-survival) · [Restore task](../../../../.agents/plans/talos/delivery/recovery-tasks.md#task-recovery-production-restore) |

The local suite supplies writer exclusion and approval rather than deriving them from deployed identities and storage. Its timing is fixture runtime. The drill still needs physical fault isolation, signed proof and actual reopen timing. This run used no external endpoints or persistent resources.
