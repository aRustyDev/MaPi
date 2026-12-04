# 0006 · Product requirements

## Outcome

Pin a common Kratos artifact and identity schema on two private Worker lanes with separate verified PostgreSQL and Hyperdrive bindings.

## In scope

The approved Woven Neon project, dedicated synthetic databases, staging topology, migration and credential roles, stock verifier continuity, deployment pins, rollback and readback.

## Out of scope

Public routes, production authority, arbitrary profile selection, sweeping database changes and changing the existing stable engine secret are outside this stage.

## Release criteria

- [ ] Two isolated private engines serve a reviewed common build/schema with verified bindings, 100% desired versions, explicit routes policy, and compatible rollback. Candidate size and startup meet 55 MiB and 750 ms.
- [ ] Pinned lifecycle smoke, migration head/count, privilege separation, isolation and cleanup all pass with a redacted run record.
- [ ] After any change or rollback, read the active deployment back and verify the retained browser sign-in, targeted first-read 401, live neighbor, expiry and sign-out. Record both database cleanup counts and the migration ledger.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Reviewed topology and pin manifest, rollback target, and exact staging proof for hosted browser, operator and capacity lanes.

## Disposition

A dry run or submitted rollback is insufficient. Hold the lane until the serving versions, lifecycle and physical cleanup are observed, then release the reservation.

[#138](https://github.com/aRustyDev/MaPi/issues/138) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
