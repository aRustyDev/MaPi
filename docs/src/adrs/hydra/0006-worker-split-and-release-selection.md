---
status: accepted
date: 2026-12-08
---

# ADR 0006 · Which Worker compositions can receive production traffic?

## Context and problem statement

RC1 specifies the approved profile for the public MaPi/Nextgen app and private Issuer. H16–H18 qualify the signed candidate. The production projection separates Edge, Session, Issuer, Jobs and Control and gives Edge Flagship selection among compatible bindings. The five-role production target and an intermediate composition have different release evidence and exposure decisions. [Production roadmap](../../../../.agents/plans/hydra/delivery-roadmap/index.md#mil-production) · [Edge production SPEC](../../hydra/workers/edge.md#production) · [Approved wire contract](0003-public-routes-and-error-responses.md)

## Considered options

- Move the five roles as one held release. One evidence packet covers the whole composition. The cutover and rollback involve more simultaneous changes.
- Extract roles incrementally on compatible bindings. Edge can change traffic separately from state ownership where the destination uses the existing writer. This reduces the scope of a single change and requires compatibility evidence for each admitted pairing.

## Decision outcome

On December 8, 2026, the project decision-maker approved the first standalone Edge split as a **Stage-only rehearsal**. Route an isolated synthetic cohort through the new Edge to the existing Session and Issuer writers. Pin both writer identities and namespaces. Keep alarm-driven cleanup and scoped operator procedures with their current owners. The rehearsal qualifies only this routing change on Stage.

Any intermediate composition proposed for production requires a separately approved cohort gate. The full five-Worker H21/W-004 handoff retains its existing dependencies, including Jobs, Workflows and five-role operations.

Evaluate Flagship once per request against eligible same-environment binding sets. Reject an ineligible selection. On evaluation failure use the named, qualified baseline while its writers are admitted. Hold affected traffic if no eligible baseline exists. Serve pinned SDK digests for the lifetime of supported pages and rollback references.

## Stage and production authority

Edge, Session and Issuer owners attest their bindings and writer identities. Stage exit requires the confirmation checks below on the candidate and its baseline. Record both deployments, the actual writer identities before and after reversal, and the limits of the rehearsal.

### Intermediate production cohort gate

Before qualification, the Hydra release reviewer and application owner must approve the **exact cohort and gate**, including permitted routes and features, bindings, writers, deferred roles and their named operators, operating bounds, stop conditions, fallback and rollback. The gate requires the following evidence on the proposed composition.

| Exit criterion | Evidence required for release review |
| --- | --- |
| Serving identity and public behavior | Match candidate and fallback builds, bindings, namespaces and SDK digests. Exercise RC1 discovery, routes, cookies, redirects, signed tokens, UserInfo and post-revoke denial on each path. |
| State continuity and reversal | Demonstrate one admitted writer per owner in both directions, including after a scoped write. Preserve the write, deny an already-closed grant and verify its neighbor. Any writer or namespace change requires the applicable held H21 transfer, drain and reversal proof before selection. |
| Deferred Jobs or Workflows | Identify who owns cleanup, retries, redrive and manual operations. Show alarm rediscovery after restart, backlog within the approved bound, and same-operation reconciliation after a lost reply. Account for pending work and compatible readers through rollback. |
| Signers, recovery and operations | Match H19 emergency signer and H20 independent recovery evidence to the actual authorities and requalify affected paths. Verify Logs, Traces, Issues and redacted Logpush delivery to R2 for every deployed Worker. Demonstrate alert delivery to the ongoing on-call destination and operator acknowledgment. |

The reviewer records pass or hold against that scoped packet. The application owner separately authorizes live movement and any later reopening. A Stage pass, a flag flip or approval of this policy cannot admit a production cohort.

## Confirmation

- Run SDK-1 and the approved public bearer profile on both exact deployments. Match canonical issuer URLs, redirects, cookies and live UserInfo. Open a login page before switching and complete it across a switch and rollback with the same SDK digest.
- Reverse Stage routing after a scoped write. Verify the original writers retain the write, a previously closed grant stays denied and a neighboring grant remains usable.
- Exercise flag outage, an unlisted binding set and loss of the baseline. Record the observed selection or hold and prove that changing a flag cannot admit a held writer. Attach the exact binding/reader matrix and retained asset manifest. [Edge and Session extraction](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-edge-session) · [Flagship qualification](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-production-flagship) · [W-004](../../../../.agents/plans/hydra/docs/github-issues.md#w-004)
