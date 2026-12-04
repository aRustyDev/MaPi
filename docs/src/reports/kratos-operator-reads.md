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

## Hosted evidence

On December 4, 2026, the private operator smoke ran through two named service bindings in Woven. Each lane used its own Stage A registry, operator authority, dedicated PostgreSQL role, and cache-disabled Hyperdrive configuration with hostname-verified TLS and a pinned CA. Cloudflare confirmed workers.dev and preview URLs were disabled, custom-domain lists were empty, and these versions were serving 100% before and after the smoke.

| Lane and Worker | Active version | Deployment |
| --- | --- | --- |
| Primary authority | `00302fc7-6382-4304-89b5-fd6e595cf6c0` | `417b3a6b-e779-4a3b-b26c-6108448d3457` |
| Primary engine | `97488bdf-f770-4ecb-9721-bfaf036d6b6f` | `0cc022ac-0cb2-4e23-a34f-2d3f0be66b64` |
| Secondary authority | `524381e0-e723-4603-b037-300850a675d7` | `323ced7c-dce2-4d7f-ba92-8cb38d1befdf` |
| Secondary engine | `a429e078-a7b4-413c-a4f6-24f71a9f2e1c` | `af242b97-946a-419a-bc45-323543115cac` |

Each database contained four scoped fixture identities and zero sessions. The first two identities shared the same microsecond timestamp, the third was newer, and the fourth used a different schema. Each two-row first page and one-row final page contained the expected identities in order. Detail returned the exact permitted identity. Missing, foreign-tenant and wrong-schema identities yielded no detail, and foreign credentials and cursors were rejected. The returned rows had only the approved ID, state, schema ID and timestamp fields.

The smoke used runner revision `f8b787adac1c798307e7d0ae52781023d0448d2e`. It authenticated the loopback proxy before sending each test credential. After targeted cleanup, both lists were empty and former fixture IDs yielded no detail. Independent PostgreSQL queries verified zero remaining identities, sessions and ownership rows in either database. The restricted roles denied reads of identity traits and password credential configuration. [Runner and setup](https://github.com/aRustyDev/MaPi/pull/432) · [Operator milestone #223](https://github.com/aRustyDev/MaPi/issues/223)
