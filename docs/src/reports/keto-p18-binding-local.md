# Keto P18 local binding and access observation

## Scope and result

This local-only candidate starts from `b2f74c1dc9b75f7e1c07c048c2d9908f3d932ea4`,
the PR #708 head. It wraps the synthetic scoped handler in a separate local
observer, assigns an opaque attempt identifier in the runner, intercepts
`getByName` and the fixture's `check` and `observedCheck` calls, and records
their object IDs in a separate SQLite Durable Object. The runner stops the
runtime, opens the observer and graph files read-only, and checks the physical
graph file identity against the independently derived expected local graph ID.
It rejects a scoped request missing its observer attempt reference.

An owner run on 23 December 2026 passed 17 focused Node tests and the local
baseline. The baseline recorded 12 decisions, 12 ingress events, 16 graph
events, eight graph-journal rows, 13 access-observer records including the
malformed request, and 12 bounded metric samples. It rejected all eight
equal-count cross-database trace swaps applied to its actual journal readback.
The synthetic pre-denial-read control exited 1 with `access before scope
denial`; the synthetic wrong-graph control exited 1 with `observer access
mismatch`. These failure exits are expected. The earlier 512-callback cap,
per-attempt query profile, parser checks, and literal marker scan remain active.

## Reproduction and custody

Use the digest-matched local artifacts and locked cached dependencies, a clean
temporary home and scratch directory, and an OS-enforced loopback-only network
policy. Keep `CLOUDFLARE_CF_FETCH_ENABLED=false`,
`CLOUDFLARE_TELEMETRY_DISABLED=1`, `WRANGLER_SEND_METRICS=false` and
`X_LOCAL_OBSERVABILITY=false`. With the repository root as the working directory:

```sh
node --test src/experiments/keto-sqlite-do/scoped-independent-witness.test.mjs src/experiments/keto-sqlite-do/scoped-record-parser.test.mjs src/experiments/keto-sqlite-do/scoped-witness.test.mjs src/experiments/keto-sqlite-do/scoped-observation.test.mjs worker/permission-adapter.test.js
node src/experiments/keto-sqlite-do/test-scoped-local.mjs baseline
node src/experiments/keto-sqlite-do/test-scoped-local.mjs pre-denial  # expected exit 1
node src/experiments/keto-sqlite-do/test-scoped-local.mjs misroute    # expected exit 1
```

The owner used Node 26.14.0, Wrangler 4.165.0, reactor SHA-256
`dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf`
and policy SHA-256
`638c36bb7a8f8e107bbf8eaf7cdd61f2fd443a3e896b41f82e037d32b09255a0`.
The final three runs used `env -i`, an isolated home and temporary directory,
and an OS sandbox allowing outbound connections only to loopback. The runner
removed its fixture state after closing the child. The owner found no remaining
fixture files or matching Wrangler/workerd process and removed the isolated
home. The source checkout, copied ignored artifacts and dependency symlink are
retained for review. Earlier resources and #708 were not modified.

## Limits and remaining holds

The outer observer is local code in the same Worker runtime and intercepts only
calls routed through its wrapped namespace. It does not independently observe
SQL inside a graph, possible alternate bindings, asynchronous work after handler
return, a compromised observer, or production authentication. The graph-side
query counter counts completed reads, not every attempted SQL statement. The
local ID-to-file mapping and wrapper canary controls require independent review.
Literal marker absence is not comprehensive redaction, and the native local
collector remains disabled. There is no native tracing, loss-aware metrics sink,
provider, deployed, or hosted evidence. Keep KET-P-18, native cancellation,
final-release, D3 and hosted holds open pending their respective evidence.

The owner results above have not been independently reproduced. No tracker or
stage coverage was changed.
