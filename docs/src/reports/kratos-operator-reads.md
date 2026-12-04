# Kratos private operator reads

The private operator candidate projects identity ID, state, schema ID, and timestamps from the organization’s PostgreSQL database. Its named service binding checks the operator grant, the current project route, and the stored database ownership, generation, and schema before releasing a result. The list uses a keyset ordered by timestamp and identity ID. The cursor is bound to the project, organization, and schema. [Implementation and runbook](https://github.com/aRustyDev/MaPi/tree/main/src/workers/kratos/operator)

## Local evidence

The disposable fixture used stock Kratos OSS v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5`, PostgreSQL 17.6 on loopback, and Wrangler 4.165.0 local workerd. The stock database applied all 338 migrations through `20260114175904000000`. The fixture had zero sessions before testing.

| Check | Result |
| --- | --- |
| Private authorization | Workerd allowed list and detail only for the exact reviewed scope and valid fixture credential. A default HTTP fetch returned 404. |
| Pagination and detail | A two-row page followed by a second page returned each of three owned identities once, including the identities without sessions. Tied timestamps retained exact microseconds. An owned detail returned the exact ID. |
| Isolation and projection | The foreign identity and the owned identity with a different schema returned no detail. A different database route returned unavailable. Stale schema versions, foreign cursors, and credentials outside the grant scope failed closed. The returned fields excluded traits and credentials. |
| Dependency failure | The fixture exercised the initial and post-read authorization deadlines and terminated the real PostgreSQL backend while an operator query held its transaction. The interrupted request returned unavailable, and the next request succeeded. |
| Packaging | Both generated configs had workers.dev and previews disabled, had no public routes, and passed Wrangler dry-run. The authority and engine uploads were 5.34 KiB and 195.27 KiB before compression. |

Run the stock database fixture and the named authority test using the [operator runbook](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/operator/README.md).

## Hosted evidence pending

Hosted list and detail still require the approved operator credential, dedicated Hyperdrive role and TLS and cache readback, and the two authoritative project routes. The local fixture used a single database and simulated a foreign database route. Hosted acceptance requires two real tenant bindings and databases with the exact deployed package and schema, including complete pagination and separate detail and projection checks. [Operator milestone #223](https://github.com/aRustyDev/MaPi/issues/223)
