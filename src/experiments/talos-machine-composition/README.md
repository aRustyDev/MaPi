# Local Talos machine composition

This synthetic-only experiment asks whether the exact private machine project-status adapter can run through the real MaPi project registry and owner, private Talos named verification entrypoint, and Keto SQLite/OPL permission binding. Its Worker wraps the actual MaPi app and forwards the machine route to its normal entry point. The harness explicitly enables `MAPI_MACHINE_ENABLED=1` only in its disposable local fixture. Fixture control endpoints are unauthenticated synthetic test controls: **never deploy this Worker or expose it outside loopback**.

Prerequisites are Node 24+, Go 1.26.9, Wrangler, `just`, cached source/module dependencies or network access for the pinned builds. From the repository root:

```sh
npm ci
npm run build
npm run baseline
just -f src/experiments/talos-poc/.justfile build
just -f src/experiments/keto-sqlite-do/.justfile reactor
node src/experiments/talos-machine-composition/test-local.mjs
```

The harness creates a temporary Wrangler configuration, isolated storage, fresh synthetic keys and an ephemeral operator token. It binds only on loopback and removes its temporary state. It first checks the default-disabled route and enabled denials on an unregistered configured origin without creating a project reservation. It then provisions two project owners, maps their returned registry IDs to two synthetic tenants, issues Talos keys, grants the synthetic `Project.read` Keto policy, and sends the actual route. It checks two allows; wrong-project, wrong-scope, ungranted, mixed-credential and Admin cases; then pauses a request from the real owner in the private `HeldTalosMachine` wrapper immediately before the live Talos generation check, acknowledges a real Talos revoke, and checks both a new and held request deny. A fixture counter increments only after the owner returns an allowed status read. The harness compares the real application owners' project, user and event counts before and after the request matrix; these counts are a limited observation, not an exhaustive database mutation audit.

Expected output is `Actual MaPi owner, Talos verification and Keto OPL passed the local scoped and held-revocation cases.` See the [candidate report](../../../docs/src/reports/talos-machine-route.md) for the authorization matrix and limitations. This is not hosted evidence, a deployed product policy, or proof that cross-owner revocation and read are atomic.

The harness starts a separate local wrapper Worker and binds it to the real Talos named entrypoint. After project bootstrap it restarts workerd with an exactly two-project synthetic scope in the temporary config; the fixture control routes are loopback-only and must never be deployed. The wrapper is the unchanged production qualification fixture, not a test double.

The fixture also marks an active owner with a synthetic move ID. It checks that a machine read succeeds through the read-only registry recheck, then changes that ID while the final Talos generation check is held. The resumed request must return unavailable without completing a status read. This simulates local fence changes; it is not a hosted relocation or cross-object atomicity proof.

The fixture enables `MAPI_MACHINE_EVIDENCE=1` for the two provisioned owners and
the registry. The owner counts actual entries into the status handler after
the generation and route fences. Read-only snapshots capture that count, the
owner event count, connection change counters and schema digests. Matching boot
IDs are required for a comparison. The test distinguishes the deliberate
fixture fence writes from machine requests and compares state again before and
after releasing a stale request.

For later hosted qualification, use a distinct private application and owner namespace bound to the named wrapper, with a separately trusted control relay and the scoped real Talos control. Supply the two known synthetic IDs through the wrapper's protected scope secret. The local fixture's HTTP controls are not hosted glue. A private, scoped owner-evidence reader must be reviewed separately; its ability to observe must not expose an app test endpoint. Hosted execution remains gated by #195 and #205 and must record deployed versions and binding targets.

To exercise the optional admission timing logs, run `node src/experiments/talos-machine-composition/test-local.mjs --timing-sample`. The scoped local fixture checks the redacted ingress and final-generation events during the usual matrix and a 60-request sample at 3/s. The output reports local stage p95s and the generation p95 separately. The synthetic Keto, tenant, and owner fixture costs differ from the hosted profile.
