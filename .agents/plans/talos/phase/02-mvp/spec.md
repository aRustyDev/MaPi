# Talos MVP specification

Three private Workers in the proposed composition. Admin and Authority serve the MaPi paths. Recovery drills holds and same-operation reconciliation on isolated staging fixtures. The live path relies on the current Authority and MaPi resource owner.

**Admin.** Expose `TALOS_ADMIN` → `TalosAdmin.execute(call, input)` for the canonical bounded request and ephemeral operator context. Use `authorizeRead` for list/detail. Use `prepare` for issue, rotate, revoke and rotation receipt lookup. Carry method, observed origin, project, principal, action, digest, route generation, nonce and deadline through the appropriate grants. A signed read grant cannot invoke a prepared command. Return 201 and one fresh secret only after settlement, metadata and Location on identical issue replay, 204 on fresh revoke, and 503 while the outcome is unknown. Apply no-store at protected intake. [Worker specification](workers/admin.md)

**Authority.** `TALOS_VERIFY` accepts Edge’s trusted project and observed network signal and returns allow, deny or unavailable. An allow carries only required actor/scopes and a request-bound key/version, owner generation and effective deadline. `TALOS_MACHINE_GATE` accepts only the resource owner’s final check. Reread live key status and expiry. After the check, the owner rechecks time, route and local fence immediately before dispatch. `TALOS_MANAGEMENT` accepts Admin’s signed read grant or exact prepared intent. It returns the authenticated current-primary disposition used by Admin, binding project, nonce, argument/result digests, status, local writer generation and disposition. The release profile distinguishes this proof from the production Control receipt. Machine verify and its final gate perform zero durable usage writes. [Worker specification](workers/authority.md)

**Jobs.** An isolated consumer fixture can test `AuditEventV1`. Use the producer’s fixed field allowlist, canonical bytes and digest. Try exact duplicates, reordered events, a repeated scoped ID with different bytes and a mixed batch. A valid sibling can settle independently. A conflicting object must keep its original bytes and produce an integrity disposition. Distinguish the producer’s broker-send result from the consumer’s durable sink result. [Worker specification](workers/jobs.md)

**Recovery.** Accept a protected operator grant scoped to environment, fixture project, target, action and stable operation ID. Exercise `hold`, `inspect` and `resume`. A repeated identical call finds the existing run. Conflicting arguments, expired approval, a wrong target or an uncertain head leave the fixture held. On isolated data, exercise reserve, local apply, seal and activate with dropped replies. Pin a checkpoint, retry an indexed part and refuse an incomplete manifest. Withhold fixture reopen when the backup predates the surviving tail or a key version is missing. Record actual evidence for each transition. A drill receipt cannot settle a serving Admin intent. [Worker specification](workers/recovery.md)

## Acceptance

Two isolated hosted projects pass the machine-route credential and delegated permission matrix. Rejected operations cause zero handler starts and zero durable mutations. A staged load and failure run meets the proposed bounds or records the approved cohort limit with evidence.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For MVP, exercise operational dashboards, owner notification, alert clearing and telemetry loss under the agreed workload. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
