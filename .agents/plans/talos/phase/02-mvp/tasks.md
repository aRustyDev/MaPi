# Talos MVP tasks

Record the [protected window manifest](../../delivery/transitional-work.md#window-manifest-and-closeout) before allocating or changing resources. Close out each attempted evidence window below.

- [Freeze the private binding graph after local admission](../../delivery/implementation-tasks.md#task-deployment). Readback of exact script/version, full commit, Repo/Branch, named callers and entrypoints, environment-specific namespaces, secret references, triggers, and compatible fallback. Record private routes/domains, workers.dev and preview URLs disabled. Bind only the capabilities in the stage SPEC.
- [Integrate the three-Worker private MVP](../../delivery/implementation-tasks.md#task-admission). Exact private Admin, Authority and Recovery deployment composition. Admin and Authority serve the approved MaPi lanes. Recovery is bound to isolated staging drill controls and does not govern live MVP admission.
- [Exercise private Recovery in staging](../../delivery/implementation-tasks.md#task-staging-recovery). Private Recovery Worker with an isolated authorized hold/resume and same-operation reconciliation drill. Use the proposed [storage and reply-loss protocol](../../../../../docs/src/talos/recovery-protocol.md#settlement-and-reply-loss) for codec and failure-boundary fixtures.
- [W-005-D candidate commitment](../../delivery/implementation-tasks.md#gate-commitment). Authenticate the canonical closed/completed #198, original commitment and selected successor OWNER comment ID against the exact protected bytes, current inventory and raw provenance. A new public commitment requires its own publication authority. A prior candidate's commitment remains evidence for that candidate. **Blocks** · Hosted W-006-B and live W-006-C capture. Local preparation can proceed. [Transition](../../delivery/transitional-work.md#transition-load)
- [Rehearse the W-006 schedule and protected journal](../../delivery/implementation-tasks.md#task-load-prep). Reproducible two-project profile, UTC window/region, exact build selectors, slot journal, observation queries and failure labels.
- [Qualify observability and capacity on the same build](../../delivery/implementation-tasks.md#task-observability). Per-Worker logs, traces, metrics, Issues and Logpush archive, role-specific alerts with owner, diagnostic query, action, staging fire and clear evidence, redaction and trace-independent durable audit evidence, exact-candidate load report and cleanup record.
- [Account for W-006 fixtures on success, failure or interruption](../../delivery/implementation-tasks.md#task-load-closeout). Signed-off fixture inventory, strict result or recorded failure phase, protected original journal and post-drain identity and archive checks.
- [W-005/W-006 MVP gate](../../delivery/implementation-tasks.md#gate-mvp). Exact candidate satisfies functional, isolation, cleanup, observability and workload bounds, or the owner accepts a separately measured cohort. **Blocks** · Production qualification and a full-profile MVP claim. The earlier compact run missed targets and is evidence of a failure, not a substitute for the selected build.
- [Close out hosted admission fixtures](../../delivery/implementation-tasks.md#task-admission-closeout). Attach independent resource readback or an explicit retained/open disposition for the original attempt, including failed runs.
- [Close out isolated Recovery and optional Jobs drills](../../delivery/implementation-tasks.md#task-mvp-drill-closeout). Attach independent resource readback or an explicit retained/open disposition for the original attempt, including failed runs.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/implementation-tasks.md) · [Delivery tasks and gates](../../delivery/implementation-tasks.md#mvp)

<!-- OBS-v1 -->
## Worker observability acceptance

For MVP, exercise operational dashboards, owner notification, alert clearing and telemetry loss under the agreed workload. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
