---
status: accepted
scope: Native Nextgen password sessions on the private SQLite Admin assembly at ae4ac16
qualification: open for extensions
date: 2026-12-08
---

# Keto ADR 0007 · Owner-side admission for private browser Admin

## Approved decision

**Approved December 8, 2026 by the project decision-maker** for the private SQLite scope below. [Project register](../../../../.agents/plans/keto/adrs/README.md)

Approve the MaPi project owner as the admission and enforcement point for `createGrant`, `deleteGrant` and `listProjectAdmins` on the tested private path. The normal client uses the native Nextgen password session through the loopback relay. The owner enforces project scope, current grant authority and the native CSRF check on cookie-authenticated writes. Return the native concealed denial for an unauthorized request and fail closed when the private authority is unavailable.

## Evidence for this scope

The December 5 private Woven run used `ae4ac16c20529141101d2f83daf95cf87d685dfe`, `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`, and SQLite migrations `v1` and `v2`. Alpha and Empty reported schema 2 and owner generation 1. The published manifest pins all five Worker versions, artifact hashes and both policy digests. [Run manifest][admin]

**Boundary witnessed.** On private Woven, Alpha and Beta reused user identifiers under separate password sessions. Both missing and invalid CSRF produced 403 on create and delete with unchanged assignment, audit and receipt counts. A held delegated create returned 404 after revoke with zero target effects, although the password session could still reach the app. A scoped owner-storage fault returned 503 while Beta’s authorized roster remained readable. [Hosted matrix and deployment manifest][admin]

## Remaining qualification

| Open scope or evidence gap | Phase task and exit criteria |
| --- | --- |
| Pin the full route, method, origin, credential and generated-codec matrix. Qualify forged selectors, expired or revoked sessions, disallowed origins and cross-tenant handles. | [Prototype · K06 · private caller contract](../../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-admin-contract) |
| Qualify the actual enrolled session authority and ordinary private package after withdrawing the test relay and bootstrap access. Cover additional aliases or credential modes before enabling them. | [MVP · K13 · private Admin composition](../../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-private-auth) |
| Qualify the real public Ingress-to-Product binding, cohort/fallback and native error cases. Prove isolation from private entrypoints and fixture controls. | [Production · K31 · public Admin route](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-public-route) |

## Context for extending the decision

Should native browser Admin admission remain colocated with the owning application, or should public Ingress forward session context to a private owner? MaPi Admin requires its native request and response semantics, a trusted tenant/project selection and cookie CSRF where applicable. The raw Keto listener is used for native comparison. Any machine enrollment has its own decision. [Machine PointCheck ADR](../../../../.agents/plans/keto/adrs/0003-machine-point-check-trust-boundary.md) · [Ingress SPEC](../../keto/workers/ingress.md#service-binding-api-and-callers) · [Caller contract](../../keto/service-contracts.md#caller-routing-and-deadlines) · [Admission flow](../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-admission) · [Evidence scope](../../../reports/keto/worker-seams.md#revision-and-environment)

## Options for wider use

Expose only approved MaPi product routes on Ingress. Resolve tenant from verified identity and match the project selector. Pass minimal native authentication and required origin/CSRF evidence through the Product binding. The owner reauthenticates and derives the actor, then resolves current authority. Give Ingress only the Product binding. Preserve native concealed denial and its distinction from service unavailability.

- Keep native admission colocated with the owner for private MVP. This avoids translating caller context during early integration and keeps direct composition available during qualification.
- Replace native evidence forwarding with a narrowly scoped authenticated delegation envelope if the API and identity owners can demonstrate equivalence for revocation, CSRF, lifetime and replay. This reduces repeated verification and introduces a separate trust and key lifecycle.
- Keep existing product routes on the owning MaPi application and defer a separate public Keto ingress if the two verification points or native response mapping cannot be qualified.

[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
