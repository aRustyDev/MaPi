# Kratos private staging

On December 4, 2026, the private Kratos engine and ingress were deployed in Woven against a dedicated database in the existing Neon project. The hosted smoke verified password login, session persistence across redeployment and rollback, and immediate session revocation. [Private staging issue #138](https://github.com/aRustyDev/MaPi/issues/138) · [Adoption decision](../decisions/kratos-private-staging.md)

## Build and deployment

The candidate is Kratos OSS v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5`, built from MaPi revision `9d7ae4736f39d71e0d3e65af426e6aa4a8758ed0` with Go 1.26.9, Binaryen 133 and Wrangler 4.165.0. Workers use compatibility date `2026-12-02`. The patch points include packed Wasm initialization, the PostgreSQL socket bridge, password-only handlers, and a private native verifier using stock Argon2 parameters. [PoC patch points](kratos-workers-poc.md)

The engine upload was **40,453.43 KiB**, below the 55 MiB package gate. Cloudflare reported **378 ms** startup. The packed Wasm restored 34,972,889 bytes of initial memory and matched the original image. Its SHA-256 is `086581e9eac14390e63999bedd912ade36668df8de5d8ed481c8e8533a7eb04b`. The identity schema SHA-256 is `5fb9d8106da2e29ccc362b43147148662668296e090ec6a4a9394d84053901bf`.

| Worker or change | Version | Deployment ID |
| --- | --- | --- |
| Private verifier | `e26b2a58-c541-472e-838a-9848137d8fc2` | `04e9f7a7-b49f-4693-bb97-e2e47e27cbfb` |
| Private ingress | `dccf3339-5dc1-4b83-b73e-1c9f9e2f23a0` | `2c6ea1fe-6ede-412a-923c-ed08631d3b6a` |
| Initial engine | `f6f474f3-799b-4cde-8b94-65460549254d` | `19e71754-181a-4243-bbae-bb5a5cd73257` |
| Engine redeployment | `9bcdf71d-1038-46c9-85dd-5e389ff030f6` | `58dc41aa-f50a-4e87-92ab-b4af8e675183` |
| Engine rollback and active version | `f6f474f3-799b-4cde-8b94-65460549254d` | `81e6300a-1e23-4e28-b6f2-78806677648a` |

The engine, ingress, and verifier have workers.dev and preview URLs disabled and no attached custom domains. The ingress uses a service binding to the engine public entry point. The smoke reached the engine's revoke-only Admin entry point through a separate private service binding. The verifier uses image digest `sha256:321ed5ba2207b812dcc23e10a4826f8cc5de41fd017b37d3b55703106ba2767d`. The December 3 verifier probe returned 204 for a correct synthetic Argon2id password, 401 for an incorrect password, and 404 for an unsupported method.

## PostgreSQL and role checks

The database is dedicated to Kratos staging in the existing Woven Neon project. Direct clients and Hyperdrive required hostname-verified TLS. The Hyperdrive configuration was read back with `verify-full`, its trusted CA, the restricted runtime role, and SQL caching disabled. The stock migration owner applied **338 migrations** through `20260114175904000000`. The runtime role had session read and write privileges without schema creation or role administration. A distinct readback role could select sessions and lacked write and identity-table read privileges. The temporary provisioning role option was removed. Staging credentials and the stable engine secret are retained in 1Password.

## Hosted browser and session checks

| Check | Observed result |
| --- | --- |
| Password login | Two independent Chromium contexts established two sessions for a synthetic identity. The first observed login took 7,262 ms and the next took 3,289 ms. The times are end-to-end through the loopback proxy. Isolate temperature was unobserved. |
| Persistence | Both sessions returned 200 from WhoAmI and matched the same PostgreSQL rows before redeployment, on the new engine version, and after restoring the initial version. |
| Immediate revocation | The private Admin DELETE returned 204. The first WhoAmI for the revoked session returned 401, and the neighboring session returned 200. PostgreSQL showed the target inactive and the neighbor active. |
| Recovery and cleanup | Rollback restored the initial engine at 100 percent with the same schema. Reapplying the pinned migration and grants preserved the 338-entry ledger. The staging database contained zero identities and sessions after the synthetic cleanup. |

Reproduce using the [private staging package and smoke runbook](https://github.com/aRustyDev/MaPi/tree/main/src/workers/kratos). Provision credentials through the authorized secrets store, use the verified direct database origin for migrations and readback, and keep the browser and Admin proxies on loopback. The smoke uses the staging password fixture UI. Hosted ZITADEL journeys, Hydra grant cleanup, and sustained workload qualification continue under their existing issues. aRustyDev owns the port, pinned builds, updates, and security patches. The authorized migration owner applies schema changes and records compatible Worker and schema versions. [Browser integration #143](https://github.com/aRustyDev/MaPi/issues/143) · [Live grant and session integration #142](https://github.com/aRustyDev/MaPi/issues/142) · [Runtime capacity #227](https://github.com/aRustyDev/MaPi/issues/227) · [Ownership decision](../decisions/kratos-private-staging.md)

## Four-way password sign-in baseline

On December 4, 2026, a second hosted run confirmed the engine and ingress versions in the table above were each serving 100 percent of traffic before and after the run. The test used Chromium through the private loopback proxies and the dedicated Neon database. It used the existing Argon2 verifier without deployment or configuration changes.

Four password logins in independent Chromium contexts established four sessions. A private Admin DELETE returned 204. The target’s next WhoAmI returned 401, and the three adjacent sessions returned 200 with their original session IDs. Direct PostgreSQL readback confirmed all 338 migrations through `20260114175904000000` and zero identities and sessions before and after the run.

The next five batches completed 20 password sign-ins at concurrency four. Timing started at browser navigation and ended after a successful WhoAmI for the expected identity. Nearest-rank p95 was **3,478 ms** against the 3,500 ms target. The observed range was 1,956 to 3,598 ms. This one-project sample used four synthetic identities and did not measure isolate temperature, sustained load, concurrent operator requests, or database failure. The two-project capacity gate remains open. [Baseline procedure](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/staging-smoke.md#four-way-password-sign-in-baseline) · [Runtime capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Secondary project baseline

A second dedicated database in the approved Woven Neon project was provisioned with separate migration, runtime and readback roles. The stock migration ledger again contained 338 entries through `20260114175904000000`. The new Hyperdrive binding used the restricted secondary runtime role, disabled query caching, and verified the direct origin hostname and TLS certificate. The provisioning login could no longer assume the secondary migration role after setup. Credentials remain in the authorized 1Password vault.

| Secondary Worker | Version | Deployment |
| --- | --- | --- |
| Engine | `db30e5fd-8aa4-4656-882f-89a754db5113` | `007a95d5-ff15-43a4-b3ff-3469904b2433` |
| Ingress | `bc2dddb0-96fd-4d48-a0fe-d414b17bc233` | `55629769-6e4c-43ce-a221-2fc22bc3bd5e` |

The secondary engine used the optimized Wasm from [the code-flow build](kratos-workers-poc.md#postgresql-browser-code-flows) with the optional email flows disabled. The Wasm SHA-256 was `c1b83317f9e3fb1eaf4573a12338d4e555a426925737d895613c2d55b07f2a45`, and the identity schema SHA-256 was `7b46df83b26688388afe1563bc5ec647e690dd3e539563871798855d6cb86081`. Cloudflare reported **40,831.58 KiB** upload and **124 ms** Worker startup. The fixture used the existing private native Argon2 verifier. Cloudflare readback showed workers.dev and previews disabled and an empty custom-domain list for both secondary Workers.

A secondary Admin revoke returned 204. The next WhoAmI for the target returned 401, and the other three sessions stayed active. The following 20 Chromium password logins at concurrency four recorded **3,266 ms p95**, with observations from 1,928 to 3,273 ms. Both secondary Workers were at the pinned versions throughout. Direct PostgreSQL audit found the full stock migration ledger and zero synthetic identities and sessions in both staging databases before and after the check.

The secondary check exercised the password fixture. The sustained two-project run, isolate classification, unavailable-origin exercise, concurrent operator traffic and hosted adopted journeys are still open. [Reproduction and capacity runner](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Hyperdrive analytics readback

The read-only collector observed both dedicated staging Hyperdrive configurations between 18:00 UTC on December 3 and 16:00 UTC on December 4, 2026. It queried Cloudflare GraphQL analytics with the authorized Woven session and returned counts and timings for the two pinned configuration IDs.

| Staging lane | Estimated queries | Estimated errors | Estimated cache hits | Mean query latency | Peak waiting clients per location |
| --- | ---: | ---: | ---: | ---: | ---: |
| Primary | 1,691 | 0 | 0 | 2 ms | 1 |
| Secondary | 1,468 | 0 | 0 | 2 ms | 0 |

These are historical lane totals across prior staging fixtures. The sustained capacity report still needs the exact pilot interval, Worker versions, request outcomes and Worker-side timings. The pool count is a contention gauge. [Collector and fixture instructions](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/staging-smoke.md#hyperdrive-metrics) · [Cloudflare metric definitions](https://developers.cloudflare.com/hyperdrive/observability/metrics/)

## Live binding readback for qualification

On December 4, 2026, the qualification collector compared the live primary browser and both engine deployments with reviewed version and routing pins. Each Worker served its pinned version at 100%. The Cloudflare version bindings identified two different engine Hyperdrive configurations. Their readback matched the separate Woven Neon databases, restricted runtime roles, pinned CAs, hostname-verified TLS, and disabled query caching. workers.dev and preview URLs were disabled, and the workers had no custom domains.

| Worker | Active version | Deployment | Retained package size | Recorded upload startup |
| --- | --- | --- | ---: | ---: |
| Primary Stage A browser | `8848e850-8473-4855-848c-bcceb9658beb` | `f4034c97-dc80-4775-b3e8-860d25843bc0` | 40,042 bytes | 1 ms |
| Primary engine | `f6f474f3-799b-4cde-8b94-65460549254d` | `19e71754-181a-4243-bbae-bb5a5cd73257` | 41,424,308 bytes | 378 ms |
| Secondary engine | `db30e5fd-8aa4-4656-882f-89a754db5113` | `007a95d5-ff15-43a4-b3ff-3469904b2433` | 41,811,540 bytes | 124 ms |

Deployment histories and routing were read live. Byte counts came from dry runs of the retained packages, and startup values came from the recorded uploads for those versions. The positive hosted browser test, complete component inventory, zone route review, and direct database schema readbacks remain part of the full qualification. [Live readback procedure](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/staging-smoke.md#live-cloudflare-deployment-and-routing-checks)

## Common engine build in private staging

On December 4, 2026, both private staging engines were pinned at 100% to the same optimized Kratos v26.2.0 runtime and identity schema. The build source was MaPi `692a4e0b747f531fbb90f8514ca0851404bb90f1` with the upstream pin, Go and Binaryen versions above. Its Wasm SHA-256 is `1059334fd7f44721bdef08e4e4c68d6a241ffaf1a57b0816783e682138638e11` and its identity schema SHA-256 is `7b46df83b26688388afe1563bc5ec647e690dd3e539563871798855d6cb86081`. The engine packages kept their separate existing Hyperdrive and secret bindings and used the existing stock Argon2 verifier.

| Staging engine | Active version | Deployment | Upload | Platform startup |
| --- | --- | --- | ---: | ---: |
| Primary | `e4ba7a70-58b0-4608-a187-b22c40438345` | `989b7f88-4ca3-4edc-a253-50be36015236` | 41,817,731 bytes | 113 ms |
| Secondary | `ac8cffd4-a045-4a08-a06b-68b21eafd22b` | `d31fb1c0-86b2-4fe2-8764-65f95a180eff` | 41,817,731 bytes | 94 ms |

Each uncompressed upload was 39.88 MiB, below the 55 MiB gate. Cloudflare reported startup below 750 ms when each version was uploaded. The readback confirmed both active versions, disabled workers.dev and previews, and no custom domains. The two runtime origins matched previously verified Woven Neon databases and dedicated roles, with caching disabled and pinned CA and TLS hostname verification. The standard local checks passed against both the PostgreSQL Hyperdrive and SQLite Durable Object packages from this build.

The existing hosted Stage A browser and ingress bindings in each lane exercised the new engine without changing the ZITADEL component. Four Chromium contexts signed in and reloaded, and the immediate Admin revocation, expiry and sign-out checks each invalidated the expected session while the separate neighbor stayed active. Direct PostgreSQL readback confirmed 338 stock migration entries through `20260114175904000000` and zero identities, sessions and synthetic ownership rows after both runs. The first secondary attempt failed with a generic message and confirmed clean teardown. A diagnostic rerun and then the unchanged fixture both passed. [Stage A reproduction and pins](kratos-synthetic-composition-local.md#hosted-session-expiry) · [Diagnostic follow-up #450](https://github.com/aRustyDev/MaPi/issues/450)

The size, platform startup and hosted lifecycle checks qualify the common engine build for further staging tests. The hosted warm sign-in p95 under load, sustained capacity, origin outage and Hydra grant lifecycle remain open. [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227) · [Session integration #142](https://github.com/aRustyDev/MaPi/issues/142)

## Hosted capacity preflight

The common engine deployments above ran a 45-second preflight on December 4, 2026, from the private Stage A ingress and stock Admin fixtures. The traffic window began at `18:33:38.921Z`, the sustained calls drained at `18:34:32.552Z`, and the browser batches ended at `18:37:14.704Z`. The fixture used two stock-seeded inventories of 24 owned identities each, with 20 password-eligible identities per project. Each project also had one independently verified unowned stock sentinel. PostgreSQL verified that neither database held the other fixture's rows and that all 40 password hashes matched the stock controls for Argon2id version 19, 131,072 KiB memory, one iteration, parallelism 36, 16-byte salt and 32-byte key. [Seed procedure](kratos-capacity-seed-local.md) · [Traffic and management interface](kratos-capacity-traffic-local.md) · [Two-lane seed guard #453](https://github.com/aRustyDev/MaPi/pull/453)

| Scheduled operation | Rate | Scheduled | Completed | Failed | Missed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Primary live session read | 20/s | 900 | 1 | 899 | 0 |
| Primary password sign-in | 2/s | 90 | 0 | 48 | 42 |
| Secondary live session read | 1/s | 45 | 45 | 0 | 0 |

Both lanes warmed successfully. Each subsequent browser batch scheduled 20 sign-ins at concurrency four per project, first without management traffic and then with it. All 80 browser sign-ins failed the preflight assertion and yielded no warm sign-in p95. The private operator completed 132 primary and 127 secondary list calls during the mixed batches. The application could produce no successful sign-in intervals against which to verify overlap.

A version-filtered Wrangler Tail admitted 81 events with the exact primary engine version `e4ba7a70-58b0-4608-a187-b22c40438345`. It recorded 15 `exceededMemory` and 66 `ok` events. Those observations establish that the candidate exceeded its isolate memory allowance. Coverage and deduplication were unverified, so these observations cannot account for each failed request. [Cloudflare memory outcomes](https://developers.cloudflare.com/workers/platform/limits/#memory)

The Chromium contexts closed and the traffic client reported incomplete logout cleanup. The independent guarded teardown then removed the stock identities and sentinels. Direct PostgreSQL readback verified zero identities, sessions and fixture ownership rows and the 338-entry migration ledger in both databases. The engine, browser, scope, owner, ingress, operator and verifier version and deployment observations matched before and after. The full 30-minute, two-project, 20,000-identity qualification remains open pending a corrected candidate and hosted fault and runtime measurements. [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

### Streamed Wasm memory comparison

Primary staging briefly used Worker version `8e81c01e-ae9e-4af9-9efe-7d0b7fcbd24b` in deployment `56858ddb-7d5d-4d29-bb90-0215fc0fecec`. The experiment streamed the packed memory image directly into each instance and retained its compressed bytes. The same Wasm and identity schema digests were used, and both local backend tests passed. The primary upload was 40,838.36 KiB and Cloudflare reported 106 ms startup. The hosted primary browser passed sign-in, immediate revocation, expiry and sign-out at low load. The secondary engine and shared stock verifier retained their previous versions. [Streaming experiment #459](https://github.com/aRustyDev/MaPi/pull/459)

The repeated 45-second workload started at `18:51:30.945Z`. Sustained calls drained at `18:52:24.573Z` and the browser batches ended at `18:55:02.409Z` on December 4, 2026. The same inventory, request rates, browser batches and stock Argon2 parameters were used.

| Scheduled operation | Scheduled | Completed | Failed | Missed |
| --- | ---: | ---: | ---: | ---: |
| Primary live session read | 900 | 5 | 553 | 342 |
| Primary password sign-in | 90 | 0 | 48 | 42 |
| Secondary live session read | 45 | 34 | 11 | 0 |

All 80 browser attempts again failed the preflight assertion and produced no warm sign-in p95. Private operator list reads completed 132 times on primary and 154 times on secondary during the mixed batches. The streamed version's filtered Tail contained 44 `exceededMemory`, 31 `ok` and one `canceled` event. Tail coverage and deduplication remain unverified. Sampled Hyperdrive analytics for the two test windows reported zero query errors, cache hits and waiting clients in both lanes. [Cloudflare memory outcomes](https://developers.cloudflare.com/workers/platform/limits/#memory) · [Hyperdrive analytics](https://developers.cloudflare.com/hyperdrive/observability/metrics/)

The browser contexts closed. Independent PostgreSQL checks verified clean teardown and the unchanged migration ledger, and the exact pins stayed constant throughout the run. The preflight failed the capacity gate. The streamed implementation remains a draft, and primary returned to version `e4ba7a70-58b0-4608-a187-b22c40438345` at 100% under deployment `2c95bf32-1371-4add-adb8-61cf8002bd78`. Hosted session-read optimization must carry forward stock credential and assurance checks. [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Local scoped session reader

Two real Chromium contexts signed in through the retained ZITADEL component against disposable PostgreSQL 17 and checksum-pinned native Kratos v26.2.0 with WhoAmI explicitly set to `aal1`. Stock WhoAmI and the private browser lookup both accepted the sessions. The browser checks used the named stock cookie Wasm verifier and the restricted PostgreSQL reader in workerd without an additional WhoAmI call. A direct stock Admin revoke returned `204`. The first app read for the target returned `401` and its neighbor stayed at `200`, matching stock WhoAmI. Separate tests covered malformed proofs, a missing dependency, token replacement, unsafe reader privileges and revocation of a local handle during an in-flight check.

Install the repository's pinned Node dependencies and Playwright Chromium. Supply the stock release binary and the pinned upstream Kratos checkout used by the cookie build. Run the checks from the repository root with local Docker.

```sh
node --test src/workers/kratos/browser-session-projection.test.mjs
node src/workers/kratos/live-session-reader.test.mjs
MAPI_KRATOS_BINARY=/path/to/stock-kratos MAPI_KRATOS_SOURCE=/path/to/stock-source \
  node src/workers/kratos/browser-session-postgres.test.mjs
```

Both hosted lanes currently use the stock `highest_available` assurance policy and continue to use stock WhoAmI. Repeat the same local command with `--highest-available` to run that stock policy against the separately named PostgreSQL routine. Two Chromium sessions on disposable stock PostgreSQL 17 passed password login, the immediate revocation check, and the unaffected-neighbor check. A stored higher-assurance state for the neighbor forced a stock WhoAmI fallback. Stock returned 403 and the app denied the session. Renaming the required routine to the AAL1 name produced a typed unavailable result without fallback. Restoring the correct name restored the valid session check.

The local fixture uses a workerd Hyperdrive binding to disposable PostgreSQL. It does not verify the hosted policy/versions, query caching, role installation, deployment rollback, or throughput. Verify those pins and rerun the capacity preflight before the sustained qualification. [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Managed Woven Neon reader rehearsal

On December 4, 2026, the installer at MaPi revision `354d1f921b557812731b82ab887ecd54dcd040f6` ran against the existing primary synthetic PostgreSQL 18.7 database. The direct client verified the hostname over TLS and matched the earlier Hyperdrive origin readback. The migration role owned the database and the eight tables used by the reader. The stock ledger contained 338 entries through `20260114175904000000`. [Managed installer and fixture](https://github.com/aRustyDev/MaPi/pull/504)

| Check | Observation |
| --- | --- |
| Managed role creation | A no-login probe confirmed the exact admin-only creator membership from the provider bootstrap role. The transaction rolled back and the probe role was absent afterward. |
| Routine and grants | The non-superuser migration role installed the highest-available routine under a temporary definer grant. Catalog readback confirmed all 30 required column grants, the separate function owner, and the reader's execute permission. |
| Finalization and denial | The reader returned `fallback` while the migration role could assume the definer. After removal of that grant it returned `unauthenticated` for a missing session. The reader's direct SQL queries to all eight protected tables failed with permission denied. |
| Cleanup | The function, schema, connect and column grants, and both temporary roles were removed. A separate database check confirmed the roles and schema were absent and there were zero synthetic identities and sessions. |

Neon rejected the prehashed password in the first two setup attempts. Both transactions cleaned up without retained role changes. The successful rehearsal supplied a newly generated temporary password directly to the verified Neon endpoint. The final catalog probe used the function OID so the migration role could verify the ACL without private-schema access after revocation. The password was never sent to Cloudflare. The denial checks covered the synthetic database and its protected tables.

For a local reproduction, `node src/workers/kratos/live-session-managed.test.mjs` exercises the managed role edges and teardown. The stock Chromium fixture is `node src/workers/kratos/browser-session-postgres.test.mjs --managed-postgres-18`. The hosted run installed the same routine with temporary roles in the dedicated primary database, verified every column grant and direct denial, then performed and verified teardown.

The primary browser and reader configs passed byte-for-byte offline upload dry runs at 45,169 and 196,511 bytes of Worker JavaScript respectively. Both hosted browsers continued using stock WhoAmI. The rehearsal does not establish a positive login or revocation through the new hosted reader, the exact reader Hyperdrive deployment, or the capacity gate. [Private package and rollback](https://github.com/aRustyDev/MaPi/pull/496) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Private cookie verifier deployment

On December 4, 2026, Woven deployed the primary synthetic cookie verifier `mapi-kratos-staging-cookie-digest-227` at version `eb24cf83-8ca1-46ed-a513-ca5cb84c4c90` and deployment `70ad8032-0ece-4f25-ac25-e0f4c727f75d`. Cloudflare reported 19 ms startup. A version-specific module download matched the pinned 5,887,680-byte Wasm and its SHA-256 `cb6b605fa3ff29d5a9037fbd763cb970ff2323459882aba8b0ac32ee6ae3e235`. The named secret binding was present. [Cookie package and local verification](https://github.com/aRustyDev/MaPi/pull/494)

Control-plane readback confirmed the exact active version, disabled workers.dev and preview URLs, no custom domains, and no route to the verifier across the five Woven zones. The primary browser and engine retained their exact version and deployment pins. The new reader binding and a browser replay that observes its PostgreSQL proof remain open. [Primary reader package](https://github.com/aRustyDev/MaPi/pull/496) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Primary smoke and reader isolation check

On December 4, 2026 at 20:54 UTC, four isolated Chromium contexts signed in with a synthetic password through the primary private staging browser at version `8848e850-8473-4855-848c-bcceb9658beb`, deployment `f4034c97-dc80-4775-b3e8-860d25843bc0`. The engine served version `e4ba7a70-58b0-4608-a187-b22c40438345`, deployment `2c95bf32-1371-4add-adb8-61cf8002bd78`, using the schema and cache-disabled Hyperdrive recorded above. The fixture used MaPi revision `692a4e0b747f531fbb90f8514ca0851404bb90f1`. The first attempt failed with a generic browser fixture error and cleared its test data. The successful retry explicitly selected the primary fixture lane and enabled diagnostic output limited to named test steps and HTTP statuses. [Hosted fixture procedure](kratos-synthetic-composition-local.md#hosted-session-expiry)

All four contexts reloaded successfully. Admin revocation returned `204`, the target's first live session check returned `401`, and the other three sessions stayed at `200`. Expiry and same-origin sign-out passed. PostgreSQL reported 338 migrations through `20260114175904000000` and zero synthetic identities, sessions, and ownership rows after teardown. The browser and engine pins matched before and after the run. [Private staging #138](https://github.com/aRustyDev/MaPi/issues/138)

The scoped reader installation reused the reviewed managed installer and the existing Woven Neon project. The temporary reader passed all eight direct table denials in the dedicated staging database. A second rehearsal examined privilege catalogs in the three additional databases the role could connect to. One catalog reported effective privileges on two data objects. No rows from those objects were queried and no grants in the other databases were changed. Both rehearsals removed the temporary roles and routine. The check stopped before requesting a Hyperdrive configuration, so a hosted replay through the scoped reader remains pending. [Managed installer](https://github.com/aRustyDev/MaPi/pull/504) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Stage 0010 origin readback

The database owner authorized verification of the existing primary synthetic Neon origin. The read-only probe completed on December 4, 2026 at 5:58 p.m. EST and matched the staging endpoint to a second approved provider reference. The client verified the endpoint hostname and certificate against the retained CA. The PostgreSQL catalog confirmed the intended PostgreSQL 18 database, the expected login and its database ownership. The backend `pg_stat_ssl.ssl` flag was false. TLS verification here covers the client connection to the Neon endpoint.

The query read database ACL metadata and found **three other connectable databases with `CONNECT` granted to `PUBLIC`**. A fresh reader would receive those privileges through `PUBLIC`. The reader schema was absent. The earlier temporary role's two foreign data-object privileges remain documented separately. This readback did not connect to those databases or establish their current object grants. [Earlier rehearsal](#primary-smoke-and-reader-isolation-check) · [PostgreSQL 18 REVOKE](https://www.postgresql.org/docs/18/sql-revoke.html)

The hosted gate stopped before role installation and Hyperdrive creation. No grants, synthetic rows or lane serving state changed. The database owner owns remediation that affects the other databases. Before A3 resumes, independently verify the finalized reader has zero effective foreign data-object privileges and passes the prebinding check on the existing authorized origin. Then confirm both lanes' live pins and exclusive window before the preflight. [Local prebinding check](https://github.com/aRustyDev/MaPi/pull/532) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

## Stage 0010 serving baseline readback

At 6:03 p.m. EST on December 4, 2026, a read-only Cloudflare control plane check matched the recorded version and deployment pins for 13 Workers. Each served one version at 100%. The check covered both engines, browsers, ingress Workers, identity owners and operator pairs, plus the shared stock verifier. Each Worker had workers.dev and previews disabled and an empty custom-domain list.

| Lane | Engine version | Engine deployment | Browser version | Browser deployment |
| --- | --- | --- | --- | --- |
| Primary | `e4ba7a70-58b0-4608-a187-b22c40438345` | `2c95bf32-1371-4add-adb8-61cf8002bd78` | `8848e850-8473-4855-848c-bcceb9658beb` | `f4034c97-dc80-4775-b3e8-860d25843bc0` |
| Secondary | `ac8cffd4-a045-4a08-a06b-68b21eafd22b` | `d31fb1c0-86b2-4fe2-8764-65f95a180eff` | `018cfc8c-61c6-4146-8244-ff59b87b0649` | `86b0d804-7832-47c0-8b45-e0936e165f85` |

The reviewed engine, browser, identity-owner and operator-engine binding fields matched. Neither browser had a scoped-reader service binding. The four engine and operator Hyperdrive configurations matched their recorded IDs and lane origin digests. Each had caching disabled and `verify-full` configured with a CA certificate ID. Each operator used a separate Hyperdrive configuration from its lane's engine. [Worker deployment API](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/deployments/methods/list/) · [Operator baseline](kratos-operator-reads.md#hosted-evidence)

The readback establishes a serving baseline for the restore decision. Zone route coverage, exact CA and runtime role checks, browser lifecycle, unchanged stock Argon2 parameters and the two database ledgers still require verification for an active A3 window. The [origin isolation failure](#stage-0010-origin-readback) keeps role installation, Hyperdrive creation and capacity testing on hold.

## Stage 0010 Neon ACL remediation authority

The database owner approved scoped ACL remediation on the existing origin with access preserved for existing users. On December 4, 2026 at 6:40 p.m. EST, read-only catalog sessions through the verified staging PostgreSQL endpoint compared the migration and provisioning logins. Of the three other connectable databases granting `PUBLIC CONNECT`, two were Neon's `cloud_admin`-owned `postgres` and `template1`. Neither approved login could use or assume their owner role or had the `CONNECT` grant option on either database. Neon documents that customers cannot revoke these two grants. [Neon database access](https://neon.com/docs/manage/database-access#public-schema-privileges)

The provisioning login had authority to change the third database's grant. The catalog counted 459 login-enabled roles with effective `CONNECT` on that database. That count describes ACL eligibility. A change on the third database alone would leave both provider-owned grants in effect for the reader and still fail [the prebinding check](https://github.com/aRustyDev/MaPi/blob/1adeddc557089b68f190a9562186538c6d1099bb/src/workers/kratos/live-session-digest-sql.mjs#L60). The approved origin therefore cannot meet the gate through the available SQL ACL changes.

Existing access was preserved by leaving all grants untouched. Verification did not enter the other databases, create a reader, provision Hyperdrive, or open the hosted window. A3 remains first in the queue and needs an authorized origin where the reader can pass the connection and foreign-object checks.
