# 0010 · Stage notes

## Known considerations

The 45-second common and streamed builds completed 1/900 and 5/900 primary reads, 0/90 primary password attempts each, and 45/45 and 34/45 neighbor reads. Each failed all 80 browser journeys. Version-filtered tails observed 15 and 44 exceededMemory events. Neither run yielded a warm sign-in p95. Primary was restored to the common build.

## Concrete scenario

A lower memory copy overhead alone is insufficient if the exact hosted load still reports exceededMemory. Keep that result on the failed candidate.

## Watch for

Memory limit, open authorization discrepancy, unknown cleanup, missing instrumentation coverage or latency above the gate means the full run stays fenced until a new candidate is ready.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

A resource-limit event, credential or assurance mismatch, missed work, unknown coverage or pin change blocks the full run. End load, restore any experimental primary, observe 100% traffic and lifecycle, reconcile both databases, and retain the failed record. After a passing preflight, hand its unmodified candidate manifest to 0011 and end the stage.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## December 4 stop point

A3 is first in the Kratos queue and remains outside any active hosted window. The last Woven rehearsal found privileges on two foreign objects. The local prebinding guard passed in disposable PostgreSQL and the provider-side isolation criterion remains open. The database owner owns the current catalog audit and any authorized isolation change. Sol owns the exact resource authority check, reservation, version readback and A3 admission.

| Open criterion | Evidence and owner |
| --- | --- |
| Authorized origin and isolated reader | The Woven database owner needs to establish a current, authorized origin and exact role with zero effective foreign data-object grants. [Failure receipt](../../../../../docs/src/reports/kratos-private-staging.md#primary-smoke-and-reader-isolation-check) |
| Exact private staging and restore target | Sol needs the authorized two-lane window and fresh versions, traffic and binding readbacks for both lanes. Check private routes, unchanged verifier policy, cache disablement, TLS hostname and CA, current schema and the stock rollback versions. [Readback and rollback runbook](../../../../../src/workers/kratos/staging-smoke.md#stock-whoami-restoration-readiness) |
| 45-second hosted evidence | Sol needs the guarded 24-identity inventories, independently matched stock Argon2 parameters, complete real traffic and overlap, exact version attribution, provider outcome coverage and independent two-lane cleanup. [Local runner limits](../../../../../docs/src/reports/kratos-capacity-traffic-local.md#short-workload-and-operator-overlap) |

After the managed `highest_available` installation is finalized, use the same reviewed install inputs for `liveSessionPrebindingSQL`. Check the approved origin over verified TLS. Confirm the separate non-login definer and exact login role, expected owner and body for `mapi_live_session.read_session_highest_available(uuid,uuid,bytea)`, and effective CONNECT and schema/routine grants. From the reader login, check the intended database and run positive and negative synthetic routine cases. Confirm all eight protected tables deny direct access, including column grants. Independently verify foreign object grants from authorized administrator metadata, without accessing foreign data. A failed check stops binding and activation. Re-run the checks on role, ACL or origin drift.

This coordination used local disposable fixtures and GitHub. No hosted lane was changed or reserved, so there is no hosted teardown from this run. Stage 0010 remains incomplete and stage 0011 awaits a passing preflight on the same selected candidate.
