# Local browser logout fixture

This prototype uses an opaque scoped handle. A SQLite Durable Object deletes its binding and inserts one cleanup intent in the same transaction. A retry can finish pending upstream cleanup or observe its completion; the cookie is removed from the intent when cleanup completes. Admission, trusted project routing, client cookie clearing, garbage collection and automatic retry scheduling are outside this fixture. A `pending` result confirms durable local closure and leaves Kratos cleanup eligible for retry.

The separate stock browser cleanup adapter checks the session ID through WhoAmI, obtains a browser logout token, calls the browser logout endpoint on the configured origin, and checks for a 204 receipt. The adapter requires an independent private Admin session lookup showing the expected session inactive or absent before completion. The protocol test uses a synthetic service.

Run the synthetic tests with installed dependencies and dedicated loopback port 18979:

```sh
XDG_CONFIG_HOME=/tmp/mapi-logout-config npx wrangler dev --config src/workers/kratos/logout-test.wrangler.jsonc --ip 127.0.0.1 --port 18979 --persist-to /tmp/mapi-logout-fixture --log-level error
node src/workers/kratos/logout-test.mjs http://127.0.0.1:18979/
node src/workers/kratos/logout-kratos.test.mjs
```

The workerd fixture covers a lost cleanup response and replay, failure and retry, a held live WhoAmI across local closure, concurrently completing cleanup, and unaffected same-project and foreign-project handles. It uses synthetic sessions only; no deployment is involved.

The native two-project Chromium fixture also exercises logout, a lost application reply and replay with one intent, independent Admin state, a same-project neighbor and a foreign project, and direct Admin revocation. Run `MAPI_KRATOS_BINARY=/path/to/verified/sqlite-enabled-kratos node src/workers/kratos/browser-two-project-kratos.test.mjs`. The test passed locally with stock Kratos v26.2.0, two disposable SQLite databases, workerd and Chromium.

The private Stage A browser uses the same authority in `SessionStore` and submits the stock browser logout after checking the exact session through WhoAmI. A stock 204 is the completion receipt; if submission is ambiguous, the durable intent remains pending because Stage A does not expose an Admin read for reconciliation. The private browser returns 503 for pending cleanup and retains the handle for retry, while the local binding remains closed. Automatic retry and reconciliation remain future work.

`node src/workers/kratos/private-browser-native.test.mjs` exercises the exact private entry with pinned ZITADEL UI, stock Kratos, workerd and Chromium. Its independent local Admin reads check the selected session and its neighbor. `stage-a-browser-driver.mjs` is the separately guarded synthetic staging proof; running the local fixture does not touch staging.
