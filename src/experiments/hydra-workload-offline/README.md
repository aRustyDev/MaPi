# Hydra runtime workload preparation

The experiment checks whether a deterministic offline schedule and redacted observation format can represent the approved #135 workload and flag missing or out-of-budget observations. It uses Node 24 or later and built-in modules. It performs no network I/O and requires no Worker, Wrangler configuration or credentials. [H18 preparation report](../../../docs/src/reports/hydra-h18-workload-preparation.md) · [Approved workload](https://github.com/aRustyDev/MaPi/issues/135#approved-staging-workload)

From the repository root, run these commands.

```sh
node src/experiments/hydra-workload-offline/workload.mjs plan
node src/experiments/hydra-workload-offline/workload.mjs demo
node --test src/experiments/hydra-workload-offline/workload.test.mjs
```

`plan` emits 97 labeled observations in seven ordered phases. Each mixed phase contains 20 total observations alternating discovery and JWKS. Start the members of a batch together and finish them before the next batch. Batch execution and timing are for the future authorized collector to verify. `demo` scores 97 in-memory synthetic rows and returns `workloadChecksPassed: true`.

`node src/experiments/hydra-workload-offline/workload.mjs score /absolute/path/observations.json` evaluates an offline JSON file. Give each observation its exact schedule ID. Use `synthetic` for fixture scope and `hosted-staging` for redacted hosted observations collected under an approved runbook. The following one-row example is deliberately incomplete and returns a nonzero exit.

```json
{
  "format": "mapi-hydra-runtime-observations-v1",
  "scope": "synthetic",
  "confirmedMemoryResets": null,
  "uploadBytes": { "app": 54000000, "issuer": 57000000 },
  "observations": [
    { "id": "first-discovery/1", "outcome": "success", "elapsedMs": 3300 }
  ]
}
```

Use finite, nonnegative elapsed milliseconds from a client monotonic clock. Supported outcomes are `success`, `http-error`, `transport-error` and `canceled`. A valid success has the expected protocol response verified by the collector. With 12 samples, nearest-rank p95 uses the 12th ordered value. An incomplete or unsuccessful latency phase has an unavailable percentile. Use `null` for an unverified upload byte bound or reset count. Enter zero resets only when the checked scope has complete outcome evidence. Enter verified uncompressed bytes, with a conservative upper bound for a rounded report. The scorer rejects a bound at exactly 55 MiB.

Keep the candidate identity, timing windows, outcome coverage, configuration and case witnesses in the linked run receipt. The scorer computes workload checks and does not authenticate the provenance of an input file. [Evidence and incident checklist](../../../docs/src/reports/hydra-h18-workload-preparation.md#runtime-evidence-and-incident-checklist)
