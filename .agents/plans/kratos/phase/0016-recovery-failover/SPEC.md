# 0016 · Technical specification

## Contract

Rehearse loss of one supported PostgreSQL primary and verify acknowledged security mutations against independent evidence. On December 9, 2026, the project decision-maker approved a recovery time of **60 minutes or less from detection to verified reopen** as a pass criterion for the first stage 0016 rehearsal. The project decision-maker also approved **zero lost acknowledged changes across all five acknowledgment classes** as a pass criterion for this rehearsal. Production recovery qualification remains open.

## Scope and preconditions

The approved first rehearsal covers loss of one supported PostgreSQL primary with a surviving private journal. Treat the shared account administrator as trusted. Verify with independent grant readback that ordinary Control and Workflow release identities cannot deploy the journal, rebind its namespace or modify its records. Demonstrate that the independent custodian can supply usable key versions and signed checkpoints after primary loss. Record the exact provider tier and backup/WAL lineage. Recovery qualification and authorization to run the isolated drill are separate gates. [Approved rehearsal model](../../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md#decision-outcome)

Disposable production-like recovery topology, backup/WAL provenance, independent receipts for all five acknowledgment classes, scoped recovery and checked reopen.

Pin the qualified candidate, provider tier, verified backup/WAL lineage and replica behavior. Identify the independent reviewer, isolated writer fence, private failover authorization, and durable receipts before the run.

### Provider-managed point-in-time restore

On December 9, 2026, the project decision-maker approved provider-managed PostgreSQL point-in-time restore (PITR) for the first stage 0016 development rehearsal. Once the drill is separately authorized, use the development provider’s backup and write-ahead log (WAL) to restore a recorded pre-change point into an isolated replacement database. Keep it fenced from serving traffic while Engine replays the independent journal from the matching checkpoint through the seal.

Evaluate **Neon first** as the development candidate for this PITR path. The project decision-maker approved the evaluation order on December 9, 2026. Assess whether a specific Neon tier can isolate the replacement from serving databases and provide independently verifiable backup lineage and restore positions. If any requirement cannot be demonstrated, record the gap, leave Neon unqualified and evaluate another managed PostgreSQL provider against the same criteria. Provisioning, drill execution and production provider selection remain open. [Existing private staging scope](../../AUTH.md)

Pin the development provider and tier in the rehearsal manifest. Record the source database and backup lineage, the requested restore point, the actual restored position (or a verifiable provider equivalent), and the replacement database identity. An independent reviewer must be able to match that evidence to the intended source and point and confirm the pre-change state on the replacement before journal replay. If the tier cannot establish lineage or restore position, the path stays unqualified and the affected scope stays held.

Use this path for the [restore-window boundary tests](#measured-restore-window). The oldest eligible point must meet the five-class zero-loss and 60-minute verified-reopen criteria. A database restored from an otherwise valid point immediately outside the evidence window must stay held. **Production provider selection, rehearsal qualification and authorization to run the drill remain open.**

### Development rehearsal custodian

Use a generated, rehearsal-scoped service identity for the independent evidence and key custodian (R10). Record its non-secret identifier and effective grants in the run manifest. Verify it can attest to the signed checkpoint and retained test key versions after primary loss. Its grants exclude serving database and Worker deployment, journal replay, and authorization to restore or reopen. The restoring Engine and the reopen approver use their own principals. Retire the run-specific grant during cleanup and preserve the evidence required to verify the measured restore window. Production custodian assignment is deferred. [Recovery roles](../../docs/cloudflare-permissions-map.md#role-catalogue)

### Development key service

Retain generated test keys in a protected development key service outside the primary’s restore domain. Pin the service, generated custodian and restoring Engine identities, and required key version references in the run manifest. Use the following readbacks to qualify operation-scoped access. [Approved rehearsal decision](../../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#development-recovery-key-service)

| Check | Required observation |
| --- | --- |
| Before authorization | The restoring Engine cannot use a retained key for replay. The Workflow and ordinary serving Engine cannot use the recovery grant. |
| After primary loss and restore authorization | The generated custodian verifies the retained versions and signed checkpoint. Only the designated restoring Engine can use the approved versions to replay the authorized scope and sealed range. An unrelated operation or key version is denied. A missing version or unverifiable grant keeps the scope held. |
| After operation close or a change of generation or seal | Withdraw the Engine grant and independently verify that reusing it is denied. The custodian verifies the required key versions are still available for a future separately authorized restore within the measured window. |

Record the operation, generation, seal, key version references and redacted allow/deny results. Keep key material out of the evidence. Production provider selection and custodian assignment remain open.

## Observable behavior

- No acknowledged critical mutation is lost under the declared model. New password works, old password and revoked or disabled state remain denied, and RTO meets the accepted target.
- A stale restore or missing segment cannot clear the fence. The report pins recovery lineage, authority generation, clocks and the verified reopen decision.
- Independently verify zero lost acknowledged changes in all five classes before authorizing reopen. Record each class result and total elapsed time. Missing evidence keeps the affected scope held.

### Database write fence

For the first development rehearsal, the pinned PostgreSQL primary must enforce the scoped writer generation in the same transaction as each covered mutation, receipt, sequence and outbox entry. Record where the fence takes effect in the database. A B26 admission result obtained before the hold cannot authorize an old-generation commit past that point. Use generated identities and an independent readback for both cases. [ADR 0008](../../../../../docs/src/adrs/kratos/0008-independent-journal-and-replay-authority.md#decision-outcome)

| Order at the database | Required observation |
| --- | --- |
| Fence first | Pause an admitted old-generation writer before it can commit. Establish and independently verify the database fence, then resume the writer. Verify rejection and the absence of its mutation, success receipt and outbox entry. |
| Commit first | Commit a covered mutation immediately before the fence and interrupt before the client receives success. While held, reconcile the original operation ID and committed outbox with its ordered independent journal receipt. Include it in the final seal and verify its restored effect exactly once. |

Record the scope, writer generation, operation IDs, observed commit or rejection, and the journal positions in the redacted evidence. Seal only after the reviewer can account for all covered pre-fence commits and verify exclusion of the old writer. Uncertain ordering, an unknown writer or missing receipt keeps the affected scope held. Verified reopen still requires its own authorization.

### Rehearsal timing

Start the clock at the recorded detection of primary loss that triggers fencing. Stop it when the independent reviewer has verified the restored scope against the required evidence and records authorization to reopen it. Include all elapsed time for fencing, restore, replay, verification and retries. Keep the original start time across restarts. Attach both timestamped records and the elapsed duration to the rehearsal report.

The timed recovery case passes at or below 60 minutes. If verified reopen comes later, record the actual duration and the data recovery result. The timing gate stays open for a repeat rehearsal. At the deadline, keep the affected scope held if any required evidence or approval is missing. The deliberate missing-evidence test passes its safety check by staying held and supplies no successful reopen time.

### Acknowledgment coverage

All five rows below are required for the first rehearsal. Before authorizing reopen, the independent reviewer must match the acknowledged operations in each class to their surviving receipts and restored effects through the seal. Record zero lost acknowledged changes for each class. A missing or unverified row fails the full-matrix criterion and keeps the affected scope held. Each row records the exact operation, acknowledgment level, surviving record and custodian, independent readback, replay or hold outcome, and the oldest verified backup position with usable keys, tombstones and receipt coverage. Measure RPO and RTO under the approved loss model. A required failure or missing row keeps the affected scope held and the broader claim open. Any narrower profile requires owner approval in the release record. [Control acknowledgment matrix](../../../../../docs/src/kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix) · [Journal topology decision](../../adrs/0013-journal-deployment-isolation.md)

| Class | Required independent restore check |
| --- | --- |
| Identity and credential mutations | Reconcile create/import, ownership mapping, profile and address changes, password replacement, enable/disable and deletion against ordered receipts. Prove the old credential, disabled identity and deleted state remain denied. |
| Session issuance | Reconcile session and device issuance evidence. Prove old access remains fenced wherever restored bearer state is unverified, with an epoch change and fresh sign-in when required. |
| Revocation and local logout | Verify canonical revoke and its tombstone, pending local close intent, and applicable exact Hydra grant evidence independently. Preserve local denial while owner cleanup remains pending. Verify a healthy neighboring grant. |
| Courier enqueue and terminal disposition | Reconcile the owed job, terminal disposition and provider evidence separately. Replay a lost wakeup. Park an uncertain provider submission and check that restore cannot emit a duplicate send. |
| Operator hold and release decisions | Read back the durable hold, checkpoint, actor decision and one-writer evidence. An independent actor approves reopen under the declared model. |

In each applicable class, interrupt after commit and before the success reply. Reconcile by the original operation ID and verify that replay through the seal preserves committed outcomes and their receipts. Test missing segments, tombstones or keys against a pre-change backup and verify the affected scope stays held.

### Measured restore window

On December 9, 2026, the project decision-maker approved measuring the supported restore window in the first rehearsal. Record the seal time and position. For the affected scope, identify the earliest verified backup and matching checkpoint from which backup/WAL lineage, ordered replay, independent receipts, deletion and revocation records, and usable key versions continuously cover all five classes through that seal. The shortest coverage limits the eligible window. Record which dependency sets the cutoff. [Restore and verified reopen](../../../../../docs/src/kratos/stateful-release.md#restore-and-verified-reopen)

| Boundary test | Pass criterion |
| --- | --- |
| Oldest eligible backup | Restore that backup through the seal. Record its timestamp and position, the checkpoint and seal, the independent evidence for all five classes and the reviewer's reopen authorization. Report its age at the seal as demonstrated only if zero acknowledged changes are lost and verified reopen takes at most 60 minutes. |
| Backup immediately outside evidence coverage | Use an otherwise valid older backup from the isolated fixture whose recovery requires evidence predating the cutoff. Record both positions and the first uncovered interval or unavailable key. Independently verify that the affected scope stays held and receives no reopen authorization. |

Record both results in the rehearsal dossier. If the oldest eligible restore fails, record the failure. A younger backup can establish only its own tested age after a passing run. The measured window applies to this rehearsal candidate. **Production retention periods and production recovery qualification remain open.**

## Denial and failure boundary

Lost acknowledged writes, stale sessions reactivated, unsupported provider guarantees, missing WAL proof or unverified reopen prevents handoff. No destructive production failover, finite recovery claims beyond the approved loss model, or reopening a stale or uncertain authority.

## Reference scenario

The synthetic database loses the primary after an acknowledged revoke. Recovery retains that revoke, or the cohort remains fenced.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
