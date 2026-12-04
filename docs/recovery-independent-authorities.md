# Independent recovery authorities: experimental contract

Production restore and reopening remain disabled. This contract is a building block, not proof that any production relying party or backup service implements it. No independent production inventory or revocation service is currently available. Do not configure the preparation flag or a real authority for production until the full recovery protocol and operating controls are reviewed and qualified.

## Preparation authority

`RecoveryCoordinator.prepare` is a private Durable Object RPC. It requires `MAPI_RECOVERY_EXECUTOR_PREPARE_ENABLED=1`, relocation enabled, the relocation control secret, and a private `RECOVERY_PRECONDITION_AUTHORITY` service binding. The coordinator supplies `verifyPreparation` with version 1, a fresh nonce, the exact origin, project ID, recovery ID, new epoch, owner object ID, old route generation and immutable backup-manifest SHA-256 digest. The authority must independently verify that older writers and in-flight requests are drained, that a complete consumer inventory is locked, and that the intended backup is verified. It returns the unchanged request fields, `writersDrained`, `inventoryLocked`, `backupVerified`, and an `expiresAt` no more than 30 seconds ahead.

The authority must keep the inventory lock and writer drain in force until a separate explicit release; expiration only limits proof freshness and must never automatically release the locks. Calls recheck the route after the authority responds. The registry fixes the backup digest to the recovery so retries cannot silently switch backups. The coordinator reserves and freezes the owner, anchors the revision clock and captures at most one bounded scope page per call. Retries and eviction resume from registry state. It stops at `prepared`: it does not schedule PITR, invalidate credentials, change an owner epoch, or reopen a route. A service binding and its response are a trust boundary; the coordinator cannot prove that a misconfigured or compromised authority actually performed those checks.

## Relying-party evidence

The independent registry can record a short-lived signed inventory and a receipt from every listed relying party with `recordRecoveryRPEvidence`. Enable its private RPC only after configuring `MAPI_RECOVERY_RP_EVIDENCE_ENABLED=1` and `MAPI_RECOVERY_RP_INVENTORY_KEY` to the independent authority's public P-256 JWK containing exactly `kty`, `crv`, `x` and `y`. Private signing keys must remain outside the owner and registry. No production configuration is supplied by this repository.

The signed inventory binds the project, recovery ID, epoch, owner object ID, route generation, issuer, registry-recorded close time and immutable backup-manifest digest. Its authority attests that the list was complete and locked before close. One to 128 consumers must be listed in ascending, unique ASCII identifier order, each with its own public P-256 JWK distinct from every other consumer and the inventory authority key. Every consumer signs a receipt bound to the exact inventory commitment and recovery tuple. A receipt asserts that old credentials are denied, old downstream sessions are invalidated, and the new epoch is enforced. It also promises that these protections remain continuously enforced until the receipt expires. The authority and each RP must guarantee those facts in their own systems; a valid signature authenticates their statements but cannot prove their truth or inventory completeness.

Signers serialize the arrays returned by `recoveryInventoryPayload` and `recoveryReceiptPayload` in `worker/recovery-rp-evidence.js` with `JSON.stringify`, UTF-8 encode them, and sign using ECDSA P-256 with SHA-256. Signatures are unpadded, canonical base64url encodings of the 64-byte IEEE P1363 `r || s` value. Receipts bind the SHA-256 hex digest of `recoveryInventoryCommitment`; that commitment omits proof issue and expiry times so a matching inventory can be refreshed without changing identity. Receipts and inventory signatures must be issued after the independently recorded close time, cannot be future-dated, and expire within 15 minutes. A valid proof is bound to the authority key fingerprint and expires at the earliest inventory or receipt expiry. Missing evidence, another recovery or issuer, missing or duplicated consumers, changed inventory, a different authority key, bad signatures, stale proofs and unknown consumers fail closed. Recoveries reserved before this security context existed have no trusted close time and cannot use this path without a separately reviewed migration; do not infer a close time. `assertRecoveryRPEvidence` rechecks the stored tuple, authority and expiration; it is not a cutover or reopen operation.

The receipt's claims are not a substitute for a per-RP integration. Every actual consumer must enforce its own independent recovery epoch or online-validation policy for cached access and ID tokens, invalidate downstream sessions, prevent old credentials from creating new sessions, and hold that barrier throughout the receipt's validity. A cached public key can continue to verify a previously issued JWT after owner-side revocation. No real production RP implementation, inventory lock, backup authority, deployment drain proof, continuous monitoring or independent session invalidation is provided here.

## Staging restore and reopening prototype

The staging-only coordinator adds `restoreStaging`, `reconcileStaging` and `reopenStaging`. Each restore, archive, credential and reopen operation requires `MAPI_LOCAL_TEST=1` and its own staging flag. They are not production endpoints. The independent registry journals the recovery tuple and bookmark digest before the owner schedules PITR. Only one caller can claim a restore. A claim interrupted before the scheduling acknowledgment remains ambiguous and cannot automatically issue PITR again; it needs independent investigation. `scheduled` is not proof the restore applied. A separate restore authority must attest the applied state, identity, writer drain and independently archived undo bookmark before invalidation can continue. The raw bookmark and undo bookmark are not stored in the journal.

After bounded audited invalidation, the registry archives the completed checkpoint and its recovery, backup and restore evidence before the owner can discard its local singleton. The separate credential authority must attest reconciliation of stored tokens, legacy credentials, Hydra grants, client secrets and replay state. The registry stores evidence digests, not credentials. The hosted authority in the proof is synthetic: its claims do not reconcile real Hydra or client state. Later hosted tests also restored snapshots captured during earlier recovery staging and partial invalidation across three epochs, under the bounded staging protocol described below. Arbitrary snapshots and production recovery remain unqualified.

`RecoveryCredentialInventory` is a staging-only independent journal. Its bounded bootstrap accepts client versions and hashed replay markers only after a separate authority attests complete source data, coverage through the supplied replay cutoff, and a held writer drain. It records client-version changes as pending, grants only one application claim and refuses to seal while any client or replay operation remains unresolved. An independent outcome authority can resolve an ambiguous claim after it verifies the actual outcome and drains the writer. A separate short-lived seal challenge attests integrated and drained writers and a barrier held until release; sealing verifies a canonical snapshot digest and rejects concurrent changes. The staging snapshot is limited to 256 clients and 256 replay records. A separately authorized release preserves the history and prevents reuse of a recovery ID or epoch. The journal must be deployed and administered in a restore domain independent of both the owner and Hydra PostgreSQL; a separate class alone does not establish that independence. No production bootstrap, authority, backup, retention or deployment is supplied. Credential versions are opaque identifiers, not client secrets, and replay entries must never contain raw assertions or tokens.

The staging `recordAndApplyClient` and `applyRecordedClient` RPCs update an existing active client's secret only after journaling, an exclusive claim, and a private secret authority's ownership and writer-lock checks; a lost acknowledgment remains pending until independently resolved. The test-only operator endpoint `/_mapi/admin/hydra/client-secret` accepts an event ID and version references, not a secret, and calls that writer. It uses the same idempotent Hydra secret operation as recovery. Separate staging creation and revocation paths are described below; existing out-of-band Hydra administration does not use these RPCs.

The staging `RecoverySecretAuthority` encrypts versioned client secrets with AES-GCM under a separately configured key and uses a separately derived HMAC tag to reject reuse of secrets previously stored in that vault for the same client. It cannot detect reuse of an older secret missing from the vault. `RecoverySecretPolicy` records exclusive client ownership and durable, non-expiring writer and recovery locks. Ownership registration and recovery freeze still require independent ownership and drain attestations; the policy cannot discover out-of-band writers or prove those attestations by itself. A writer lock is released only after its inventory event is confirmed, and a recovery lock only after a separate release authorization. Neither class is configured or deployed as an independently administered production service. Key custody, rotations, backup, deletion, replay-history coverage, access control, and bootstrap completeness remain release gates.

The unmounted local FAPI browser prototype now captures assertion and DPoP replay inserts in an SQLite outbox in the same transaction as the verified Go operation. It prevents another FAPI request while an outbox entry is pending, records the claims in the independent staging journal, and withholds the response until the journal is settled. This executes local database effects before the independent claim, so the integration must ensure those effects cannot escape independently of the withheld response. An unavailable journal or lost acknowledgment leaves the outbox and, when applicable, the independent claim unresolved. A separately authorized staging resolution checks writer and response drains and accounts for effects before clearing a bounded page; it never releases the old response. The caller must coordinate final response release with the drain. This is a test-only integration, not a production FAPI mount or production writer integration. The separate `withStagingReplayClaims` helper supports consumers that can claim before their effect.

When explicitly enabled in staging, the coordinator merges pages of the sealed assertion and DPoP history into the fenced owner, retaining the later expiration on conflict. It also walks the project's historical Hydra binding identities in pages of four and closes their session fences before advancing its checkpoint. The Hydra sweep uses `bound-recovery-index.sql` and a private staging-only authority. It covers bound session identities, not a complete client inventory, unbound grants or all PostgreSQL restore cases. In particular, a fence that completed cleanup before a later PostgreSQL rewind does not prove that revived PostgreSQL rows were deleted. The coordinator can then walk active clients in the sealed inventory and request their expected secret versions from an independent secret authority. The private Hydra operation checks the current secret using Hydra's hasher and updates the stored hash under a PostgreSQL row lock only if it differs. It does not expose the secret in its result. The authority must verify that an expected secret is current and is distinct from every credential that must be invalidated; an opaque version alone cannot establish this. This is restricted to staging and requires exclusive client ownership and a held writer drain; revoked clients and other authentication methods fail closed. The hosted coordinator proof uses synthetic inventory, secret and Hydra-session providers, not a production authority or live Hydra cleanup. The real secret replacement was tested separately against disposable Hydra and PostgreSQL.

Reopening first records an intent with independent release authorization. The owner atomically installs its new epoch and generation while registry resolution still denies traffic; a fresh registry check remains required for owner requests. The registry then verifies the owner, current release authorization and RP evidence and atomically records completion and activates the new route. A failed or interrupted cutover leaves the registry route recovering until a retry completes. The hosted proof uses synthetic release and RP authorities; it does not establish a production cutover.

`RecoveryRPSessionGate` is a staging reference for an RP: it consults an independent epoch authority, prevents session creation while frozen, drains sessions in bounded pages and requires separate release authorization. It stores session-ticket digests. An RP can register each operation before executing it and finish it only after all downstream effects settle. The barrier cannot complete while any registered operation remains running; running entries survive restarts and never expire automatically. The gate's operation journal and epoch history must live outside every restore domain that could rewind the RP; a rewound journal cannot prove that no operation remains. The coordinating authority must fence admission before changing the external epoch and keep the barrier held until release. The caller must persist a unique random operation key before admission, make its downstream work idempotent, and reconcile lost acknowledgments or unknown outcomes before marking it finished. Completed operation keys are retained to reject reuse; retention and scale are not yet qualified. Admission and completion depend on trustworthy RP integration: this reference cannot observe unregistered work or prove a caller's completion claim. Offline token caches also need a real online epoch or revocation policy. No production RP is integrated with this reference.

## Remaining work

A production candidate needs real independent backup, writer-drain, credential, RP inventory and session authorities, implemented and tested reconciliation of Hydra and client secrets and replay state, a reviewed procedure for ambiguous restore claims, repeatable checkpoint handling across later epochs and snapshots, and release-grade audited invalidation. It also needs real RP integrations with coordinated in-flight effects, negative tests against all token and ingress paths, interrupted hosted restore tests, representative Worker CPU and scale tests, and explicit cutover authorization. Until those exist, leave routes recovering and do not enable production reopening.

## Staging reconciliation of a prior-recovery snapshot

With `MAPI_LOCAL_TEST=1` and the explicit
`MAPI_RECOVERY_PRIOR_SNAPSHOT_STAGING_ENABLED=1` gate, the owner can reconcile
a restored snapshot containing a checkpoint from an earlier completed
recovery. The current restore must already be independently verified and the
route must remain recovering. The independent registry matches the old
recovery ID, epoch, object, generation and scope digest against its completion
record and archived checkpoint, then checks every intervening completion and
archive for the same project, origin and owner in contiguous generation order.
The staging protocol permits at most 16 completed recoveries in that lineage;
gaps, mismatches and longer histories fail closed. It requests a fresh
`RECOVERY_PRIOR_SNAPSHOT_AUTHORITY.verifyPriorSnapshot` attestation bound to
the current backup, bookmark and restore verification digests, the prior
recovery identity, a digest of the restored stage, fence and invalidation
checkpoint, and a digest and length of the complete archived lineage. The
authority must independently verify the snapshot and intervening history,
attest the intervening grant and RP-session holds, maintain the writer drain
until explicit release, and attest that invalidation will run again. A response
alone cannot establish those facts.

The registry journals the exact decision, lineage and evidence digest before the owner
can change the snapshot. The owner rechecks the current restore and proof
freshness, verifies the checkpoint has not changed during the authority call,
and atomically removes only the validated old checkpoint, preserves a frozen
fence for the new recovery and restarts scope staging and invalidation. It
rejects unexpected schemas, triggers, dependent tables, changed or foreign
checkpoints, missing archives and expired or mismatched evidence. A crash
before the local transition leaves the journal for an identical retry; a crash
after the transition leaves the owner frozen under the current recovery.
Snapshots with unverified lineage or unrecognized recovery states remain
blocked. The private `prior-recovery-snapshot` HTTP authority bridge uses a
separate configured Access audience and binds the full challenge. Both ends
reject malformed identifiers and digests, reused recovery identities or
epochs, and lineage lengths that are inconsistent with the generation range
or exceed the 16-record bound before calling an authority. These structural
checks do not verify the archived records or the authority's claims. The hosted
fixture supplies a synthetic authority and simulated Access; no independently
administered production service is configured. Production reconciliation and
reopening remain disabled.

## Staging client lifecycle (current prototype)

The staged private client lifecycle writer records each client creation or
revocation in the independent inventory before calling Hydra. A new client ID
requires prior exclusive ownership registration, a vault secret version and a
metadata authority. The metadata authority returns the exact sorted HTTPS
redirect URIs and attests that its ownership and writer hold remains in effect.
The journal commits SHA-256 over the canonical JSON `[1, clientId,
redirectUris]`; the fixed staging profile is authorization code plus refresh,
`code`, `openid offline_access` and `client_secret_basic`. The Wasm endpoint is
private and only admitted by the staging host. It does not accept public
registration input. Rotation is a separate operation and requires a prior
version.

Revocation requires a separate authority to attest that the client's grants are
fenced, downstream sessions revoked and in-flight operations drained, with the
holds maintained until an explicit release. Deleting the Hydra row alone does
not invalidate cached JWTs or relying-party sessions. Once revoked, the
inventory forbids reusing that client ID. Unconfirmed effects retain a durable
claim; retries cannot repeat the Hydra operation without a separate verified
outcome. The authority must verify the action, prior and new versions, metadata
commitment and sequence. A missing authority blocks the operation. Neither the
synthetic attestations in local tests nor these contracts establish that any
real authority exists.

Inventory snapshots now bind each client's metadata digest. Existing prototype
stores without the new column fail closed and need an explicit reviewed
migration or fresh bootstrap; there is no automatic destructive migration.
Bootstrap still depends on external evidence for complete existing clients,
secrets and replay history and a continuous writer drain. The staged recovery reconciler requires an independently supplied metadata
record matching the sealed digest, an explicit attestation that the complete
client profile matches the fixed staging profile, and the encrypted current
secret for each active client. It replaces the entire narrow staging client profile under a
PostgreSQL row lock, or creates a missing client, and removes revoked clients
idempotently. Revoked-client removal additionally requires a held recovery lock
and separate evidence of fenced grants, drained in-flight work and revoked
downstream sessions. Active clients without a metadata commitment, unsupported
client profiles, unavailable authorities or unverified ownership block the
reconciler. Bootstrap must establish commitments from an independently verified
complete inventory; a restored database alone is insufficient. There is no
production authority or existing historical source to bootstrap from.

`executeStagingFapiRequest` wraps the synchronous private FAPI reactor: it
validates the transactional outbox and waits for independent replay journal
settlement before returning the response. It is integrated in the local browser
harness only; FAPI is not mounted in the production Worker. A production mount
requires every assertion and DPoP consumer, including in-flight response release
and historical replay coverage, to be independently audited and drained.

## Missing production bootstrap inputs

The operator confirmed that there is no independent production account or
service, operator, existing client inventory or replay-history source. The
staging Durable Objects and synthetic attestations do not supply these missing
inputs. Production bootstrap therefore cannot be marked complete from the
current evidence. Establish an independently administered failure domain and
assign its operators and key custody, then independently enumerate every
project and every Hydra client, including ownership, full client profile and
current credential version. Since Hydra stores hashed secrets, clients whose
current plaintext is not available to the independent vault need a controlled
secret reissue and proof that the old version is no longer accepted. Unsupported
profiles must remain blocked until their metadata is represented and reconciled.

Before asserting replay completeness, inventory every actual assertion and
DPoP consumer and deploy a journaled writer that cannot be bypassed. If historic
replay records do not exist, an independently reviewed drain and denial period
must cover the actual maximum validity and clock-skew window of all previously
accepted proofs; an unknown or unbounded window prevents that alternative.
Verify the writer and response drains remain held through the immutable bootstrap
commitment, and verify the source is outside each restored failure domain.
Likewise, a real relying-party inventory and evidence of downstream-session and
cached-token handling remain prerequisites. No local test or deployment flag
can substitute for these facts. Production reopening remains disabled.

## Signed staging bootstrap authority

The staging inventory fixture also exercises the HTTP bridge in
`worker/recovery-bootstrap-http.js`. Its client sends the existing bootstrap
challenge over HTTPS with Access service-token headers, refuses redirects,
bounds response size, and verifies that the returned challenge matches. The
receiving handler requires the configured Access audience, bounds the request,
and routes the challenge to the project-specific bootstrap authority. Separate
client and replay source paths use separate configured audiences and preserve
project and source-kind routing. The inventory and bootstrap authority continue
to verify the returned proofs and their expiry. The fixture
simulates Access and the network, so it does not qualify a real Access policy,
independent account, deployment, or real inventory. A production deployment
must configure a role-specific Access application and service token, and
verify that the HTTP path cannot bypass that policy.

The staging transport also exposes the inventory journal's existing operations
through project-scoped HTTP in `worker/recovery-inventory-http.js` and exposes
inventory and RP verification contracts in `worker/recovery-control-http.js`.
Every method has its own configured Access audience. The inventory control
token stays with each Worker and is not sent in the HTTP body. A failed or lost
response is an uncertain operation: callers must use the journal's existing
idempotency and resolution protocol rather than retrying effects automatically.
RP epoch, barrier and release proofs now require a fresh expiry. Epoch and
release checks recheck that expiry at commit.

`worker/recovery-authority-http.js` is a staging-only entry point for these
bootstrap, source, control, inventory, custody and policy handlers. It requires
both `MAPI_LOCAL_TEST=1` and `MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED=1`;
each underlying operation retains its own Access audience check. A local
Workers-runtime test uses Wrangler's simulated Access context and checks the
routes, wrong audiences, forged headers, and both disabled gates. A two-Worker
local test also confirms that a simulated authenticated caller cannot carry its
Access context through an HTTP service binding: the downstream authority
rejects the call even with forged Access headers. The entry
point must receive the directly authenticated request: Cloudflare documents
that [Access context is not propagated over service bindings](https://developers.cloudflare.com/workers/configuration/cloudflare-access/#ctxaccess-limitations).
This test does not verify actual Access applications, policies, service tokens,
cross-account connectivity or independently administered production services.
Those remain prerequisites for a production candidate.

The staging entry point also routes signed evidence registration through
`worker/recovery-bootstrap-admin-http.js`: bootstrap, client-source,
replay-source and RP registrations each have their own Access audience, and
RP audit advancement has a separate audience. The client and server validate
project and source-kind routing; the authority still validates each signature,
its evidence and the independent holds. Internal authority control tokens are
supplied by the receiving Worker and are not sent in the request body. The
client checks a no-store response bound to the project, role, operation and
SHA-256 digest of the request. A failed or lost response leaves the outcome
uncertain; retry only according to the corresponding authority's idempotency
and checkpoint rules. This bridge remains gated by `MAPI_LOCAL_TEST=1` and the
staging HTTP flag. It does not implement live Access policy, establish source
completeness or authorize production bootstrap.

The staging RP authority exposes a separate audience-scoped `status` operation
for reconciling an uncertain audit-advance response. It revalidates signed RP
inventory and its source hold, checks the stored audit context, and reports a
point-in-time cursor and completion flag without advancing the audit. A status
result is not evidence that RP barriers remain held: `verifyControls` must
independently recheck those barriers before bootstrap or release. Status is
gated by the same staging-only controls and is not a production recovery API.

The staging `recovery-custody-http.js` and `recovery-policy-http.js` transports
cover vault storage, custody audits, secret retrieval and the writer and
recovery policy locks. The custody transport carries plaintext client secrets
over HTTPS for storage and retrieval, requires no-store responses and sends
neither the vault nor policy control token in the HTTP body. Each operation
requires its own configured Access audience. Verify deployment-level request,
response and trace redaction before using real secrets. The control bridge also
contains routes for recovery preparation, restore, reconciliation, client
metadata, ownership, drain and revocation evidence. The local fixtures exercise
custody, policy and preparation through simulated transport and Access. These
fixtures do not establish an independent account, live policies, real source
data, production recovery or a production RP integration. The remaining
control routes need hosted integration and independent operational authorities.

`RecoveryBootstrapAuthority` is a local-test-only Durable Object intended for a
separately administered restore domain. It verifies a P-256 signature over a
versioned, domain-separated payload binding the project, exact inventory
snapshot and counts, replay cutoff, evidence digests for clients, custody,
replay and RP controls, and a held barrier. It stores the signed record and
retains renewal history; renewal must preserve the commitment. Each bootstrap
call rechecks the signature, current evidence validity, and separate private
client-source, replay-source, writer-drain, custody and RP-control authorities. Those authorities must
independently verify their respective evidence and maintain the hold until an
explicit release. The prototype supplies no release operation: expiration of a
signature never releases a barrier. Missing, mismatched, unavailable or
expired evidence rejects bootstrap.

A signature authenticates the signer's statements; it does not verify their
truth, establish custody or enumerate relying parties. The hosted fixture uses
synthetic signing keys and synthetic dependency services, and the local
fixtures cannot establish organizational or failure-domain independence. The
production operator, separate account and sources remain unassigned. Never
interpret this prototype or a successful test bootstrap as production
readiness.

The staging inventory commitment uses format 3. Each replay row binds its
operation ID as well as kind, actor, proof digest, expiry and sequence, so a
bootstrap retry cannot substitute a different operation identity while retaining
the same signed snapshot. Earlier staging stores require the explicit
`migrateLegacy` RPC, a separately verified backup, source and metadata evidence,
operation identity verification, and a held writer drain. The RPC preserves the
old bootstrap and seal records and records old and new commitments and evidence.
A format-1 active seal must be released by its original implementation before
migration. A migrated format-2 active seal stays unchanged but cannot be read as
a format-3 seal; it must be independently released before creating a new seal.
Migration rejects unresolved operations, concurrent changes and snapshots beyond
256 clients, 256 replay records, 256 seals or 4,096 history records. It does not
silently reinterpret a legacy bootstrap retry or automatically migrate data.

The staging secret vault exposes a private bootstrap custody audit. An
independent source provides the exact sorted client/version/state list, binds it
to the signed custody digest and inventory snapshot, and attests completeness,
current versions and a held writer drain. The vault checks each active version
is decryptable and rechecks the source before returning an evidence receipt; it
returns no secret. A missing or corrupted secret, changed source, unavailable source or expired
proof fails closed. The audit checkpoints at most 16 clients per invocation
and supports the inventory prototype’s current 256-client maximum. A vault
revision invalidates checkpoints after any vault mutation. Larger production
inventories and representative hosted resource limits remain unqualified. It does not itself prove that the list is
complete, that Hydra's current hash matches the version, or that secret custody
is independently administered. Those are separate requirements, not properties
of successful decryption.

The staging RP reference gate also supports a bootstrap barrier. It only issues
an RP control receipt after registered sessions and in-flight operations have
drained, the token authority verifies the new epoch, and an independent
coverage authority attests that the RP is inventoried and all relevant paths
are integrated. The gate persists a hold bound to the bootstrap context before
asking for that evidence. Normal RP release is blocked while the hold exists,
including after restart. The staging-only `releaseBootstrapHold` RPC requires a
separate authority to attest a completed bootstrap, an active project, no
recovery and an exclusive release hold. It binds the proof to the project, hold,
epoch, RP and original context digest, writes a durable release record, and
rejects recreation of a released hold. The separate normal RP release still
requires its own authorization. The external authority must prevent a recovery
from starting during its release hold; the local gate cannot establish that
guarantee. The test authority is synthetic and no production release authority
is configured. The staging RP inventory authority aggregates receipts in pages of four for up
to 128 RPs. It also requires an independent authority to reverify all holds and
absence of rollback before issuing a completion proof. These checks depend on
the independently verified inventory and hold services, which do not yet exist
in production. This reference gate cannot
find bypasses or protect sessions in an RP that has not adopted it, and it is
not a production RP integration.

The separate staging client and replay source authorities require distinct
P-256 signing keys, immutable signed source commitments, and independently
verified writer integration, completeness and drains. The RP inventory uses a
fourth distinct signing key and the held gates described above. Separate keys
are not proof of separate operators, infrastructure, trustworthy source data or
failure domains. None of these authorities is deployed or bootstrapped for
production.
