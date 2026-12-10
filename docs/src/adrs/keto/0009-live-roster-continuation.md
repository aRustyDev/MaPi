---
status: accepted
scope: Private SQLite Admin roster with password sessions and page size two at ae4ac16
qualification: open for extensions
date: 2026-12-08
---

# Keto ADR 0009 · Signed live continuation for the private Admin roster

## Approved decision

**Approved December 8, 2026 by the project decision-maker** for the private SQLite scope below. [Project register](../../../../.agents/plans/keto/adrs/README.md)

Approve ordered, owner-signed continuation on the tested private roster. Require current project authorization for each page. If a valid continuation refers to an obsolete graph or policy revision, the owner returns 409 with `mapi.admin_list_restart`, zero rows and no next token. The normal client reports `list_restart_required` so the caller can start a fresh traversal. An authorized empty roster returns 200. An unauthorized viewer receives the concealed 404.

## Evidence for this scope

The December 5 private Woven run used `ae4ac16c20529141101d2f83daf95cf87d685dfe`, `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`, and SQLite migrations `v1` and `v2`. Alpha and Empty reported schema 2 and owner generation 1. The published manifest pins all five Worker versions, artifact hashes and both policy digests. [Run manifest][admin]

**Pages witnessed.** With page size two, Alpha returned A/B then C, and Beta returned B/C. Alpha’s cursor used in Beta returned 400 with zero rows. A graph change, a grant-and-revoke cycle and a policy revision each produced the typed 409. A fresh traversal recovered the expected pages. A scoped evaluator fault produced 503 with zero rows and no continuation while the healthy controls still read their rosters. [Hosted matrix and deployment manifest][admin] · [Roster tracker][207]

## Remaining qualification

| Open scope or evidence gap | Phase task and exit criteria |
| --- | --- |
| Set the unique tie-breaker, viewer/filter/limit binding, token confidentiality, TTL, key overlap and acceptable restart rate. | [Prototype · K09 · roster and client contract](../../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-roster-client) |
| Compare complete traversal against the authorized oracle with tied keys, revoked access, altered queries, expired or tampered tokens and churn. If restarts exceed the budget, qualify a narrower workload or snapshot design. | [MVP · K15 · hosted roster and cursor safety](../../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-hosted-roster) |
| Measure traversal completion and restart rate under the representative hot-list workload on the qualifying private candidate. | [MVP · K18/K19 · private capacity verdict](../../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-d3) |
| Rehearse obsolete cursor rejection across owner handoff and fenced reversal, with signing-key rotation. | [Production · K28–K30 · restore and reversal](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore) |

## Context for extending the decision

Should list continuation resume a live owner view only while it remains current, or preserve a separate consistent snapshot? The native Admin contract needs a deterministic scoped projection and a successful authorized empty result. A grant/revoke cycle can return active rows to their original shape while advancing authority. [List flow](../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-list) · [MVP list requirements](../../../../.agents/plans/keto/phase/02-mvp/f-003-administrator-list.md) · [Wire behavior](../../keto/service-contracts.md#product-adapter-and-decision-proof)

## Options for wider use

Use owner-signed, short-lived keyset continuation bound to the viewer, scope, filter and applicable limit, sort position, dataset epoch, generation, graph revision and policy digest. Authorize every page on current state. Return the native empty response only for a valid authorized empty view. A valid obsolete continuation yields the typed 409 restart with no rows or page token. Treat cursors as restricted linkable data. Choose an opaque or encrypted form if encoded positions include sensitive fields.

- Store immutable per-view snapshots with sound current authorization on each page. This improves traversal under churn and adds sensitive data, per-view retention and restore decisions.
- Recompute live pages from a position while ignoring revision changes. This avoids explicit restarts, but can skip or duplicate rows or mix views that cannot satisfy the current continuation contract.
- Limit the supported surface to an authorized bounded first page as a temporary Prototype capability until exact continuation and completeness are qualified.

[207]: https://github.com/aRustyDev/MaPi/issues/207
[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
