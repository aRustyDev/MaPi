# Kratos Production specification

Target six-Worker composition with optional qualified reader, independent journal and approved public routing.

**Browser Session.** Edge calls B03, Hydra B06 and Control/reconciliation steps B07. Resolve current routing via B02, retain B04/B05 and B08 with the scoped key binding, and add B29 then B23 only for a retained Reader. [Worker specification](../../../../../docs/src/kratos/workers/browser-session.md#production)

**Control.** Keep B02/B07/B12/B18–B22. Enable B20 authority-recovery and cohort-cutover Workflows for their approved scopes. Engine uses B25/B26, only the restoring Engine reads B27, and Control alone accesses independent B28 JournalState. Keep checkpoint evidence, verification roots and recovery key custody outside the primary restore domain. [Worker specification](../../../../../docs/src/kratos/workers/control.md#production)

**Courier.** Keep B13–B17. Engine journals covered enqueue and terminal dispositions through Control. Operator redrive runs Control → Engine B12 and the next Courier sweep republishes an eligible ID. The consumer has no direct journal or writer binding. [Worker specification](../../../../../docs/src/kratos/workers/courier.md#production)

**Edge.** B01 HTTPS terminates at Edge. B02 resolves scope at Control and B03 forwards to Browser & Session. Bind environment-specific `FLAGS` and pinned `ASSETS`. Edge has no DB, DO or cookie-key binding. [Worker specification](../../../../../docs/src/kratos/workers/edge.md#production)

**Engine.** Retain B08/B09/B11–B13. In one SQL transaction persist the mutation, receipt, sequence and encrypted outbox. Engine calls Control on B26 admission and B25 append. The recovery Workflow commands B12, and only the restoring Engine reads B27. B28 storage belongs to Control. Bind versioned Engine signing and encryption keys. [Worker specification](../../../../../docs/src/kratos/workers/engine.md#production)

**Live Session Reader.** Only approved profiles bind B23/B24 and caller-side B29. The Reader remains private and execute-only. Browser & Session retains its final fence and access to stock WhoAmI for the approved fallback. [Worker specification](../../../../../docs/src/kratos/workers/live-session-reader.md#production)

**Password Verifier.** Retain Engine-only B09 and private B10 on the digest-pinned, egress-restricted image. Runtime input remains ephemeral. Retain the release image and policy provenance outside request handling. [Worker specification](../../../../../docs/src/kratos/workers/password-verifier.md#production)

## Acceptance

An isolated post-backup acknowledged security mutation survives the declared primary-loss model. The one-writer migration resolves identity conflicts and token epochs. A candidate-specific dossier and ownership sign-off are ready for the application release.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
