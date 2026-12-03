# Keto PostgreSQL Check oracle

## Scope and environment

This bounded #203 fixture exercises native Keto Community v26.2.0 at
`e4393662cd2e744deeb79de77669e07b6ccf51f3` against a disposable local
`postgres:15.7-alpine` container. It uses the source archive and native binary
from the [SQLite experiment](keto-sqlite-do-poc.md), including archive SHA-256
`f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c`,
binary SHA-256 `504615d68b8f933ec84d7fe05c4290797bb7141f9ee10e6c526f75d6bc9b19d8`
and upstream policy SHA-256
`005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`.
The checked run used macOS arm64, Node 26.14.0, Go 1.26.9 and Docker 29.8.2.
Keto applied its PostgreSQL migrations through `20230228091200000000`.

## Result

The fixture seeded a direct `File/design#owners` relation for synthetic user
Bob and checked that object and a missing object. The raw GET and POST calls to
both `/relation-tuples/check` and `/relation-tuples/check/openapi` returned
200 with `allowed: true` for the grant. For the missing object, the first path
returned 403 with `allowed: false` and the OpenAPI path returned 200 with
`allowed: false`. The generated Go client returned the same allow and deny
booleans on its POST OpenAPI Check. GET subject-set queries required all three
`subject_set.*` parameters, including an empty relation; omitting that parameter
returned 400 in the initial manual investigation; that case is not replayed
by the fixture. Redirect following was disabled.

Run `just -f src/experiments/keto-postgres-oracle/.justfile verify` from the
repository root to rebuild the pinned native oracle and rerun the fixture. The checked test used
an already built pinned native binary and local source cache, rather than
rebuilding the oracle during this run. Container and temporary database were
removed on exit.

## Gaps

This is partial #203 evidence. Route variants, mutation round trips, list
pagination and cursor behavior, bounds, invalid inputs and normalized response
goldens still require coverage. It does not test a hosted PostgreSQL deployment,
a candidate Worker or the private project-scoped OPL adapter required by #205,
and it is not an adoption decision.
