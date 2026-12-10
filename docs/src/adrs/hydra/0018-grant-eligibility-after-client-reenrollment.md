---
status: accepted
date: 2026-12-08
decision-makers:
  - Project decision-maker
responsible-roles:
  - Product/identity owners
  - Issuer owner
---

# ADR 0018 · Can re-enrolling a client make earlier grants eligible again?

## Context and problem statement

ADR 0002 requires Issuer to deny dependent signed grants at their next owner check after a client’s default UserInfo audience is cleared. Re-enrolling the same client derives the same URI. Comparing the URI alone cannot distinguish a grant consented before clearing from one consented afterward. The outcome also matters for credentials that nobody presented during the interval. [ADR 0002](0002-resource-audiences-and-live-authorization.md#decision-outcome) · [H16 policy gate](../../../../.agents/plans/hydra/adrs/README.md#gate-client-reenrollment)

## Considered options

- **Permanently invalidate grants bound to the cleared enrollment.** Consenting again creates a fresh grant. Issuer must persist and compare enrollment history, and clients must repeat authorization after an accidental clear.
- **Suspend while cleared, then restore otherwise-eligible grants.** This supports a reversible administrative pause. An unused code, refresh credential or live bearer could become usable again without new consent. Expiry, session closure, revocation and independent grant fences would still deny use.

## Decision outcome

**Accepted by the project decision-maker on December 8, 2026.** Clearing a client enrollment permanently invalidates grants bound to its generation. Re-enrollment requires fresh consent. This decision clarifies ADR 0002 for the signed MVP. Product/identity owns the fresh-consent behavior and Issuer owns generation persistence and final checks. [Grant checks](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-live) · [#134](https://github.com/aRustyDev/MaPi/issues/134)

### Amendment to ADR 0002

In Issuer SQLite, assign a durable, never-reused enrollment generation scoped to the canonical issuer and client ID. Persist it with the grant at consent alongside the exact audience and scopes. Use a private, version-checked client-policy write to atomically retire the active enrollment when clearing it. Re-enrollment, including recreation under the same client ID, allocates a fresh generation. Preserve sufficient lineage across deletion and restart to prevent generation reuse. Replaying an already-applied command with the same arguments returns its original result. A stale client version conflicts.

At code exchange and refresh, require the grant’s generation to equal the current eligible enrollment at the final Issuer release decision. At GET UserInfo, apply the same check in the final owner-local turn after B05 Session verification. A clear that commits before either decision wins, including when re-enrollment commits before that decision too. A response authorized earlier can arrive later. Treat a definitively missing or unprovable legacy grant generation as ineligible and require fresh consent. If the mandatory authority read fails, return the profiled unavailable response.

The generation is private owner state. Preserve the RC1 public claims and errors, existing independent grant/session closures, and the user’s underlying login session. Fresh authorization and consent bind a new grant to the new generation. Offline validation retains its existing expiry and trust bounds. Recovery of older snapshots has the separate Production coverage gate in ADR 0008. [Wire responses](../../hydra/h16-wire-and-claims.md#wire-matrix) · [Client policy contract](../../hydra/service-contracts.md#calls-versions-and-authority) · [Recovery proposal](../../../../.agents/plans/hydra/adrs/0008-independent-closure-and-recovery.md)

## Qualification owners

Product/identity and Issuer own the enrollment behavior and native qualification. Release and conformance reviewers record the seven supplemental case verdicts against the exact H16 signed candidate. Preserve the original 17-case RC1 packet and its digest. [Accepted enrollment rule](../../../../.agents/plans/hydra/adrs/README.md#gate-client-reenrollment) · [Archived RC1 packet](../../../reports/hydra/rc1/README.md) · [H16 live checks](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-live)

## Confirmation

### Supplemental conformance cases

Use a confidential synthetic client A on issuer I, a second eligible client B on I, and a client with A’s ID on an independent issuer J. Record the pre-clear enrollment and grant bindings through authorized owner evidence. Use separate, otherwise healthy grants for each one-time code, refresh attempt, schedule and token route spelling. Keep tokens unexpired, sessions active and mandatory authority available except in the explicit fault case. Verify a healthy equivalent before each negative. These cases supplement TOKEN-02 and LIVE-02/03. [Approved case table](0005-conformance-and-h16-gate.md#hydra-conformance-cases)

| Case | Exercise | Expected observations |
| --- | --- | --- |
| ENROLL-01 · Cleared baseline | While A is cleared, use one pre-clear code, refresh token and access token, each from its own fixture. | Code and refresh return the token denial below. UserInfo returns the bearer denial. A trusted authorize request yields the profiled access_denied redirect and creates no grant. |
| ENROLL-02 · Identical URI | On independent fixtures hold back all old credentials during the gap. Clear A, re-enroll A to the identical URI, then attempt the pre-clear code, refresh and GET UserInfo. Repeat token calls on the canonical and alias paths. | All three old credentials are denied without a credential release, rotation or subject response. The original grant generation differs from the active enrollment even though the URI matches. |
| ENROLL-03 · Fresh consent and isolation | After re-enrollment, use A’s still-valid browser session to authorize and consent again. Exercise client B on I and client A on J using their original grants. Also try an independently revoked A grant. | Fresh code exchange, eligible refresh and UserInfo succeed for the new A grant. UserInfo returns only its subject. Both neighbors succeed within their own scopes. The revoked grant remains denied. |
| ENROLL-04 · In-flight decisions | Pause code and refresh before final release, and a UserInfo request after successful B05. Commit clear and re-enroll before the final Issuer decision. On separate fixtures reverse the decision order. | Clear first denies old credentials even after enrollment returns. Release or authorization first permits the already-decided response. Every subsequent owner check denies use of old-generation credentials. Capture release and delivery as separate observations. |
| ENROLL-05 · Persistence and legacy state | Restart between clear and re-enrollment and again after re-enrollment. Separately delete and recreate A with the same ID. Present a pre-change grant lacking provable generation. | The old code, refresh and access remain denied through restart and recreation. Missing-generation rows stay ineligible. Fresh consent succeeds without assigning any old grant the new generation. |
| ENROLL-06 · Policy command retries | Retry the same authorized clear and enrollment command IDs with identical arguments after lost replies. Submit a separate policy write with a stale expected client version. | Each duplicate resolves to its original result. The stale write conflicts and cannot reinstate a generation or invalidate a newly consented grant. Check durable revisions and a healthy new-grant control. |
| ENROLL-07 · Unavailable authority and offline exposure | Make the required final owner read unavailable on an otherwise valid request. Restore it and repeat with old A credentials. Check the old JWT with the enrolled offline verifier within its valid trust window and at expiry. | Unknown eligibility returns the profiled 503. With authority restored, old credentials receive definitive denials. Offline verification can still succeed within its existing validity window and denies at expiry. |

**Wire assertions.** A definitive token denial is HTTP 400 JSON with only `{"error":"invalid_grant"}`. A definitive bearer denial is an empty HTTP 401 with `WWW-Authenticate: Bearer error="invalid_token"`. Mandatory read failure yields HTTP 503, no challenge or credential, a token response with JSON containing only `{"error":"temporarily_unavailable"}` and an empty UserInfo body. Assert `Cache-Control: no-store` on all protocol responses and `Pragma: no-cache` on token responses. [Public response contract](0003-public-routes-and-error-responses.md#decision-outcome)

**Required evidence.** Attach the signed candidate, config and harness digests, redacted wire verdicts, owner receipts showing enrollment and grant generations, mutation counts, and the observed ordering of B05, policy commits and final decisions. Keep actual credentials, subjects and other identifying values out of the packet. An approval records the policy choice. Passing results on the identified candidate establish implementation conformance. [W-002](../../../../.agents/plans/hydra/docs/github-issues.md#w-002) · [Issue 134](../../../../.agents/plans/hydra/docs/existing-work.md#issue-134)
