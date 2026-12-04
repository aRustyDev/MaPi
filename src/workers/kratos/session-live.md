# Local stock Kratos session fixture

This disposable fixture uses stock Kratos v26.2.0, a local PostgreSQL container, and Wrangler's local SQLite Durable Object. It uses synthetic API session tokens to exercise private WhoAmI; the fixture HTTP endpoint accepts credentials and scope solely for testing. It does not prove browser-cookie admission, production service routing, or identity fencing.

From the repository root, use a checksum-verified stock binary, Node, Docker, and installed Wrangler. These commands use dedicated loopback ports 19333, 19334 and 18978. Ensure they are free, and do not run against an existing database. Fixture credentials are disposable.

```sh
mkdir -p /private/tmp/kratos-session-live
python3 - <<'PY'
p = 'src/experiments/kratos-workers-poc/kratos.yml'
s = open(p).read().replace('0.0.0.0','127.0.0.1').replace('4433','19333').replace('4434','19334').replace('4455','19335')
s = s.replace('  public:\n    host:', '  public:\n    port: 19333\n    host:').replace('  admin:\n    host:', '  admin:\n    port: 19334\n    host:')
s = s.replace('/etc/kratos/identity.schema.json', __import__('os').path.abspath('src/experiments/kratos-workers-poc/identity.schema.json'))
open('/private/tmp/kratos-session-live/config.yml','w').write(s)
PY
docker run -d --rm --name mapi-kratos-session-219-pg -e POSTGRES_PASSWORD=fixture-secret -e POSTGRES_USER=kratos -e POSTGRES_DB=kratos -p 127.0.0.1::5432 postgres:17-alpine
# Wait for docker exec mapi-kratos-session-219-pg pg_isready -U kratos to succeed.
# Substitute the dynamically assigned port from docker port mapi-kratos-session-219-pg 5432.
export DSN='postgres://kratos:fixture-secret@127.0.0.1:PORT/kratos?sslmode=disable'
export SECRETS_COOKIE='fixture-only-cookie-secret-32-characters'
export SECRETS_CIPHER='0123456789abcdef0123456789abcdef'
export KRATOS=/path/to/checksum-verified/kratos
"$KRATOS" migrate sql -c /private/tmp/kratos-session-live/config.yml -e --yes
"$KRATOS" serve -c /private/tmp/kratos-session-live/config.yml --dev --sqa-opt-out
```

In a second terminal, start the Worker, then run the create phase in a third terminal:

```sh
npx wrangler dev --config src/workers/kratos/session-live.wrangler.jsonc --ip 127.0.0.1 --port 18978 --persist-to /private/tmp/kratos-session-live/do --var KRATOS_ORIGIN:http://127.0.0.1:19333 --log-level error
node src/workers/kratos/session-live-test.mjs create
```

Stop and restart Wrangler with the identical command and persistence directory, then run `node src/workers/kratos/session-live-test.mjs verify`. The verify phase reads the persisted handle, revokes its Kratos session directly, checks the next WhoAmI denial, and checks a neighboring session remains active. Stop both servers and run `docker stop mapi-kratos-session-219-pg`; delete `/private/tmp/kratos-session-live` after the test. The directory contains synthetic bearer handles and must be kept private.

The same procedure can use a checksum-verified **SQLite-enabled** stock Kratos binary without Docker. Set `DSN='sqlite:///private/tmp/kratos-session-live/kratos.sqlite?_fk=true'`, skip the Docker commands, and run the migration and serve steps above. The stock binary must contain the SQLite driver; the ordinary release binary used in the PostgreSQL run did not.

The create and verify phases also check public self-list exclusion, private identity inventory, a two-page traversal, a known zero-session identity, cross-project exclusion, and removal of a directly revoked session. The inventory includes only sessions whose continuation has been consumed by this authority; it is not a complete stock Kratos session inventory. Its filters use stored expiry and fresh active WhoAmI reads, not a general inactive-session filter. It does not prove disable/re-enable fencing or a race-free snapshot across pagination.
