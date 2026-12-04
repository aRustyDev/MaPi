# Kratos prototype browser and session checks

The retained ZITADEL login component drove a real password flow in Chromium against native Kratos v26.2.0. The browser exchanged the successful login for a MaPi session handle in a SQLite Durable Object running in local workerd. The application fixture authorized the handle through a fresh, cookie-based Kratos WhoAmI. A direct Kratos Admin session revoke returned 204, and the first subsequent application request returned 401.

## Results

| Check | Observation |
| --- | --- |
| Browser flow | Chromium exercised create, resume and read, wrong-password retry, successful login and session exchange. The browser initialization request required `Accept: text/html` for the stock 303 redirect. |
| Project scope | The fixture confirmed that both requests with the copied flow cookie reached the second origin. Flow read and submit returned 403, and the foreign submit never reached Kratos. A copied application handle reached the second origin and returned 401. Both origins used one disposable Kratos backend. |
| Missing session and revocation | A browser with no handle received 401. The successful handle was resolved against live WhoAmI before and after direct revocation. This check used the fixture's `/app/session` endpoint. |
| Interrupted submit | The mock adapter test simulates an uncertain submit, fences off the old flow and starts and reads a new one. The live browser check exercises wrong-password retry. |
| Scoped inventory | The separate local workerd fixture verifies durable handles after restart, public self-list exclusion, private identity inventory, pagination, a known zero-session identity, exclusion of foreign scope and removal after direct revocation. Each included candidate gets a fresh WhoAmI read. |

The combined run used macOS arm64, Node 26.14.0, pinned Kratos commit `9d7085948039ffb8960160d4979f71527b5cf4d5` and the repository's `@zitadel/components` 0.7.0 standalone asset. The harness verifies its SHA-256 `4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36`. The SQLite-enabled native binary had SHA-256 `d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4`. An earlier single-origin browser run exercised stock PostgreSQL. The two-origin combined run uses SQLite because a later attempt to start the local PostgreSQL fixture hit a Docker storage error.

## Reproduce

Run from the repository root with Node.js 24 or later, `npm ci` dependencies and Playwright Chromium. The live harness also requires OpenSSL and a checksum-verified native Kratos v26.2.0 binary. Use a SQLite-enabled binary for the command below. The harness generates fixture credentials, assigns loopback ports and cleans up its temporary database and process.

```sh
node src/workers/kratos/browser-adapter.test.mjs
node src/workers/kratos/browser-component.test.mjs
MAPI_KRATOS_STORAGE=sqlite MAPI_KRATOS_BINARY=/path/to/sqlite-enabled-kratos node src/workers/kratos/browser-component-kratos.test.mjs
```

The browser harness also supports `MAPI_KRATOS_STORAGE=postgres` with Docker and the `postgres:17-alpine` image. The session fixture instructions cover the separate run against a native Kratos server and restarting the workerd session store. [Session fixture instructions](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/session-live.md)

## Two isolated project backends

The two-project test starts two separately migrated stock Kratos v26.2.0 SQLite processes with separate cookie secrets. Local workerd seeds both projects and resolves their original HTTPS origins through MaPi's ProjectRegistry and persisted scope bindings. The verified database binding selects each backend for password flows and fresh WhoAmI. The fixture stores the account owner UUID in its private SQLite authority. Before password dispatch it verifies the owner against the selected stock Admin backend, including active state and schema. Both projects use the same identifier with independent UUIDs and passwords. A password from the other project fails in the selected backend. Browser flow state is in memory.

Chromium completes both ZITADEL password sign-ins. On each origin an injected interruption before dispatch leaves the old flow unusable and a fresh flow succeeds. Both origins deny missing sessions. The second origin receives the copied flow and application cookies and denies them. Each inventory contains the exact live session ID and excludes the foreign identity. After revocation in the first database, its first application read returns 401 while the second project returns 200. Advancing the second origin's generation returns 403 with zero backend dispatch.

```sh
MAPI_KRATOS_BINARY=/path/to/sqlite-enabled-kratos node src/workers/kratos/browser-two-project-kratos.test.mjs
```

The run used Node 26.14.0, the checksum-verified SQLite-enabled binary, and the pinned component listed above. Post-submit cleanup is tracked for the pilot. [Unreleased session cleanup](https://github.com/aRustyDev/MaPi/issues/306)

## Verified route and owner admission

A separate local workerd fixture uses the MaPi `ProjectRegistry.reserve`, `activate` and `resolve` methods and persists project bindings in SQLite. It derives the organization, database identifier and schema version from the verified origin and current generation. It covers sibling projects, independent organizations, request-supplied scope fields, missing and pending routes, stale generations, a route change during lookup and persistence after restart.

A second fixture connects that resolver to the browser adapter and session store with synthetic owners and one counted Kratos stand-in. A missing, foreign or stale route or a foreign identifier produced zero password submissions, backend sessions or continuations. The stale route previously had its own valid flow. A valid owner obtained a continuation. A mismatched live identity and a route change during the final owner lookup both denied a continuation after submit. Upstream session creation can precede those denials.

```sh
node src/workers/kratos/prototype-scope-test.mjs
node src/workers/kratos/scoped-browser-test.mjs
```

## Disable and re-enable session race

The local SQLite session store denied a held application authorization and a held admission after an identity was disabled and re-enabled while both WhoAmI reads were pending. Old handles and unconsumed continuations stayed invalid. Repeated lifecycle commands were idempotent. A fresh admission produced the only visible session for that identity. A neighbor in the same project and a session with the same identity ID in the other project stayed active. Separate held list reads denied a revoked requester and omitted a revoked candidate before returning inventory.

The scoped browser workerd fixture also paused a password submission at its WhoAmI check after credential dispatch. A disable and re-enable before release denied the continuation. A fresh flow then succeeded. This fixture uses synthetic upstream responses. The active browser-backed checks use real stock WhoAmI separately.

```sh
npx wrangler dev --config src/workers/kratos/session-test.wrangler.jsonc --ip 127.0.0.1 --port 18977 --local
```

```sh
node src/workers/kratos/session-test.mjs http://127.0.0.1:18977/
node src/workers/kratos/scoped-browser-test.mjs
```

The final local binding check is the fixture's authorization point. Connecting authorized identity changes to stock Kratos, shared organization custody and hosted token release remains pilot work. [Session integration](https://github.com/aRustyDev/MaPi/issues/142)

## Local session inventory routes

On the two-project Chromium fixture, the loopback browser `GET /sessions` uses the registry-resolved scope and current handle. A live WhoAmI accompanied an empty self-list; after a second sign-in for the same identity the list returned the neighbor and excluded the current session. Missing and revoked handles returned 401. Stopping the second native backend while its handle was still active caused both application authentication and the browser inventory to return 503. The test-only internal `GET /identities/{id}/sessions` returned exact scoped IDs across two pages and an empty list for a known zero-session identity and a foreign identity; the browser-facing server returned 404 for that private path. These checks use stock Kratos v26.2.0 with the local SQLite workerd authority, at the revision containing this fixture. The results cover locally admitted MaPi sessions.

## Browser logout replay

In the two-project Chromium fixture, a scoped MaPi handle closes and writes one durable cleanup intent. Stock Kratos processes its browser logout token, and the private Admin read confirms that the expected session is inactive or absent. The fixture discards the first application reply and repeats logout for the same handle. Replay observes completion and the intent count increases by one. Another session for the same identity and the other project's session both remain active. A separate direct Admin revoke still invalidates the targeted neighbor. [Logout reproduction and protocol tests](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/logout-fixture.md)

## Remaining gaps

The local fixture derives scope from MaPi's persisted registry and checks the stored owner against the selected stock Kratos Admin endpoint. It uses in-memory flow storage and loopback application and RPC endpoints. Private staging still requires authorized binding provisioning and connection to the PostgreSQL ownership adapter. Hosted identity lifecycle and token cleanup remain tracked with the staging integration.

The prototype inventory covers sessions consumed by the MaPi authority and filters them with live checks for active state and stored expiry. Broader stock inactive inventory and cursor behavior under concurrent changes remain pilot work. [Browser contract](https://github.com/aRustyDev/MaPi/issues/216) · [Session checks](https://github.com/aRustyDev/MaPi/issues/219) · [Hosted session lifecycle](https://github.com/aRustyDev/MaPi/issues/142) · [Pilot inventory follow-up](https://github.com/aRustyDev/MaPi/issues/330)

## Exact private entry with native Kratos

At the revision containing `private-browser-native.test.mjs`, a disposable
SQLite-backed stock Kratos v26.2.0 and local workerd exercised the actual
`private-browser.mjs` default entry through its service binding. Chromium used
the pinned component to sign in twice to the same synthetic identity. Both
sessions survived a landing-page reload. A stock Admin revoke of the first
session returned 204; its next `/app/session` and landing reload returned 401,
while the neighboring session remained authorized and reloaded successfully.
A missing session also received 401. The fixture seeds local registry, scope
and owner rows; its binding accepts only the fixed private engine origin and a
small allowlist of public Kratos paths, then forwards to the disposable local
server. It does not exercise hosted owner provisioning or #142's Hydra race.

The run used Node 26.14.0 on macOS arm64, the component and native binary
hashes listed above, and an isolated temporary database and workerd state.
The test checks the binary hash and version before starting Kratos:

```sh
MAPI_KRATOS_BINARY=/path/to/sqlite-enabled-kratos node src/workers/kratos/private-browser-native.test.mjs
```

The exact-entry test exposed that the landing page's content security policy
blocked same-origin session requests; this revision permits same-origin
connections. Hosted composition and the remaining approved journeys remain
open under [#143](https://github.com/aRustyDev/MaPi/issues/143).
