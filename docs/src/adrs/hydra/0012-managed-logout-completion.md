---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0012 · Which proof can finish logout after a lost reply?

## Context and problem statement

RC1 closes the issuer fence before deleting the bound session. The target Session contract adds a keyed completion proof for a browser that retries after deletion or a lost reply. The proof lifecycle and rollout boundary determine whether repeatable cookie clearing can be offered. [Approved close ordering](0004-refresh-rotation-and-revocation.md#decision-outcome) · [Session settlement](../../hydra/workers/session.md#logout-settlement-and-current-admission) · [Managed logout flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/target-logout.md)

## Considered options

- Retain a keyed, time-limited proof and exact close ID with the completed deletion. A verified repeat can clear the original cookie without repeating deletion. This adds durable proof data and key retention.
- Require a fresh authenticated browser flow after an ambiguous reply until proof recovery qualifies. This limits retained proof data and leaves cookie completion outside the retry guarantee.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** After same-origin, cookie and CSRF checks, persist one close ID and a time-limited keyed lookup bound to the original cookie/CSRF proof, exact session incarnation and owner generation. Confirm Issuer closure, then atomically delete that session and record completion. A verified retry may clear the original cookie during the approved retry window, which ends no later than the original cookie’s expiry. An uncertain close returns an incomplete 503 and resumes with the same ID.

Retain proof key versions through the supported retry window. Require ordinary authentication on expiry and hold generation changes for owner reconciliation. Offer repeatable cookie clearing only after browser-level qualification.

## Approval owners

Session and Issuer owners approve close ordering and retry settlement. The project decision-maker delegates the exact cookie, completion-proof and key lifetimes to Identity/Security, including the retry horizon and key retirement schedule.

## Confirmation

- Run CLOSE-1 with the close reply, deletion reply and final HTTP reply lost separately. After restart recover the original close, one close epoch and one deletion. Verify supported key rotation and reject expired or foreign proof.
- Repeat after owner-generation change and after an intervening login in the same browser, including delayed delivery of a prior clear response. The new login and adjacent session must remain usable. Record the key/version and cookie-lifetime bounds tested. [Logout and revoke task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-prototype-revoke) · [CLOSE-1](../../hydra/service-contracts.md#compatibility-and-fixtures) · [#133](../../../../.agents/plans/hydra/docs/existing-work.md#issue-133)
