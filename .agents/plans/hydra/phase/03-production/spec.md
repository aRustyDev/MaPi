# Hydra Production specification

Public Edge plus private Session, Issuer, Jobs and Control in the full target. Qualify the exact activated composition, independent authority and recovery, emergency key retirement, cutover/reversal, on-call delivery, and measured operating envelope. Scope rollout to the approved cohort.

**Control.** Private Control owns scoped intent and ControlState, invokes owner operations and Workflows through B13–B17, and provides B18, B20 and B21 where applicable. [Worker specification](../../../../../docs/src/hydra/workers/control.md#production)

**Edge.** The standalone public Edge dispatches through B02 Session and B03 Issuer, serves B08 assets, and uses Flagship for qualified cohort selection. [Worker specification](../../../../../docs/src/hydra/workers/edge.md#production)

**Issuer.** Private Issuer publishes committed cleanup through B09, serves B11, uses B18 where the approved acknowledgment requires it, and checks B20/B21 for admission and recovery. [Worker specification](../../../../../docs/src/hydra/workers/issuer.md#production)

**Jobs.** Private Jobs consumes B10, invokes B11 and emits B12 continuations. Issuer publishes B09 and the broker sends exhausted messages to B19. Control and Issuer operator paths support scoped redrive. [Worker specification](../../../../../docs/src/hydra/workers/jobs.md#production)

**Session.** Private Session exposes Browser, SessionAuthority, SessionOps and SessionRecovery. It owns Registry and NextgenApplication state and checks B20 admission and B21 replay. [Worker specification](../../../../../docs/src/hydra/workers/session.md#production)

## Acceptance

Close the issuer-only handoff on demonstrated incident behavior, measured capacity, verified independent recovery and rollback, eligible RP cohort, and explicit promotion authority. An incomplete gate keeps production promotion and reopening closed.

Qualify the first standalone Edge on Stage with the existing Session and Issuer writers and pinned namespaces. For an intermediate production composition, the Hydra release reviewer and application owner jointly approve the exact cohort and gate before qualification. The reviewer records pass or hold against the scoped evidence. The application owner separately authorizes live movement and any reopening. The full five-Worker handoff includes H19/H20, single-writer reversal, Jobs, Workflows and five-role operations. [Rehearsal, evidence and approval sequence](../0700-production-handoff/SPEC.md#stage-rehearsal-and-production-authority)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Hydra OBS-v1](../../observability.md#task-observe).
