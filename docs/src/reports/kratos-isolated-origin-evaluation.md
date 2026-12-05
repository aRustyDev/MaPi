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
