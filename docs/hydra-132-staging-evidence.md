# Hydra integration staging evidence

This is development evidence for [#132](https://github.com/aRustyDev/MaPi/issues/132), not production release approval. The implementation is still a draft. The adoption decision and remaining release gates are in [the Hydra decision](hydra-adoption-decision.md).

## Staging setup

On 2026-11-28, the isolated staging project used the pinned Hydra OSS v26.2.0 source at `0b84568fffccf151dc5e6c7955fdfb738555bf4b`, Go 1.26.9, Binaryen 133 and Workers compatibility date `2026-11-25`. The private Hydra Worker `mapi-hydra-132-engine` was bound to `mapi-hydra-132-nextgen` through named private service entrypoints. Its Hyperdrive configuration `mapi-hydra-132-neon` had SQL caching disabled and used a dedicated Neon PostgreSQL database. The Hydra migration ran separately using a distinct migration role; the runtime role received DML privileges on the isolated schema and no migration credentials. Hyperdrive uses its default TLS mode; an attempt to configure `verify-full` without a custom CA was rejected. Do not assume that attempt established hostname verification.

The Hydra build uses `scripts/build-hydra.sh` with a checkout containing the pinned `v26.2.0` tag and `MAPI_HYDRA_WASM_OPT` pointing to Binaryen 133. The original staging upload measured 64,299.62 KiB uncompressed. The compact candidate uses Garble v0.17.0, Go inlining disabled, Binaryen `-Oz`, and a fail-closed stub in place of the runtime migration manager; the separately run native migration tool remains unchanged. The four-session candidate's complete staging Worker upload measured 56,265.00 KiB uncompressed, with at least 56,314 bytes of headroom under 55 MiB after accounting for the report's rounding. Two builds in different output directories on the same host, using the same toolchain and cache, produced identical Wasm SHA-256 `d994bca9158899828dc9ed63f40f5a462272260031e2197f4eae95f5fef59bd8` and identical manifests. This is not cross-platform or independent-supply-chain reproducibility. The batched hosted race used Hydra version `fd4a1db7-f9c4-4d08-8aec-23362acccd20` with test barriers enabled and ingress version `548a629c-bcc4-434f-9066-2b94b2e5bddf`; the temporary gateway was removed and the engine redeployed without test controls afterward.

Compact builds are opt-in: set `MAPI_HYDRA_COMPACT=1`, `MAPI_HYDRA_GARBLE` to a Go 1.26-compatible Garble v0.17.0 binary, and `MAPI_HYDRA_WASM_OPT` to Binaryen 133. Garble's `-tiny` mode removes runtime diagnostic information and modifies names, and the no-inline build has different runtime characteristics. Their effect on incident diagnosis, reflection-dependent paths, performance and security updates still requires qualification; the size result is not release approval. Bootstrap the app and synthetic project first, use separate migration and runtime roles, apply Hydra's migrations, `bound-schema.sql` and the separate concurrent `bound-history-index.sql`, disable Hyperdrive caching, register an isolated RP, and then bind the Workers. The synthetic user, RP client credentials, system secret and PostgreSQL credentials were generated for staging and are excluded from this repository. The build manifest, size gate, migration and maintenance procedures are in the [operating guide](hydra-132-operating-guide.md).

The final isolated staging versions were ingress `43413584-a85b-4ecd-b549-98dbd9037e0a` and Hydra `975ad423-3908-48ff-85ac-1c8dce1eff1c`, with test controls disabled.

## Verified behavior

The public issuer is mounted under the Nextgen project path. A hosted independent relying party completed official Nextgen login, an explicit consent screen, S256 authorization-code exchange, ID-token signature and claims checks, refresh, logout denial and code-replay denial. The runtime validates the project, subject and session against the active Nextgen owner before binding a code and before releasing a token. The authorization-code and refresh paths also use the grant fence. Hydra client-credentials and other unbound grant types are disabled in this integration.

Before the passing runs, two hosted attempts reached the callback but failed RP assertions; one returned no authorization code, and another had an insufficiently labeled assertion. Their causes were not established. Three consecutive repetitions passed with the original build; they do not explain those failures or establish reliability under load.

Five further sequential synthetic RP journeys passed on the compact staging deployment on 2026-11-28. No failure was reproduced, and the original attempts did not retain enough evidence to identify their cause. The RP harness now reports a bounded journey and callback stage, a limited OAuth error category and response statuses without query strings, credentials or flow IDs. A favicon is handled independently, so it cannot overwrite the callback result. This improves the next investigation but does not establish why the original callbacks failed.

A separate hosted test temporarily replaced the private session-authority binding with a synthetic service that throws. Refresh returned HTTP 500 without token material. After the real authority was restored, the same refresh token succeeded; the test removed its temporary copy. This demonstrates the tested unavailable-authority schedule, not every failure or race schedule.

The disposable local PostgreSQL probe `MAPI_HYDRA_BOUND_PROBE=1 MAPI_HYDRA_SKIP_BASIC_PROBE=1 experiments/hydra-phase0/probe-local-postgres.sh <native-hydra> <build-dir>` exercised the path-based issuer, discovery, real Hydra challenge handlers, rejection of a mismatched subject, verified binding, code exchange, refresh, replay denial and a simulated unavailable session. Its session fence is a test double and it runs the Wasm adapter in Node. The compact candidate also passed the separate workerd/PostgreSQL discovery and client-credentials probe with a pre-generated synthetic signing key.

A cold local workerd discovery without a pre-generated key returned HTTP 500 after 14.6 seconds, beyond the 12-second request deadline; pre-generating the synthetic signing key with native Hydra reduced a subsequent discovery to 0.52 seconds. Hydra discovery requests the OpenID signing key, so lazy key generation is a plausible contributor, but these are different runs and do not establish the exact cause. A separate local run reproduced a late `Go program has already exited` exception when a promise callback arrived after the request-scoped instance exited. The host now ignores callbacks after that instance exits; a focused regression test and a subsequent local PostgreSQL run passed. The original hosted callback failures remain unexplained.

With private test controls enabled only for the isolated staging run, the final adapter and reproducible compact candidate passed four hosted schedules: a forced rollback left token and receipt rows unchanged before commit and immediately after rollback, then recorded durable cancellation; logout after a commit prevented token release and cleanup removed the grant; a client-aborted mint was reconciled without release; and two simultaneous uses of one refresh token produced exactly one successful response. These used real Nextgen sessions, Hydra and hosted Postgres. Twelve sampled token invocations each reported one Worker-to-Hyperdrive connection; this is not a measurement of physical Hyperdrive-to-origin connections. The test controls were disabled and their temporary gateway removed afterward. These schedules do not cover every possible race or prove cross-project isolation.

## Compact runtime and diagnostics

An isolated hosted comparison alternated 12 sequential discovery requests to a standard and compact Hydra Worker, using the same staging issuer, database, Hyperdrive and pre-existing signing key. The first request to each measured 1,847 ms and 1,991 ms respectively at the gateway's service call. Excluding those first requests, the standard median was 244 ms (range 232–487 ms) and compact was 423 ms (393–609 ms), 11 requests each. These are small, sequential, single-endpoint samples, not a load test or percentile estimate; deployment placement and cold-start differences may affect the result. The build configurations differ in several respects, so the measurement does not attribute the difference to one optimization.

From the runtime logs received during that comparison, the standard build had a median Wasm memory high-water mark of 44.0 MiB across 12 samples; compact had 48.25 MiB across 11 samples. Runtime elapsed medians were 62 and 53 ms respectively, measured within the adapter rather than over the whole service call. All received runtime records indicated completion and each recorded one Hyperdrive connection and two SQL operations. One compact runtime record was not received by the tail, so these logs must not be treated as a complete request census. These numbers do not measure CPU time, physical database connections, peak total Worker memory or other OAuth paths.

In a separate synthetic Go/Wasm panic probe using Go 1.26.9 and Garble v0.17.0 `-tiny` with inlining disabled, the standard output contained the test panic marker, a source location and a stack marker; compact output contained none of those. This is a toolchain probe, not a panic injected into the hosted Hydra service. The adapter records a bounded failure phase, response status and Wasm build hash; it does not log host error strings. Eleven matching events received from a tail of twelve sequential hosted discovery requests on the batched compact Wasm reported median platform CPU time 368 ms (range 341–1,324 ms) and wall time 396 ms (369–1,412 ms). These small, partially captured samples are neither load nor percentile evidence and cannot attribute time to a particular optimization. The hash matched the manifest. The runbook provides an isolated standard-build reproduction path, but it cannot recover a compact invocation's missing Go stack. Reflection-dependent functionality, production traffic, platform log privacy and retention, security updates and representative CPU limits remain unqualified. The temporary comparison Workers were deleted. The later diagnostic candidate was rebuilt and deployed with Wasm SHA-256 `647fce9dcb83d7a432ab35360c0b028829793d8fb994cc9fd1432acdc0b54c15`; its complete Worker upload was 56,266.59 KiB, with at least 54,686 bytes of headroom under 55 MiB. The hosted independent relying-party journey and retention smoke test passed on that candidate. A synthetic unit test covered the fixed transport categories and checked that input and exception markers were absent from emitted events; it did not inspect platform logs.

## History and completion storage measurements

With the four-session query and one million synthetic identities in disposable PostgreSQL 17, 12 `EXPLAIN ANALYZE` samples across four cursors had a median execution time of 27.672 ms without the index and 0.060 ms with it. The indexed plan used an index-only scan. The fixture had 50,000 target grants and 5,001 distinct target sessions; the table occupied 117,014,528 bytes and the index 91,602,944 bytes. These are local warm-cache measurements of database execution only, not network or full job duration. The migration was rerun successfully and rejected a deliberately incorrect same-named index.

On the isolated hosted PostgreSQL database, the indexed four-session query returned a 0.0545 ms median over eight `EXPLAIN ANALYZE` samples with 100,000 temporary synthetic identities, including 20,000 target grants. That also measures database execution, not the Worker path. The synthetic rows were deleted, statistics refreshed, and a concurrent reindex reduced the synthetic test index footprint from 17,940,480 to 32,768 bytes; the index was verified ready and valid. One hosted user-deletion race with four distinct sessions completed in 4,383 ms across five operator POSTs, including concurrent retries and a job-status check. It is one small sample, not a large-user capacity estimate. A separate disposable hosted proof processed 256 synthetic historical sessions in 39,608 ms over 67 owner-advance calls. It used the real owner and separate session-fence Durable Objects, but a simulated history provider, no live Hydra grants, and direct controller RPCs rather than operator HTTP requests. The measurement excludes setup, verification and cleanup; it is one sample, not an end-to-end capacity or production-unavailability guarantee. A local 256-session test also injected a lost acknowledgment and verified retry and all fence closures while a second owner remained usable. The synthetic hosted Durable Object storage and Worker were removed. A later full hosted run used two independent application and Hydra Workers sharing the dedicated staging PostgreSQL service. Both relying-party login, consent, code exchange, signature and refresh journeys succeeded; cross-issuer refreshes failed in both directions while the original refreshes remained usable. Deleting one synthetic user traversed 128 synthetic historical PostgreSQL grant bindings plus that user’s real OAuth grant, closed and verified their hosted fences, and completed in 39,212 ms over 37 operator POSTs. The deleted user’s real refresh was rejected and the other project’s refresh still succeeded. This is one controlled sample, not a production-size guarantee. All test fences reached their real cleanup completion before the temporary Durable Object storage and Workers were removed; the fixture removed its scoped synthetic grant data from PostgreSQL. In a follow-up with eight historical grants, the deleted user’s unexpired Hydra ID token still passed signature verification using the relying party’s previously cached JWKS, even though its refresh was denied. The login and consent flow rows for both disposable projects were removed with exact issuer and subject scoping; this does not prove cleanup of other historical staging records.

In disposable local workerd, the completion table, timestamp table and their indexes occupied 34,246,656 bytes at 100,000 representative synthetic rows versus 24,576 bytes empty; the completion lookup used its covering primary-key index. This is approximately 342 bytes per row in that fixture, before other owner data and with one-character epochs. Actual identifiers, epoch lengths, fragmentation and workloads change the result. The operator-only prune endpoint examines at most 64 rows per call: old-epoch records are eligible immediately and current-epoch records after 90 days. Legacy rows get a conservative 90 days from their first sweep. Tests covered authorization, active-job exclusion, partial-page rollback, malformed timestamps, expiry, delayed retry, cursor persistence and epoch change. This is a minimum deduplication window, not an automatic deletion deadline or an approved organizational privacy policy.

## Administrative deletion status

The operator-only endpoint `POST /_mapi/admin/hydra/delete` accepts `{"kind":"session"|"user","id":"..."}` with the existing bearer operator token. It returns 202 while work remains, 204 when complete, and 409 with `last_owner` if the upstream last-project-owner check refuses the deletion. Repeat the same request after a 202 or retryable failure; each call advances at most one bounded step. The authenticated `GET` on the same path reports the active job's kind, target and phase, so an operator can recover the retry parameters. A different deletion cannot begin until the active one completes. The project is deliberately unavailable to normal owner operations while the durable job exists; an unavailable Hydra service can therefore require operator retry and extend the outage. The operator boundary does not implement upstream scoped management authorization, and the upstream management deletion APIs remain unexposed.

The owner runs the actual upstream deletion service in a rollback-only preflight before recording a job or closing a fence, preserving the last-project-owner check. For a user, the job enumerates current Nextgen sessions and historical Hydra grant identities in pages of at most four, closes and rechecks every corresponding fence, and advances only after the full page succeeds. It then invokes the upstream service for the deletion and audit transaction. The cursor and phase are durable, fence operations are idempotent, and an interrupted page or commit can be retried. A completion record in the current recovery epoch prevents a delayed duplicate from reopening a finished job until the record becomes eligible and is pruned; after recovery changes the epoch, the deletion can be performed again. Completion records are owner control data and are not transferred by relocation, so an old retry after a move may repeat the idempotent deletion. The private Hydra service checks the current owner job before listing or closing. A maintenance freeze and schema migration refuse to advance during an active job. An earlier point-in-time restore can resurrect a completed job or session, so reconciliation and operator retry remain necessary; the separately stored closed Hydra fences do not reopen.

Local workerd tests exercised invalid operator credentials, target and project scoping, last-owner refusal before fencing, lost acknowledgments, eviction, concurrent job advances, partial batch failure without cursor advancement, audit failure, retention cleanup and relocation coordination. Two project owners remained isolated while one deletion was active, and fences with identical session IDs but different project IDs remained separate. A recovery proof simulated a restored active job and old completion marker while an independently stored Hydra fence remained closed; recovery invalidation proceeded and the other project remained available. This is a local restored-state simulation, not an actual hosted point-in-time restore and reopen. The historical page also passed disposable PostgreSQL project and subject isolation. Hosted staging exercised deletion during a paused refresh with four distinct sessions; no held refresh returned token material, and another user's session remained usable. Simultaneous and delayed operator retries and job status passed. The synthetic users were removed, test controls disabled and the temporary gateway deleted. A separate hosted proof restored an owner from a real point-in-time bookmark after a synthetic session was removed. The session reappeared, but the independently stored fence remained closed, a held committed release and stale owner route were rejected, and a second project remained active. Before test-only invalidation, the same hosted proof verified that invalidation with `MAPI_LOCAL_TEST=0` was rejected; the route remained recovering. Test-only invalidation then removed the restored session while the recovered route stayed closed. The fence used the real Durable Object class but a synthetic grant and no live Hydra/PostgreSQL cleanup; recovery staging and invalidation used `MAPI_LOCAL_TEST=1`, and the synthetic route was never reopened. A later hosted run used the new bounded preparation coordinator with a synthetic precondition authority, a bookmark-derived fixture digest, and synthetic signed relying-party evidence stored in the independent registry. The evidence survived actual owner PITR and the affected route remained recovering. Local tests rejected missing, replayed, expired and altered evidence, changed inventory or authority, route-generation changes, and coordinator precondition failures. These tests do not establish a real consumer inventory, backup, writer drain, downstream-session invalidation, or production reopen. Production recovery/reopen and broader independent multi-project OAuth schedules remain open.

## Credential handling and remaining gates

The later staging recovery prototype exercised a real hosted PITR through an independent restore journal: the undo bookmark was held outside the restored owner, retry did not schedule a second restore, and synthetic authority verification allowed bounded invalidation and an independently archived checkpoint. A synthetic credential authority then attested reconciliation. With synthetic signed RP evidence and release authorization, owner activation stayed inaccessible while the registry route was recovering; an unavailable release authority and a registry trigger prevented cutover, concurrent finalization converged, and the completed route survived registry eviction. The old session remained invalid, a new session worked and a second project remained available. A second successive real PITR restored a bookmark taken after that first reopening, retained both independently archived checkpoints and advanced to generation three; the second-era session was invalidated and the other project remained active. Test-only recovery and reopening were rejected with the production gate disabled, and the disposable Worker and object state were removed. These are synthetic authority claims, not actual client-secret, Hydra replay-state or production RP reconciliation. The separately tested staging RP reference gate drains sessions and registered operations, survives a restart with an operation outstanding, rejects admissions racing a fence, and exercises two epochs. Its callers must coordinate their own downstream effects and unknown outcomes; it cannot detect unregistered work. Later bounded staging tests covered snapshots taken during earlier recovery across three epochs; arbitrary snapshots and production recovery remain unqualified. See the [independent-authorities contract](recovery-independent-authorities.md).

A later hosted two-era run used a separate staging inventory with one synthetic client version, one assertion claim and 65 DPoP claims. The coordinator merged the claims in bounded pages and swept five synthetic Hydra session fences before credential attestation; the same history was resealed for the next epoch. The inventory and Hydra session provider were test doubles, and no real client-secret mutation or live Hydra grant cleanup was performed in that run. Separately, a rebuilt Wasm adapter completed a real local Hydra/PostgreSQL bound authorization and refresh journey, exercised the project recovery listing, and changed a synthetic client's secret under a row lock. The old secret was rejected, the new secret worked and an identical retry matched without returning secret material. A disposable PostgreSQL test covered multiple pages, duplicate identities, isolation and index validation. The updated compact candidate's complete Worker upload was 56,294.89 KiB, at least 25,707 bytes below 55 MiB. Its Wasm SHA-256 was `4ba7205ac7273dbfbc79efa431aebbcbf1fb10233a0e3f7e6bbbfd41d12c8d38`. This is a local build and upload-size check, not a deployment or broader runtime qualification.

The local FAPI browser prototype subsequently completed its authorization journey with assertion and DPoP inserts journaled independently before response release. A simulated lost acknowledgment left an independent pending claim and a local outbox, withheld the response, and blocked the owner after eviction; synthetic independent authorization then resolved the outbox without returning the old response. The prototype also rejected a missing replay trigger. The encrypted staging vault and durable policy were tested locally for client ownership, writer locks, ciphertext tampering and concurrent secret reuse. A hosted fixture exercised the staged operator route, inventory, vault and policy with a synthetic Hydra writer, synthetic ownership and drain attestations. These tests do not establish independently administered production services or complete historical coverage.

The browser session cookie is passed transiently to the existing Nextgen session API; the adapter does not persist the raw cookie. Custom grant identity and fence state contain project, subject, session and grant references, issuer, attempt outcomes and cleanup status. Hydra's own OAuth tables still contain the protocol state it needs. Application-emitted diagnostics in the integration contain status and stage rather than credentials. The staging example enables query-string redaction and disables invocation logs and automatic traces. Application runtime diagnostics allowlist paths and emit fixed transport-failure categories. An explicitly authorized live-tail check sent three synthetic discovery requests containing separate random query, authorization and cookie markers. Both Worker tails captured the three discovery requests, and the engine also captured three runtime events; none of the three markers appeared in either captured stream. The private captures were deleted after inspection. This is a narrow live-tail sample, not proof about persisted logs, account-level exports, other request paths or retention; those remain unverified before release.

The `/logout` and SDK self-service session-deletion paths close the fence before revoking the Nextgen session. The owner rejects direct session deletion unless it can confirm that fence is closed, and its private generic and flow adapters reject mutation paths that could bypass it. Hosted transaction rollback, cancellation and the recorded races passed, but broader recovery and revocation schedules, broader independent multi-project OAuth schedules, discovery and protocol profile, platform logging and runtime qualification remain open. Do not enable this integration for production or close #132 on the basis of this staging evidence alone.

### Client lifecycle and replay staging follow-up

The local Hydra Wasm/PostgreSQL probe creates a narrow-profile client, starts an
authorization request, deletes it, and observes `invalid_client` on token
request; disabled routes return 404 and duplicate effects are rejected. The
Durable Object fixture separately exercises journaled creation and revocation,
metadata substitution, unowned clients, concurrent creation, missing drain
attestation and lost acknowledgments. Its ownership, metadata, revocation and
bootstrap proofs are synthetic: the two tests do not demonstrate a complete
hosted or production lifecycle. The browser FAPI harness exercises the actual
private Go reactor through the staging replay outbox wrapper, including an
ambiguous acknowledgment and a modified trigger. Production FAPI is unmounted.

The earlier client recovery prototype refused metadata-bearing clients and
revoked tombstones. The subsequent staging implementation reconciles both, as
described below. No independent production inventory, metadata authority,
secret custody, grant drain or RP session revocation authority has been
established by these tests. Production reopening remains disabled.

The compact artifact rebuilt for this revision measured 57,599,335 Wasm bytes.
Wrangler's dry-run upload estimate is 56,315.76 KiB, with only 4,336 bytes of
conservative headroom under the 55 MiB target. This exact result is fragile:
any source, build, dependency or Wrangler change requires a new measurement;
that earlier compact artifact had not been qualified in a hosted Hydra journey.

The disposable hosted two-epoch recovery fixture also checked that the new
operator lifecycle route rejects production mode, bad operator credentials and
secret-bearing request bodies, and dispatches create/revoke arguments to its
synthetic engine. It does not run the actual Hydra lifecycle writer or provide
real authority attestations. The fixture reported cleanup on exit.

### Restored client profiles and compact hosted journey

The staged reconciler now requires sealed metadata commitments for active
clients. A metadata authority supplies matching redirect URIs, and the secret
vault supplies the current credential under the recovery lock. A private Hydra
operation restores the entire fixed staging profile and secret atomically, or
creates a client absent from restored PostgreSQL. Revoked inventory entries
require separate synthetic evidence of grant fencing, downstream-session
revocation and in-flight drain before an idempotent private delete. Clients
without a usable metadata commitment and unsupported profiles remain blocked.

The local workerd fixture exercised metadata substitution, missing or denied
revocation evidence, ownership and recovery locks, wrong epochs, production-mode
denial, and retries. A disposable PostgreSQL probe ran the actual Wasm against
changed metadata and secret, stale redirects and credentials, an absent active
client and a resurrected revoked client, including repeated reconciliation. A
separate hosted two-epoch owner PITR test used the actual reconciliation
orchestrator with synthetic metadata, ownership, drain, vault and Hydra effects;
it did not restore a live hosted Hydra database. These are staging tests, not
proof of production authority or RP coverage.

The subsequent compact artifact was 57,605,725 Wasm bytes, SHA-256
`8246710abe68c2aa1febc43b8272a27f84a98ec2db3394b4b9b414ee6ed1d6e3`.
Without wrapper minification its complete dry-run upload was 56,324.22 KiB,
above the 55 MiB target. With Wrangler `minify: true`, the normal Hydra Worker
upload measured 56,296.61 KiB, with at least 23,946 bytes of conservative
headroom. The disposable hosted test wrapper measured 56,297.64 KiB, with at
least 22,891 bytes of headroom. The deployed test engine reported the same
manifest hash; a hosted independent RP completed login, consent, PKCE exchange,
ID-token verification, refresh and logout denial. The test removed its scoped
synthetic data and disposable Workers. One earlier attempt failed with HTTP 500
while initializing the disposable project, before the Hydra journey; its cause
was not established. This single passing run is not load, reliability, or
production recovery qualification. Minification must be part of the measured
and deployed configuration, and any artifact or bundle change requires another
size and runtime check.

One intermediate hosted recovery run passed its first epoch but rejected the
revoked-client authority proof in the second. A subsequent two-epoch run passed
with the synthetic attestations shortened from 30 seconds to 10 seconds, leaving
margin below the consumer's 30-second maximum. The precise cause of the first
rejection was not captured, so this is not a demonstrated root cause. One
compact test run also received 503 while checking the newly deployed private
service binding; the harness now retries that read-only readiness check for a
bounded interval. These failures remain relevant to staging reliability.

### Signed staging bootstrap and hosted proof freshness

A separate staging bootstrap object now stores signed, immutable inventory
commitments with evidence digests, checks synthetic drain, custody and RP-control
services on registration and use, retains renewed signatures, and has no
implicit hold release. The local workerd test rejected tampering, absent holds,
individual unavailable dependencies, production mode and changed cutoffs; it
also tested signed renewal, restart and denial of an imported replay. A hosted
fixture bootstrapped synthetic clients, a vault secret and replay markers using
the signed object, then completed two PITR epochs. Signing and dependency
attestations in that fixture are synthetic and are not production coverage.

A hosted run with the old 30,000 ms forwarded revocation proof reproduced the
intermittent rejection: sanitized diagnostic data reported no mismatched fields
or flags and 30,005 ms remaining at a verifier limited to 30,000 ms. The
separately running objects' clock observations made a proof issued exactly at
the limit exceed the receiving check. The policy now caps forwarded writer and
recovery revocation proofs to the earlier of the upstream expiry and ten seconds
from the policy's clock; it never extends an upstream proof. Local tests verify
both bounds, and the hosted two-epoch test passed with the original 30-second
synthetic source proof after the change. This demonstrates the reproduced
failure and fix; it does not identify the cause of other earlier failures.

The compact hosted readiness probe reproduced one transient HTTP 503 while the
synthetic app reported that its Hydra service binding was absent. A subsequent
read-only readiness request succeeded and the OAuth journey passed. A later run
with deployment-stage tagging passed without reproducing the failure, so the
specific source of the absent binding—such as an earlier deployment still
serving traffic—remains unverified. A separate earlier HTTP 500 during synthetic
project initialization also remains unexplained. The harness now reports only
bounded failure categories and binding-presence booleans, and does not retry
mutating initialization blindly.

### Replay bootstrap commitment follow-up

The replay snapshot digest now includes each operation ID. A local signed
bootstrap test rejected an otherwise identical replay row with a substituted
operation ID. A legacy-format fixture retained its previous state and was
rejected pending explicit migration. The local FAPI browser journey continued
to pass with format 3, including lost-acknowledgment and missing-trigger checks.

The staging bootstrap can now use an actual encrypted-vault custody audit. The
local fixture rejected absent or corrupted secrets, changed version lists,
manifest changes during the audit, production-mode use, and inventories above
its 16-client bound; it verified that the receipt contains no plaintext. The
hosted fixture uses a real synthetic vault record and audit, but its inventory,
version-currentness, drain and RP-control services remain synthetic.

The local signed-bootstrap fixture now uses both the encrypted-vault audit and
an RP reference gate with a durable bootstrap hold. The gate test rejected
bootstrap while an operation was running, unverified coverage, altered evidence
and context, production-mode use, and release before and after restart. The RP
inventory and all-path coverage claims in the fixture are synthetic; this is not
evidence that production relying parties use the gate.

A later disposable hosted signed bootstrap used the staged RP gate and encrypted
vault audit together before completing two test-only PITR epochs. The source
client list, RP membership, coverage and drains were still synthetic; the RP
hold had no release path and did not represent a production RP. Another hosted
compact fixture confirmed that its deliberately unbound initial deployment
returns the same missing-binding category seen in the earlier 503; three
sequential journeys passed without reproducing the spontaneous failure. A
separate immediate batch of eight read-only probes all reached the bound
version. These observations do not prove which version served the original 503
or explain the earlier project-initialization 500.

### Custody paging, migration and source authorities

The custody audit now supports the inventory prototype's full 256-client bound
with pages of at most 16 decryptions. Local workerd exercised 256 synthetic
clients, concurrent page advances, restart, and invalidation after vault
mutation. This does not establish hosted performance or production capacity.

The staging `migrateLegacy` RPC was tested locally with open format-1 and
format-2 stores and a sealed format-2 store. Tests covered denied authority,
concurrent changes, preserved old bootstrap and seal records, new format-3
sealing after release, retry and reconstruction. An active format-1 seal is
still refused until it is released under its original implementation. The
migration evidence authority and backup/drain claims in these tests are
synthetic, and no production store was migrated.

Client and replay sources now use distinct signed staging attestations, and a
separately signed RP inventory collects gate holds in pages of four. Local tests
covered nine synthetic RP gates, restart, missing independent hold evidence and
key reuse. A disposable hosted two-epoch fixture exercised all four signing
keys, the vault and RP gate with synthetic inventory, coverage and drain
services. It cleaned up its resources. None of this establishes a real
independent production administrator, RP coverage or historical source.

### Hosted migration and custody recovery qualification

A disposable hosted fixture migrated synthetic open format-1 and format-2
inventories and a sealed format-2 inventory, and confirmed that an active
format-1 seal remained blocked. It retained the original bootstrap and historic
seal digests. The fixture evicted those objects and verified their migration
records after a real owner PITR. It then restored each inventory object itself
to a bookmark from before migration and verified that the restored legacy state
was rejected rather than treated as format 3. The legacy objects remained
blocked after a second owner PITR. Migration proof, backup, drain and source
attestations were synthetic; this does not establish a production migration
authority or independent migration journal.

In the same disposable environment, a 65-client synthetic vault audit stopped
after its first 16-entry page, evicted the vault, and resumed after the first
owner PITR. Its completed checkpoint remained valid after a second owner PITR.
One observed run reported 2,688 ms for the four migration scenarios, 7,100 ms to
seed 65 clients, and 132, 1,351, 114, 153 and 152 ms for the audit page calls.
These include network and fixture overhead and are not CPU measurements or
capacity guarantees. The vault itself was evicted, not restored by PITR; its
contents and custody completeness/currentness attestations were synthetic. All
fixture resources were removed after the run.

A subsequent run exercised the full **256-client staging bound** under the same
interrupted schedule. After the first 16-client page, the vault was evicted and
the primary owner was restored from a real hosted bookmark; the audit resumed
from its checkpoint and completed in 16 pages. Four synthetic legacy inventories
were then restored from actual pre-migration bookmarks and all refused current
inventory access. Their blocked states and the completed custody checkpoint
survived the second owner restore. The fixture cleaned up its Workers and
synthetic Durable Objects.

That run observed 2,556 ms for the four migration scenarios, 19,100 ms to seed
256 synthetic credentials, and page-call times of 149, 1,276, 124, 117, 73,
110, 76, 118, 121, 80, 109, 109, 106, 79, 70 and 105 ms. These are one
network-inclusive sample, not Worker CPU measurements or a production capacity
claim. The restored owner, restored inventory objects, vault and controller were
separate Durable Objects in one disposable account and Worker; the fixture did
not establish separate administration or restore the vault itself. Client,
replay, RP, migration and drain attestations remained synthetic. Production
reopening was explicitly rejected in the fixture.

### Hosted authority routes and custody telemetry

On 2026-11-29, a disposable two-Worker staging fixture exercised 15 recovery,
restore, metadata, revocation, drain and FAPI authority HTTP routes. Each route
rejected an incorrect simulated Access audience and returned the matching
project-scoped challenge with an accepted audience. The authorities and Access
context were synthetic. The staging custody probe used a service binding between
the two Workers, stored and retrieved a randomly generated client secret, and
completed a custody audit against the encrypted vault. The Workers and their
fixture configuration were deleted after the run.

The live tail captured the custody completion event without the synthetic
custody secret, authorization token, Access-secret header or query marker. A
subsequent Workers Observability query returned 47 events, including six from
the custody Worker, and 28 trace summaries. None contained those markers. The
query returned trace summaries, so individual span attributes remain
unverified. A separate disposable OpenTelemetry destination and receiver were
then configured and left running through a six-minute export window. The
receiver accepted one span but no custody span, so that run did not establish
custody span redaction. That initial span was the destination's validation
span. Delivery diagnostics subsequently showed that the exporter sent gzip
requests, while the test receiver initially parsed their compressed bodies as
JSON. The receiver returned HTTP 400 for a synthetic gzip export before it was
fixed to decompress gzip. After the fix, an export-only hosted run received 241
spans, including 39 matching custody-related names or fields. Across the full
received OTLP payloads, it found none of the distinct synthetic custody secret,
authorization token, Access-secret header or query markers. The same run
observed 59 persisted events, including six from the custody Worker, and
captured the live completion event without those markers. Its trace persistence
was disabled; it tested exported OTLP payloads rather than persisted trace
summaries. The receiver stores aggregate counts and marker hits, not raw spans.
Local tests also cover gzip and uncompressed input, injected-marker detection,
malformed gzip and unauthorized requests. A separate repeat configured an
explicit `mapi-custody-probe` span and received 98 spans, 13 matching
custody-related names or fields, with no marker hits. Its explicitly named
span did not arrive within the six-minute export window, so that repeat failed
its stronger assertion; the reason remains unresolved. One destination
creation attempt returned HTTP 400 and a subsequent attempt succeeded. The
fixtures and destinations were removed, and account listings showed no matching
disposable Workers or destinations. An earlier probe deliberately placed the same synthetic custody
marker in a custom `x-synthetic-canary` request header; the invocation log
recorded that header. Custom headers must therefore be treated as observable.
The successful probe used distinct markers and did not put the custody secret in
that header. The test does not establish production Access policies, independent
administration, real client inventory or real cross-account HTTPS behavior.
Production reopening remains disabled.

### Correlated custody journey trace

A follow-up disposable staging run added a control span and correlated
the custody journey, store, read and audit spans, and the vault's put, read,
advance-audit and verify calls by both trace ID and span ID. The receiver
records only trace and span IDs, allowlisted names, counts and marker-hit flags;
it does not retain raw OTLP spans. Local tests verify that a wrong span ID or
name does not satisfy coverage, and that all four synthetic markers are
detected when injected.

With trace persistence disabled, the control, journey and four vault calls
reported `span.isTraced` as true. That value does not prove the head-sampling
decision; see the correction below. The receiver obtained 57 spans correlated to the
journey trace and found no synthetic marker hits, but none of the named journey
spans or the separate control trace arrived in the six-minute window. That run
did not establish full journey coverage. Cloudflare subsequently rate-limited
the account; cleanup was retried after the indicated interval and verified.

In a separate run with trace persistence enabled, the control, journey, all
three stages and all four vault operations reported `span.isTraced` as true. The
receiver confirmed each of their exact trace ID, span ID and name combinations.
It received 254 spans in total, including 220 associated with the journey trace,
and detected none of the distinct synthetic custody-secret, authorization,
Access-secret or query markers in the received payloads. It also inspected 59
persisted events and 33 trace summaries without marker hits. The live tail did
not capture the completion event in this run, so it is not additional live-tail
evidence. An early batch contained 123 journey spans but none of the custom
span IDs; a later batch contained the missing control and journey spans. The
results show that span delivery can be split across batches, but do not explain
why the export-only run failed to receive them within its window or establish
that enabling persistence caused the difference. The receiver and test Workers
and destination were deleted; account listings showed no matching leftovers.

This is one synthetic, same-account service-binding journey and checks the
payloads received in that window. It does not prove that every possible span or
later export is redacted, nor does it verify real Access policies, independent
administration or production recovery. Production reopening remains disabled.

### Export-only delivery and later custody exports

An export-only follow-up ran two separate custody journeys, using
distinct synthetic project and client IDs, and correlated each journey's eight
named spans by trace and span ID. It continued inspecting all received OTLP
batches for the same four synthetic markers. After roughly ten minutes, the
receiver had accepted 258 spans in four batches with no marker hits. The second
journey accounted for 238 spans and all eight exact named custody spans. The
first journey had 16 spans, but none of its eight custom span IDs arrived; the
separate control trace also did not arrive. The second journey was started
approximately two minutes after capture began, before the first journey's
coverage was complete. This run therefore verifies the received later journey
but failed its complete-coverage assertion; it does not establish why the
earlier spans were missing or guarantee the redaction of later unreceived
exports. An earlier attempt failed during the second journey's setup because
the fixture reused a globally owned client ID; it was corrected to use a
distinct client for each project.

A separate export-only run waited 150 seconds after the Workers were reachable
before issuing the control and first journey. It received the control and all
eight exact first-journey spans before starting a second, distinct journey;
that journey's eight exact spans also arrived. Each journey trace accounted for
238 received spans. Across eight batches and 513 spans, including three batches
received after the later journey began, no synthetic custody-secret,
authorization, Access-secret or query markers appeared. The receiver remained
open for 229 seconds after the later journey and 91 seconds after the last batch.
The first-journey live tail and 43 persisted events also had no marker hits;
this check did not re-query logs or tail for the second journey. The test used
`persist: false` for traces and therefore did not check persisted trace
summaries.

The warm-up comparison and the earlier incomplete run are consistent with a
startup or propagation delay, but they do not establish its cause or guarantee
that a 150-second wait is sufficient. Cloudflare documents export-only tracing
as supported. The synthetic same-account setup, bounded capture window and
marker checks do not prove redaction of all future telemetry or production
recovery readiness. Production reopening remains disabled.

### Both-journey logs and trace delivery timing

A subsequent disposable hosted test used distinct non-secret journey IDs and
checked the journey Worker and vault Worker separately. The first attempt
received both journey completion events in persisted logs but captured only one
in the live journey tail; it therefore failed its live-tail assertion. The
trace check in that attempt received all 17 expected spans, with no synthetic
marker hits. The cause of the missed tail event was not established.

The rerun established each live tail by observing a readiness message before
starting either journey. It filtered those tails to custody invocations. Both
journey completion messages and all eight vault-operation completion messages
(store, read, audit advance and audit verification for each journey) appeared
in the corresponding live tails and persisted Worker events. Across the two
tails and 116 persisted events, including 22 from the vault Worker, none of
the distinct synthetic custody-secret, authorization, Access-secret or query
markers appeared. The persisted-event query ran after both journeys and
returned fewer than its 1,000-event limit.

The same rerun matched all 17 expected control and custody spans by trace ID,
span ID and name. It received 518 spans in seven batches, four of them after
the later journey began, without any of the four synthetic markers. The first
journey's trace and custom spans were observed approximately 97 seconds after
the journey started. The later journey's trace was first observed after about
130 seconds, and all its custom spans after about 139 seconds. The receiver
remained open for 231 seconds after the later journey and at least 92 seconds
after its last observed batch. Five sampled destination-status checks reported
a completion and no delivery error; the receiver reported no denied or invalid
exports. These observations show delayed, split delivery without identifying
its cause, and do not establish a delivery deadline.

The logs and traces were synthetic, used same-account service bindings and
were inspected within a bounded window. The filtered live tails cover the
selected custody invocations rather than every possible invocation, and the
test does not establish real Access policies, independent administration or
production recovery readiness. Production reopening remains disabled.

### Repeated export-only runs

The receiver now reads trace coverage and marker flags in one Durable Object
snapshot so that an export arriving between separate reads cannot satisfy
coverage without its marker flags being checked. On a further no-warm-up run,
Cloudflare's deployed settings for both Workers reported tracing enabled,
100% head sampling, the configured destination and `persist: false`. The
control and all first-journey custom spans arrived 114 seconds after that
journey started; all later-journey custom spans arrived 165 seconds after the
later journey started. The receiver inspected 432 spans in five batches,
including three after the later journey began, with zero synthetic marker hits
or rejected receiver requests. It remained open 256 seconds after the later
journey and 91 seconds after the last batch. The first and second traces had
160 and 238 received spans respectively. The live tail did not capture a
completion event in this run, and persisted logs were checked only for the
first journey.

This successful no-warm-up repeat shows that an initial wait is not strictly
necessary in every run. It does not explain the earlier incomplete export or
establish a delivery deadline. Production reopening remains disabled.

A further warmed repeat verified the initial journey but ended when a receiver
snapshot request timed out; it did not complete the later-export check. The
fixture now retries transient, read-only snapshot failures within a bounded
limit. The receiver also records each export batch in a single SQLite
transaction. A local malformed-batch test confirmed that partial coverage is
rolled back and cannot be mistaken for a complete accepted export.

The subsequent warmed hosted repeat used the updated receiver. Both deployed
Workers reported `persist: false`, full head sampling and the intended
destination. The control and first-journey spans arrived 141 seconds after
the first journey started; the later journey's eight spans arrived 120 seconds
after it started. All 17 exact trace-ID, span-ID and name matches were present.
The receiver accepted 511 spans in five batches, including two batches after
the later journey began, without synthetic custody-secret, authorization,
Access-secret or query marker hits. It observed no invalid or denied exports
and required no snapshot retries. It remained open 220 seconds after the later
journey and 91 seconds after the final batch. The first-journey persisted
events had no marker hits; the live tail did not capture the completion event,
and logs were not re-queried for the later journey. These bounded synthetic
observations do not establish an export delivery deadline or production
recovery readiness. Production reopening remains disabled.

The trace receiver now also records the first delivery-batch number for each
allowlisted span, without retaining raw span payloads. Its local test checks
that repeat delivery cannot overwrite the first batch. In a new warmed hosted
attempt, a direct synthetic gzip request reached the receiver in 81 ms, but a
Workers Observability query timed out before the second journey began, so that
attempt did not measure batching or complete the redaction check. The fixture
now retries transient read-only query failures. A further hosted retry could
not obtain the 1Password token because CLI authorization did not complete;
the new batch instrumentation was not qualified in hosted exports by that
attempt. The cause of the export delay remains unconfirmed.

A subsequent warmed export-only run qualified that instrumentation in the
same-account synthetic fixture. Both Workers reported tracing enabled, full
head sampling, the configured destination and trace persistence disabled. The
direct gzip receiver control took 96 ms. All eight named spans from the first
journey and the separate control span arrived in batch 4; all eight named
spans from the later journey arrived in batch 7. Approximate span-end-to-receiver
lags were 117.5–117.9 seconds for the first journey and 122.1–122.6 seconds for
the later one. This grouping is consistent with batch delivery in this run; it
does not identify where or why the delay occurs, or establish a delivery
deadline. The receiver accepted 518 spans in seven batches, with no invalid or
denied exports, and observed 222 seconds after the later journey and 92 seconds
after the last batch. All 17 exact name, trace-ID and span-ID matches arrived.
No synthetic custody, authorization, Access-secret or query markers appeared
in received spans, both journeys' selected live-tail completion events, or 116
persisted events including the eight vault completions. Trace persistence was
disabled. The fixture and markers do not establish comprehensive redaction,
independent production administration or production recovery readiness.
Production reopening remains disabled.

Cloudflare's [OTLP destination guidance](https://developers.cloudflare.com/observability/export/opentelemetry/grafana-cloud/)
notes that data can take several minutes to appear at a provider. That is not
a delivery guarantee and does not localize the delay measured at this custom
receiver.

### Independent hold failures and prior-recovery snapshot

A disposable hosted recovery fixture registered synthetic signed bootstrap
evidence, then withdrew each of five distinct synthetic holds in turn: client
inventory, replay history, custody source, RP hold and the bootstrap writer
drain. Bootstrap verification rejected each missing hold and succeeded again
after it was restored. The unrelated project's route remained active. The
fixture uses separate Durable Objects and synthetic attestations in one
account; it does not establish independently administered production
authorities, complete source data or production RP coverage.

A second hosted run required the specific missing-hold rejection for each
dependency rather than accepting any error as a successful negative test. It
then completed the normal two-epoch staged recovery, retained both archived
checkpoints, denied the old session and kept the other project active. All
authority claims and the reopening in that run remained synthetic and staging
only.

The same fixture captured an owner bookmark while its first recovery's scope
checkpoint existed, completed that staged recovery, and then performed a real
hosted restore to that old bookmark under a second recovery epoch. The
coordinator rejected the previous recovery's checkpoint as a mismatch, and
the rejection survived owner eviction and restart. The route remained
recovering, reopening was rejected, the unrelated project stayed active and
the earlier independent checkpoint archive remained present. The production
reopen gate explicitly rejected the second recovery. This qualifies one
fail-closed snapshot scenario. The staging-only reconciliation added later is
described below; it does not cover arbitrary prior-recovery states.

### Sampling interpretation correction

Cloudflare's [custom-span limitations](https://developers.cloudflare.com/workers/observability/traces/custom-spans/#limitations)
state that `span.isTraced` and `traceFlags` do not expose the head-sampling
decision. Earlier `isTraced` results therefore show only the value the runtime
returned; they cannot establish that a particular request was sampled. The
staging Workers' deployed settings reported a head-sampling rate of 1. Exact
exported trace and span ID matches establish receipt of the specific spans that
arrived; a missing span remains unverified and cannot be diagnosed as a
sampling or transport failure from `isTraced` alone.

### Trace delivery-lag measurement

A later warmed export-only staging run compared the OTLP end timestamp of
each allowlisted synthetic custody span with the time the receiver recorded
its batch. All eight first-journey spans showed approximately 129.2–129.7
seconds between span end and receiver ingestion; the eight later-journey spans
showed approximately 127.2–127.7 seconds. These are approximate cross-clock
measurements, subject to clock skew and runtime timing behavior; they include
export, delivery and receiver processing and do not isolate a provider
component or establish a delivery deadline. Polling observed complete span
coverage 133 and 130 seconds after the respective journey starts. Destination
status checks showed no reported error, and the receiver rejected no exports.

Both live tails passed readiness checks. The run observed the completion and
four vault-operation markers for each journey in the corresponding filtered
tails and in 114 persisted events. None of the four synthetic secret markers
appeared in those logs or in the 515 received trace spans. The later observation
lasted 222 seconds, with 92 seconds after the last observed batch. One earlier
destination-creation attempt returned HTTP 400 and a fresh disposable retry
succeeded; its cause was not established. This evidence is bounded to the
synthetic same-account fixture and does not qualify production recovery.
Production reopening remains disabled.

In a follow-up, the same receiver accepted a directly submitted synthetic
gzip OTLP request in 107 ms round-trip. Cloudflare-exported custody spans in
that run reached it approximately 117.8–118.3 seconds after span end for the
first journey and 124.6–125.4 seconds for the second, subject to cross-clock
skew. This shows that a direct client could reach and use the receiver quickly;
it does not rule out differences in the exporter-to-receiver network path or
identify the export component responsible for the delay. The run received all
17 expected custom spans, checked both custody tails and 120 persisted events,
and found none of the four synthetic secret markers in 520 received spans or
the checked logs. The new prior-snapshot authority control route also rejected
the wrong simulated audience and accepted the matching synthetic challenge.

### Staging reconciliation of prior-recovery snapshots

The owner initially gained a separately gated staging path for a snapshot
containing a checkpoint from the immediately preceding completed recovery. The independent
registry checks the prior completion and archived checkpoint, requests a fresh
prior-snapshot attestation bound to the current verified restore and restored
state digest, and journals that decision. Only then can the owner atomically
remove the old checkpoint and re-arm the current recovery's frozen fence. It
then stages scopes and reruns invalidation; the prior checkpoint is not treated
as completion of the new recovery. See the [authority contract](recovery-independent-authorities.md#staging-reconciliation-of-a-prior-recovery-snapshot)
for the trust and operating requirements.

Disposable hosted tests restored real bookmarks captured after prior scope
staging and during prior partial invalidation. For each, missing, mismatched and
expired synthetic authority evidence was rejected. The tests also rejected a
different archived scope, a disabled feature flag, a missing authority and the
production-mode gates. In the partial-invalidation case, changing the restored
checkpoint while the authority was responding caused the owner to reject the
transition; restoring the unchanged checkpoint allowed concurrent retries to
converge on one independent journal entry. The staged recovery reran
invalidation, retained both archived checkpoints, denied old sessions and kept
the unrelated project active. Staging reopening used synthetic release and RP
authorities. Those claims do not establish real independent administration,
production RP controls or a production reopening decision.

### Older recovery lineage

The staging path now verifies a contiguous lineage of up to 16 independently
archived recoveries between the restored checkpoint and the current recovery.
The independent authority challenge binds a digest of the entire lineage and
requires separate attestations for the intervening history, grant holds and RP
session holds. The registry journals the lineage with the prior-snapshot
decision and rechecks the records after the authority responds. Missing or
mismatched intermediate records, changed lineage, unavailable or expired
evidence, and histories beyond the bound fail closed.

In a disposable hosted three-epoch test, a real bookmark taken during the
first recovery's partial invalidation was restored for the third recovery,
after the second had completed. The test verified a two-entry archived
lineage, rejected an altered intermediate archive, a mismatched lineage digest,
an unverified history and expired evidence, and rejected a change to an
intervening archive during the authority call. Concurrent retries converged,
staged invalidation ran again, old sessions remained denied, all three
checkpoints were retained and the unrelated project remained active. The
production reconciliation and reopening gates rejected the request. The
authority, RP and reopening evidence were synthetic and stayed in one
disposable account; the test does not establish real cross-account authority
administration or production recovery readiness.

The three-epoch fixture passed again after the prior-snapshot HTTP bridge was
updated to reject malformed scope and lineage challenges at both ends. Local
bridge tests also covered the one- and 16-record boundaries, unauthorized
audiences, mismatched returned lineage and invalid requests that must not reach
the authority. The hosted bridge still uses a synthetic authority and simulated
Access, not a separately administered production account.

### Authority entry point and Access context

A staging-only authority entry point routes the existing bootstrap, source,
control, inventory, custody and policy handlers. In the local Workers runtime,
Wrangler's simulated Access context allowed the expected audiences; missing
context, forged request headers, a different audience, a disabled staging flag
and production mode were denied. A disposable hosted Worker with no Access
application also denied forged headers on all six route families. The Worker
was removed after the test. This negative test does not establish a working live
Access policy, authorized cross-account calls, real authority ownership or
production recovery. Production reopening remains disabled.

A two-Worker local runtime test subsequently invoked the authority over an
HTTP service binding from a Worker with a simulated Access audience. The
downstream Worker had no propagated Access context and rejected the request,
including forged Access headers. This is a local simulation of the documented
boundary, not a live Access policy or cross-account test.

### Signed evidence registration bridge

The staging bootstrap administration bridge now registers signed client,
replay, RP and bootstrap evidence and advances the RP audit through separate
audience-scoped HTTP operations. In the local Workers runtime, the real staging
authority objects verified synthetic signatures and holds after receiving those
requests. Tests rejected incorrect source kind, signature, project, audience,
token, altered response and production mode; a deliberately lost response
converged on an identical replay-source registration retry. Internal control
tokens were checked absent from HTTP bodies. The local Access context was
simulated.

A disposable hosted three-epoch recovery fixture also registered synthetic
evidence through the bridge, then verified its five hold failures, project
isolation and older-snapshot reconciliation. Its HTTP transport and Access
audiences were simulated within the same account. These tests do not establish
independently administered authorities, live Access policies, real inventory
completeness or production recovery. Production reopening remains disabled.

A further disposable hosted source authority accepted synthetic signed client
evidence over a real HTTPS request from a local test process. Two project
sources verified independently; an unregistered project, a signature from the
other project, and a different simulated Access audience were rejected. A lost
registration response was resolved by retrying the identical signed evidence.
The target used a real staging Durable Object with a synthetic writer-drain
authority and simulated Access; it did not verify real inventory completeness,
a live Access policy, cross-account routing or production recovery. The first
cleanup request failed transiently, then a retry cleared the synthetic state;
the fixture was updated to retry cleanup and a complete repeat passed. All
temporary Workers were subsequently confirmed removed.

An initial attempt to call the target from another staging Worker returned 404
before reaching the target. Both used the same `workers.dev` zone. Cloudflare
[documents a same-zone Worker-to-Worker fetch limitation](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/#worker-to-worker-communication)
for routes and `workers.dev`; the staging fixture has no isolated custom domain
to qualify that path. This observation is consistent with that limitation, but
does not establish the outcome of the future cross-account deployment. A service
binding is not a substitute for live Access verification because it does not
propagate the Access context. Production reopening remains disabled.

The hosted HTTPS fixture was extended to signed replay-source and RP inventory
authorities for two synthetic projects. A local test process registered and
verified both replay sources and exercised real staging RP authority and gate
objects across five RPs per project. It rejected cross-project signatures,
expired and mismatched RP evidence, wrong simulated audiences, an incomplete
audit, and withdrawn replay or RP holds while the other project remained
available. A deliberately lost RP audit response was followed by the next
checkpointed page, and both audits completed. The successful run made 33
authority requests. The source drains, inventory and RP coverage authorities,
Access context and project data were synthetic; this does not qualify live
Access, cross-account calls or production RP coverage.

One earlier repeat saw an initial routing 404 before reaching the target;
read-only source verification now retries that condition within a bound. A
separate repeat returned an unexplained 503 from the target during synthetic
registration and stopped rather than automatically repeating an uncertain
mutation. A fresh isolated repeat passed, so the cause is not established.
All temporary fixtures were removed.

Separately, the hosted multi-epoch recovery and authority-qualification fixture
passed its older-snapshot reconciliation, legacy inventory migration and
rollback denial, and 65-client custody audit across two owner restores. The
HTTPS and recovery fixtures are separate and do not prove an end-to-end
cross-account recovery. Production reopening remains disabled.

### Registration diagnostics and RP audit status

Five subsequent disposable hosted HTTPS runs completed with fixture-only,
redacted source-registration diagnostics enabled. A deliberately future-dated
synthetic attestation was rejected and correctly classified as such. The best
of three clock probes in those runs gave server-minus-caller offset bounds of
[-6, 48], [-4, 53], [-3, 49], [-5, 14] and [-5, 11] milliseconds. Those
request-time bounds are not measurements of the earlier failed registration,
and the earlier 503 did not recur; its cause remains unconfirmed. One new
read-only clock probe initially received a 404 before reaching the fixture;
the probe now retries that routing condition within a bound. Mutating
registration is not automatically retried after an uncertain response.

The staging RP authority now exposes a separately audience-scoped audit-status
request. Local and hosted tests observed cursor 0 before work, cursor 4 after
a deliberately lost page response and cursor 5 after completion, without
status advancing the audit. The hosted test also showed that status can remain
complete while a separate RP hold is withdrawn, and that `verifyControls`
rejects the withdrawn hold. Status is therefore a checkpoint observation, not
an RP hold attestation. Both fixtures use synthetic dependencies and simulated
Access; neither establishes production recovery or real cross-account access.

A later multi-epoch recovery repeat initially stopped during fixture
preparation on a non-JSON response, whose HTTP status was not captured by that
version of the harness. The harness now reports the status without printing
the response body and does not automatically retry the uncertain operation.
A fresh disposable fixture passed the three-epoch prior-snapshot, concurrency,
session and project-isolation checks, including denial of production
reconciliation and reopening. The cause of the earlier preparation response is
not established.

Five further instrumented HTTPS runs passed registration; the prior 503 did not
recur. Their best clock-probe offset bounds were [-7, 51], [-8, 10], [-6, 9],
[-7, 75] and [-5, 49] milliseconds. These bounds do not identify the cause of the prior
failure. A deterministic local and hosted race renewed the signed RP inventory
after an audit-status request had checked its evidence; the stale status request
was rejected, and a fresh request returned the completed checkpoint. Access,
inventory sources and RP holds remained synthetic.

A hosted recovery repeat passed the three-epoch checks but initially failed
cleanup. The first cleanup had returned a valid JSON `true`, which the harness
incorrectly treated as a non-JSON response; later retries restarted a registry
whose synthetic epoch anchor had already been erased. The harness now accepts
valid JSON booleans and deploys a cleanup-only mode limited to the disposable
test Worker. The retained fixture was cleared, restarted, cleared again and
removed. A fresh three-epoch recovery run then passed and cleaned up normally.
The earlier non-JSON preparation response remains unexplained; the harness now
reports its HTTP status and whether the fixture's response marker is present
without printing its body. A missing marker alone does not prove the handler
was never entered. No uncertain preparation or registration is automatically
retried.

Two further disposable hosted HTTPS samples each completed 32 signed client
source renewals and 32 signed replay source renewals, with no unexpected 503.
In a controlled race, the client source evidence was renewed while verification
waited on its synthetic drain; verification rejected the changed evidence, and
the fixture-only diagnostic confirmed that specific reason before a fresh
verification succeeded. The measured server-minus-caller clock-offset bounds
were [-6, 50] and [-6, 52] milliseconds. These results do not identify the
earlier registration 503 or establish a production delivery guarantee.

The recovery fixture now exercises a controlled non-JSON 503 from its own
handler. Its response parser reported the status and handler marker without
printing the body; local checks also covered an unmarked non-JSON 404 and the
valid JSON boolean used for cleanup. Two subsequent hosted multi-epoch recovery
fixtures passed and cleaned up. The prior non-JSON preparation response did not
recur, so its origin and cause remain unknown. Production reopening remains
disabled.

### Further registration and preparation sampling

Two additional hosted HTTPS samples completed 64 and 32 signed renewals per
source role respectively, for 192 renewals in total, without an unexpected
registration 503. A local and hosted concurrent-renewal test retained the
newer signed client evidence; a subsequent deliberate retry of the older
evidence was rejected and the fixture-only diagnostic classified it as an
evidence conflict. That expected conflict does not establish the cause of the
earlier unexpected 503. The hosted sample also rechecked the source and RP
renewal races, independent hold failures and project isolation using synthetic
authorities and simulated Access.

Four fresh hosted fixture preparations succeeded in 14,810, 14,997, 15,317
and 14,815 milliseconds. The controlled non-JSON diagnostic passed in each;
one fixture continued through three-epoch recovery with production reopening
and reconciliation denied. No original non-JSON preparation response recurred,
so its status, origin and cause remain unknown. Each fixture is isolated and
does not establish live cross-account access, real source completeness or
production recovery readiness. Production reopening remains disabled.

A further three-epoch recovery and 65-client custody run passed, as did an
HTTPS sample with 16 renewals per source role. Both cleared their synthetic
storage, but Wrangler reported deletion failures after the Worker service
deletions succeeded because its subsequent KV namespace query was denied.
Authenticated service lookups confirmed both Workers absent. The harness now
accepts a failed Wrangler deletion only after a specific authenticated
service-not-found response; an unconfirmed deletion retains the fixture.
This does not diagnose the earlier registration 503 or non-JSON preparation
response, and it does not qualify real cross-account recovery.

The current source was rebuilt with the pinned Hydra commit, Go 1.26.9,
garble 0.17.0 and Binaryen 133. The Wasm is 57,605,782 bytes with SHA-256
`c256ea0c9665f468770414f6d30c383876a31f65495c3970c08cdf6369a846f1`.
A Wrangler dry run with minification reported a 56,296.78 KiB upload and at
least 23,772 bytes of headroom under 55 MiB. The older private staging config
without minification reported 56,324.62 KiB and failed the size gate. The
minified build was measured locally, not redeployed or exercised in a hosted
Hydra journey at the time of that measurement. Future staging deployments must use and qualify
the minified configuration; the narrow headroom requires a fresh measurement
after any relevant source or toolchain change.

### Rebuilt artifact and additional failure diagnostics

Two subsequent disposable hosted journeys deployed the minified test wrapper,
verified the rebuilt `c256ea0c...` Wasm hash, and passed login, consent, PKCE
code exchange, ID-token signature and claims verification, refresh, logout and
denial of the post-logout refresh. The test wrapper's dry-run upload measured
56,297.81 KiB with at least 22,717 bytes of headroom. Both successful fixtures
cleared their scoped synthetic storage and database data and removed their
Workers; the second required an explicit JSON cleanup acknowledgment. One
earlier attempt stopped before the browser started because its local
Playwright installation was incomplete. Its scoped data and Workers were
cleared separately, and the harness now launches the browser in a preflight.
These two journeys do not establish load behavior or production recovery.

Immediately after the application was redeployed with its engine binding,
the failed setup attempt received eight old-version unbound responses; the
first successful journey received three old-version unbound responses among
eight samples, and the second received none. The old version reported its
initial deployment stage and absent binding; bounded read-only readiness
eventually reached the bound version. This identifies those particular 503s
as observed deployment propagation, not the separate unexpected registration
503.

Two further isolated HTTPS authority runs each completed 64 client and 64
replay renewals without an unexpected registration 503. A deliberately paused
registration whose evidence expired after its hold check returned 503 and was
classified as `expired-after-verification`; the prior inventory stayed usable.
The fixture now also distinguishes unavailable drain and key categories. This
controlled reproduction does not identify the cause of the earlier 503.

One preparation completed, but its telemetry verification initially failed due
to an incorrect parser for the nested Events API result; the parser was fixed.
A separate fresh preparation returned a JSON 500 containing a platform internal
error. Persisted logs confirmed that the handler started and did not record
completion; the error did not contain enough detail to identify the failing
operation. A later preparation completed, and its start, completion and eight
fixed, non-secret phase checkpoints were observed in persisted telemetry. The
checkpoint events can arrive after the outer events, so the harness waits for
all of them. No uncertain preparation was retried on the same fixture. This
new JSON failure is not evidence of the origin of the older non-JSON response;
both remain unresolved. All recovery fixtures remained synthetic, and
production reopening remains disabled.

### Follow-up: checkpoint delivery and registration attribution

Five further disposable preparations completed in 13,865, 15,052, 14,877,
14,248 and 15,840 milliseconds. The first two timed out while checking logs,
but a later query found their start, completion and all eight checkpoints.
Queries using shared and distinct query IDs both returned the correct fixture's
events after that delay; this sample does not establish why the earlier queries
did not see all events. The remaining three preparations observed all eight
checkpoints within the extended polling window. These are preparation samples,
not full recoveries or a telemetry delivery guarantee.

A separate staging-only controlled fault at the `holds` checkpoint returned
a synthetic preparation error. Persisted telemetry showed the start, failure
and `holds` checkpoint, with no completion event observed. The failure path
now waits longer for potentially delayed events and labels the resulting list
as potentially incomplete. A query for events linked to the prior real JSON
500 found only the original outer start and failure events; it did not identify
the failing operation. The controlled fault does not explain that 500 or the
earlier non-JSON response.

Three further isolated HTTPS samples completed 64 signed client and 64 signed
replay renewals each, for 384 renewals in total, without an unexpected
registration 503. The original failure diagnostic stored only the latest
failure per source and could be overwritten by concurrent requests. The
synthetic fixture now assigns a random ID to each registration attempt and
stores its diagnostic under that ID. Two hosted samples deliberately issued
concurrent future-dated and invalid-signature registrations to the same source;
each 503 retained the matching classification. This improves attribution of a
future recurrence without changing the authority's production contract. It
does not establish the cause of the earlier 503 or qualify real Access and
independent authorities. All fixtures used synthetic state and production
reopening remained disabled.

### Additional preparation and registration sampling

Eleven fresh normal preparation fixtures produced eight successes, two JSON
500s reporting a platform internal error, and one non-JSON 404 without the
fixture response marker. The two 500s recorded `reserve` and `provision` but
no `login` checkpoint within the observation window, narrowing those failures
to the provisioning or activation calls; the events do not identify which
call failed or establish why. The 404 fixture produced no preparation events
in the bounded observation window. That is consistent with a request failing
before the handler, but delayed or missing telemetry prevents that conclusion.
The original non-JSON response did not retain its status, so it cannot be
identified as the same failure.

The disposable recovery fixture now emits separate markers for each owner
provision and route activation, as well as owner provision entry, completion
and failure. Seven subsequent successful preparations observed all twelve
controller checkpoints; five of those also required all four owner entry and
completion events. A controlled synthetic owner failure produced the primary
owner failure marker and no observed completion. The finer markers were added
after the two 500s and cannot identify their exact failing call retroactively.
Non-JSON diagnostics now report only a bounded content-type category, HTTP
status, handler-marker presence and whether a Cloudflare ray header exists;
they do not log its value or the response body. On a non-JSON preparation
response, the harness samples only separate, read-only fixture endpoints and
does not retry the uncertain preparation.

Four HTTPS authority fixtures each completed 64 client and 64 replay renewals
without the unexpected registration 503. A fifth stopped before its renewal
loop when a synthetic `resume-source` control request returned 404. That was
not a registration response; the earlier control endpoint did not emit a
handler marker, so its origin is unknown. The fixture now marks control
responses and, if a resume response is uncertain, observes the separate
read-only pause status without repeating the resume. The earlier registration
503 remains unexplained. These samples use synthetic authorities and simulated
Access; production reopening remains disabled.

### Finer-checkpoint follow-up

Six additional disposable preparations completed in 13,069, 14,849, 14,434,
12,840, 13,690 and 13,534 milliseconds. All twelve controller checkpoints and
all four owner provision entry/completion markers were observed. Neither the
provisioning 500 nor the non-JSON 404 recurred in those samples. Two HTTPS
authority fixtures completed 64 client and 64 replay renewals each, for 256
renewals, without an unexpected registration 503. The fixtures used synthetic
authorities and simulated Access; these results are not production reliability
or recovery qualification.

An additional later telemetry query for the two previously failed 500 fixtures
still found only the original start, reservation, provisioning and failure
events. The finer owner checkpoints were added after those failures, so this
query cannot identify the failed call. A later query for the earlier unmarked
404 fixture still found no preparation events; absence of events does not prove
the request never entered the handler. None of these observations establishes
the cause of the original 500, 404 or registration 503.

The unexpected-failure observer now waits at least one minute for the outer and Durable
Object events to settle, within its bounded polling window, and prints the
disposable Worker name and test start time so delayed events can be checked
after cleanup. It still labels the returned checkpoint list potentially
incomplete and never retries an uncertain preparation. Production reopening
remains disabled.

### Read-only routing preflight

Six further disposable preparations completed in 13,767, 13,459, 13,668,
13,842, 14,330 and 13,269 milliseconds. All six observed twelve controller
checkpoints and four owner provision transitions. Two independent HTTPS authority fixtures
completed 64 client and 64 replay renewals each, for 256 renewals without an
unexpected registration 503. These are small staging samples, not reliability
or production recovery guarantees.

Three of the preparation fixtures sampled the existing read-only readiness and
controlled diagnostic endpoints 16 times each before preparation. All 48 pairs
returned the expected fixture markers and diagnostic status. The optional
preflight now stops before issuing preparation if a routing sample is anomalous
or unavailable; it does not retry an uncertain preparation. Local tests cover
the probe bounds, response classification and that it calls only the two
read-only fixture endpoints. The prior unmarked 404 and provisioning 500 did
not recur, so these observations do not establish their causes. Production
reopening remains disabled.

### Extended-observation investigation

Five further disposable preparations completed in 12,967, 13,905, 13,390,
14,670 and 13,403 milliseconds. Each passed sixteen read-only routing probe
pairs and recorded all twelve controller checkpoints and four owner
transitions. Two synthetic authority fixtures completed 64 client and 64
replay renewals each, for 256 renewals, without an unexpected registration
503. The 500 and unmarked 404 did not recur. These small staging samples use
simulated Access and do not establish production reliability or recovery.

A later query of trace-linked events for the two earlier provisioning 500s
still returned only the start, reservation, coarse provisioning and failure
events. The finer checkpoints were introduced afterward, so neither failed
call can be identified from those traces. The earlier unmarked 404 likewise
had no preparation events in a later query; absence of events is not proof that
the handler was never entered. The causes of all three original failures remain
unresolved. Production reopening remains disabled.

### Registration issue-time experiment

Five additional isolated preparations completed in 12,972, 13,765, 14,042,
12,986 and 14,040 milliseconds. All eighty read-only routing probe pairs, all
twelve controller checkpoints and all four owner provision transitions passed.
The provisioning 500 and unmarked non-JSON 404 did not recur. Nine synthetic
HTTPS authority fixtures each completed 64 client and 64 replay renewals, for
1,152 renewals without an unexpected registration 503. These samples use
simulated Access and are not production reliability or recovery qualification.

### Registry, login and registration-rejection investigation

A fresh disposable preparation returned `Durable Object's isolate exceeded
its memory limit and was reset` after a clean routing sample. Its observed
checkpoints include both registry reserve completions, both owner constructor
and provision completions, activation of both routes and the start of login
preparation; they do not identify which subsequent call exhausted memory.
This is a distinct, later-stage failure and does not establish the cause of
the previous reservation or primary-provision internal-error 500s. Cloudflare
notes that a [Durable Object memory sample can cover an isolate shared by
multiple objects](https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/).
No allocation profile was captured for this failed isolate. A future profile
must target a live instance and measure allocations while the workload runs;
an allocation profile does not by itself measure retained memory.

The staging fixture now records registry constructor and per-owner reserve
transitions, with preparation and cleanup separated, plus individual user-add,
login and session checkpoints. Three other preparations verified all fifteen
then-current controller checkpoints, eight owner transitions and six registry
transitions; four further preparations verified all twenty finer controller
checkpoints and the same owner and registry transitions. These passing samples
do not prove the memory failure was resolved.

In a controlled invalid replay registration, the expected HTTP 503 concealed
an internal RPC failure: correlated telemetry showed RPC entry and an
internal-category RPC failure, with no authority method entry observed, and
the attempt-specific diagnostic was empty. Missing method logs do not prove
the method was never entered. This was not a valid registration and does not
explain the earlier unexpected 503. The fixture now requires the intended
signature-or-evidence diagnostic for controlled invalid client and replay
registrations; a matching status alone is insufficient. The failed write was
not retried.

During one unstable staging window, six synthetic registration attempts saw
unmarked HTML 404s and two fixtures saw a marked 500 reading a diagnostic.
Read-only post-404 clock samples alternated between marked 200s and unmarked
404s. Two fixture cleanup calls could not be confirmed in that window; both
were subsequently confirmed cleaned and their disposable Workers deleted.
Six later synthetic authority fixtures used a bounded read-only clock preflight
and each completed 64 client and 64 replay renewals, totaling 768 ordinary
renewals without another unexpected valid-registration 503. Their controlled
rejection diagnostics and source checkpoints passed. Neither a clean preflight
nor these synthetic results establish the cause of the 404s or production
reliability. Production reopening remains disabled.

### Live allocation profiling and valid-registration 503

The disposable recovery fixture can now request a live heap-allocation profile
for its primary owner, other owner or controller while preparation is in
flight. It resolves the namespace against the exact disposable Worker, uses
the synthetic object ID, bounds the profile response, and validates a retained
capture with `go tool pprof`. The fixture preserves the profile and summary
under a private temporary directory. A capture failure makes the profiling
fixture fail; it never repeats preparation. Cloudflare's
[profiling guidance](https://developers.cloudflare.com/workers/observability/profiling-in-production/)
describes this as sampled allocation activity, not a retained-memory snapshot.

Nineteen validated profiles overlapped requests for preparations that all
completed; none overlapped a reproduced memory-limit failure. For example,
one successful primary-owner baseline contained one approximately 512 KiB
sample on a login-to-SQL-tokenization stack. This is not total isolate memory,
not an allocation rate estimate, and not evidence that the stack caused the
earlier reset. Initial capture attempts exposed an automatically decompressed
response format and one HTTP 404; the fixture now accepts the decoded pprof
format only after re-encoding and validating it. A separate telemetry query
returned HTTP 500 after a successful preparation; a later query observed all
twenty controller checkpoints, eight owner transitions and six registry
transitions. No memory-limit failure profile has yet been captured.

Two valid synthetic replay registrations returned marked 503s with empty
attempt-specific source diagnostics. The first had no correlated RPC or method
events in its observation window. In the second, the extended instrumentation
recorded handler entry, namespace lookup entry and completion, RPC entry and an
internal-category RPC failure; no authority method-entry event was observed.
A later telemetry query returned the same sequence. This narrows that failure
to the authority RPC boundary but does not prove whether the method was entered
or establish the underlying cause. Neither uncertain registration was retried.
Controlled invalid-registration tests also observed internal RPC failures in
place of their intended rejection; they do not establish the cause of the
valid failures.

Fourteen other synthetic authority fixtures completed 64 client and 64 replay
renewals each (1,792 ordinary renewals) without an unexpected 503. Read-only
preflights and individual control requests again saw unmarked 404s, including
a resume request whose subsequent status showed the source still paused; no
uncertain write was repeated. One disposable deployment reported Cloudflare
API internal-authentication error 10500. The fixture harness now retains its
private configuration if a failed initial deployment cannot be confirmed
absent, rather than assuming it created nothing. On a read-only inventory
check, each matching disposable Worker returned on the queried page had an
active temporary fixture. These synthetic observations do not establish the
cause of the 404s, a relationship among the errors, or production reliability.
Production reopening remains disabled.

Seven of those authority fixtures deliberately signed a renewal with its issue
time approximately two seconds in the future. Each returned a 503, and the
attempt-specific diagnostic recorded an unverified record with a future issue
time; the previous evidence remained usable. The final two used the refined
`unverified-with-future-issued-at` category. After that controlled
rejection and the issue time had passed, the same synthetic signed evidence
was accepted. In five fixtures with the added measurement, the issue time was
1,991, 1,988, 1,941, 1,987 and 1,994 milliseconds ahead at rejection. This establishes a
possible failure mode, not the cause of the earlier unexpected registration
503. Uncertain registration outcomes are not automatically retried.

The fixture classifier now checks the actual error before reporting an
unverified record with a future or expired timestamp. This category records
the error and observed timestamp together; it does not independently rule out
other invalid fields. Local regression tests verify that an unrelated
denial or evidence conflict is not mislabeled merely because its evidence has
a future issue time; two hosted fixtures passed with that corrected classifier.
No production authority clock policy or reopening gate was changed.

### Subsecond issue-time and routing investigation

Eleven isolated synthetic authority fixtures completed an optional timing
probe with eight distinct signed renewals each. The requested lead was applied
to a sampled fixture Worker clock, subject to a monotonic issue-time floor; it
is not a direct measurement of clock skew between real authorities. The
outcomes were:

| Requested lead | Accepted | Rejected | Issue time ahead at rejection |
| --- | ---: | ---: | --- |
| 0 ms | 16 | 0 | — |
| 10 ms | 16 | 0 | — |
| 25 ms | 1 | 31 | 1–12 ms |
| 50 ms | 0 | 8 | 29–37 ms |
| 100 ms | 0 | 8 | 74–83 ms |
| 250 ms | 0 | 8 | 185–231 ms |

Rejected attempts returned 503 with an attempt-specific unverified/future-time
diagnostic; the probe did not retry them. The same fixtures completed 480
ordinary client and replay renewals. This demonstrates sensitivity to a small
future issue time under these fixture conditions, but request transit and
scheduling affect the observed lead, and the original unexpected 503 had no
captured clock evidence. Its cause remains unknown; no production clock policy
or reopening gate was changed.

Eight fresh recovery routing preflights sampled sixteen read-only probe pairs
each. Seven passed; one saw ten anomalous pairs with unmarked 404s interspersed
with marked fixture responses and stopped before issuing preparation. The
seven preparations subsequently completed with all controller and owner
checkpoints observed. This reproduces intermittent unmarked 404s in a
read-only preflight, but does not establish that the earlier non-JSON
preparation 404 had the same origin. The provisioning 500 did not recur.

Two separate authority fixtures stopped before their timing probes: one saw a
500 while reading the synthetic diagnostic endpoint and one saw a 404 on a
registration attempt. Neither response was the original unexpected 503, and
the earlier harness did not capture enough response metadata to determine
their origins. The staging fixture now captures bounded response metadata and
logs a fixed category for caught diagnostic endpoint errors. A controlled
diagnostic 500 was marked and its category appeared in persisted logs in three
fixtures; one captured-event check found none of the synthetic authorization,
Access or control-secret markers. This is a narrow redaction check, not a
complete account-wide privacy qualification. All fixtures were synthetic and
production reopening remained disabled.

### Clock boundary and startup observations

Two fresh synthetic HTTPS authority fixtures applied negative offsets to their
sampled fixture Worker clock: all eight renewals at -25 ms and all eight at
-100 ms were accepted. The monotonic issue-time floor did not change any of
these sixteen requested timestamps; each also satisfied the fixture's
`issuedAt >= replayThrough` assertion. The earlier +25 ms experiment rejected
31 of 32 attempts. These samples demonstrate an issue-time boundary under the
fixture's timing conditions; they do not measure clock skew between independent
production authorities or prove the cause of the original 503. Backdating is
not a qualified production remedy: source coverage, monotonicity, expiry and
independent clock agreement must all be preserved and verified. No production
clock policy was changed. Both fixtures also verified their synthetic
diagnostic log markers were redacted.

A further disposable preparation passed sixteen read-only preflight pairs but
returned an internal-error 500. Later persisted logs contained the preparation
start, reservation, provisioning, primary-owner provision checkpoint and
failure, but no primary-owner method-entry event. This narrows the observed
failure to the primary-owner provision call; missing logs cannot establish
whether constructor startup, RPC dispatch, logging or another component was
responsible. Staging-only constructor checkpoints were added to distinguish
these possibilities in future captures. Two subsequent fresh preparations
completed in 15,944 and 17,727 milliseconds, each with all twelve controller
checkpoints and all eight constructor and owner-provision transitions in
persisted logs. Neither reproduced the 500.

Fresh routing preflights and source fixtures again observed unmarked HTML 404s
with a Cloudflare ray header. One read-only observation found two anomalous
pairs immediately after startup, followed by 80 expected pairs in five rounds
over approximately 40 seconds. Another preflight saw marked and unmarked
responses in the same coarse ray-suffix group. That group is local to the
sample and does not identify a machine or prove a common failure origin. These
observations suggest a transient window, but neither prove its cause nor link
it to the original preparation 404. The guard stopped preparation on unstable
preflight; uncertain registration attempts were not retried. All results use
disposable synthetic authorities and production reopening remains disabled.

### Constructor-fault and routing follow-up

Twenty fresh preparation fixtures used the read-only routing guard. Eleven
passed their preflights and completed preparation with all twelve controller
checkpoints and all eight constructor and owner-provision transitions in
persisted logs. Nine stopped before preparation on unmarked 404 anomalies. The
intermittent provisioning 500 did not recur, so these runs did not capture its
constructor checkpoints. A separate deliberately injected primary-owner
provision fault did record constructor entry and completion, owner method entry
and failure, and no preparation completion. This validates the staging
diagnostic on that controlled fault, not the cause of the earlier 500.

The routing anomalies clustered in two concurrent sets of fixtures: four saw
5, 14, 13 and 10 anomalous pairs out of sixteen, and four later saw 1, 3, 10
and 16. A ninth fixture saw one anomaly; the remaining eleven had none.
Marked and unmarked responses in the anomalous pairs shared the same coarse
ray-suffix group within each sample. Two separate read-only observation
fixtures each recorded 96 expected pairs across six rounds. These synthetic
samples indicate intermittent reachability but do not identify a platform
component, establish a common cause, or establish production reliability.

Ten fresh synthetic HTTPS authority fixtures were attempted. Seven completed
64 client and 64 replay renewals each, for 896 ordinary renewals without an
unexpected registration 503. One additionally accepted eight zero-offset
synthetic issue-time probes. Two other fixtures stopped on unmarked HTML 404s
on registration; one stopped on an unmarked HTML 404 while reading a
diagnostic. In one registration-404 case, a new read-only clock probe saw an
unmarked 404 immediately followed by three marked 200 responses at roughly
one-second intervals, all in the same coarse ray-suffix group. The registration
was not retried. This is one short observation, not proof of the 404's origin
or of the original 503's cause. No production authority clock policy or
reopening gate was changed.

### Preparation failures and registration follow-up

In a fresh set of six preparations, two returned JSON internal-error 500s
after passing sixteen read-only routing probe pairs. One emitted reservation,
provisioning and primary-owner provision checkpoints before failure; the other
emitted reservation but not the following provisioning checkpoint. Neither had
an observed owner constructor or provision-method event before failure in the
extended telemetry window. A later query did find owner constructor events,
but their event timestamps were about 80 seconds after the failures, during
cleanup. These events cannot be attributed to preparation; missing events do
not prove the owner was not entered, and neither failure's cause is established.
The fixture now tags constructor events with preparation or cleanup mode, and
the checkpoint collector ignores cleanup and untagged constructors. A local
regression checks this distinction.
Fourteen other preparations in this investigation completed and each recorded all twelve
controller checkpoints and eight owner transitions; ten used the new
preparation-versus-cleanup labels. These successful samples do not explain
the failures.

The fixture can now wait through at most eight rounds of read-only routing
probes before preparation, and proceeds only after a complete clean round of
sixteen pairs. Several disposable fixtures saw an anomalous first round and a
clean second round. The test does not retry an uncertain preparation, and a
clean probe round is not proof that subsequent requests will route correctly.
This is staging instrumentation, not a production retry policy.

One separate replay registration expected to succeed returned a marked 503;
its attempt-specific source diagnostic was null. That does not establish
whether validation, source startup, RPC dispatch, storage, or logging failed,
and it does not prove the cause of the earlier unexpected registration 503.
The synthetic attempt was not retried. Fixture-only source constructor,
RPC and method checkpoints were added, and subsequent hosted fixtures verified
their presence for both successful and deliberately rejected registrations,
with synthetic secret markers absent from the observed events. Further samples
must capture an unexpected 503 with these new checkpoints. No production
authority clock policy or reopening gate was changed.

Nine other synthetic authority fixtures completed 64 client and 64 replay
renewals each (1,152 ordinary renewals) without another unexpected 503. Eight
of these used and verified the new source checkpoints. These fixtures use
simulated Access and are not production reliability or recovery qualification.

### Warmed profiling and routing comparison

Six fresh preparation fixtures attempted live profiles without prewarming.
Five preparations completed, but the profiling API returned HTTP 404 with
`no-recent-executions` for their targets. The sixth returned an internal-error
500 before profiling began. Its observed checkpoints, including a later
telemetry recheck, ended at the primary registry-reservation call; neither a
registry constructor nor reserve-method event was observed. Missing events do
not prove the registry was never entered or establish the failure's cause.

The disposable fixture now supports an explicitly labeled profile warmup. The
initial three prewarmed preparations completed but again received
`no-recent-executions`. After extending warmup to six read-only calls over
approximately 25 seconds, eleven preparations completed with validated
allocation profiles whose request windows overlapped preparation. None
reproduced the memory-limit reset, so there is still no profile of that
failure. Prewarming creates the target object before preparation and may alter
startup behavior; its constructor events are labeled separately and are not
counted as preparation constructors. Successful profiles remain baselines,
not proof of recovery or of a memory fix.

Two read-only routing fixtures compared 96 probe pairs with default headers
and 96 with a `Connection: close` header, alternating the order between rounds.
There were four anomalous pairs in the default group and three in the
connection-close group. This small sequential experiment did not verify the
underlying transport connection behavior, establish a cause for the unmarked
404s, or demonstrate that any routing policy is safe.

The synthetic registration RPC instrumentation now records only bounded
error categories, the documented `retryable` and `overloaded` flags when
present, and whether an internal reference exists; it never records error
text or the reference. Seventeen fixtures each completed 64 client and 64
replay renewals (2,176 ordinary renewals) without a new unexpected 503, so
the added fields have not yet characterized the earlier valid failure. The
additional 16-renewal-per-role fixture verified a controlled rejection's
redacted RPC fields (`other`, with neither flag supplied and no reference).
This control does not describe the earlier internal failure. The fixtures use
simulated Access. Application code does not retry uncertain
registrations or preparations; the platform may independently retry some
calls before they reach a Durable Object. Production reopening remains disabled.

### Source-state and profiling follow-up

Two valid synthetic replay registrations returned marked 503s. Both recorded
an internal RPC error with a reference present and neither exposed a boolean
`retryable` or `overloaded` flag. No authority method-entry event was observed.
A new staging-only, read-only source-status check returned a marked 500 after
each failure, so neither stored outcome was established. For the second
failure, correlated telemetry recorded an internal RPC error on the status
read as well. This indicates that both operations encountered an internal
failure at the authority boundary in that fixture; it does not establish the
root cause or prove whether the registration committed. Neither uncertain
registration was repeated.

Four other synthetic fixtures verified the source-status comparison before
and after a controlled registration. The response exposes only whether a row
is present and matches the supplied synthetic evidence; it cannot prove which
attempt wrote a row or make a retry safe. Fourteen successful synthetic
fixtures completed 1,504 ordinary client and replay renewals in total. Two
other registration attempts saw unmarked 404s, and one controlled source-state
read returned a marked 500. All used simulated Access.

Two further read-only connection-comparison fixtures observed 96 expected
probe pairs in each header mode, with no anomalies in those samples. Other
fixtures still observed unmarked 404s, including registration attempts after
sixteen clean preflight responses. This does not establish the 404s' origin or
prove connection behavior. One disposable Worker was partially created by a
failed deployment before any preparation; its exact service was deleted and
its absence verified.

Five preparations completed while their profile requests returned
`no-recent-executions`. Ten prewarmed preparations produced validated
allocation profiles but completed successfully, so none captured the memory
reset. Another preparation returned an internal-error 500 at primary registry
reservation before profiling began. A later query included registry constructor
logs about 90 seconds after the failure, during cleanup, despite their old
preparation-mode label. The collector now excludes events timestamped after
preparation completion or failure; a local regression covers this case.
One subsequent hosted preparation verified all twenty controller checkpoints,
eight owner transitions and six registry transitions with the new boundary.
Timestamp ordering and missing logs still cannot prove whether a method ran.
No production clock policy or reopening gate was changed.
