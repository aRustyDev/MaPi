# Talos Recovery · MVP SPEC

**First deployed at MVP, in private staging only.** Recovery exercises holds, reconciliation, custody and artifact transport on designated test projects. It first becomes a serving eligibility and acknowledgment dependency at Production.

[PoC](../../00-poc/workers/recovery.md) → [Prototype](../../01-prototype/workers/recovery.md) → **MVP** → [Production](../../../../../../docs/src/talos/workers/recovery.md)

## Stage contract

Accept a protected operator grant scoped to environment, fixture project, target, action and stable operation ID. Exercise `hold`, `inspect` and `resume`. A repeated identical call finds the existing run. Conflicting arguments, expired approval, a wrong target or an uncertain head leave the fixture held. On isolated data, exercise reserve, local apply, seal and activate with dropped replies. Pin a checkpoint, retry an indexed part and refuse an incomplete manifest. Withhold fixture reopen when the backup predates the surviving tail or a key version is missing. Record actual evidence for each transition. A drill receipt cannot settle a serving Admin intent.

## Callers, bindings and state

Use fixture-only `RECOVERY_PROJECTS` for control, a separately permissioned `RECOVERY_R2` prefix or bucket and test recovery keys for artifact drills, and a scoped `TALOS_RECOVERY` target on the isolated Authority allocation. When exercising Workflow transport, `PROJECT_SNAPSHOT` or `PROJECT_RECOVERY` receives only references and status. Security supplies purpose-scoped test key versions and MaPi supplies the fixture assignment. Exercise a held project and reject premature key retirement. For Production F11, Security attests the manifest, Recovery authorizes bootstrap or epoch change, and Authority commits the approved references through the independent seal. The serving Authority and MaPi Owner continue to admit on their current-primary checks. Enable the deployed telemetry baseline, verify separation of control and artifact grants, and drain run IDs, pins and holds before retiring a slot. [Custody and artifacts](../../../../../../docs/src/talos/recovery-protocol.md#artifact-format-and-transport)

## Qualification for Production

**Exit MVP.** Demonstrate hold/resume on one fixture, same-operation reconciliation after a lost reply, stale-writer refusal and an unaffected neighbor. Record REC-1/REC-2 and heartbeat/archive fire-and-clear evidence. **Admit Production.** W-007 requires authenticated independent head, complete tail and readable keys, zero lost acknowledged access changes and verified reopen within 60 minutes at the approved cohort. Test a later revoke, narrowed rotation and sealed cancellation after loss of the primary. Refuse reopen on a gap or missing epoch. W-008 then requires one writer and preserved post-cutover acknowledgments through reversal, including an independent hold if Control moves. [Production fault model](../../../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention)

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#key-custody-and-recovery) · [Owning task](../../../delivery/implementation-tasks.md#task-staging-recovery) · [Stage gate](../../../delivery/implementation-tasks.md#gate-mvp)
