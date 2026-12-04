# Talos admission runner preparation

This runner prepares the [machine-ingress matrix](https://github.com/aRustyDev/MaPi/issues/198) and [revocation load check](https://github.com/aRustyDev/MaPi/issues/199). It does not provide a target, provision credentials, or establish that those issues pass. At MaPi `cb02433aadf03e298d1f9a31c6420cace72fcb17`, the private Talos staging service selects two synthetic projects by staging bearer token; the MaPi entry point does not yet consume the permission adapter or expose a Talos machine route. The owner route generation protects placement and recovery; it is not a credential-revocation generation. The commit authority required by [#67](https://github.com/aRustyDev/MaPi/issues/67) and the hosted Admin slice in [#148](https://github.com/aRustyDev/MaPi/issues/148) remain separate dependencies.

## Supply a fixture

Run `node scripts/talos-admission-runner.mjs /absolute/path/to/fixture.mjs [iterations] [concurrency] [timeoutMs]`. Defaults are 20 and 2; limits are 10,000 and 32. Each operation has a 10,000 ms default timeout, configurable from 100 to 120,000 ms. At most 100 cases are accepted. The fixture is trusted local code. Its module initialization and `preflight()` must not contact the target. `preflight()` must validate all explicit URLs, credentials, trusted project and principal mappings, observation sources and test controls needed by the fixture before returning. Preflight must verify the exact selected live staging deployment and build through its real authoritative deployment metadata; do not rely solely on the fixture label or revision string. Keep credentials outside the fixture and output, such as in protected environment variables. A missing input must throw. The runner validates its own options and required fixture operations before calling `preflight()`.

The fixture's default export contains:

- `target`: a sanitized short label, and `revision`: the tested build's hexadecimal Git revision. Record the deployed version and environment separately in the report.
- `cases`: named cases with an `expect` value of `allow`, `deny`, or `unavailable`. Include the two projects, same resource IDs, distinct trusted principals, limited scope and all relevant credential and route cases. The runner only assesses the cases supplied; its success does not prove the matrix is complete.
- `check(case)`: send the real request and return `{ decision, dispatches, mutations, successAudits }`. Counts must be observed changes for that request, from actual instrumentation or records chosen by the fixture author. An allow must observe at least one dispatch; each deny or unavailable result must have zero counts.
- `hold()`: start a request and establish that it is paused at the real final dispatch gate, returning an opaque handle. `revoke(handle)` must await a real acknowledged revoke and return a receipt. `release(handle, receipt)` releases that request and returns the same observation shape. The runner first completes one new post-acknowledgment probe while the old request remains held, then releases it and requires denial with zero counts.
- `probe(receipt)`: issue a post-acknowledgment request and return the same observation shape. Observations must be correlated to each request when probes run concurrently; aggregate before/after counts shared across concurrent probes do not establish per-request outcomes.

Every operation receives an `AbortSignal` as its final argument and must abort its underlying requests and controls promptly on cancellation. `cleanup(handle, signal)` is required, must be idempotent, and must release or cancel any held work even if acquisition timed out before a handle was returned. The runner calls it in `finally` after attempting hold, including revoke and release failures. A timeout cannot force an uncooperative fixture to stop: do not run a fixture that ignores cancellation or allows late acquisition after cleanup.

The fixture supplies its existing mechanisms for observing dispatch, mutation and audit; the runner imposes no HTTP counter or fault-control API. Include verifier and permission unavailability and Admin, OAuth and webhook cases in the supplied matrix where their real routes and protocols exist. For local and hosted runs, use the same build and fixture semantics, synthetic isolated projects, and an Oathkeeper-disabled candidate. Keep the fixture and any pause or fault controls private. Revoke only synthetic test credentials.

Output contains case labels, observed counts, probe count, client-side throughput and p95/p99 elapsed times. The throughput interval includes the held-request release between the first probe and remaining probes; it is not a steady-state capacity measurement. Fixture exceptions are suppressed because they may include credentials; diagnose locally without publishing secrets. CPU, memory, bundle size, cost drivers, telemetry correlation and credential redaction still require platform observations and a separate recorded review. A run against a test double checks the runner only and is not hosted evidence. The runner does not automatically assess durable audit when tracing is disabled, or perform platform fault injection.

## Validation and remaining work

At `cb02433aadf03e298d1f9a31c6420cace72fcb17` plus this uncommitted runner, `node --test scripts/talos-admission-runner.test.mjs` passed five local runner tests covering ordering, preflight failure, rejected side effects, cleanup and timeout cancellation. These use an in-process fixture and do not exercise Talos or MaPi. No hosted traffic was sent. Before using this as acceptance evidence, implement the real route, trusted caller and scope resolution, resource decision, final revocation fence and corresponding observations, and satisfy the Admin and owner-authority dependencies. Publish deployment identity, complete case results, platform measurements and remaining gaps without credentials.
# Talos private synthetic load runner

This prepares the sustained workload for [W-006](https://github.com/aRustyDev/MaPi/issues/199); it is not evidence that W-006 or W-005 passed. Run the admission runner separately for the held request, revoke receipt, warm-isolate denial and unavailable-authority checks. Do not send hosted traffic until the exact integrated build passes W-005 and the existing staging gates are satisfied.

Run `node scripts/talos-load-runner.mjs /absolute/path/to/private-fixture.mjs`. The fixed CLI profile issues 10,000 keys in two isolated synthetic projects, cycles through each project's issued keys, sends 100 scheduled verifications per second for 30 minutes with a 70/30 request split, and exits unsuccessfully for errors, false allows, denied side effects or missed arrivals. It does not queue or replay missed arrivals. Timely fixed-slot starts can be closer together than one interval when the scheduler is delayed. Completion throughput includes the final drain; per-second buckets attribute outcomes to their scheduled second. p95 and p99 include failed and timed-out attempts. A missed arrival is not an attempted request. A passing test double does not establish target capacity.

Run the fixed profile from a dedicated runner that remains powered and awake throughout preflight, preparation, the full 30-minute schedule, drain, postflight and cleanup. Prevent host sleep and automated suspension using the host's normal controls, keep the process attached to a reliable session, and allow enough time for the separate preparation and cleanup deadlines. A suspension or overloaded driver invalidates the run; do not shorten the profile, replay missed slots, or change the qualified deployment to compensate. The optional `--schedule-evidence /absolute/path/to/new-private.json` exclusively creates a mode-0600 unqualified schedule artifact before postflight, so retain it privately even if later qualification fails.

Schedule evidence separates `lateMissed` (a slot checked at least one interval after its monotonic deadline) from `capacityMissed` (an otherwise timely slot dropped because the concurrency cap was full). Late classification takes precedence if both conditions hold; their sum is `missed`. These counts also appear in each scheduled-second bucket. `maxScheduleLagMs` is the largest nonnegative deadline-to-check delay; `maxSchedulerGapMs` is the longest monotonic interval between scheduler checks, including the interval from schedule start to the first check and from the last check to the end of the planned window, but excluding request drain. A long gap signals that the driver did not check the schedule, but does not identify whether the event loop, host suspension, or another cause was responsible. Use these observations alongside terminal counts and independent host telemetry; they do not prove target capacity.

The default export of the trusted private fixture must provide `target` (sanitized label), `revision` (hex build revision), and these asynchronous operations, each receiving an AbortSignal as its final argument:

- `preflight(signal)` validates all inputs, exact live deployment identity against authoritative metadata, isolated synthetic projects and observation sources before any target mutation or load, then returns the structured pin comparison inputs described below. Module initialization must not contact the target.
- `prepare({keyCount, projectKeys}, signal)` issues the requested synthetic keys and returns `{projectKeys: [7000, 3000], isolated: true}` after confirming both counts and isolation. Keep the credential-to-index mapping in private memory or protected storage. Preparation and cleanup each have a separate 15-minute deadline. Verification and preflight each have a 10-second deadline. Cleanup must handle partial preparation. If preflight rejects or times out, the runner does not invoke cleanup against the unverified target.
- `verify({project, keyIndex, sequence}, signal)` sends a real request through the integrated ingress-to-policy path, correlates its actual outcome and observed side effects, and returns `{expected, decision, dispatches, mutations, successAudits}`. Expected is `allow` or `deny`; decision is `allow`, `deny`, or `unavailable`. Counts are per-request observed nonnegative safe integers. An allowed request must have exactly one dispatch. Expected outcomes must come from the fixture's independently known key and policy state. Never derive expectations from the response. A denied request must have no dispatch, mutation, or success audit.
- `cleanup(signal)` is idempotent and removes or revokes synthetic resources, including partial setup. All operations must promptly abort underlying work on cancellation; the runner cannot stop uncooperative fixture code or prevent late work after a timeout. Keep fixtures, credentials, observations, and diagnostics private.

Output contains only the target label, `fixtureRevision`, wall-clock window, workload, aggregate latency and outcomes, and per-second denominators. `fixtureRevision` is the fixture-supplied label and is not verified as a deployed build revision. The fixture must not place secrets in labels. Capture deployment version, edition, region, compatibility settings and external CPU, memory, cold starts, SQL, bundle size, billing and recovery observations separately for the same window. Correlate and scan captured traces and logs for synthetic credentials, and verify durable audit with tracing disabled. A client result alone cannot prove those requirements, the provisional 150 ms warm-path p95 or 25% memory headroom. Store artifacts privately and publish only sanitized evidence.

Local validation: `node --test scripts/talos-load-runner.test.mjs`. Tests use an in-process double and send no hosted requests.

At MaPi `2742b801f` plus the runner change, Node's local test runner passed the nine load-runner tests and five admission-runner tests on macOS. The tests cover the request split, false allows, bounded concurrency, timeout cancellation and cleanup; they do not exercise the Worker. No hosted traffic was sent. At that revision, hosted fixture and platform measurements were still pending.


## Deployment pin preparation

The load runner now requires preflight to return `{verified: true, qualified, live}` before preparation. `qualified` has `{issue: 198, passed: true, evidenceSha256, deployment}`, and `live` has the same deployment shape. The deployment record contains `accountId`, the two ordered `projects`, and ordered `workers` for `app`, `hold`, `talos`, `talosControl`, `keto`, `tenant`, and `outage`. Each worker has its fixed held-profile `name`, `deploymentId`, `versionId`, `etag`, and `traffic: 100`. The `talosControl` role is the privileged `mapi-talos-machine-held-control-private-staging` fixture control used for issuance and revocation. ETags are opaque, nonempty printable ASCII values of at most 256 bytes; the collector must preserve the exact value consistently in both records. It also contains `namespaces` (an object with distinct namespace IDs keyed by `appOwner`, `appRegistry`, `githubPing`, `hold`, `keto`, `talos`, and `outage`; independently verify their role identities against authoritative inventory), `bindingsSha256` and `scopeSha256`. Both digests must be computed with the same independently reviewed canonicalization over the complete deployed binding graph and the protected project and control scopes; do not hash a partial or locally inferred graph. Keep both records and inputs protected.

The fixture must obtain `live` from freshly queried authoritative deployment metadata, verify that each Worker is served by exactly one active version at 100%, independently authenticate the #198 evidence and derive the qualified record from that evidence. The boolean and hash are assertions supplied by trusted fixture code, not proof of acceptance, authenticity, completeness or freshness. The comparator does not query Cloudflare, authenticate a listener, inspect credential values, generate an acceptance artifact, or establish that #198 passed. Preflight alone cannot exclude a deployment change during load. Recheck the exact deployment after the run, record the monitoring interval, and invalidate the run if changes cannot be excluded. This preparation describes the comparison contract. The hosted collector and evidence are described below. The held project and control scopes must remain fixed.

`node --test scripts/talos-deployment-pin.test.mjs scripts/talos-load-runner.test.mjs` exercises the comparison with synthetic records. It sends no hosted traffic.

## Read-only held deployment inventory

`scripts/talos-deployment-collector.mjs` prepares a live comparison against the already reviewed #198 qualification record. It uses read-only Cloudflare API calls for the seven fixed held Workers, selects the latest deployment by creation timestamp independent of list order and rejects timestamp ties, and checks one active version at 100%, the exact named service and Durable Object binding topology, required secret binding names, enabled official login and OIDC app flags, the single app `ASSETS` binding, the scoped signed-ping secrets, the exact outage wrapper bindings, and the seven SQLite namespace IDs and their script/class ownership in a complete token-visible paginated namespace inventory. It hashes the complete returned binding metadata, with objects sorted by key and binding arrays sorted by binding name, using SHA-256 over UTF-8 canonical JSON. It reads all active deployments again after inventory and rejects a changed version or deployment. This is not an atomic snapshot; changes after the final read or between reads may go undetected. Additional protocol Workers are outside these seven fixed roles and require a separately reviewed pin and collector change.

The caller must independently authenticate the complete #198 qualification evidence and place its pin in a regular mode-0600 JSON file. A separate mode-0600 scope provenance JSON file contains `accountId`, the ordered `projects`, `scopeSha256`, and `versions` mapping each of `app`, `hold`, `talos`, `talosControl`, `keto`, `tenant`, and `outage` to the version against which the protected scope was reviewed. The scope digest must be derived from the independently reviewed complete protected scope and control records in the same way as the qualified artifact. Cloudflare does not return secret values: matching a secret binding name and an operator-supplied version-bound digest does **not** prove which secret value is deployed. Reconcile those values and their deployment provenance independently; do not treat the assertion as a Cloudflare observation. Neither the #198 artifact nor the metadata collector authenticates the local remote-binding relay or proves that all token-visible namespaces are all account namespaces.

With a read-only account-scoped Cloudflare API token available in `CLOUDFLARE_API_TOKEN`, run `node scripts/talos-deployment-collector.mjs <protected-provenance.json> <protected-qualified.json> <new-private-output.json>`. It compares the collected pin to the qualified record and exclusively creates a mode-0600 output only on a match. The collector prints no project IDs, tokens, scope, metadata, or response bodies. It makes no deployment, secret, credential, or application mutations. It does not establish #198 acceptance, absence of public routes, or authorization to run #199. Verify account, private routing, exact qualification, scoped input provenance and the full observation window separately.

Synthetic checks: `node --test scripts/talos-deployment-collector.test.mjs scripts/talos-deployment-pin.test.mjs`; these use test metadata and make no Cloudflare requests. Read-only endpoint shapes follow the repository's Phase 1 inventory and Cloudflare's [Workers version and deployment APIs](https://developers.cloudflare.com/changelog/post/2025-09-03-new-workers-api/).

## Hosted exact-deployment load

On December 4, 2026, the approved private synthetic workload ran against the seven active Worker versions and seven SQLite namespaces that passed [#198](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7403435928). The Worker version, namespace, binding and project scope records are held privately. The app used MaPi `4b6c6733aae7f95a557c787a3e8e4654130f99bb`, the load fixture used `b4e219377098c0a9d24d109d07ee993c64c438b2`, and Talos OSS was pinned at `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` (v26.2.0). The hosted [admission report](talos-machine-staging-preparation.md#hosted-integrated-admission) records the OIDC artifact and credential matrix. Cloudflare's version API returned 64,823,338 uncompressed Talos module bytes (61.82 MiB). The 64,777,633-byte Wasm SHA-256 was `c702d306e13d72afe9c3351203347829895af1206b60267d12b6c7010ce6df4c`. Wrangler reported 54,819.30 KiB for the application and 52,941.04 KiB for Keto. The Talos bundle exceeded the provisional 55 MiB target. [Cloudflare Worker version API](https://developers.cloudflare.com/api/typescript/resources/workers/subresources/beta/subresources/workers/subresources/versions/methods/get/)

The full attempt provisioned 7,000 usable keys in project A and 3,000 in project B, then scheduled 100 verification requests per second for 30 minutes. The arrival cap was 128 concurrent client requests with a 10-second deadline. The runner applied the 70/30 split before dropping missed arrivals. Client timing covers the authenticated loopback relay as well as hosted ingress and authority. Platform figures use the measured Cloudflare interval and may include in-flight work after a client deadline. Counts from the two observation points have different denominators.

### Capacity and effects

The schedule finished, and the driver exited unsuccessfully before emitting its client aggregates. The full test therefore has no client-side attempted or missed denominator and no client p95/p99. Preserve that distinction when interpreting the relay and Cloudflare observations. The GraphQL window, approximately 06:45:48 to 07:15:48 UTC, was derived from the end-of-provisioning marker and the 30-minute schedule. It excludes deliberate retirement. Periodic storage samples can overlap the interval edges. The active deployment was verified before and after, and Cloudflare deployment history showed that each active allocation predated the entire test.

- The IAD application Worker reported 29,209 HTTP 200 responses, approximately **16.2 per second**, and 11,458 HTTP 503 responses. Eight additional 401 responses came from redaction canaries. Talos Durable Object invocations were observed in IAD and EWR. Keto Durable Object invocations were observed in IAD.
- The relay recorded 28,238 HTTP 200 responses at **53.61 s p95 and 66.00 s p99** for those responses. These elapsed times include hosted queueing and relay transport. The relay recorded 11,019 HTTP 503s for the hot project and 350 for the other project. The relay can record a response after its client has timed out, so these observations do not establish client goodput.
- An attempt to hold, revoke and release a request during sustained traffic never observed a parked request. Its disposable credential was retired. The full run did not establish per-request effects or preserve the owner-counter comparison. A separate post-load replay on the same deployment passed two allows, twelve ordinary denials, eight fresh and two stale-held denials after acknowledged revoke, and four receipt-confirmed Talos and Keto binding failures. That replay showed zero rejected handler starts, SQLite changes or success audits at the MaPi owners, with unchanged registry evidence.
- All 10,000 scheduled-load keys were retired and both synthetic grants withdrawn. The initial cleanup completed 9,993 revocations and withdrew one grant. A pinned recovery pass retired the final seven and withdrew the remaining grant before subsequent testing.

Cloudflare's aggregated metrics showed the following for the full load window. The app row uses Worker request data. Each other row uses Durable Object invocation CPU and periodic memory and SQLite data. The application Worker executed about 192,000 subrequests and 50.2 CPU seconds. Its maximum startup CPU sample was 379 ms. The dataset did not expose an exact cold-start count. [Workers analytics](https://developers.cloudflare.com/analytics/graphql-api/tutorials/querying-workers-metrics/) · [Durable Object metrics](https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/)

| Runtime | CPU p95 / p99 | Memory p99 | SQLite rows read / written |
| --- | ---: | ---: | ---: |
| App Worker | 2.26 / 4.14 ms | 31.4 MiB | n/a |
| Talos authority | 3.28 / 4.48 ms | 192.6 MiB | 150,653 / 577 |
| Keto policy | 151.95 / 167.62 ms | 57.5 MiB | 175,200 / 0 |
| MaPi owner | 0.36 / 1.16 ms | 65.8 MiB | 51,927,422 / 0 |
| MaPi registry | 0.63 / 0.92 ms | 12.2 MiB | 1,715,956 / 0 |

Talos recorded **14 exceeded-memory events** in the periodic dataset. Its sampled namespace memory represents the whole isolate and can include multiple objects. That value is not an individual project allocation. The owner invocation dataset reported `exceededMemory` and `clientDisconnected` statuses. The owner periodic dataset recorded zero exceeded-memory events. These platform counters use different observation units and cannot identify which binding caused each `503`. Keto used substantial CPU per policy check and the app spent longer waiting across bindings. Talos row writes include deliberate lifecycle traffic and potentially the interval edges. The SQLite storage samples reported about 15.2 MiB for Talos, 1.9 MiB for the MaPi owner, 184 KiB for the registry and 56 KiB for Keto. These are namespace samples. [Cloudflare isolate memory metrics](https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/#memory-usage)

### Redaction and durable audit

A 90-second, 5% exact-version tail sampled 86 app events and 103 Talos events. It detected zero authorization, cookie or API-key header values and zero supplied canary secret values. All eight invalid canary requests were denied. The sample did not cover the entire run or the live load keys held only in the scheduler process. The exact admission deployment did not expose a scoped durable lifecycle audit readback. A separate hosted [#195 authority](talos-private-staging.md#hosted-trusted-admin-replay) and the local [audit proof](https://github.com/aRustyDev/MaPi/pull/305) cover durable writes with tracing disabled. The opt-in [machine evidence seam](https://github.com/aRustyDev/MaPi/pull/397) passed locally and needs hosted qualification.

### Smaller diagnostic

A separate run on the same exact private deployment provisioned 700 and 300 keys, then scheduled 900 requests at 3/s over five minutes. It attempted 181 and completed 180 successfully, with one error and 719 missed arrivals. Client p95 was 1.32 s and p99 was 3.01 s across attempts. The scheduler recorded no attempts after minute two and took about 8.6 minutes to reach the drain, so the diagnostic cannot attribute its missed arrivals to hosted capacity. Its protected schedule artifact survived the failed final check. Both grants were withdrawn and all 1,000 keys retired, including 42 recovered in a subsequent pinned pass. The interrupted diagnostic gives no basis for approving a smaller rollout limit. [Runner follow-up #401](https://github.com/aRustyDev/MaPi/issues/401)

### Qualification outcome

[#199](https://github.com/aRustyDev/MaPi/issues/199) stays open. The 30-minute attempt fell short of the 100/s target. Relay successful-response latency, platform memory limits and the deployed bundle size also exceeded the proposed bounds. The measurements do not support a release cohort limit yet. The next candidate needs a scoped hosted audit readback, runtime measurements and a new #198 pass before a repeat #199 load. The reviewed Talos reactor cleanup and Keto evaluator reuse were merged as code. They were outside the measured deployment. [Talos cleanup](https://github.com/aRustyDev/MaPi/pull/394) · [Warm Keto](https://github.com/aRustyDev/MaPi/pull/396) · [Local Talos memory profile](https://github.com/aRustyDev/MaPi/pull/399)

### Reproduce and interpret

Use the protected qualification commitment and the authenticated loopback relays in the [load runbook](https://github.com/aRustyDev/MaPi/blob/main/src/workers/machine-held-app/LOAD.md). The runner accepts an explicit `--schedule-evidence PATH` option as of [#393](https://github.com/aRustyDev/MaPi/pull/393). It retains client aggregates before postflight and cleanup even if the final gate fails. Use `scripts/talos-hosted-analytics.mjs` for Worker and Durable Object metrics and the same window. Keep the qualification, recovery journals, relay logs and raw analytics private.

The pricing drivers are Worker requests and CPU, Durable Object requests and active duration, SQLite rows read or written and retained storage. The duration sample covered approximately 458 GB-s for the MaPi owner, 413 GB-s for Keto, 50 GB-s for Talos and 40 GB-s for the registry. Actual billed amounts depend on allocation and monthly included usage. [Cloudflare Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [Workers analytics](https://developers.cloudflare.com/analytics/graphql-api/tutorials/querying-workers-metrics/)

## Hosted successor capacity run

The second full-profile run used the exact seven Worker versions that passed
[successor admission](talos-machine-staging-preparation.md#hosted-successor-admission-and-audit).
It used Talos OSS v26.2.0 with the compact 54.06 MiB Worker bundle, the warm
Keto evaluator, the reduced owner schema probes and the scoped audit control.
The source, exact Wasm digests, evidence and privacy settings are recorded with
the [successor OWNER commitment](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7418291814).
The full schedule used 10,000 disposable issued keys in the 7,000/3,000 project
split. The client scheduled 100 arrivals per second for 30 minutes and preserved
late slots and concurrency-cap misses separately. [Runbook](https://github.com/aRustyDev/MaPi/blob/main/src/workers/machine-held-app/LOAD.md)

### Full-window capacity

The driver measured `17:11:52.433Z` through `17:41:52.933Z` on December 4,
2026. All 180,000 arrivals were scheduled. It attempted **127,380** and
completed **127,367** successfully, or **70.74/s** after drain. Thirteen
attempts failed. Of the **52,620** missed slots, **52,605** reached the
128-request concurrency cap and **15** were late. Maximum monotonic
scheduler gap was 72.38 ms. Client p95 was **3.11 s** and p99 was **3.63 s**.
The runner preserved the schedule. Its generic strict-gate error gave no reason for the missing final qualification record. [Strict-result follow-up](https://github.com/aRustyDev/MaPi/issues/433)
Cloudflare's independent post-run inventory still matched all seven version
and namespace pins. The journal confirmed all 10,000 keys retired and both
fixture grants withdrawn. [Scheduler evidence](https://github.com/aRustyDev/MaPi/issues/401#issuecomment-7419413703)

The hosted path also exceeded the warm latency target. App wall time was
3.05 s p95 across the full period and 3.01 s p95 in a four-minute sample
after ten minutes of sustained traffic. In the full window, regional app
p95 ranged from 2.77 s in EWR to 3.15 s in DFW, with 2.84 s in IAD and
2.97 s in ATL. These are platform invocation statistics. Client throughput divides
successful completions by elapsed time, including drain.

| Runtime | CPU p95 / p99 | Memory p99 | SQLite rows read / written |
| --- | ---: | ---: | ---: |
| App Worker | 2.46 / 4.85 ms | 32.4 MiB | n/a |
| Talos Durable Object | 3.80 / 5.76 ms | 193.2 MiB | 507,004 / 2,132 |
| Keto Durable Object | 33.95 / 42.27 ms | 63.8 MiB | 764,269 / 1 |
| MaPi owner Durable Object | 0.75 / 2.48 ms | 166.6 MiB | 112,813,440 / 0 |
| MaPi registry Durable Object | 0.87 / 1.40 ms | 13.2 MiB | 5,421,444 / 0 |

Cloudflare counted **56 Talos exceeded-memory events** in the periodic
sample. Durable Object memory percentiles reflect isolate samples. The app
owner invocation dataset reported disconnect and memory-limit statuses;
its sampled counts do not attribute the 13 client errors to a service.
Periodic storage rolls can straddle the sample boundaries. Talos write
counts include deliberate lifecycle traffic. The application recorded about
193.7 CPU seconds, 636,435 subrequests, and a maximum startup CPU sample of
342.8 ms. An exact cold-start count was unavailable. The four Durable Object
namespaces above accumulated roughly 1,230 GB-s of active duration. Requests,
CPU, active duration, rows and retained storage are separate billing drivers.
[Durable Object metrics](https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/) · [Durable Object pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)

### Held revocation, redaction and audit

During the schedule each project issued and retired a single independent
probe key outside the load pool. The real final-dispatch gate confirmed the old
request was held. Each project acknowledged a revoke, denied a fresh request
with that key, and denied the stale request once released. The separately
isolated admission matrix measured zero rejected handler starts and owner
changes. The concurrent probe verified the hold, acknowledgment and reply order.

A 90-second exact-version tail sampled 308 app events and 366 Talos events.
The scanner found no authorization, cookie or API-key header value, and no
known-secret canary value. The supplied canaries included one real disposable
probe credential and a separate invalid marker. Twenty invalid-marker requests
were denied. This is bounded redaction evidence. The same deployment also read
one issue, rotation and revoke from its durable lifecycle audit with tracing
disabled, as recorded in the successor admission report.


### Cohort and gate

A separate 1,000-key diagnostic used 700 and 300 keys and scheduled 3/s for
five minutes after the full cohort was retired. All 900 requests completed
successfully, with zero errors and missed slots. The strict read-only owner
comparison and deployment pin passed. Client p95/p99 was **299.6 ms / 1.55 s**.
Cloudflare app wall time was **255.7 ms / 1.17 s**. Talos sampled memory was
92.9 MiB p99 with zero memory-limit events in the diagnostic window. All
1,000 keys and both temporary diagnostic grants were retired. The subsequent
post-load fixture again denied eight fresh and two stale-held requests after
revoke and four injected binding failures, with zero rejected handler starts,
SQLite changes or success audit entries.

[#199](https://github.com/aRustyDev/MaPi/issues/199) and W-006 remain open.
The successor meets the package-size target and demonstrates held revocation,
bounded redaction, and durable audit on the tested version set. The full run
missed capacity, latency and memory targets, and the lower-rate run still
missed latency. There is no approved rollout limit. Independently reviewed
local Keto setup optimization prepares the next candidate and needs a new
hosted pass. [Keto follow-up](https://github.com/aRustyDev/MaPi/pull/429)
## Local two-project capacity

On December 4, 2026, two synthetic loopback runs loaded 7,000 and 3,000 issued keys, then scheduled 12,000 status reads at 100/s over two minutes. The fixture passed every pre-load held-admission case in both runs. It observed two ordinary allows, twelve ordinary denials, eight fresh and two held denials after acknowledged revoke, and four receipt-confirmed Talos or Keto failures. Rejected requests caused zero handler starts, SQLite row changes or audit entries in the measured MaPi owners and registry.

The capacity fixture uses the real MaPi project registry and owner, Talos v26.2.0 on Go/Wasm, prepared Keto policy, and the real tenant, hold, and outage services. It uses the local app schema and loopback fixture control. The hosted profile uses an OIDC-enabled build, a different schema target, and a separate control Worker. All measured requests used known valid same-project credentials. Each arrival expired after 10 ms and at most 128 requests could be outstanding. The client canceled its request after 10 s.

| Run | Attempts | Successful | Pre-send misses, capacity / late | Client timeouts | Successful reads/s including drain | Successful p95 / p99 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Initial local run | 10,077 | 10,000 | 1,895 / 28 | 77 | 82.47 | 1,616 / 4,406 ms |
| Repeat from committed fixture | 8,566 | 8,515 | 3,408 / 26 | 51 | 70.52 | 3,144 / 6,242 ms |

Across both projects, total handler starts matched client attempts in both runs. The repeat also confirmed the counts per project. Owner boot IDs held steady and owner SQLite row-change and audit deltas were zero. The combined final state-and-starts comparison failed because handler starts exceeded complete successful responses by the number of client timeouts. Those aggregates cannot separately establish that schema and registry state were unchanged during the load. Client cancellation is ambiguous about completion after admission. The pre-load denial matrix passed its own unchanged-state checks.

The reactor observations recorded 38 and 32 Keto quota replacements during the two schedules, plus two initial preparations each. No Talos startup events were observed during the schedules. These opt-in startup logs report only ready buffer sizes. Separately collected process samples during the repeat showed approximately one logical core across two local workerd processes, and summed RSS increased from 2,327 to 2,643 MiB across six samples. Summed RSS may include shared pages. The samples cover the local multi-Worker process topology. Per-actor CPU and memory were unavailable. Client contention and serialized Workerd execution can affect both throughput and latency. Hosted bottleneck attribution, the reactor quota and the rollout cohort remain open.

The repeat used macOS arm64, Node 26.14.0, Wrangler 4.165.0 and workerd 1.20261118.1 from clean harness revision `51dc84a0e2691bab3ba66129ab5d0a9ec032fe1d`. Local Wasm sizes were 52,940,546 bytes for MaPi, 56,629,608 for Talos, and 54,217,357 for Keto. Both runs used Keto's warm evaluator build from #396, the artifact used as the baseline for #429's prepared-configuration change. The local aggregate records the input artifact digests, runtime versions, and measured UTC window. Reproduce with the loopback fixture and its documented build prerequisites. [Local capacity fixture](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-machine-composition#local-two-project-capacity)

### Prepared Keto configuration

A third 120-second local run used the same clean harness, MaPi module and Talos module, replacing only the Keto binary with the prepared-configuration build from #429. The test again passed the held-revoke and dependency failure matrix. It completed 11,997 of 12,000 scheduled reads, or 99.82/s including drain. Three late slots were skipped. All attempts succeeded and capacity caused no misses. Successful p50, p95 and p99 were 21.44, 156.73 and 333.86 ms. Owner and registry evidence matched the expected handler counts with unchanged schema and SQLite state. Two Keto initial preparations and 46 quota replacements were observed during the load. No Talos startups were observed in that window.

Two 30-second diagnostics enabled per-request timing with the same verifier JS and workload. The #396 baseline completed 2,723 of 3,000 scheduled reads. The #429 build completed 2,998. Measured permission p95 moved from 433 to 30 ms and successful client p95 from 1,913 to 220 ms. Permission includes the wrapper, inter-Worker calls, queueing and evaluation. The timing events have no per-request correlation and add observer cost. The comparison used sequential local runs and leaves host contention uncontrolled. The two-minute comparison gives a reason to qualify the prepared build next. It still missed slots and its client p95 exceeded 150 ms locally. Hosted qualification requires the full profile on the exact reviewed deployment. [Prepared configuration #429](https://github.com/aRustyDev/MaPi/pull/429) · [Recycle-interval follow-up #490](https://github.com/aRustyDev/MaPi/issues/490)

### Sustained loopback with held revocation

On December 4, 2026, the prepared Keto build ran the full 30-minute loopback schedule from 20:22:10.947 to 20:52:11.065 UTC. The fixture provisioned 7,000 and 3,000 load keys and scheduled 100 total reads/s with a 70/30 arrival mix. A separate disposable key in each project exercised held revocation during ordinary traffic. The checkout was clean at `b69036d881bc0382666e6d41951989e8f6082be1` on macOS arm64 with Node 26.14.0, Wrangler 4.165.0 and workerd 1.20261118.1. The tested fixture files match the merge of #506 (`555a96b93e3b73f484190b326f3c907366de51eb`). The run used the prepared Keto reactor and the same Talos and MaPi Wasm artifacts as the two-minute prepared run. [Concurrent probe #506](https://github.com/aRustyDev/MaPi/pull/506)

| Scheduled | Attempted and successful | Capacity misses | Late misses | Successful reads/s including drain | Client p50 / p95 / p99 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 180,000 | 171,429 | 8,508 | 63 | 95.24 | 15.86 / 1,177.41 / 2,669.25 ms |

Every attempted request completed successfully. Peak outstanding requests reached the 128 cap, and the fixture exited unsuccessfully because it skipped arrivals. Both projects completed an ordinary scheduled read while the old probe was parked. After revocation acknowledgment, the first fresh request returned an empty `401`. The stale held request returned an empty `401` after release. Both probe keys were retired. Registry and owner boot IDs, schema digests and SQLite change counters remained unchanged. Owner audit counts also stayed fixed. The two owners recorded 119,995 and 51,434 handler starts, matching their respective scheduled successes. The dependency-outage checks also passed before the timed schedule.

The run recorded two initial Keto reactor preparations, 668 quota replacements, and zero Talos initialization events during load. Across 179 samples of the two workerd processes, summed RSS grew from 1.96 GiB to a sampled maximum of 15.09 GiB and ended at 9.97 GiB in the final sample. Median summed CPU was 99.2% of one logical core. These process samples can double-count shared pages. They cannot attribute memory to an individual actor, isolate, or reactor replacement. The local run fell short of the throughput and latency bounds. The hosted load, memory headroom, and any rollout limit remain unqualified. [Recycle-interval follow-up #490](https://github.com/aRustyDev/MaPi/issues/490)

Reproduce with the pinned inputs described in the capacity fixture README and a new output path. The two in-load probes require real scheduled traffic from each project and retain the strict owner-start comparison. Sample RSS and CPU on the local workerd process tree about every ten seconds if comparing host resources. [Loopback fixture](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-machine-composition#local-two-project-capacity)

```sh
node src/experiments/talos-machine-composition/capacity-local.mjs 1800 /tmp/talos-loopback-sustained.json --reactors --held-load
```

### Sustained loopback after the read-path changes

On December 4, 2026, clean MaPi revision `2c4b0bc040878ebfacafe78ecba458cc4adc80ed` repeated the full loopback profile from 22:46:05.691 to 23:16:05.900 UTC. The source includes the registry metadata, issued-key SQL and owner identity read changes. Both runs used macOS arm64, Node 26.14.0, Wrangler 4.165.0, workerd 1.20261118.1 and byte-identical Wasm. Each issued 7,000 and 3,000 load keys, offered 100 reads/s in the 70/30 mix, used a 128-request cap and 10-second request deadlines, and ran a separate held-revoke probe per project. Neither used the optional timed storage observer or an idle window. Reproduce with the `1800` command and pinned inputs from the preceding section. [Registry #523](https://github.com/aRustyDev/MaPi/pull/523) · [Issued-key SQL #527](https://github.com/aRustyDev/MaPi/pull/527) · [Owner identity #529](https://github.com/aRustyDev/MaPi/pull/529)

The MaPi, Talos and prepared Keto Wasm SHA-256 digests were `f598a203eae0d3cccca3ec889696570020f7d3536e793d200513eb4548910120`, `04d38996fa3cf0285ae3515bca40a5e05dff3e06976518a693e58acfe919de61` and `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf`.

| Run | Offered | Attempted | Successful | Client errors | Capacity / late misses | Successful reads/s including drain | Successful p50 / p95 / p99 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Earlier prepared Keto | 180,000 | 171,429 | 171,429 | 0 | 8,508 / 63 | 95.24 | 15.86 / 1,177.41 / 2,669.25 ms |
| After read-path changes | 180,000 | 155,673 | 155,262 | 411 | 24,145 / 182 | 86.25 | 166.78 / 2,299.53 / 4,653.15 ms |

All 411 errors were client timeouts on scheduled allow cases. Including timeouts, the later client p95/p99 was 2,365.99 / 5,086.27 ms. The strict owner check failed. The owners recorded 108,996 and 46,677 starts, equal to the respective attempted counts and 305 and 106 above their client successes. That aggregate comparison leaves the timed-out requests without per-request completion evidence. Registry evidence matched, and the owners recorded zero SQLite change and audit deltas. The separate startup matrix passed 12 ordinary denials, eight fresh and two held denials after revoke, and four injected dependency failures with zero rejected effects in the measured MaPi stores. Both in-load probes also passed and retired their disposable keys. [Loopback storage scope](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-machine-composition#local-two-project-capacity)

Across 179 samples per run, summed RSS for the later run's two workerd processes began at 1.77 GiB and ended at its sampled peak of 11.82 GiB. The earlier run began at 1.96 GiB, peaked at 15.09 GiB and ended at 9.97 GiB. Median summed CPU was 104.9% versus 99.2% of one logical core. The later window recorded two Keto initial preparations, 607 quota replacements and zero Talos initialization events. The later sampler saw three other workerd processes in most samples and up to seven. It excluded them from those totals. Their median summed CPU was 0% and the sampled maximum was 37.8%. The earlier sampler did not measure those processes. These sequential runs differ in source and host observations. They do not isolate a cause for the worse tails or measure hosted isolate memory, cold starts or cost. The relative short-run read savings have yet to produce a full-profile pass. [Workerd attribution #518](https://github.com/aRustyDev/MaPi/issues/518) · [Hosted load #199](https://github.com/aRustyDev/MaPi/issues/199)

### Prepared Keto recycle-interval comparison

On December 4, 2026, six 45-second loopback runs compared recycle intervals of 256, 1,024 and 4,096 checks. They used the same macOS arm64 runtime versions and identical Wasm artifacts as the sustained run. Each fresh fixture used clean revision `b69036d881bc0382666e6d41951989e8f6082be1`, with only the recycle threshold changed in the two scratch variants. The trials ran serially in the order shown. Each provisioned 7,000 and 3,000 load keys, scheduled 4,500 reads at 100/s in the 70/30 mix, and used a separate disposable key in each project for the in-load held-revoke checks.

| Order | Quota | Completed of 4,500 | Capacity / late misses | Successful p95 / p99 | Quota replacements | Peak summed workerd RSS | Sampled RSS growth |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 256 | 4,498 | 2 / 0 | 788 / 1,253 ms | 17 | 2.71 GiB | 21.89 MiB/s |
| 2 | 1,024 | 4,458 | 28 / 14 | 877 / 1,390 ms | 4 | 2.79 GiB | 23.56 MiB/s |
| 3 | 4,096 | 4,500 | 0 / 0 | 71 / 153 ms | 0 | 2.74 GiB | 22.11 MiB/s |
| 4 | 4,096 | 4,401 | 99 / 0 | 913 / 2,121 ms | 0 | 2.72 GiB | 21.46 MiB/s |
| 5 | 1,024 | 4,499 | 0 / 1 | 537 / 861 ms | 4 | 2.81 GiB | 24.75 MiB/s |
| 6 | 256 | 4,240 | 223 / 37 | 1,254 / 3,371 ms | 15 | 2.54 GiB | 22.74 MiB/s |

Every attempted read succeeded. Both held-revoke probes and the strict owner and registry comparisons passed in every trial. Each timed window observed two initial Keto preparations and zero Talos initialization events. The 4,096-check trials ended before either project reached that quota. The no-replacement windows still had similar RSS growth and one p95 of 913 ms. The observations weaken the hypothesis that recycling dominates the early local RSS growth or explains the entire latency tail. The 1,024-check trials gave mixed latency results, and their sampled memory did not improve. The 256-check default stays in place.

Process samples were taken about every five seconds within each timed window. The RSS column uses the largest measured sum across the two workerd processes. Growth is the change from the first to the last sample divided by the time between samples. The samples do not attribute memory to a reactor or isolate. The last trial accounted for all 4,500 arrivals. Floating-point subtraction rounded its offer window to `44999.99999999999` ms and incorrectly marked it interrupted, which the scheduler regression now covers. Hosted #199 and the recycle follow-up remain open. [Recycle-interval follow-up #490](https://github.com/aRustyDev/MaPi/issues/490)

Use the sustained fixture command with `45` seconds and a new output file for each fresh checkout. Keep the binaries, scheduling, probe behavior and process-sampling cadence fixed when comparing the scratch variants.

### Loopback component attribution

On December 4, 2026, six matched loopback runs compared the HTTP no-op, wrapped Talos verification and generation, wrapped Keto decisions, and the complete machine-status path. Each run provisioned 7,000 and 3,000 keys, then scheduled 4,500 reads over 45 seconds. All runs used the same MaPi, Talos, and prepared Keto Wasm artifacts as the sustained run, with clean source `8687d8cece778a29fbee404664f8cc675f2a7601` and the runtime matrix above. An earlier no-op pilot failed exact snapshot equality. The reported comparison used the same opt-in read-only observer in every arm to keep the actors observed during the schedule, then took final snapshots and sampled 15 seconds of idle time. The control requests added two fixture authentication headers. The ordinary startup matrix ran in every arm. [Loopback controls #520](https://github.com/aRustyDev/MaPi/pull/520)

| Order | Path | Completed of 4,500 | Capacity / late misses | Successful p95 / p99 | Median sampled CPU | RSS growth | Peak load / final idle RSS |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | HTTP no-op | 4,500 | 0 / 0 | 2.73 / 8.75 ms | 16.4% | 3.13 MiB/s | 1.93 / 1.93 GiB |
| 2 | Integrated | 4,044 | 441 / 15 | 2,019.88 / 4,819.15 ms | 101.3% | 20.57 MiB/s | 2.72 / 2.74 GiB |
| 3 | Talos only | 4,500 | 0 / 0 | 10.78 / 19.28 ms | 61.9% | 8.06 MiB/s | 2.16 / 2.16 GiB |
| 4 | Keto only | 4,500 | 0 / 0 | 10.68 / 59.69 ms | 35.7% | 4.45 MiB/s | 2.02 / 1.99 GiB |
| 5 | Integrated | 4,498 | 0 / 2 | 134.78 / 373.05 ms | 109.1% | 21.83 MiB/s | 2.75 / 2.79 GiB |
| 6 | HTTP no-op | 4,500 | 0 / 0 | 2.68 / 9.00 ms | 20.1% | 2.87 MiB/s | 1.93 / 1.92 GiB |

Every attempted scheduled request succeeded. Final owner and registry snapshots matched in all six runs. The controls recorded zero owner starts. The integrated owners recorded one start per successful scheduled read, with no SQLite row-change or audit deltas. Four of 22 observer reads failed in the first integrated arm. All other arms completed 24 observer reads without errors. Held revocation during scheduled traffic remains covered by the separate sustained run.

RSS is the sum across two local workerd processes. Growth uses the first and last samples in each timed window. CPU is the summed process percentage, where 100% represents one logical core. Samples occurred roughly every 3.5 seconds. The two integrated runs had similar RSS growth and a large difference in tail latency. RSS stayed elevated over both 15-second idle windows. The isolated arms bracket the local workload cost. They omit app routing, tenant and owner execution and can share workerd and binding overhead. These measurements leave actor allocation and hosted isolate headroom unresolved. [Workerd RSS follow-up #518](https://github.com/aRustyDev/MaPi/issues/518)

Use the pinned inputs and run each path serially with a new output file. [Loopback fixture](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-machine-composition#local-two-project-capacity)

```sh
node src/experiments/talos-machine-composition/capacity-local.mjs 45 /tmp/talos-attribution.json --reactors --observe-during-load --idle-sample
```

Append `--noop`, `--talos-only`, or `--keto-only` for the matching control. Run the command as shown for the integrated path. Record the process samples separately and compare the reported load and idle timestamps. Hosted #199 remains open.

### Registry catalog cost and capacity

On December 4, 2026, the local registry test compared the full catalog scan with an exact lookup of the 16 required tables. On the ordinary schema, the exhausted cursor's `rowsRead` fell from 43 to 16. With 50 extra tables, it fell from 93 to 16. Those counts cover the metadata query alone. The local checks covered fresh and partial schemas, legacy initialization, route moves, recovery epochs, cold reopen, and unchanged registry state. [Registry change #523](https://github.com/aRustyDev/MaPi/pull/523) · [SQLite cursor accounting](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)

The integrated comparison used clean baseline `99fd61fd10744999db20c268c865b6c8e7d304d2` and candidate `115958e7ca74c9b3f5ba9551d70e5b81463ca46d`, in two pairs with reversed order. Each 45-second run used fresh loopback state and scheduled 4,500 status reads at 100/s after seeding 7,000 keys and 3,000 keys. The MaPi, Talos, and prepared Keto Wasm artifacts were identical between runs. The runtime and RSS sampling method matched the preceding component comparison. Each run used the same read-only observer, with 24 reads and zero observer failures.

| Order | Registry query | Completed of 4,500 | Capacity / late misses | Successful p95 / p99 | Median sampled CPU | RSS growth | Peak load / final idle RSS |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Full catalog | 4,500 | 0 / 0 | 59.36 / 104.03 ms | 99.1% | 22.56 MiB/s | 2.74 / 2.80 GiB |
| 2 | Exact tables | 4,500 | 0 / 0 | 58.62 / 102.86 ms | 99.5% | 20.99 MiB/s | 2.61 / 2.64 GiB |
| 3 | Exact tables | 4,500 | 0 / 0 | 71.52 / 136.19 ms | 99.3% | 22.97 MiB/s | 2.75 / 2.79 GiB |
| 4 | Full catalog | 4,500 | 0 / 0 | 71.63 / 118.21 ms | 101.5% | 22.12 MiB/s | 2.73 / 2.79 GiB |

The startup matrix included held and fresh denial after an acknowledged revoke and injected dependency failures, with zero rejected handler starts, SQLite changes, or audit events in the owners and registry. The final snapshots matched in all four runs. Each scheduled load recorded one owner start per completed read and zero SQLite row or audit deltas. The change reduced the storage rows read by the metadata query. Paired p95s differed by less than 1 ms, while p99 and process RSS growth moved in opposite directions across the two pairs. Process allocation remains tracked in #518, and hosted load qualification remains in #199. [RSS follow-up #518](https://github.com/aRustyDev/MaPi/issues/518) · [Hosted load #199](https://github.com/aRustyDev/MaPi/issues/199)

Run `node scripts/test-registry-machine-read.mjs` from the candidate checkout to reproduce the catalog counts. Use the previous integrated-path command on each revision with fresh output files for the capacity comparison.

### Issued-key SQL preparation

On December 4, 2026, a local Talos probe counted 20 `GetIssuedAPIKey` bridge calls and zero other guest SQL calls across 20 successful machine verifications. It observed the exact pinned statement and two text bindings in both projects. The scope excludes the JavaScript generation reads. [SQL preparation PR #527](https://github.com/aRustyDev/MaPi/pull/527)

An initial single-cursor version materialized the key row but returned lowercase names for columns declared uppercase. The existing bridge preserves those names through its metadata cursor. The revised candidate precomputes the same SQL texts for both existing cursors and keeps the shared lossless codec. Fresh SQLite metadata and row reads, fault handling, and generation checks still run. The local workerd comparison confirmed matching uppercase metadata, signed int64 extrema, integral and nonintegral REAL, binary values, nulls, missing rows and missing-column errors, with zero writes in the read test.

A separate local SQLite probe timed the two bridge functions directly against the same synthetic row and object. It alternated the order across eight matched pairs of 2,000 reads per arm, after 500 warmup reads per arm. The precomputed path was faster in all eight pairs. Median client wall time per batch was 186.82 ms for the generic bridge and 103.40 ms for the precomputed bridge. The median paired time ratio was 0.579. Batch response timing includes loopback HTTP and Durable Object RPC and excludes Go, Talos verification, and MaPi permission checks. Each timed batch asserted the decoded row and a zero SQLite change delta.

The loopback capacity comparison used clean stock revision `35e96ce9d8111598b63d8702e7b9668ca1fb39b3` and candidate `2773f6c48d77d66ced7a6fc356fafb5ec63ad723`. All four runs used identical Wasm artifacts, the runtime and process sampling method above, fresh synthetic state, and the same 7,000/3,000 population. Each run scheduled 4,500 reads at 100/s with the read-only observer. The observer recorded 24 successful snapshots per arm.

| Path and query | Completed of 4,500 | Capacity / late misses | Successful p95 / p99 | Median sampled CPU | RSS growth |
| --- | ---: | ---: | ---: | ---: | ---: |
| Talos only, generic | 4,500 | 0 / 0 | 10.32 / 17.89 ms | 57.4% | 9.01 MiB/s |
| Talos only, precomputed | 4,500 | 0 / 0 | 10.60 / 20.55 ms | 63.2% | 8.94 MiB/s |
| Integrated, generic | 4,496 | 0 / 4 | 95.60 / 314.47 ms | 101.2% | 22.89 MiB/s |
| Integrated, precomputed | 4,500 | 0 / 0 | 73.50 / 124.83 ms | 103.4% | 22.12 MiB/s |

All attempted reads succeeded. The stock integrated fixture exited unsuccessfully on four late slots. The isolated arms recorded zero owner handler starts. Both integrated arms passed the two in-load held revocations and independent state checks, with one start per successful scheduled read and zero SQLite row or audit deltas in the observed MaPi stores. The candidate also passed the pinned native and Worker SDK and lifecycle suite. One run per query variant and path leaves overall latency, CPU, and RSS impact unresolved. Hosted W-006 remains open.

Run `node src/workers/talos/issued-query-local.test.mjs` from the candidate checkout for codec parity, and `node src/experiments/talos-poc/verify.mjs` with the usual pinned Talos artifacts for lifecycle. Repeat the previous 45-second capacity command with `--reactors --observe-during-load --idle-sample` on fresh output paths. Add `--talos-only` for the isolated arm or `--held-load` for the integrated arm.

To reproduce the separate bridge measurement, use a private copy of the codec test Worker and seed its ordinary-schema row once. Add a loopback-only fixture method that calls the generic `execute` or the precomputed `executeIssuedQuery` against that row for a bounded batch. Have the caller time each batch around a single HTTP request. Run the warmups and alternate the batch order as above. Keep the same stored row, SQL statement, arguments, decoded-value assertion, and post-batch change check in both arms.

### Owner identity read reuse

On December 4, 2026, the default-TTL machine owner reused the project ID that route admission had just checked against SQLite. The reuse stays inside the same synchronous turn after the final Talos generation check. Explicit TTL and ordinary status calls retain their existing identity lookup. The owner still checks recovery, the current fence, schema version, maintenance, and readiness. [Owner change #529](https://github.com/aRustyDev/MaPi/pull/529)

The focused loopback fixture counted project ID calls only during one machine RPC per owner. Stock made two calls for each project and the candidate made one. The fixture separately exhausted the same two SQL statements against each provisioned owner schema. Each identity lookup read 203 catalog rows and one project row according to the local SQLite cursors. The 204-row difference applies to that identity lookup on the synthetic schema. [SQLite cursor accounting](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)

The integrated comparison used clean stock revision `c49ebe31891b5550dd2c16eaaea7436367e1c6b1` and candidate `31630d9d3e5bef38d660c352f5b2cc0305aa2ba2`. Follow-up `b8e78ac21dc7a028d46aea77ce19382f44a2b58e` supplied the VM test's missing Node 24 base64 helper and left the measured Worker source identical. Each run used fresh loopback state, identical Wasm artifacts and runtimes, and the same 7,000/3,000 key population. The fixture scheduled 4,500 reads over 45 seconds with a separate held-revoke probe in each project. Process sampling followed the earlier comparisons.

| Order | Owner identity read | Completed of 4,500 | Capacity / late misses | Successful p95 / p99 | Median sampled CPU | RSS growth |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Stock | 4,500 | 0 / 0 | 88.41 / 169.84 ms | 103.3% | 22.46 MiB/s |
| 2 | Reused | 4,500 | 0 / 0 | 71.35 / 129.64 ms | 102.1% | 21.92 MiB/s |
| 3 | Reused | 4,500 | 0 / 0 | 68.27 / 116.92 ms | 101.2% | 23.00 MiB/s |
| 4 | Stock | 4,495 | 0 / 5 | 255.14 / 620.25 ms | 103.5% | 23.37 MiB/s |

Every attempted request succeeded. The final stock fixture exited unsuccessfully on the five late slots. All four runs passed both live held-revocation probes, including a fresh denial after acknowledgment and denial of the stale request on release. Exact owner and registry snapshots matched when accounting for one handler start per completed scheduled read. The observed MaPi stores recorded zero SQLite row or audit deltas. The deliberate probe revocations ran in the Talos store. Candidate latency was lower in both short pairs, while total local workerd RSS still grew about 22–23 MiB/s. The focused count establishes the read saving. The short runs leave the cause of variable tails and hosted #199 capacity open.

Run `node --experimental-vm-modules scripts/test-owner-machine-status-identity.mjs` from the candidate checkout for the synthetic default-TTL, explicit-TTL, ordinary status, denial and recovery checks. Run `node src/experiments/talos-machine-composition/test-local.mjs` with the pinned artifacts for the real composition and SQLite counts. For the stock comparison, use only the candidate's test Worker and driver in an isolated stock checkout and set the driver's identity call expectation to two. For capacity, use the same 45-second integrated command with `--held-load --reactors --observe-during-load --idle-sample` and fresh output paths.
