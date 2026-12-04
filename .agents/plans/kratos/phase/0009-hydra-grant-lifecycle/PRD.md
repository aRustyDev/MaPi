# 0009 · Product requirements

## Outcome

Prove valid grant release, revoked and unavailable rejection, and durable grant-scoped cleanup with real hosted Kratos authority and pinned Hydra.

## In scope

Trusted authorization-code/session/grant mapping, MaPi login/consent integration, controlled post-commit pre-release hold, out-of-band revoke, cleanup retry/restart, adjacent grant isolation.

## Out of scope

Public fixture controls, pressure using production grants, broad subject/client cleanup, and changing the first Hydra-only pilot's Nextgen authority are excluded.

## Release criteria

- [ ] The losing refresh returns token-free invalid_grant, with permanent closure and scoped cleanup. Actual adjacent grant use succeeds, and foreign or unavailable authority fails closed.
- [ ] Before/after versions, migrations and scoped backing rows match the test contract. The permanent lifecycle behavior does not depend on test control. Capture successful ordinary issuance and cutoff semantics for #143.
- [ ] Prove ordering from the committed mint and held response through deployed Kratos revoke, live observation and a token-free invalid_grant. On restart and retry, only the target grant becomes unusable. A real same-subject/client neighbor refresh succeeds. MaPi-initiated revoke persists closure and cleanup intent before acknowledgment.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Version-bound race transcript, redacted exact grant readback, boundary matrix and a recovery proof for 0015.

## Disposition

If a receipt expires, scope changes, hold/release is ambiguous or cleanup is interrupted, let the hold expire closed, restore the fixture and reconcile the grant and neighbor before retrying. A synthetic controller transcript cannot close #142.

[#142](https://github.com/aRustyDev/MaPi/issues/142) · [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222)
