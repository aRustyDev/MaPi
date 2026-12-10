---
status: accepted
scope: Keyed private Admin create and revoke on the retained SQLite owner at ae4ac16
qualification: open for extensions
date: 2026-12-08
---

# Keto ADR 0008 · Keyed grant receipt replay on a retained owner

## Approved decision

**Approved December 8, 2026 by the project decision-maker** for the private SQLite scope below. [Project register](../../../../.agents/plans/keto/adrs/README.md)

Approve atomic settlement and exact replay of the recorded native response for an authorized retry of the same keyed create or revoke on the retained project store and generation. Commit the receipt with the applicable effect and product audit. A privacy-preserving no-op records its terminal receipt without a grant change or success audit. A changed payload under the same create key conflicts.

## Evidence for this scope

The December 5 private Woven run used `ae4ac16c20529141101d2f83daf95cf87d685dfe`, `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`, and SQLite migrations `v1` and `v2`. Alpha and Empty reported schema 2 and owner generation 1. The published manifest pins all five Worker versions, artifact hashes and both policy digests. [Run manifest][admin]

**Outcomes witnessed.** The Alpha writer’s ID create replayed the original 201 and body. Known-grant deletion replayed the empty 204. Resolved, duplicate and unresolved identifiers replayed empty 202 responses across acknowledged owner restarts, with one receipt per key. The real changes had one matching audit per committed action. Duplicate and unresolved outcomes left grant and success-audit counts unchanged. Changed create input returned 409. Injected receipt-write failure returned 500 on create and delete with assignment, audit and receipt counts unchanged. [Hosted matrix and deployment manifest][admin] · [Receipt tracker][206]

## Remaining qualification

| Open scope or evidence gap | Phase task and exit criteria |
| --- | --- |
| Specify the canonical bytes, tenant/project/epoch/principal/action key, disclosure policy, receipt TTL, tombstone and retry windows, late-key behavior and reconciliation of an unkeyed unknown. | [Prototype · K08 · receipt identity and late keys](../../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-receipt-format) |
| Exercise fresh authorization, revoked and foreign callers, action/epoch separation, expiry, rollback and unkeyed ambiguity on the enrolled assembly. | [MVP · K14 · hosted retry and authorization](../../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-hosted-receipts) |
| A strong acknowledgment needs an independently accepted journal or a qualifying whole-transaction primary before releasing the outcome. | [Production · K21/K22 · durable acknowledgment](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-journal) |
| Witness exact authorized replay and original audit identity after same-epoch handoff and reversal. For primary loss, restore the complete accepted history across an older base and hold when evidence is incomplete. | [Production · K28–K30 · restore and reversal](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore) |

## Context for extending the decision

What binds a caller retry to one terminal effect, and which native result can be released after a lost reply? The source contract calls for scoped identity and a body commitment. The product uses a 201 with generated Grant, an empty 202 for both eligible identifier outcomes, and an empty 204 for revoke. The private fixture observed replay and rollback on its recorded assembly. [Target invariants](../../../../.agents/plans/keto/docs/source-spec.md#target-specific-invariants) · [Product wire and retries](../../keto/service-contracts.md#product-adapter-and-decision-proof) · [Authority contract](../../keto/workers/project-authority.md#service-binding-api-and-callers)

## Options for wider use

Scope a keyed receipt to tenant, project, logical dataset epoch, stable authorized principal, operation and caller key. Compare the canonical payload commitment, preserve the committing generation as provenance and authorize against the current owner before releasing the exact recorded result. Co-commit a real effect, revision, product audit and eligible receipt at Authority. An eligible keyed privacy no-op stores a receipt without a product change. An unkeyed ambiguous response requires scoped reconciliation before another attempt. Strong production success additionally needs the barrier in ADR 0001.

- Require a client key on all writes. This simplifies client recovery if the contract changes and introduces a compatibility migration for clients with no key.
- Use a stable job identifier with a separate status API. This helps resolve long-running operations and would require new client and authorization semantics for today's synchronous endpoints.
- Reconciling from current graph state alone cannot recover the original protected response or distinguish a privacy no-op, later change or known rollback.

[206]: https://github.com/aRustyDev/MaPi/issues/206
[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
