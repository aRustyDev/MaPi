# 0012 · Product requirements

## Outcome

Prove typed fail-closed behavior during an isolated PostgreSQL origin outage and characterize cold start, saturation and pool disposal.

## In scope

An authorized disposable TLS origin and dedicated tunnel/Hyperdrive, affected-lane denial, untouched neighbor continuity, same endpoint restoration and separate runtime observations.

## Out of scope

Do not interrupt shared Neon, change production TLS or credentials, combine an outage with the healthy load measurement, or claim production failover from this test.

## Release criteria

- [ ] The hosted failed lane returns the documented closed unavailable outcomes without a session/handoff. The neighbor remains active and the same endpoint recovers.
- [ ] The run records exact pins, independent outage/restoration evidence, cold/saturation/pool results and zero synthetic leftovers.
- [ ] While only the disposable origin is down, both target live read and prepared password flow return typed unavailable with no issuance. The neighbor stays active. Restore the same endpoint, independently read both sessions and the unchanged count, verify TLS/binding identity and account for every temporary resource.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A hosted fault report and cold/runtime characterization for 0015 and the #227 decision.

## Disposition

If authorization, origin identity or physical separation is missing, stop at the reviewed manifest. After an ambiguous stop, restore/read back that same container before retrying. Keep hosted fault and cold/saturation/pool-disposal results individually open until observed. On completion, record restoration, disposal and cleanup, then release the isolated topology. Production failover belongs to 0016.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
