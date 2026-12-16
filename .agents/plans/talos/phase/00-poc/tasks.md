# Talos PoC tasks

Record the [protected window manifest](../../delivery/transitional-work.md#window-manifest-and-closeout) before allocating or changing resources. Close out each attempted evidence window below.

- [Pin and reproduce the runtime](../../delivery/implementation-tasks.md#task-runtime). Pinned Talos source, schema, Go/Wasm artifact, native oracle and synthetic two-project harness with provenance.
- [W-001 contract gate](../../delivery/implementation-tasks.md#gate-poc). Pinned native and Worker results cover all six SDK operations and negative transport cases with reviewed, matched evidence. The four-operation local PoC report alone covers its recorded subset. **Blocks** · W-002 and W-003 advancement until W-001 evidence covers the selected pin and contract. Evidence from a later candidate can fill a gap only after its pin, scope and method match are verified.
- [Close out the pinned comparison](../../delivery/implementation-tasks.md#task-poc-closeout). Attach independent resource readback or an explicit retained/open disposition for the original attempt, including failed runs.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/implementation-tasks.md) · [Delivery tasks and gates](../../delivery/implementation-tasks.md#poc)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
