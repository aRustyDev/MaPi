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
