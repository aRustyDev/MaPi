# Private staging smoke

This isolated proof Worker has its own SQLite Durable Object namespace, no routes, workers.dev hostname, or preview URLs. Its entry point fixes the graph and does not pass caller-selected fault injection to the object. The local smoke Worker connects through a remote service binding and listens only on loopback; do not deploy it.

Build the reactor with the experiment's `just` recipe. Select the authorized Cloudflare account and authenticate Wrangler with Workers deployment and remote binding permissions. A workers.dev subdomain and applicable Cloudflare Access credentials may be needed for Wrangler's remote proxy. The account must support SQLite Durable Objects and the uploaded Worker size. From the repo root:

```sh
npx wrangler deploy --config src/experiments/keto-sqlite-do/wrangler.staging.jsonc --dry-run
npx wrangler deploy --config src/experiments/keto-sqlite-do/wrangler.staging.jsonc
node src/experiments/keto-sqlite-do/staging-smoke.mjs initial
# Redeploy the same config and built artifact, preserving its DO namespace.
npx wrangler deploy --config src/experiments/keto-sqlite-do/wrangler.staging.jsonc
node src/experiments/keto-sqlite-do/staging-smoke.mjs redeploy RUN_UUID
```

Use the `run` value emitted by the initial JSON result as `RUN_UUID`. It names synthetic objects in the fixed graph. The initial sequence checks deny, nested grant and allow, revoke acknowledgment, and the first fresh deny. The second checks the same state after redeployment and repeats grant/revoke. Printed elapsed times include the local remote-binding proxy and are not hosted service-only latency measurements. Each run retains two structural tuples in the dedicated graph; the indexed evaluator limits each query to 100 rows and each check to 1,000 rows and 512 reads; this smoke is not a load test. A failed run is not evidence of persistence or privacy.

See [remote bindings](https://developers.cloudflare.com/workers/local-development/#remote-bindings) and [service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/).

To verify tuple receipts on a staging build that supports `Idempotency-Key`, run
`node src/experiments/keto-sqlite-do/staging-smoke.mjs receipts`. The runner uses
two fresh synthetic graph objects with overlapping subject and resource
identifiers. After the acknowledged revoke, the very next check must deny. A
replay of the earlier grant returns 204 and the graph stays revoked. A different
body with the same key returns 409 in the original graph and commits in the
other graph. On success the runner removes the structural tuples. The two
synthetic objects and three receipt rows remain. Omit the optional run UUID for
a fresh run.

## Synthetic indexed component soak

After deploying a reviewed indexed candidate that includes the strict synthetic
project selector, run the loopback-only remote-binding harness:

```sh
node src/experiments/keto-sqlite-do/hosted-soak.mjs
KETO_SOAK_SECONDS=1800 KETO_SOAK_CHECKS_PER_SECOND=15 KETO_SOAK_TUPLES_PER_PROJECT=25000 node src/experiments/keto-sqlite-do/hosted-soak.mjs
```

The default runs for 30 seconds at two scheduled checks per second with 100
rows in each of four separate synthetic Durable Objects. A run seeds its own
four objects; the run UUID and those objects persist after the run. The upper
bounds are 30 minutes, 15 checks per second and 25,000 rows per object.
Mutations are sequential and never retried after ambiguous failures. Other checks
retry at most twice on transport errors or 503; every first post-revoke check
never retries. Metrics report retries and skipped checks. The first check after each acknowledged revoke must deny.
Each synthetic graph has a stable control subject, and a separate object's
revocation is checked against the hot object's still-allowed membership.

The result reports client-observed percentiles including loopback, proxy and
remote-binding overhead, not same-region service latency. This is component
evidence only: it does not exercise Admin endpoints, lists, product audit,
held-commit races, restart or recovery, and does not measure SQL work, CPU,
memory or service-side telemetry. It does not satisfy #208 or establish
production tenant isolation. Avoid publishing credentials or raw request data.
