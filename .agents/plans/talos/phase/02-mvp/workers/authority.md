# Talos Authority · MVP SPEC

**MVP placement.** A dedicated private serving Worker owns lifecycle and verification for the active project primary. Compared with Prototype, callers now receive distinct named capabilities and the exact hosted composition must meet W-005/W-006.

[PoC](../../00-poc/workers/authority.md) → [Prototype](../../01-prototype/workers/authority.md) → **MVP** → [Production](../../../../../../docs/src/talos/workers/authority.md)

## Stage contract

`TALOS_VERIFY` accepts Edge’s trusted project and observed network signal and returns allow, deny or unavailable. An allow carries only required actor/scopes and a request-bound key/version, owner generation and effective deadline. `TALOS_MACHINE_GATE` accepts only the resource owner’s final check. Reread live key status and expiry. After the check, the owner rechecks time, route and local fence immediately before dispatch. `TALOS_MANAGEMENT` accepts Admin’s signed read grant or exact prepared intent. It returns the authenticated current-primary disposition used by Admin, binding project, nonce, argument/result digests, status, local writer generation and disposition. The release profile distinguishes this proof from the production Control receipt. Machine verify and its final gate perform zero durable usage writes.

## Callers, bindings and state

Authority owns `TALOS_PROJECTS`, one SQLite DO per project, the journal, receipts, audit and purpose-scoped signing/cursor version references. MaPi owns trusted routing and the Keto resource decision. Serving traffic has no `RECOVERY_FENCE` or Jobs dependency. A separate staging fixture may expose a recovery target for the drills without granting access to serving projects. In that fixture, stage current and retained signing/cursor versions, refuse a wrong-purpose or missing reference, and reject retirement while a credential, cursor or recoverable image needs the old version. Pin artifact, bindings, schema, trust roots and effective deadlines. Enable Logs, Traces, Issues and Logpush. [Final-gate contract](../../../../../../docs/src/talos/workers/authority.md#eligibility-at-dispatch)

## Qualification for Production

**Exit MVP.** Hold a request before its final gate, acknowledge revoke and release it. Require zero handler starts. Expire a key during an await, interrupt policy or key custody, and verify the neighbor still works. Observe the durable audit with tracing disabled. W-006 calls for 10,000 keys across two projects, 100 verify arrivals/s for 30 minutes, warm regional p95 ≤150 ms and ≥25% memory headroom, or an explicitly accepted measured cohort. Exercise Authority alerts and archive delivery. **Admit Production.** Add the live Recovery gate and seal, repeat the affected load/fault cases, measure write-fence blackout, then prove preserved acknowledgments after replacement and rollback. [Qualification gates](../../../../../../docs/src/talos/stateful-release.md#qualification-gates)

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#machine-admission-and-maintenance) · [Owning task](../../../delivery/implementation-tasks.md#task-observability) · [Stage gate](../../../delivery/implementation-tasks.md#gate-mvp)
