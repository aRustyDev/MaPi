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

Use the `run` value emitted by the initial JSON result as `RUN_UUID`. It names synthetic objects in the fixed graph. The initial sequence checks deny, nested grant and allow, revoke acknowledgment, and the first fresh deny. The second checks the same state after redeployment and repeats grant/revoke. Printed elapsed times include the local remote-binding proxy and are not hosted service-only latency measurements. Each run retains two structural tuples in the dedicated graph; the proof has a 100-tuple limit, so this is not a load test. A failed run is not evidence of persistence or privacy.

See [remote bindings](https://developers.cloudflare.com/workers/local-development/#remote-bindings) and [service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/).
