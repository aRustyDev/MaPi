---
status: proposed
date: 2026-12-08
---

# ADR 0011 · Versioned contracts and state continuity across Worker releases

**Review owners** · Release and the owners of Edge, Browser & Session, Engine, Password Verifier, Courier, Control and the optional Live Session Reader

**Scope** · Service RPCs, Queue events, Workflow steps, Durable Object namespaces and rollback across commit-named Workers.

## Context

A new Worker version can receive a request from an older caller, a message queued before deployment, or a Workflow resuming after its original script drains. Browser flows and security holds can outlive both versions. Reusing a service name or changing Flagship traffic does not establish who can read that state or write the next generation. [Shared contracts](../../../../docs/src/kratos/service-contracts.md#shared-envelope-and-results) · [Release inventory](../../../../docs/src/kratos/stateful-release.md#release-inventory-and-hold)

## Decision outcome

Version RPC envelopes and asynchronous payloads. The receiving owner verifies caller, method, deadline, scope and generation. A timed-out mutation after dispatch has an unknown outcome. Read its original owner receipt by scoped operation ID, reuse that ID for an identical retry and reject changed arguments. Keep the previous compatible contract until flows, retries, queued deliveries, Workflow instances and rollback references drain. An unsupported RPC version returns unavailable. Quarantine an unsupported broker event for reconciliation. [Compatibility fixtures](../../../../docs/src/kratos/service-contracts.md#async-and-compatibility-fixtures)

Pin service and asset versions separately from persistent state identity. Before changing a class owner, verify the actual namespace ID, naming scheme, keys and schema on the target and the rollback path. Transfer Control’s Registry and Journal classes separately. Preserve Browser and Session DO state, closed fences and unsettled intents. Switch a single Courier consumer/sender after leases and effects settle or are parked. Stop new Workflow starts on the old owner and account for sleeping instances. Keep their operation ledger and read back their results before retiring that owner. [Control release](../../../../docs/src/kratos/workers/control.md#stateful-release-and-rollback) · [Courier release](../../../../docs/src/kratos/workers/courier.md#stateful-release-and-rollback)

## Rollout and rollback protocol

For a selected Reader, include the separate B29 digest deployment owner and cookie-key custodian in the release record. Confirm the B29 target and caller grant, scoped key ring, overlap and rollback with B23/B24. Test rotation before old keys or caller grants are retired. [Reader qualification](0006-optional-live-session-reader.md#consequences-and-qualification)

For each enabled path, record the serving and candidate caller/receiver versions, formats each reads and writes, and the store or external owner that can confirm the result. Include both B02 callers, Hydra for B06/B21, and the provider for enabled B17/B22 operations. A release pin identifies code. Authority generation, SQL schema, object namespace, persisted record format and key version each identify a different part of the contract.

1. Introduce readers that accept the retained format before changing producers or writers. Exercise the prior caller against the candidate receiver and the candidate caller against the rollback receiver using the common format. Compare successful and denied results and check the authoritative state. If a pairing cannot work, keep it unreachable through pinned routing or drain the affected work under hold before switching. Retain the old path for admitted flows and delayed work.
2. Write the new format only when every reachable reader, including the designated rollback target, can safely interpret and enforce it. For SQL, DOs and the journal, apply compatible schema changes first. Test a candidate-written record on rollback, including the safety decision it implies. Ignore an unfamiliar optional field only when the shared contract makes that safe. If the reader cannot interpret ownership, a close fence, a dispatch marker or another security-relevant field, deny the operation and preserve the record. If a reversible format is unavailable, keep the old write format or hold the affected scope for an explicitly qualified migration. Never downgrade a generation, session epoch or acknowledgment profile to make rollback possible.
3. A version mismatch fails before any security grant or external effect. An unknown RPC contract returns unavailable. The optional Reader’s unsupported-proof result has meaning only inside a supported wire version. Keep an unknown Queue event in a durable quarantine or the configured retry/DLQ path with restricted access and an owner. Do not infer its lane or job from undecoded fields, send to the provider, or mark a job settled because the event was parked. For a sleeping Workflow, retain its compatible script and step dependencies or reconcile the original operation from the durable ledger before retiring them.
4. Withdraw new traffic and starts before retiring a version. Record independent readback of serving and rollback targets, live flow/lease/intent references, queued and DLQ work, sleeping instances and outstanding receipts. Name the owner and next check for parked work. Keep old decoders, keys, grants and receipts until their last dependent retry, credential, rollback or supported restore point expires or has a verified replacement. A quiet telemetry interval alone cannot establish drain. [Stateful release runbook](../../../../docs/src/kratos/stateful-release.md#rollback-and-nonproduction-cleanup)

## Alternatives and trade-offs

A simultaneous switch of all scripts reduces the compatibility window but leaves outstanding events and instances tied to the previous contract. Creating fresh namespaces on each release loses active fences and pending operations. Keeping compatible versions and verified namespace ownership requires overlapping grants and an explicit drain.

## Consequences and qualification

These are qualification gates for the enabled scope. A stage handoff records the tested version pairs, case and outcome, authoritative readback and remaining rollback dependencies. An absent or fixture-only service contributes a recorded oracle or local case. Hosted and production evidence require the actual pinned composition.

<a id="compat-poc"></a>
### PoC · Prove the first contract on disposable state

Pin the stock oracle and each Engine/storage fixture independently. B09/B10 exercise a real private call and native image. Record the request/result versions, stock-compatible hash cost, database/DO fixture schema and behavior after interrupted commit, lost reply and restart. With no previous build, retain a redacted golden case and record which version pairing has yet to be tested. Recreate a failed fixture from its own pins. Remove disposable stores and test credentials after readback. Carry the pins and reproducible cases into prototype. [Stage roadmap](../delivery/roadmap/phases.md#mil-poc-detail) · [Stage diagram](../../../../docs/diagrams/kratos-cloudflare/stages/poc.html)

<a id="compat-prototype"></a>
### Prototype · Read state created by the previous local version

Use old and candidate local callers, or versioned fixtures where a role has no deployment. On two project lanes resume an old flow, consume a continuation once, read an existing mutation receipt and process an older opaque wakeup. Switch back and prove a consumed handle or dispatched job cannot be reused. Use synthetic provider, Control and journal fixtures. Compare the Reader profile only if selected. Stop producers, reconcile or park work, and retire isolated grants, cursors and keys after readback. Preserve reproducible compatibility cases. [Stage roadmap](../delivery/roadmap/phases.md#mil-prototype-detail) · [Stage diagram](../../../../docs/diagrams/kratos-cloudflare/stages/prototype.html)

<a id="compat-mvp"></a>
### Private MVP · Qualify the exact private pair on both lanes

Record the actual prior and candidate private callers, callees, schema, roles, namespaces and rollback bindings for each enabled port. Pin any predecessor or direct DB adapter still in use. Exercise open browser state, a queued wakeup and interrupted reconciliation across the switch where those capabilities are enabled. Switch a single sender and retain the owner of any sleeping instance. Revert against candidate-written state and independently check a denied target and healthy neighbor. Keep stock WhoAmI unless the whole Reader profile qualifies. Serving receipts retain the private primary-commit policy. Test the stronger journal only in isolation. Release test resources after owner readback and retain the compatible private rollback composition. [Stage roadmap](../delivery/roadmap/phases.md#mil-mvp-detail) · [Stage diagram](../../../../docs/diagrams/kratos-cloudflare/stages/mvp.html)

<a id="compat-production"></a>
### Production · Reverse the qualified composition under hold

For 0016, use the approved loss model, W-009 and qualified journal to verify the oldest supported read/replay format through the seal. For 0017, prove transfer and reversal preserve acknowledged changes, fences and one writer. In 0018 rehearse mixed callers, DO ownership, queued and sleeping work, and reversal of the actual binding set with private ingress first. Independently verify one sender and current serving generations. An earlier primary-only writer cannot serve the journaled profile. Keep the affected lane held if rollback cannot enforce the active guarantees. Retire decoders, keys and owners only after all dependent windows close. Public admission, live authority movement and reopen each require their own recorded decision. [Stage roadmap](../delivery/roadmap/phases.md#mil-production-detail) · [Stage diagram](../../../../docs/diagrams/kratos-cloudflare/stages/production.html)

### Worker qualification

[Edge](../../../../docs/src/kratos/workers/edge.md#stage-specifications) · [Browser & Session](../../../../docs/src/kratos/workers/browser-session.md#stage-specifications) · [Engine](../../../../docs/src/kratos/workers/engine.md#stage-specifications) · [Password Verifier](../../../../docs/src/kratos/workers/password-verifier.md#stage-specifications) · [Courier](../../../../docs/src/kratos/workers/courier.md#stage-specifications) · [Control](../../../../docs/src/kratos/workers/control.md#stage-specifications) · [Optional Live Session Reader](../../../../docs/src/kratos/workers/live-session-reader.md#stage-specifications)

[Binding-specific compatibility cases](../delivery/roadmap/binding-matrix.md#how-to-promote-and-retire-a-binding) · [Production composition gate](../delivery/implementation-tasks.md#gate-composition)
