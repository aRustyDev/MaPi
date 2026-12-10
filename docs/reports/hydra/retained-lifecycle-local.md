# Hydra retained candidate: local lifecycle checks

December 4, 2026. These synthetic checks used the uncommitted source and the issuer Wasm identified by the retained candidate manifest (local source: `docs/reports/hydra/retained-candidate.json`), SHA-256 `f4c91e03a98f4dbc4cf216bf547c750eec217fddc9109df483ce1b7fdd84238d`. The issuer source tree was `10c1fbe9636844ac1caaaa9e8dc79bda47c1e78dbf72be4ec945dff155abe817`, the ingress tree `b9d00317d81bfc8c1ce19a76f607c62d22708c9b87f6bb12c5d8a56919b9395e`, and the issuer Wasm `eb027e757685928b278bfc786b9f14e126fb5ecc09f7b7807a2f224cbc9ae289`. Node was 24.22.3, Wrangler 4.165.0, workerd 1.20261118.1, and the compatibility date was `2026-11-18`. No hosted deployment or traffic was involved. The [pair report](retained-pair-provenance.md) records the browser, fault, size and 128-grant cases for this candidate's inputs.

The [schema migration fixture](../../../src/workers/hydra-issuer/schema-upgrade.test.mjs) passed using the same issuer Wasm and current issuer source. It emulated v1 and v2 states, injected failures during each migration, restarted workerd to confirm rollback persisted, retried to v3, preserved an S256 authorization code and signing keys, then exchanged the code and found its access receipt. Empty, malformed and future histories were rejected; a future schema also failed constructor startup without changing recovery state. The expected unsupported-schema errors appeared in Wrangler's log. The fixture uses a test-only issuer subclass and injected session authority; it creates older schema states by modifying a current database. This is not an upgrade from an actual older released Worker.

The [issuer recovery fixture](../../../src/workers/hydra-issuer/issuer-recovery.test.mjs) passed two local workerd restarts with the real issuer constructor and alarm and synthetic mint rows. It checked bounded cleanup, an already-due alarm, re-arming after interrupted cleanup, and a fresh-attested reservation; an unattested legacy namespace kept its reservation pending across restart. Its token preflight is mocked. The separate [settlement fixture](../../../src/workers/hydra-issuer/mint-settlement-workerd.test.mjs) passed a paused old event, fencing of its delayed commit, bounded settlement and cleanup of 129 reservations, neighbor preservation and two workerd restarts. It tests the settlement modules in a fixture rather than Hydra's Wasm. Eight native SQLite tests also passed the fresh-namespace barrier, transaction rollback, exact-grant reuse and bounded-settlement cases.

## Full service-pair restart

The [service-pair fixture](../../../scripts/test-hydra-revocation.mjs) now has a restart mode with an explicit temporary persistent-state directory. It used the retained candidate's Nextgen Wasm and baseline, issuer Wasm, and matching source trees. The test provisioned real Nextgen users and a confidential Hydra client through the application, then revoked one grant while retaining a second grant for the same session. After disposing the local runtime and creating a new one over the same persisted state, it verified the signing keys, real Nextgen session and live grant survived, while the revoked grant stayed closed. It rotated the surviving grant, created a separate Nextgen session, and performed managed form logout of the original session. After a second full workerd restart, it replayed the original session cookie and refresh token: both were rejected, while the separate session's refresh succeeded and its grant stayed open.

The run passed with test source SHA-256 `5b6e4a6d9beb36f240c2ab008d9381f6c860e672d0bad7fe26503bee3e5765b6`, Nextgen test bundle `375bc70c4d388d148cdea6ca7d713dea865f814e8466f80fc0ee9f84ce136b57`, and issuer test bundle `77865d7cb88ba28f0d12fbb6ef4af94f038b4de2bd50476bcd5c5d2e31b73c89`. The fixture uses the deployable Worker entrypoints but rebuilds local test bundles, uses temporary configuration and synthetic secrets, and submits the real Nextgen form directly; it does not test the browser UI during restart. A two-grant smoke of the ordinary revocation branch passed on the same test source. An initial smoke run was invalidated because the test file changed during execution and was repeated from stable source. The earlier [128-grant run](retained-pair-provenance.md) used the previous fixture revision.

With the retained pair available and the lockfile dependencies installed, reproduce this case from the repository root:

```sh
MAPI_HYDRA_TEST_INPUT_DIR=/absolute/protected/candidate \
MAPI_HYDRA_ISSUER_WASM=/absolute/protected/candidate/.mapi/hydra-issuer/issuer.wasm \
MAPI_HYDRA_RESTART_TEST=1 node scripts/test-hydra-revocation.mjs
```

## Remaining limits

The lifecycle fixtures use local persistent files and synthetic identities; they do not prove provider-side live-instance replacement, a deployed old-version drain, independent disaster recovery, or a migration from an actual prior release. Fresh-namespace attestation remains an operator assertion and cannot be inferred from an empty database or a missing Worker. Hosted login, exact deployed versions, asset and binding identity, traffic propagation and hosted fault and restart cases remain unverified. Prototype stays underway.

| Fixture or configuration | SHA-256 |
| --- | --- |
| Schema test | `02480401650c2512798385f480ca0ec36cae92afad3610140a7a9509c3e3bedd` |
| Schema test Worker | `832ec6ea14fe8a7acf7fe575ceca6f395f6cb452b406c9b308cfb7603974a8d8` |
| Schema test config | `3c38ca9a86c3e9d9f5f042db7dc41fb7308b719fdd98af1abe04592b22554d97` |
| Issuer recovery test | `13cbfceeb60ad64e8f906c46f5da29daa5d55a5b9d85eb1d0a02f43d3505640c` |
| Issuer recovery Worker | `e7a4c7fba252c0f6caed63f261520fcdeff34ff479d8e9b3f07e7975dd617361` |
| Issuer recovery config | `d4146981567b7049e9abe3349382bfab724cd2b339756f07a63520b5dcec98a9` |
| Settlement workerd test | `5eda887ba8dba2daf92bdc1b7a2c234fd155f03353eebf1d9a58fc9e4f9080a7` |
| Settlement fixture Worker | `0d9cf09c7a9eba5cb16fb2ae5e018191ca59db8a8d7046f7544f34f3bd97104c` |
