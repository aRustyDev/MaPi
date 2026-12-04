# 0004 · Product requirements

## Outcome

Freeze the MaPi-to-Kratos browser adapter contract and replay the exact retained ZITADEL password component on two isolated origins.

## In scope

Project and Origin validation, method/path matrix, flow ownership, redirects, cookie and CSRF boundaries, accepted password flow and recovery from interrupted submit.

## Out of scope

Live staging certification, Hydra login/consent, broader self-service, and unlisted native/admin routes are separate.

## Release criteria

- [ ] Both official component sign-ins create a session only in the correct scope, with the expected cookie and return behavior.
- [ ] Each negative route has a typed denial or controlled retry. No successful unauthorized release, unsafe redirect or unintended upstream dispatch occurs.
- [ ] For denied and interrupted flows, record the HTTP outcome, absence of a released usable cookie and fresh-flow recovery. Track unreleased stock sessions after an admission change separately under #306.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Route and adapter matrix, retained asset checksum, independent browser results, and a handoff to 0005 and hosted browser qualification.

## Disposition

Hand off the local route contract. Refer any backing-session cleanup gap to #306 before claiming that stronger property.

[#216](https://github.com/aRustyDev/MaPi/issues/216) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#217](https://github.com/aRustyDev/MaPi/issues/217)
