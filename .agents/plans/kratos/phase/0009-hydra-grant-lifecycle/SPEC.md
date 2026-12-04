# 0009 · Technical specification

## Contract

Prove valid grant release, revoked and unavailable rejection, and durable grant-scoped cleanup with real hosted Kratos authority and pinned Hydra. The local stock held refresh and restart fixture proves grant-scoped cleanup. The route-free case package, ephemeral Stage A receipt input and fixed-case controller now exist. Their synthetic tests leave grant admission, caller authentication, deployed namespace identity and hosted recovery unproved.

## Scope and preconditions

Trusted authorization-code/session/grant mapping, MaPi login/consent integration, controlled post-commit pre-release hold, out-of-band revoke, cleanup retry/restart, adjacent grant isolation.

0005 contract, 0006 hosted pin, #133 issuer prerequisite, exact reviewed route-free test harness, explicit staging scope and independent issuer/DB verification. Obtain the applicable #133 hosted issuer qualification. Verify private case input/capabilities, real authorization-code grant and durable exact-grant mapping, shared SessionStore namespace, controller identity, independent token-output observer, adjacent grant, restoration adapter and teardown. Use the known browser baseline without waiting for final #143 closure.

## Observable behavior

- The losing refresh returns token-free invalid_grant, with permanent closure and scoped cleanup. Actual adjacent grant use succeeds, and foreign or unavailable authority fails closed.
- Before/after versions, migrations and scoped backing rows match the test contract. The permanent lifecycle behavior does not depend on test control. Capture successful ordinary issuance and cutoff semantics for #143.
- Prove ordering from the committed mint and held response through deployed Kratos revoke, live observation and a token-free invalid_grant. On restart and retry, only the target grant becomes unusable. A real same-subject/client neighbor refresh succeeds. MaPi-initiated revoke persists closure and cleanup intent before acknowledgment.

## Denial and failure boundary

Any stale token release, missing durable intent, unexpected grant mutation, broad fixture control, invalid public route, or inability to prove real hosted mint and revoke blocks the stage. Public fixture controls, pressure using production grants, broad subject/client cleanup, and changing the first Hydra-only pilot's Nextgen authority are excluded.

## Reference scenario

A held refresh for grant A loses after the stock revoke commits. Grant B for the same subject/client remains usable after cleanup and restart.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Local grant-scoped barrier and cleanup evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/hydra-grant-scoped-barrier-local.md)
- [Hosted Kratos grant lifecycle acceptance](https://github.com/aRustyDev/MaPi/issues/142)
- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Private Stage A receipt and custody](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/hydra-grant-scoped-barrier-local.md#private-stage-a-receipt-input)
- [Fixed-case Hydra controller contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/experiments/hydra-phase0/README.md#fixed-case-controller-prototype)
