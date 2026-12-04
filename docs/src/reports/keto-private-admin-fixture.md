# Keto private synthetic Admin fixture

This staging-only fixture explores whether a nested delegated Admin check and a synthetic grant can share a SQLite owner transaction. It uses test identities and an internal service binding; it does not authenticate product sessions, execute MaPi management routes, or establish #148 product Admin behavior. The owner is a dedicated proof namespace, not an authority for existing applications. No public route, workers.dev endpoint, or preview URL is configured.

The synthetic policy lets a `Project.admin` be a member of a delegated `Team`. The indexed Keto reactor reads the same owner SQLite graph in the `withOwnerFence` transaction that commits a synthetic grant, audit row, and scoped receipt. The permission adapter checks tenant/project equality for the synthetic caller. The fixture checks denial, nested grant and allow, foreign tenant/project denial, authorized empty list, two pages at a revision and rejection of a stale revision, grant and receipt replay, revoke, immediate fresh denial, and denial of a subsequent mutation without additional grant or audit. Its list and revision model is synthetic. The held admitted-mutation/revoke race is **not** run here; the separate [owner boundary proof](grant-owner-boundary-proof.md) tests that race with a synthetic delegation table, not this Keto evaluator. No hosted observation is claimed by this report.

At base `1d33a6b` and Node 26 with Wrangler 4.165.0, the local service-binding fixture passed initial and restart phases with persistent workerd state. The deployment dry run reported 52,953.97 KiB uncompressed / 10,975.65 KiB gzip and one dedicated SQLite Durable Object binding. Timings emitted by the fixture are observations, not capacity measurements. Rebuild the pinned reactor using `just -f src/experiments/keto-sqlite-do/.justfile reactor` before packaging. From the repository root, with the selected Cloudflare account and appropriate Wrangler permissions:

```sh
npx wrangler deploy --config src/experiments/keto-sqlite-do/admin-fixture/wrangler.jsonc --dry-run
npx wrangler deploy --config src/experiments/keto-sqlite-do/admin-fixture/wrangler.jsonc
node src/experiments/keto-sqlite-do/admin-fixture/smoke.mjs initial
# Redeploy the same artifact, then reuse the emitted run UUID:
npx wrangler deploy --config src/experiments/keto-sqlite-do/admin-fixture/wrangler.jsonc
node src/experiments/keto-sqlite-do/admin-fixture/smoke.mjs redeploy RUN_UUID
```

The caller Worker runs locally on loopback through Wrangler's authenticated remote service binding; never deploy the client. For the automated local restart check, run `node src/experiments/keto-sqlite-do/admin-fixture/test-local.mjs`; it creates and removes temporary state. To run phases separately, set `ADMIN_FIXTURE_LOCAL=1` and `ADMIN_FIXTURE_STATE` to the same temporary directory for both smoke commands. Each UUID names a dedicated synthetic object. Do not use real identities or data. The output's initial and redeploy receipts should match.

Production integration still needs the actual session and CSRF path, target project and principal derived from verified credentials, real Nextgen create/revoke handlers and audit, owner relocation and recovery, held-commit race with the actual evaluator, independent tenant/project authorities, real scoped list semantics, and durable replay semantics. This fixture's synthetic identities and list records cannot establish any of those properties.
