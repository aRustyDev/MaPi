# 0012 · Technical specification

## Contract

Prove typed fail-closed behavior during an isolated PostgreSQL origin outage and characterize cold start, saturation and pool disposal. The disposable fault-engine generator, local-only adapter, TLS hostname check and Wrangler dry runs are available. Hosted provisioning and credential handoff were previously blocked in the operating session. The reports establish local behavior only. Verify present resource authority before scheduling.

## Scope and preconditions

An authorized disposable TLS origin and dedicated tunnel/Hyperdrive, affected-lane denial, untouched neighbor continuity, same endpoint restoration and separate runtime observations.

Prepare without waiting for full load. For hosted execution verify authorization for disposable resources and credential handoff, a dedicated resolver and tunnel, VPC CA/hostname and cache-disabled Hyperdrive, an unchanged neighbor and independent before/during/after observers. Pin the container identity, engine input hashes and expected session count before inducing the fault.

## Observable behavior

- The hosted failed lane returns the documented closed unavailable outcomes without a session/handoff. The neighbor remains active and the same endpoint recovers.
- The run records exact pins, independent outage/restoration evidence, cold/saturation/pool results and zero synthetic leftovers.
- While only the disposable origin is down, both target live read and prepared password flow return typed unavailable with no issuance. The neighbor stays active. Restore the same endpoint, independently read both sessions and the unchanged count, verify TLS/binding identity and account for every temporary resource.

## Denial and failure boundary

A shared-origin side effect, confirmed mint during outage, authentication availability conflated with success, no proof of restoration, or unknown pool behavior leaves the relevant #227 gate open. Do not interrupt shared Neon, change production TLS or credentials, combine an outage with the healthy load measurement, or claim production failover from this test.

## Reference scenario

Stop a test-only origin while its Worker configuration and hostname stay pinned. A replacement or misconfigured target must be recorded as a different run.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos outage and isolated origin runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Cloudflare Workers limits and memory outcomes](https://developers.cloudflare.com/workers/platform/limits/#memory)
- [Isolated fault package and hosted provisioning contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md#isolated-hosted-outage-preparation)
