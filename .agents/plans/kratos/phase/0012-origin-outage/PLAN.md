# 0012 · Hosted outage and runtime characterization · Standalone stage plan

**Milestone** MVP · **Work item** W-009 · **Snapshot** Isolated package and local fault controls exist. Hosted fault topology and drill are outstanding. · [#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## Run status and parallel work

**Ready to prepare.** Check the disposable topology, adapters and teardown locally while 0010 proceeds. A hosted fault window requires its own approved database, tunnel, Hyperdrive, Worker and healthy control. Serialize with 0011 if any measured dependency or observer is shared.

## Goal

Prove typed fail-closed behavior during an isolated PostgreSQL origin outage and characterize cold start, saturation and pool disposal.

## Scope

An authorized disposable TLS origin and dedicated tunnel/Hyperdrive, affected-lane denial, untouched neighbor continuity, same endpoint restoration and separate runtime observations. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

## Non-goals

Do not interrupt shared Neon, change production TLS or credentials, combine an outage with the healthy load measurement, or claim production failover from this test.

## Prerequisites

- Stage inputs · [0006](../0006-private-staging/PLAN.md) for design · [0010](../0010-capacity-readiness/PLAN.md) matching candidate for combined #227 acceptance.
- Prepare without waiting for full load. For hosted execution verify authorization for disposable resources and credential handoff, a dedicated resolver and tunnel, VPC CA/hostname and cache-disabled Hyperdrive, an unchanged neighbor and independent before/during/after observers. Pin the container identity, engine input hashes and expected session count before inducing the fault.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The disposable fault-engine generator, local-only adapter, TLS hostname check and Wrangler dry runs are available. Hosted provisioning and credential handoff were previously blocked in the operating session. The reports establish local behavior only. Verify present resource authority before scheduling.

## Example

Stop a test-only origin while its Worker configuration and hostname stay pinned. A replacement or misconfigured target must be recorded as a different run.

## Steps and tasks

1. Pin both lanes, their independent database/tunnel/Hyperdrive identities and the exact artifact. Establish a live affected and neighboring session and direct DB reachability.
2. Disable only the disposable origin using the reviewed fault mechanism. Exercise typed read and password failure, confirm no session issuance and a still-live neighbor.
3. Restore the same endpoint, independently verify PostgreSQL and both lanes, then remove the temporary resources and reconcile data and versions.
4. Under separately labeled windows, gather cold observations, controlled saturation and connection pool disposal and distinguish provider signals from local measurements.
5. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] The hosted failed lane returns the documented closed unavailable outcomes without a session/handoff. The neighbor remains active and the same endpoint recovers.
- [ ] The run records exact pins, independent outage/restoration evidence, cold/saturation/pool results and zero synthetic leftovers.
- [ ] While only the disposable origin is down, both target live read and prepared password flow return typed unavailable with no issuance. The neighbor stays active. Restore the same endpoint, independently read both sessions and the unchanged count, verify TLS/binding identity and account for every temporary resource.

## Failure criteria

A shared-origin side effect, confirmed mint during outage, authentication availability conflated with success, no proof of restoration, or unknown pool behavior leaves the relevant #227 gate open. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A hosted fault report and cold/runtime characterization for 0015 and the #227 decision.

If authorization, origin identity or physical separation is missing, stop at the reviewed manifest. After an ambiguous stop, restore/read back that same container before retrying. Keep hosted fault and cold/saturation/pool-disposal results individually open until observed. On completion, record restoration, disposal and cleanup, then release the isolated topology. Production failover belongs to 0016.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0012 — Hosted outage and runtime characterization.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0012-origin-outage/. Replay earlier evidence only when needed to verify this stage.

Scope
An authorized disposable TLS origin and dedicated tunnel/Hyperdrive, affected-lane denial, untouched neighbor continuity, same endpoint restoration and separate runtime observations.
Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

Run status at the reviewed snapshot
Ready to prepare · Check the disposable topology, adapters and teardown locally while 0010 proceeds. A hosted fault window requires its own approved database, tunnel, Hyperdrive, Worker and healthy control. Serialize with 0011 if any measured dependency or observer is shared.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0006 for design · 0010 matching candidate for combined #227 acceptance. Prepare without waiting for full load. For hosted execution verify authorization for disposable resources and credential handoff, a dedicated resolver and tunnel, VPC CA/hostname and cache-disabled Hyperdrive, an unchanged neighbor and independent before/during/after observers. Pin the container identity, engine input hashes and expected session count before inducing the fault.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- The hosted failed lane returns the documented closed unavailable outcomes without a session/handoff. The neighbor remains active and the same endpoint recovers.
- The run records exact pins, independent outage/restoration evidence, cold/saturation/pool results and zero synthetic leftovers.
- While only the disposable origin is down, both target live read and prepared password flow return typed unavailable with no issuance. The neighbor stays active. Restore the same endpoint, independently read both sessions and the unchanged count, verify TLS/binding identity and account for every temporary resource.

Failure criterion
A shared-origin side effect, confirmed mint during outage, authentication availability conflated with success, no proof of restoration, or unknown pool behavior leaves the relevant #227 gate open.

Stop point
If authorization, origin identity or physical separation is missing, stop at the reviewed manifest. After an ambiguous stop, restore/read back that same container before retrying. Keep hosted fault and cold/saturation/pool-disposal results individually open until observed. On completion, record restoration, disposal and cleanup, then release the isolated topology. Production failover belongs to 0016.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Kratos outage and isolated origin runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Cloudflare Workers limits and memory outcomes](https://developers.cloudflare.com/workers/platform/limits/#memory)
- [Isolated fault package and hosted provisioning contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md#isolated-hosted-outage-preparation)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
