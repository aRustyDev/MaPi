# Talos Prototype tasks

Record the [protected window manifest](../../delivery/transitional-work.md#window-manifest-and-closeout) before allocating or changing resources. Close out each attempted evidence window below.

- [Freeze v1 caller, grant and receipt fixtures](../../delivery/implementation-tasks.md#task-wire-contract). Producer and receiver vectors for canonical signed claims, normalized argument/result digests and receipt verification, with version/length/deadline limits per binding.
- [Prove atomic lifecycle and replay](../../delivery/implementation-tasks.md#task-lifecycle). Project/request-scoped issue receipt bound to its initiating principal and digest, prepared rotation receipt lookup, distinct owner intent nonce, terminal journal, lifecycle audit and one-time response behavior.
- [Qualify scoped Admin and inventory](../../delivery/implementation-tasks.md#task-admin-inventory). Scoped owner read, prepared command, inspect and cancel grants, exact route, prepared intent settlement, authorized list/detail and project/filter-bound cursor.
- [Verify expiry and bounded maintenance](../../delivery/implementation-tasks.md#task-maintenance). Synchronous trusted-time expiry on all live checks. Only the isolated direct-verify compatibility profile can opt into a version-guarded last-used alarm.
- [W-002–W-004 prototype gate](../../delivery/implementation-tasks.md#gate-prototype). Scoped lifecycle, inventory, expiry and restart cases have candidate-matched evidence, with unsupported and untested behavior recorded. **Blocks** · W-005 acceptance for a changed or unproven capability.
- [Close out lifecycle, inventory and expiry windows](../../delivery/implementation-tasks.md#task-prototype-closeout). Attach independent resource readback or an explicit retained/open disposition for the original attempt, including failed runs.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/implementation-tasks.md) · [Delivery tasks and gates](../../delivery/implementation-tasks.md#prototype)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
