# Cloudflare references for Kratos

## Runtime and hosting

The selected candidate is a private Workers/Wasm engine with independently scoped ingress, operator and browser bindings. The native password verifier is a private component with unchanged stock Argon2 parameters. Record complete upload bytes, upload startup, exact version and deployment identifiers, route state and all applicable bindings. The MaPi envelope is 55 MiB and 750 ms. The provider's limits are a separate requirement. [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Common private staging build evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#common-engine-build-in-private-staging)

## Data and authority

Use cache-disabled Hyperdrive for authoritative identity and session state. Verify hostname, provider CA, origin and roles on both dedicated databases. Track pool behavior independently of application SQL timing. Store fence state and cleanup intent in the appropriate Durable Object. Avoid any eventual cache on a revocation decision. [Hyperdrive query caching](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/) · [Hyperdrive analytics](https://developers.cloudflare.com/hyperdrive/observability/metrics/) · [Kratos conversion map](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/conversion-map.md)

## Observability

Provider invocation memory percentiles describe sampled isolate measurements. They do not establish an exact peak or exhaustive coverage. A version-filtered exceededMemory observation is a failure for that candidate. Reconcile client arrivals, provider versions, script and window, resource outcomes and expected event coverage separately. [Cloudflare memory metrics](https://developers.cloudflare.com/changelog/post/2026-06-30-memory-usage-metrics/) · [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md) · [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)

## Faults and queueing

Exercise hosted unavailability with an approved isolated origin and independently pinned neighbor. Keep durable courier state in PostgreSQL and opaque delivery wakeups in Queues. Bound the reconciliation scan. [Cloudflare Queue delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) · [Kratos outage and isolated origin runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md) · [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
