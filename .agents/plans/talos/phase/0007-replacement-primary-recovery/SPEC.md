# W-007 specification · Replacement-primary recovery

C-002, C-004, F-001, F-003, F-004 · [#200](https://github.com/aRustyDev/MaPi/issues/200)

## W-007-A · Design acknowledgments and recovery fencing

For DO SQLite, replacement requires a verified snapshot and independently placed authenticated lifecycle redo and control authority. Off-primary continuity is part of the fault model.

**Observable contract**

- No success is possible until relevant state, redacted receipt and committed generation are reconstructable within the approved fault envelope.
- One-writer rule and fail-closed mismatch behavior have executable probes and a reviewed recovery charter.
- Specify how each acknowledged access-affecting mutation and policy generation can be reconstructed from independent evidence under one writer.

**Negative cases**

- Acknowledge-before-seal, unverified backups, circular authority, forgotten key epoch or ambiguous dual writers block the drill.

**Example** An R2 candidate can use immutable create-only records and a conditional ordered head. Recovery advances only from the verified head.

Reviewed recovery protocol, proof outline and allowed synthetic failure plan. [Stage plan and prompt](prompts/goal-a-design-acknowledgement-and-fence.md)

## W-007-B · Prove replacement-primary survival

Protect the independent backup/log and key authority while simulating loss of one disposable project primary. Separate project B verifies isolation.

**Observable contract**

- RPO is zero acknowledged access-affecting mutations under the scoped fault. Detection and fence-to-verified-reopen evidence meets 60 minutes at the approved cohort scope.
- Missing or invalid authority keeps admission closed. No resurrection, mis-scope, dual writer or neighbor effect.
- Compare restored generations and receipts, both old credentials denied, only retained scope admitted, neighbor unchanged, zero lost acknowledgments and detection/fence-to-verified-reopen within 60 minutes.

**Negative cases**

- Any resurrected key, wrong scope, unverified acknowledgment, an unsafe reopen, missed RTO, or unexplained mutation fails.

**Example** The key revoked after the base backup still denies after the replacement is reopened from verified redo.

Protected drill evidence and redacted RPO/RTO disposition. [Stage plan and prompt](prompts/goal-b-prove-replacement-primary.md)
