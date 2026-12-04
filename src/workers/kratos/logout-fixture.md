# Local browser logout fixture

This prototype uses an opaque scoped handle. A SQLite Durable Object deletes its binding and inserts one cleanup intent in the same transaction. A retry can finish pending upstream cleanup or observe its completion; the cookie is removed from the intent when cleanup completes. Admission, trusted project routing, client cookie clearing, garbage collection and automatic retry scheduling are outside this fixture. A `pending` result means only that local closure and an intent are durable, not that Kratos cleanup completed.

The separate stock browser cleanup adapter checks the session ID through WhoAmI, obtains a browser logout token, calls the logout endpoint on the configured origin, and confirms a subsequent 401. Its protocol test uses a synthetic service and does not establish native Kratos behavior.

Run the synthetic tests with installed dependencies and dedicated loopback port 18979:

```sh
XDG_CONFIG_HOME=/tmp/mapi-logout-config npx wrangler dev --config src/workers/kratos/logout-test.wrangler.jsonc --ip 127.0.0.1 --port 18979 --persist-to /tmp/mapi-logout-fixture --log-level error
node src/workers/kratos/logout-test.mjs http://127.0.0.1:18979/
node src/workers/kratos/logout-kratos.test.mjs
```

The workerd fixture covers a lost cleanup response and replay, failure and retry, a held live WhoAmI across local closure, concurrently completing cleanup, and unaffected same-project and foreign-project handles. It uses synthetic sessions only; no deployment is involved.
