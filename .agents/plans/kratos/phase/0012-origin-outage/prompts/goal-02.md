# 0012.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0012 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0012-origin-outage/PLAN.md and the current authoritative evidence.

Scope
An authorized disposable TLS origin and dedicated tunnel/Hyperdrive, affected-lane denial, untouched neighbor continuity, same endpoint restoration and separate runtime observations.
Current run boundary · Ready to prepare · Check the disposable topology, adapters and teardown locally while 0010 proceeds. A hosted fault window requires its own approved database, tunnel, Hyperdrive, Worker and healthy control. Serialize with 0011 if any measured dependency or observer is shared.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006 for design · 0010 matching candidate for combined #227 acceptance. Prepare without waiting for full load. For hosted execution verify authorization for disposable resources and credential handoff, a dedicated resolver and tunnel, VPC CA/hostname and cache-disabled Hyperdrive, an unchanged neighbor and independent before/during/after observers. Pin the container identity, engine input hashes and expected session count before inducing the fault.

Tasks
- Pin both lanes, their independent database/tunnel/Hyperdrive identities and the exact artifact. Establish a live affected and neighboring session and direct DB reachability.
- Disable only the disposable origin using the reviewed fault mechanism. Exercise typed read and password failure, confirm no session issuance and a still-live neighbor.
- Restore the same endpoint, independently verify PostgreSQL and both lanes, then remove the temporary resources and reconcile data and versions.
- Under separately labeled windows, gather cold observations, controlled saturation and connection pool disposal and distinguish provider signals from local measurements.

Acceptance criteria
- The hosted failed lane returns the documented closed unavailable outcomes without a session/handoff. The neighbor remains active and the same endpoint recovers.
- The run records exact pins, independent outage/restoration evidence, cold/saturation/pool results and zero synthetic leftovers.
- While only the disposable origin is down, both target live read and prepared password flow return typed unavailable with no issuance. The neighbor stays active. Restore the same endpoint, independently read both sessions and the unchanged count, verify TLS/binding identity and account for every temporary resource.

Stop point
If authorization, origin identity or physical separation is missing, stop at the reviewed manifest. After an ambiguous stop, restore/read back that same container before retrying. Keep hosted fault and cold/saturation/pool-disposal results individually open until observed. On completion, record restoration, disposal and cleanup, then release the isolated topology. Production failover belongs to 0016.
```
