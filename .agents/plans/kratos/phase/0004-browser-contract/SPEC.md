# 0004 · Technical specification

## Contract

Freeze the MaPi-to-Kratos browser adapter contract and replay the exact retained ZITADEL password component on two isolated origins. MaPi maps the trusted host to scope and adapts allowed flow fields. Kratos owns the flow and validates credentials. The retained component consumes the resulting browser contract.

## Scope and preconditions

Project and Origin validation, method/path matrix, flow ownership, redirects, cookie and CSRF boundaries, accepted password flow and recovery from interrupted submit.

0001 version ledger, 0003 owner contract, the verified @zitadel/components 0.7.0 standalone asset and independent local project fixtures. Record the retained component bytes and hash, two trusted origins, and separate cookie jars. Keep a stock control and capture both ends of an interrupted submit.

## Observable behavior

- Both official component sign-ins create a session only in the correct scope, with the expected cookie and return behavior.
- Each negative route has a typed denial or controlled retry. No successful unauthorized release, unsafe redirect or unintended upstream dispatch occurs.
- For denied and interrupted flows, record the HTTP outcome, absence of a released usable cookie and fresh-flow recovery. Track unreleased stock sessions after an admission change separately under #306.

## Denial and failure boundary

An open redirect, cross-project cookie or flow acceptance, reused interrupted flow, unexpected admin forwarding or an unpinned frontend asset blocks handoff. Live staging certification, Hydra login/consent, broader self-service, and unlisted native/admin routes are separate.

## Reference scenario

A foreign flow ID fails without consuming the valid flow in its owning origin. A fresh local flow succeeds after an interrupted submit.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Local Prototype evidence and requirements](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/01-prototype.md)
- [ZITADEL journey matrix and two-lane staging proof](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-synthetic-composition-local.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
