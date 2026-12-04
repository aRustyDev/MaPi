# Keto D2 local indexed read-cap handoff

## Checkpoint

- Worktree `/private/tmp/mapi-keto-d2-read-bound`, branch `codex/keto-d2-read-bound`, clean starting revision `ca2b4b1f9241d16628d8d359969f3d7a0ca97096`. This is the reviewed D1 merge.
- D2 stage instructions at `e4661b7604a277b8fbdf302f48493eba7a6edf1a`. The [D1 handoff](keto-d1-c73b75d.md) records the indexed route, local topology, and cold-control schedule.
- Fixture alias `keto-d2-local`. Use the indexed graph Worker under `src/experiments/keto-sqlite-do/wrangler.staging.jsonc` only with `wrangler dev --local`, loopback, and a fresh temporary SQLite directory. The configuration has no service bindings.
- Pending edits cover the fixed-case runner, its local recipe, and this report. Record ordinary evidence in `.mapi/keto-d2-evidence/bounded.json` and the early-stop case in `.mapi/keto-d2-evidence/baseline-only.json`.
- Next case is to verify the two seeded objects and the first independent cold decision, then run the single bounded request alongside one cold check.

## Declared case

The fixed local fixture uses the existing single-query indexed reader limit
of 100 rows. The bounding case uses the documented 101 matching synthetic
parent relationships. The second graph uses three tuples for a known nested
allow of the identical subject, resource, and action. Both graph selectors
are run-scoped and resolve to distinct SQLite owners. The cold fixture uses
the D1 cadence of at most one check per second. No more than two checks are
in flight and no request is retried.

Require an empty HTTP 503 for the bounded check and an HTTP 200 allow
from the cold graph before, during, and after the bounded request. Compare
the complete tuple and receipt rows through read-only SQLite inspection.
Stop issuing requests after an unexpected response or protected state change
and retain each response already observed. The baseline-only case exercises
a stop after the first cold read and requires the partial file to survive
without a bounded request or a further cold check.


## Verified local result

Both recipes ran at clean implementation SHA
`939f53753f25a7e972b9b46ee6895f2e93bd3cd3` with Node 26.14.0 and
Wrangler 4.165.0. The D1-built graph artifacts were reused after checking
that the graph, reactor, reader, build script, and lockfile inputs were
unchanged from the D1 base.

| Observation | Bounded case | Baseline-only stop |
| --- | --- | --- |
| Seed acknowledgments | Two empty HTTP 204 responses | Two empty HTTP 204 responses |
| Cold before | HTTP 200 allow | HTTP 200 allow |
| Fixed read-cap check | Empty HTTP 503 | No additional request |
| Cold during | HTTP 200 allow with overlapping client request windows | No additional request |
| Cold after | HTTP 200 allow | No additional request |
| Durable tuple row differences | 0 | 0 |
| Durable receipt row differences | 0 | 0 |
| Stop reason | Fixed case completed | Controlled stop after the cold baseline |

The bounded check completed in 76.70 ms at the client. The three cold
checks completed in 241.95, 141.01, and 72.49 ms. These timings describe
individual local fixture requests. The runner checked both SQLite objects
after the cold baseline, after the request pair, and after the final cold
check. It stores only response status, body length, decision, timing, and
row difference counts. Both evidence files survived the local Worker stop
and SQLite scratch cleanup. The indexed graph route has no product Admin
mutation or audit endpoint.

| Artifact | SHA-256 |
| --- | --- |
| Keto reactor Wasm | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Generated graph policy module | `638c36bb7a8f8e107bbf8eaf7cdd61f2fd443a3e896b41f82e037d32b09255a0` |

The nine D1 scheduler and adapter tests and the mdBook link check also
passed. The local result is ready for independent review. The separate
same-candidate hosted bounded response, cold-control result, and capacity
telemetry remain pending for [#208](https://github.com/aRustyDev/MaPi/issues/208).
