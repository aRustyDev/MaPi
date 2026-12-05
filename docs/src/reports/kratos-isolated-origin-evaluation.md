# Kratos stage 0010 isolated PostgreSQL origin evaluation

The owner authorized evaluating a separate synthetic origin after the existing Neon origin failed reader isolation. The evaluation used disposable local databases and the stock Kratos v26.2.0 build at `9d7085948039ffb8960160d4979f71527b5cf4d5`. The pinned ZITADEL 0.7.0 asset and cookie-verifier Wasm were retained. The managed role fixtures used the pinned PostgreSQL 18 image `sha256:32ca0af8e77bfb8c6610c488e4691f83f972a3e9e64d3b02facf3ab111ad5500`. [Neon isolation evidence](kratos-private-staging.md#stage-0010-origin-readback) · [Hosted cookie-verifier evidence](kratos-private-staging.md#private-cookie-verifier-deployment)

## Local results

| Check | Observation |
| --- | --- |
| Reader and existing login isolation | The exact reader gate rejected the default foreign `PUBLIC CONNECT` grants. In the self-managed fixture, explicitly granting the existing fixture logins access and removing `PUBLIC CONNECT` let both logins reconnect. The reader failed to connect to `postgres`, `template1` and the synthetic neighbor database. The migration login then ran the catalog gate without `USAGE` on the reader schema. |
| Stock browser parity | Real Chromium and local Workerd exercised the retained login component. Higher assurance took stock fallback, the wrong routine failed closed, and the target's first reader response after Admin 204 was 401 while the other session returned 200. |
| Stock rollback and cleanup | In a second isolated PostgreSQL 18 run, both sessions survived switching the same browser Worker to stock WhoAmI. Admin revoke returned 204 with a first target 401 and a neighbor 200. The 338-entry migration ledger was unchanged and independent SQL found zero identities, sessions and ownership rows before disposal. |
| TLS and packaging prerequisites | The separate disposable PostgreSQL 17 TLS probe accepted the pinned hostname and rejected a different hostname. Offline package tests verified artifact drift checks and the route-free bindings. The three managed-role PostgreSQL 18 regression fixtures also passed. |

From the repository root, after installing the locked dependencies and Chromium and building the login asset, use the checksum-pinned Kratos binary and source as `MAPI_KRATOS_BINARY` and `MAPI_KRATOS_SOURCE`.

```sh
node src/workers/kratos/browser-session-postgres.test.mjs --isolated-postgres-18
node src/workers/kratos/browser-session-postgres.test.mjs --isolated-postgres-18 --rollback
node src/workers/kratos/outage-postgres-tls.test.mjs
node --test src/workers/kratos/prepare-fault-engine.test.mjs src/workers/kratos/prepare-scoped-reader-stage.test.mjs
```

## Private hosted topology to qualify

Use a dedicated self-managed PostgreSQL 18 cluster under Woven authority, with two freshly migrated synthetic databases and separate login roles. Keep each lane's engine, identity owner and operator on its own database. The primary scoped reader uses that same authoritative primary database through a distinct Hyperdrive configuration. Pin the non-login function owner, the reader and the migration and provisioning roles. Explicitly grant each approved login access to its own database and verify the reader has neither a connection grant nor effective foreign data-object privileges. The existing Neon databases and their user grants are outside this topology.

Place the cluster on a private host with a dedicated Cloudflare Tunnel and a PostgreSQL Workers VPC Service. Pin the hostname and private CA and use `verify_full` on the VPC Service. Add separate cache-disabled Hyperdrive configurations for the required roles after isolation passes. Wrangler 4.165.0 exposes the hostname, PostgreSQL protocol, tunnel, custom CA and verification flags. The qualification collector verifies the direct Hyperdrive origin TLS fields or the pinned Hyperdrive-to-VPC binding. For VPC, it checks the Service's resolver, tunnel, hostname, verification mode and CA. Mock Cloudflare responses verified that these checks fail on drift. [Cloudflare private database configuration](https://developers.cloudflare.com/hyperdrive/configuration/connect-to-private-database-vpc/) · [Hyperdrive configuration API](https://developers.cloudflare.com/api/resources/hyperdrive/subresources/configs/)

Before opening a hosted window, authorize the exact host, account and private resources and approve a route-free candidate and stock rollback for this new scope. Re-establish the 0006 and 0008 evidence on the new pins. Confirm stock verifier parameters, both migration ledgers, lifecycle, isolation, cleanup and end-to-end route and TLS readbacks. Keep the origin and candidate pins through the same-candidate 0011 handoff if the hosted 0010 preflight passes. This evaluation created no hosted resources and measured no hosted capacity.

## December 5 hosted origin and reader

The owner approved the current Docker host for the synthetic PostgreSQL 18 origin, a dedicated Woven tunnel and route-free Workers. A3 used MaPi revision `6bb93b547bcef1bc8e2d2ef72c63a3b896a49b21`. All origin and Cloudflare changes were confined to the dedicated run. The existing Neon lanes were untouched.

- Both databases used the pinned PostgreSQL 18 image and freshly applied stock Kratos v26.2.0 migrations. Each had 338 migration rows through `20260114175904000000` with ledger digest `65925bd0bd1139243f34c8fb49b8610b`. Each engine, identity owner and operator had its own login, and each lane's logins were denied connections to the other database.
- The finalized reader passed the reviewed prebinding SQL over hostname-verified TLS. It accepted the certificate hostname and rejected a different hostname. It returned active for a valid stock session and unauthenticated for a mismatched digest and immediately after Admin revocation. The reader had zero direct table or column access on the eight protected tables. All three foreign database connection attempts failed. An independent PostgreSQL administrator audit found no effective reader grants on user relations, sequences, large objects or user-schema routines in those three databases. The fresh `template0` remained sealed and had no reader connection grant. A default routine grant found during review was removed in the synthetic neighbor database while preserving the named lane logins.
- The dedicated Woven tunnel registered over QUIC. The private VPC Service matched the hostname, resolver, tunnel and private CA, with PostgreSQL protocol and `verify_full`. Seven distinct Hyperdrive configurations matched their intended databases and logins, with caching disabled. The route-free reader returned unauthenticated for a synthetic absent-session request and unavailable on the wrong routine. PostgreSQL independently observed TLS on the reader session from the pinned tunnel connector. Zone route inspection and Worker settings confirmed route-free deployments.
- The two stock engine uploads used the identical Wasm digest `1059334fd7f44721bdef08e4e4c68d6a241ffaf1a57b0816783e682138638e11` and schema digest `7b46df83b26688388afe1563bc5ec647e690dd3e539563871798855d6cb86081`. Each uploaded 40,837.94 KiB before compression. Cloudflare reported 89 ms primary startup and 95 ms neighbor startup. The retained ZITADEL 0.7.0 asset and cookie Wasm matched their pinned digests.

## December 5 stock and scoped lifecycle

The first stock probe stopped before seeding. The generated project IDs used `proj-` and the registry requires `proj_`. The fixture's pending scope record, dedicated database bindings and routine scope were corrected. The reader isolation and TLS checks were repeated before the second probe. The engine, browser and operator code and their data bindings remained pinned during the correction.

The two stock browsers passed retained-component sign-in, an expired session's first 401, Admin revoke 204 followed by the targeted session's first 401, a separate live session 200, and sign-out. Each private operator passed list and detail with the documented projection and denied the other lane's operator credential. The primary scoped browser then passed the same checks using its existing Durable Object namespaces and the dedicated scoped reader and cookie services. The neighbor remained on stock WhoAmI. Independent SQL after each completed probe found zero fixture identities, ownership rows and sessions and the same migration ledgers in both databases.

| Role | Pinned version | Deployment at preflight admission |
| --- | --- | --- |
| Primary scoped browser | `1b97ad59-1bc6-4193-9952-cbc9d162b6b6` | `84a1d07b-e269-47f1-bec5-db31ae19e111` |
| Neighbor stock browser | `796a1a57-6c3b-4bea-9ccc-1ab25ca4df6c` | `86a1d60d-59a6-460c-b440-04bf8aac0ed7` |
| Primary engine | `4d0e6d92-123e-4e90-859e-acbf3f994d7a` | `dc0a2d2d-5f60-4c57-966e-c5b4a9bcf094` |
| Neighbor engine | `a511f4af-b172-4562-985d-00a738bf8f28` | `8ca96c19-3ce6-4038-8f9e-87aaf9d7d1ef` |
| Primary operator | `e27d9c12-2411-4fe0-bba4-b435ceaa72f5` | `7cad1a6d-56d0-4d17-9bf1-d4ee9bb4d41d` |
| Neighbor operator | `a3b47740-8090-4d48-a8e0-8192b4c1bcab` | `42688698-1662-48c8-b24f-60dc7fe978ca` |
| Shared verifier | `85e481c6-5a8e-4281-83b9-5292d576aec8` | `6bfe59c0-7e6a-4634-bce2-5ce36251381f` |
| Scoped reader | `77c94bbd-8e57-4154-8494-bd25c2274d94` | `327ebd49-b9ef-4d65-ac5c-1c0c0252c063` |
| Cookie digest | `bfcce0a3-923e-4784-ba52-d5d24cc79fdd` | `c09d6b59-c42b-4bf8-9417-48de358941c2` |
| Primary stock restore target | `546924ac-872d-4c75-8f74-1c5ea6f6e88b` | Stock baseline version |

## December 5 hosted readiness result

Independent SQL verified 24 owned identities per lane, 20 password credentials and four background identities. Both 20-credential cohorts matched the stock control on Argon2id version 19, memory 131072 KiB, one iteration, parallelism 36, a 16-byte salt and a 32-byte key. Each database had zero rows from the other lane's fixture.

Sustained traffic started at 12:32:23 a.m. EST and stopped after 9.076 seconds. The table accounts for both dispatched work and scheduled calls skipped after the abort.

| Operation | Scheduled | Completed | Missed | Errors | p95 of completed calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Primary session read | 900 | 157 | 738 | 5 | 325.8 ms |
| Primary password journey | 90 | 0 | 74 | 16 | Unavailable |
| Neighbor session read | 45 | 8 | 35 | 2 | 846.8 ms |

The run stopped before the 80 browser batch journeys. There is no mixed-mode overlap or warm sign-in p95 result. The version-filtered traces observed one `exceededMemory` outcome for `GET /sessions/whoami` on the primary stock engine. Its provider event timestamp was 12:32:33.896 a.m. EST, just after the measured sustained phase ended. The trace confirms a resource-limit failure on the pinned engine. Trace records provide sampled outcome evidence and cannot establish complete provider coverage. The request totals above come from the runner.

All browser contexts closed. The interrupted run could not verify browser-driven logout for every request that had started. Guarded Stock Admin cleanup and independent SQL found zero synthetic identities, sessions and ownership rows, and both ledgers matched their pre-run digest. Stage 0010 failed the readiness gate. Stage 0011 stays blocked on a passing 0010 preflight for an exact candidate.

### Stock restore

The dedicated primary browser returned to stock version `546924ac-872d-4c75-8f74-1c5ea6f6e88b` at 100% in deployment `60826e3d-0f32-456a-9a45-51da16106403`. Its browser namespaces were preserved. Separate post-rollback probes passed sign-in, first-read expiry and revocation, a surviving session, sign-out and private operator reads on both lanes. Independent SQL again observed zero synthetic identity, session and ownership rows and the same ledgers in both databases.

### Dedicated fixture teardown

Readback confirmed removal of 17 dedicated Workers, the verifier application, seven Hyperdrive configurations, the VPC Service, the private CA, and the Woven tunnel. The PostgreSQL, DNS and tunnel-connector containers and their labeled Docker bridge were removed. Sol released the dedicated A3 window after the stock restore, both lifecycle probes, independent database checks and resource inventory reconciliation.

## December 5 hosted native retry

The owner separately authorized pinned stock Kratos v26.2.0 on the Docker host and private Woven HTTPS browser and revoke services for both synthetic lanes. The native Worker adapter and transport were reviewed at signed commit `abbde066115d4b56aa0735a8fb89dc33db99aced`. The Linux ARM64 stock executable digest was `aa45cd7a77dc49c87fadd8bdd7ee75fea627d3e53cb5f84bf6544a079891de6d`. Both containers used the reviewed gateway at `cc853f010cb5fbe752b9b534cd8f7cce38fd9ba33f4f909a4bd9da1c9baf6d65` with a one-GiB memory limit per container. Its separate browser and revoke TLS listeners enforced distinct credentials and fixed routes. Cloudflare readback confirmed the dedicated private CA, `verify_full`, the four HTTPS VPC bindings, and route-free Workers. Both native daemon database connections were independently observed using TLS.

The scoped reader passed the live role and foreign grant checks before binding. Both stock and scoped hosted lifecycle probes passed after the native engine was corrected to accept a zero-byte DELETE stream at the remote boundary. Separate Linux container controls and the 24-owned-identity, 20-password-credential inventories independently matched stock Argon2 parameters in both databases.

| Role | Native retry version |
| --- | --- |
| Primary scoped browser | `ee89bfaa-4911-4890-8238-9beec0271282` |
| Neighbor stock browser | `36e3e342-a662-43ee-921f-62d038c42c90` |
| Primary engine | `97718571-5e8d-4c0f-a21b-2f57c29521f9` |
| Neighbor engine | `1b5433b1-a1e6-4697-a235-d721f2ffc9c2` |
| Primary transport | `be379dc8-734a-4328-85ce-6f4461a2e87f` |
| Neighbor transport | `8ba4266a-2d36-434c-a887-931061fbef23` |
| Scoped reader | `6823cae3-9e0c-4843-8ea3-7c92bf866fc7` |

Sustained traffic started at 12:59:31.728 a.m. EST and stopped after 22.076 seconds. The password path reached 16 requests in flight before the stop. Its completed-journey p95 was 7.48 seconds against the 3.5-second gate. The 80 browser batch journeys were skipped.

| Operation | Scheduled | Completed | Missed | Errors | p95 of completed calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Primary session read | 900 | 428 | 468 | 4 | 166.3 ms |
| Primary password journey | 90 | 27 | 47 | 16 | 7,482.5 ms |
| Neighbor session read | 45 | 22 | 22 | 1 | 184.4 ms |

Both native containers stayed running with zero cgroup memory-limit or OOM events. The reported container memory peaks were 503,336,960 and 469,123,072 bytes since their respective starts. Available version-filtered Worker traces showed zero CPU, memory or overload outcomes. Script-scoped analytics coverage was incomplete and the post-teardown readback returned no Worker samples. Delayed Hyperdrive samples recorded zero cache hits and zero query errors for the primary reader and neighbor operator. Owner-pool analytics were unavailable. The 1,035 scheduled calls are accounted for by the runner.

During sustained traffic, sampled successful primary browser flow creation and submission had p95 wall times of 2,518 ms (24 samples) and 2,565 ms (17 samples). Sampled engine password submission had p95 wall time of 111 ms (four samples). These are separate provider samples. They identify the browser path as the next place to measure queue delay. The per-project browser adapter currently serializes flows and shares admission state, which must remain bound to the correct identity and scope in any concurrency change.

All browser contexts closed. The interrupted run could not verify browser-driven logout for every started request. Independent database cleanup found zero fixture identities, ownership rows and sessions with unchanged stock migration ledgers. The dedicated primary returned to stock browser version `aff432b8-edb8-404f-890e-7e4679136ff9` at 100% in deployment `3a0db7b4-f9a6-4c82-867d-bc0114ccb313`, preserving its namespaces. Both post-restore browser and operator probes passed. The existing Neon lanes were untouched. Stage 0010 remains incomplete and stage 0011 stays blocked.

Independent resource inventory readback confirmed removal of 18 dedicated Workers, seven Hyperdrive configurations, five VPC Services, two private CAs, the Woven tunnel, five Docker containers and their dedicated bridge. Sol released the A3 window after the verified rollback and teardown.

## December 5 local browser flow concurrency

The later hosted native comparison stopped after 22.076 seconds with 477 of 1,035 scheduled operations completed. Password p95 was 7.48 seconds against a 3.5-second limit. The native stop receipt is in local commit `f350f159b78eff585b30586d6a63a70f1d82e7ba`. Sampled hosted timings put browser flow creation and submit near 2.5 seconds at p95. A controlled local replay held one submit and showed that it also delayed unrelated flows for the same project.

The reviewed local browser commit `f93ce5f4979fb2a0f767d5c0e3db5e3aa1a01571` makes two concurrent flow operations per project opt-in via `KRATOS_BROWSER_PARALLEL_FLOWS`. The default uses one slot. The concurrency tests verified that a separate identity can finish sign-in while the first is held, that alternate paths share the same submit and exchange protection, and that a stale identity epoch, a scope change during owner recheck, or the wrong stock identity denies session issuance. The default and opt-in Workerd and Chromium fixtures passed. Wrangler 4.165.0 also built the existing private staging configuration in dry-run mode.

```sh
node --test src/workers/kratos/browser-adapter.test.mjs src/workers/kratos/browser-compatibility.test.mjs
node src/workers/kratos/scoped-browser-test.mjs --parallel-flows
node src/workers/kratos/private-browser-native.test.mjs --parallel-flows
```

The separate loopback workload combined this browser commit with native engine commit `abbde066115d4b56aa0735a8fb89dc33db99aced`. Both lanes used pinned Kratos v26.2.0 and 24 synthetic identities on disposable PostgreSQL 18. The exact reader gate passed after removing default foreign routine access in the synthetic neighbor. TLS hostname verification, direct table denials and foreign connection and object denials passed. The 20 password credentials in each lane matched stock Argon2id parameters, including 131072 KiB, one iteration and parallelism 36.

| Operation | Completed / scheduled | p95 | Operator overlap |
| --- | ---: | ---: | ---: |
| Primary session read | 900 / 900 | 35.0 ms | |
| Primary password journey | 90 / 90 | 246.5 ms | |
| Neighbor session read | 45 / 45 | 7.5 ms | |
| Primary browser journey | 20 / 20 | 645.2 ms | |
| Neighbor browser journey | 20 / 20 | 563.8 ms | |
| Primary browser journey with operator traffic | 20 / 20 | 807.4 ms | 20 / 20 |
| Neighbor browser journey with operator traffic | 20 / 20 | 760.1 ms | 20 / 20 |

There were zero missed operations or errors. All browser contexts closed. Independent SQL verified zero fixture identities, sessions and ownership rows and unchanged 338-row migration ledgers in both databases. The PostgreSQL container and labeled bridge were removed and temporary credentials were deleted.

Peak sampled Kratos RSS in the host-native loopback run was 853.2 MiB primary and 850.9 MiB neighbor, compared with 472.4 MiB and 473.6 MiB in the previous serialized host-native run. The same candidate then repeated the entire workload with the pinned Linux arm64 release binary `aa45cd7a77dc49c87fadd8bdd7ee75fea627d3e53cb5f84bf6544a079891de6d` and the hosted runtime limits of 1 GiB and two CPUs per container. The first capped attempt stopped at the seed guard because the harness selected an ephemeral Admin port. The fresh rerun used the fixed loopback ports required by the guard.

The capped rerun completed all 1,035 sustained operations and 80 journeys with zero missed operations or errors and all 40 mixed-mode journeys overlapped. Primary password p95 was 297.8 ms and the highest browser p95 was 1,050.1 ms. Linux cgroup peaks were 708.4 MiB and 675.5 MiB. Both cgroups reported zero memory-cap, OOM and OOM-kill events. The stock Argon2 checks, database cleanup and Docker removal passed again. The sanitized capped receipt has SHA-256 `255de151d14b4ad246a233078a5a44bee96bff3953ef510be9f178f1593867e5`.

A fresh A3 window still needs serving-version and resource-limit evidence on the exact candidate, plus hosted parity, rollback and teardown. Stage 0010 remains incomplete and 0011 awaits the passing candidate.

### Local package and two-lane stock restore

The offline package combined the signed browser and native engine inputs named above. The checker verified 256 tracked files against their Git blob IDs and checked the installed Wrangler 4.165.0 version. Wrangler dry-run built 20 configurations for 18 Worker names, including the scoped reader and the two stock rollback targets. Every configuration disabled routes, workers.dev and preview URLs and used placeholder resource IDs. Each browser candidate matched its own stock target's JavaScript, Durable Object bindings, migrations and private engine and owner service targets. Both candidates enabled parallel flows. The primary also used the pinned `highest_available` scoped profile, cookie service and live reader. The neighbor retained stock WhoAmI. The offline package receipt has SHA-256 `55f5a21a01705e1c23f1e604ed3c5aec5d066bb9a0b3a2960f24c689e7f8e1d2`.

With pinned Linux Kratos, disposable PostgreSQL 18, Workerd and Chromium, each candidate created three sessions. The rehearsal restored both stock browser profiles in the same local Workerd runtime with persistence intact. All six sessions remained active, and upstream observations showed each session used stock WhoAmI after the switch. In both lanes Admin 204 was followed by the target's first 401 and another session's 200. Expiry returned 401, logout returned 303 followed by 401, and operator list passed. Independent SQL verified zero fixture identities, sessions and ownership rows and unchanged 338-row ledgers in both databases. The local containers and labeled bridge were removed. The sanitized rollback receipt has SHA-256 `e03911ddcf02ba0c0c8c4d401fdf3c6c7db10802c5297f576db6e03d4f771901`.

Hosted admission still requires the exact Woven tunnel, TLS and binding readbacks, version pins, 100% traffic verification for the restore targets, and provider telemetry on the selected candidate.

### Worker resource telemetry readback

A read-only follow-up queried Woven for the removed native retry's primary browser, primary engine and neighbor browser. The Workers invocation dataset reported enabled. Every request returned HTTP 200 with no GraphQL errors. Full CPU and memory and CPU-only queries returned zero rows for the exact 22.076-second workload. Minute-aligned windows and regrouping without a time dimension returned zero rows too. These checks establish that this historical query produced no usable Worker samples. The version-filtered Tail observations and native cgroup counters recorded during the prior run remain separate evidence. The sanitized exact-window and dataset-setting receipts have SHA-256 `e9d8cd0a28d033f4ea939d0071e139cdc905bde1834525f49bd51dd7f674f856` and `18a02f89ee648a27df63401834fcfaa8777798ac7447c5b3473032a0979fcb1e`. [Cloudflare dataset settings](https://developers.cloudflare.com/analytics/graphql-api/features/discovery/settings/)

The live Tail reducer now keeps CPU and memory limit outcomes, stream overload and recovery, and truncated invocation counts as distinct fields. The previous outcome scan would miss an overload reported in the nested Tail control record. Synthetic tests verified pin and timestamp checks and that the receipt contains no raw request, log or control-message text. Before scheduling the fresh hosted workload, verify live observations on the serving versions during private warm-up. Keep the runner's complete request ledger, version-filtered observations and native cgroup counters with any adaptive metrics, and record their coverage separately. A resumed Tail stream can still have missed invocations. [Cloudflare real-time log coverage](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

### Inactive version and serving readback

Wrangler 4.165.0 passed local `versions upload --dry-run` for both browsers' stock and candidate configurations. The four configurations used the same placeholder bindings as the earlier offline package. The receipt has SHA-256 `4b6e0308105939ea5bc91bf32a73b100bb7cc5b3c97a4012f20f1d2c0fd33af0`.

The version observer can verify uploaded candidates before traffic changes and recheck the versions once serving. Its synthetic responses exercised the two-flow setting, exact string and JSON binding types, the scoped session data, and both native browser and revoke VPC Service IDs. Missing variables, wrong types, a foreign scope, duplicate binding names and a retargeted VPC binding fail the readback. The receipt omits the variable values and service IDs. [Cloudflare Worker version API](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/versions/methods/get/)

In the authorized window, pin both stock versions before uploading the candidates. Read back both candidates and their Durable Object namespaces before changing traffic. Use immediate Durable Object code updates for the run, check each new serving deployment at 100%, and verify the private warm-up against those pins. On an activation failure, stop new traffic and read back both lanes. Restore any lane serving the reviewed candidate to its pinned stock version. Verify both serving versions and lifecycle independently before teardown. A deployment ID can change when the stock version is restored. [Deploying an uploaded version](https://developers.cloudflare.com/workers/versions-and-deployments/deployment-management/) · [Durable Object code updates](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/) · [Stock rollback behavior](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

## December 5 hosted two-flow preflight

The owner approved a fresh window on the Docker host and the Woven staging account. The run used browser and instrumentation revision `ada77150cc1b456294a189cef4f21bdbe8487e1a` and native engine revision `abbde066115d4b56aa0735a8fb89dc33db99aced`. It used disposable PostgreSQL 18, two Linux Kratos v26.2.0 containers, a dedicated tunnel, private VPC services, and route-free Workers. The existing Neon lanes were untouched.

Before creating any Hyperdrive binding, the reader passed hostname-verified TLS, direct read denials on eight protected tables, three foreign database connection denials and an independent audit reporting zero effective privileges on foreign relations, large objects or user routines. Both stock ledgers had 338 rows. The hosted reader returned unauthenticated for the absent-session probe and unavailable for the wrong routine. PostgreSQL observed TLS from the dedicated connector. All seven Hyperdrive bindings had caching disabled.

Both stock smoke checks passed. The two independently verified inactive browser versions were then activated at 100% with immediate code updates and the same Durable Object namespaces. Both candidates passed retained-component sign-in, expiry, Admin 204 followed by first target 401 and an independent session 200, logout, exact operator list and detail, and denial with the other lane's operator credential. Version-filtered warm-up observations included both browsers, engines, transports, operators and the scoped reader. Independent SQL then checked the isolated 24-identity inventories and the 20 password credentials in each lane against the stock Argon2id parameters.

| Role | Version | Deployment |
| --- | --- | --- |
| Primary scoped browser | `e0920e58-c003-4353-9ec1-8769fb22bc5d` | `ba0ad5c2-01b1-4813-82d0-6a80bd132f18` |
| Neighbor stock reader with parallel browser flows | `dae474d8-7e9d-41bc-a673-98612bdafe73` | `f40842e5-7764-4969-a8fb-9a23c010a7f4` |
| Primary native engine | `6217b3b3-0283-43b5-b4b6-4ed673beaf0e` | `2f2ace30-4612-4581-8750-127dc52852ae` |
| Neighbor native engine | `6f725f88-32a2-4d9c-87d9-3b1c94b04c88` | `36deea9b-db9b-4291-82c7-902e25e363e6` |
| Primary scoped reader | `398f9c79-1992-4df7-a01c-f2f0c1d3b0cd` | `460701d7-7517-4d4d-8f09-292fdbdc9b92` |

Sustained traffic started at 1:40:18 a.m. EST and stopped after 13.078 seconds. The runner accounted for all 1,035 scheduled operations, including work skipped after the stop.

| Operation | Scheduled | Completed | Missed | Errors | p95 of completed calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Primary session read | 900 | 238 | 658 | 4 | 294.2 ms |
| Primary password journey | 90 | 15 | 64 | 11 | 4,982.5 ms |
| Neighbor session read | 45 | 12 | 31 | 2 | 269.7 ms |

Stage 0010 failed on missed work and password p95 above 3,500 ms. The browser batches did not start, so the run produced no 80-journey or mixed-mode result. Diagnostic labels recorded canceled requests after the abort and did not establish its first trigger. The available version-filtered Tail observations recorded no CPU or memory limit outcomes, stream overloads or truncation. Adaptive Worker analytics returned no usable samples. Hyperdrive supplied estimates for the primary reader and neighbor operator with zero sampled cache hits and query errors. Owner-pool samples were unavailable. Both native containers stayed running with zero memory-cap or OOM events and peaks of 499,798,016 and 466,632,704 bytes.

Sampled successful primary browser requests had p95 of 825 ms for flow creation (7 samples), 1,533 ms for submit (11), and 950 ms for handoff exchange (6). The primary engine's stock submit p95 was 244 ms (4). These unpaired samples motivate measuring the browser stages separately. In a controlled local replay of the reviewed adapter, two held submits occupied both slots and delayed an independent flow start and an already-issued handoff exchange. Hosted timings alone do not attribute the delay to that queue.

### Stock restore

All browser contexts closed. Browser-driven cleanup did not complete for every interrupted callback. Guarded Admin cleanup and independent SQL verified zero fixture identities, sessions and ownership rows and unchanged ledgers in both databases. Cloudflare readback initially lagged the neighbor rollback response. A separate readback then confirmed both stock targets at 100%, preserving their namespaces. The primary stock version `d5caff22-8a1f-4306-95d5-00b950324140` served in deployment `7e680a24-627e-4293-805b-a9c69252411d`. The neighbor stock version `faafe611-2138-4fa7-856f-4d74b635f94a` served in deployment `065e42fe-c5ba-4d24-94d1-31d9a868ffa6`. Both post-rollback lifecycle and private operator smokes passed.

Independent readbacks confirmed removal of 18 dedicated Workers, seven Hyperdrive configurations, five VPC services, two private CAs, the tunnel, five containers and the Docker bridge. Runtime credentials and raw captures were removed after preserving the redacted evidence. The dedicated window was released. Stage 0011 stays blocked pending a passing 0010 preflight.
