# Kratos fenced roadmap

The stage numbers order the dependency graph. Teams can start a branch when its own prerequisites are proven. GitHub issues retain the canonical external dependencies.

| Milestone | Fenced stages | Exit |
| --- | --- | --- |
| PoC | 0001–0002 | Stock contract, parity on the bounded two-backend fixture, transaction rollback and complete package measurement |
| Prototype | 0003–0005 | Exact owner and schema, retained browser adapter and live local session lifecycle |
| MVP | 0006–0015 | Private exact candidate, approved hosted browser and operator behavior, real Hydra grant race, full capacity and isolated outage, conditional email evidence |
| Production | 0016–0018 | Post-backup state recovery, one-writer cohort and reversible rehearsal, signed release dossier |

## Parallel work available now

| Work that can start together | Output that ends this slice | Resource boundary |
| --- | --- | --- |
| [0010 · capacity repair](phase/0010-capacity-readiness/PLAN.md) | Package the locally qualified session reader, role/routine and rollback. Prepare a version-attributed 45-second preflight. | Local reader/measurement fixture. First priority for the two-lane hosted window once preconditions pass. |
| [0007 · browser](phase/0007-hosted-browser/PLAN.md) and [0009 · Hydra](phase/0009-hydra-grant-lifecycle/PLAN.md) | Browser finishes the missing denial/list cases. Hydra prepares authenticated fixed-case adapters, receipt custody and exact-grant restoration. | Separate worktrees and disposable databases. Coordinate shared browser-file edits. The full hosted Hydra race waits for #133 and verified hosted wiring. |
| [0012 · outage](phase/0012-origin-outage/PLAN.md) | Verify the fault package, resource manifest, resolver/TLS settings, independent neighbor and teardown locally. | Disposable fault fixture. Hosted provisioning and credential handoff require authority for that exact topology. |
| [0013 · courier](phase/0013-courier-delivery/PLAN.md) and [0014 · account flows](phase/0014-account-recovery/PLAN.md) | Courier proves fenced completion and ambiguity against a local synthetic provider. Account-flow fixtures cover activation, enumeration and sibling-session reset. | Separate synthetic mail/data fixtures. Real delivery and adopted hosted flows wait for the sender, recipient and project prerequisites. |
| [0002 · PoC follow-up](phase/0002-runtime-poc/PLAN.md) | Close remaining local interruption, verifier-concurrency and isolate-measurement gaps against stock. | Disposable backends. Run quantitative local measurements in their own quiet interval. This work does not invalidate the bounded #138 staging proof. |

Carry forward **0001, 0003–0006 and 0008** at their published scope. Hold **0011 and 0015–0018** for the listed prerequisites. All 18 dispositions and their standalone prompts appear in the [stage index](phase/INDEX.md).

## Order of hosted work

1. Read back [0006](phase/0006-private-staging/PLAN.md). Claim both staging lanes for 0010 when the package, authority and rollback are ready. Record the owner, Worker versions, bindings, databases, fixture IDs in private records, and start/end times. Close each window with traffic readback and independently verified cleanup.
2. A passing 0010 on the selected build unlocks [0011](phase/0011-sustained-capacity/PLAN.md). The healthy load needs both lanes, an uncontaminated neighbor, and visibility into the shared verifier and management traffic. Run hosted browser, Hydra and mail exercises in separate windows wherever they share these resources. Local preparation can continue.
3. Run 0012 in parallel with hosted work only when the fault origin, healthy control, traffic, shared services and telemetry are independently attributable and isolated. Otherwise reserve a separate window. A healthy benchmark and a fault window need separate receipts.
4. [0015](phase/0015-mvp-handoff/PLAN.md) consumes the completed browser, grant, load, outage and adopted account-journey receipts. Under #229 the separate [0016 recovery rehearsal](phase/0016-recovery-failover/PLAN.md) can start after W-009 on an authorized isolated loss model while the MVP dossier is reviewed. [0017](phase/0017-cohort-cutover/PLAN.md) consumes the recovery receipt. [0018](phase/0018-production-handoff/PLAN.md) consumes all three handoffs.

If a candidate or shared resource changes during a window, release the affected result as incomplete. Read back the actual serving state and identify which results need replay before dispatching another run. [MVP evidence review](refs/mvp-review.md)

## Dependency and requalification rules

- 0006 may start in parallel with late local contract work after 0002, 0003 and the private staging decision. Hosted browser and operator results still consume 0005.
- Courier local work may begin after 0003 and 0004. A hosted sender adds 0006 and explicit project/sender eligibility.
- Prepare capacity telemetry independently of the candidate repair. Bind the telemetry result to the exact version and test window before accepting coverage.
- Final #143 disposition consumes applicable 0009 and 0014 evidence. Stage 0007 is the browser contract and journey observation fence.
- A change to Wasm, schema, verifier, binding or browser asset triggers explicit impact review and replay of affected gates. Results remain attached to the pins that produced them.

[Canonical MVP milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/02-mvp.md) · [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md) · [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)

<!-- OBS-v1 -->
## Worker observability acceptance

Each active role inherits the stage-specific signal contract and operation proof. Embedded work uses the serving host. Preserve explicitly disabled roles and document their activation gate. See [Kratos OBS-v1](observability.md#task-observe).
