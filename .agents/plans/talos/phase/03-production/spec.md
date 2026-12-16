# Talos Production specification

Four private Workers. Recovery is on the live eligibility and acknowledgment path. One project primary can be replaced with every acknowledged access-affecting change intact. Jobs can deliver the optional redacted export.

**Admin.** Authorize scoped management reads and prepared mutations, and settle an uncertain reply against the original nonce. [Worker specification](../../../../../docs/src/talos/workers/admin.md)

**Authority.** Own the key lifecycle transaction, receipts and eligibility checks for the current project writer. [Worker specification](../../../../../docs/src/talos/workers/authority.md)

**Jobs.** Deliver the redacted outbox with durable settlement and bounded redrive. [Worker specification](../../../../../docs/src/talos/workers/jobs.md)

**Recovery.** Keep independently reconstructable history and fence eligibility through restore and transfer. [Worker specification](../../../../../docs/src/talos/workers/recovery.md)

## Acceptance

An isolated drill proves zero lost acknowledged access-affecting mutations after primary loss in the supported fault model, with the post-backup revoked key still denied and a verified reopen within 60 minutes. The Talos evidence pack records a go or hold for the combined MaPi release.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
