# Kratos MVP specification

Exact private hosted composition with browser, operator and Hydra lifecycle. The adopted one-time invitation requires Courier. Verification and reset follow project eligibility. Journal experiments stay isolated until the stronger profile is qualified.

**Browser Session.** Pin private ingress, `ASSETS`, registry/scope bindings, B04/B05 namespaces, flow/session protection keys and the Engine/owner services. The split contracts expose B03 to ingress, B06 to Hydra and B07 to Control. Use stock WhoAmI unless the B29 digest and B23 Reader profile qualifies. [Worker specification](../../../../../docs/src/kratos/workers/browser-session.md#mvp)

**Control.** For the split pilot, B18 authenticates operators, B02 resolves routes from B19 registry/scope DOs, and B12 reaches scoped Engine operations. The scheduled B07 close scan persists intent, B20 starts reconciliation and B21 reaches Hydra for verified grants. Pin actor trust roots and protected operation receipts. Exercise B22 recovery and B25–B28 only in the isolated rehearsal that needs them. [Worker specification](../../../../../docs/src/kratos/workers/control.md#mvp)

**Courier.** Qualify B13 to Engine for scan, claim, dispatch marker and settlement against authoritative SQL. Use B14, B15, B16 DLQ, Cron and an approved B17 provider with a scoped sender secret. Fence the stock sender for the lane before enabling egress. [Worker specification](../../../../../docs/src/kratos/workers/courier.md#mvp)

**Edge.** Use the pinned private ingress, assets and same-environment browser target for both 0006 lanes. Read the current scope from the authorized registry. B01 public traffic and Flagship cohort switching enter at production. [Worker specification](../../../../../docs/src/kratos/workers/edge.md#mvp)

**Engine.** Pin 0006 private Engine, stable `KRATOS_SECRET`, B09 and cache-disabled B11 to each primary. Scope B08 browser/owner, B12 operator and B13 job operations to their callers. An existing dedicated read/relay adapter needs its own restricted role until that port is qualified. B25–B28 exercises use an isolated lane. [Worker specification](../../../../../docs/src/kratos/workers/engine.md#mvp)

**Live Session Reader.** Default both lanes to stock WhoAmI. A selected private trial pins B23, the caller’s B29 key ring/profile, and B24 cache-disabled Hyperdrive with a restricted DB role, exact primary schema, assurance policy and routine version. [Worker specification](../../../../../docs/src/kratos/workers/live-session-reader.md#mvp)

**Password Verifier.** Pin the private B09 service, B10 Container class/image, resource limits and policy on the same 0006 two-lane candidate as Engine. Store generated hashes only through Engine. [Worker specification](../../../../../docs/src/kratos/workers/password-verifier.md#mvp)

## Acceptance

The exact build and schema pass adopted browser and real-origin revocation evidence from #142 and #143, the tenant and pagination fixtures, and the hosted capacity gate. Any unapproved account journey stays out of the pilot.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For MVP, exercise operational dashboards, owner notification, alert clearing and telemetry loss under the agreed workload. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
