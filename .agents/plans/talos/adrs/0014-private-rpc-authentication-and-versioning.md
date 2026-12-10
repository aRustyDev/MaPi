---
status: proposed
---

# Talos ADR 0014 · Authentication and versioning for private RPC

**Decision question** · Which caller proof and versioning rules should govern private commands, scoped reads, recovery actions and historical receipts?

**Scope and owner** · MaPi Owner, Admin, Authority, Recovery and each grant issuer own producer and receiver qualification. The final decision owner for the shared trust policy is open. The established Admin authorization and resource-owner dispatch decisions define which roles can act. [ADR 0003](0003-authorized-lifecycle-and-replay.md) · [ADR 0006](0006-machine-admission-and-final-fence.md)

**Decision order** · Settle shared caller trust and receipt profiles before the affected W-002/W-005 interfaces freeze. Prepare ADR 0017 in parallel. [Roadmap decision order](../ROADMAP.md#adr-decision-order)

## Proposal and rationale

Recommend named private entrypoints in the same environment plus versioned, role-issued signed grants and receipts. The binding constrains the calling Worker. The signed claim binds authority to the applicable issuer, audience, method, environment, project, principal or service, target, operation, argument digest, generation and expiry. Use the proposed canonical JSON, SHA-256 and Ed25519 contract with pinned issuer trust and a current-state check. Pin the receipt proof profile per release. Private MVP uses Authority's same-primary disposition. Production uses the Control proof for an independently sealed sequence. Retain verification keys for historical receipts, and require a fresh scoped grant to reconcile the original nonce after a lost reply. [Common wire types](../../../../docs/src/talos/service-contracts.md#common-wire-types) · [Recovery reply loss](../../../../docs/src/talos/recovery-protocol.md#settlement-and-reply-loss) · [F14 controls](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/control-and-evidence.md)

## Alternatives and consequences

- Trust the named binding as caller proof and keep command and receipt context in live owner state. This simplifies encoding and key management. Durable lookup depends on access to that owner and precise binding confinement across releases.
- Use opaque handles that issuers resolve online. Issuers can change authorization centrally, while calls and recovery gain an availability dependency. Historical reads still need retained state and proof of the outcome.
- Signed claims require canonical fixtures, bounded verification cost and explicit trust rotation. Project credential epochs serve a separate purpose. [Project epoch proposal](0015-project-key-custody-and-epochs.md)

## Before approval

- **W-002/W-005 interface freeze** · Name the shared trust-policy approver. MaPi Owner, Admin, Authority, Recovery and the relevant issuers agree on caller authority, issuer and receiver trust sets, wire versions and accepted receipt profiles. Compare producer and receiver vectors, including malformed or unknown versions, expired grants, wrong method, audience or scope, and argument or generation mismatch. Verify denied cases produce zero writes. [Wire task](../delivery/implementation-tasks.md#task-wire-contract) · [W-002 · #195](https://github.com/aRustyDev/MaPi/issues/195)
- **W-005 candidate qualification** · Exercise actual private bindings and proof issuer checks, same-nonce reconciliation after a real lost reply, and redaction. Verify that an MVP same-primary receipt cannot satisfy a Production sealed acknowledgment. [Admission gate](../delivery/implementation-tasks.md#task-admission) · [W-005 · #198](https://github.com/aRustyDev/MaPi/issues/198)
- **W-008 release rehearsal** · State owners attest retained readers and trust rotation across the exact candidate and fallback. Demonstrate that historical receipts still verify for lookup and that new actions require current grants. [Mixed-version readers](../../../../docs/src/talos/service-contracts.md#mixed-version-deployment) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

## Local implementation evidence

The synthetic signed revoke and resolve vectors passed the scoped grant, same-nonce lookup and separate receipt-profile checks. The named approver, shared wire freeze and W-002/W-005 and W-008 qualification remain open. [Local results and qualification packet](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0014-local-evidence) · [Rerun and gate evidence](../../../../docs/reports/talos/adr-0014-0017-evidence/index.md#adr-0014-gates)
