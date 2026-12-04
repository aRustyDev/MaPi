# Private Talos staging key control

This Worker issues, rotates and revokes disposable keys for the two MaPi
machine-ingress staging projects. Its named `FixtureKeys` binding is reserved for
the qualification caller. The Worker has no HTTP control routes or public
targets. The MaPi app binds only to the separate Talos machine verifier.

The `staging` config binds to the existing private Talos staging namespace. The
target must be running the audited lifecycle RPCs from [PR #305](https://github.com/aRustyDev/MaPi/pull/305)
or a later reviewed revision. Set the `TALOS_MACHINE_FIXTURES` secret to the two
bootstrapped synthetic records containing `projectId`, `tenantId`, and
`principalId`. The IDs must be distinct. The control uses the actual MaPi
project IDs to select Durable Objects and supplies its own scoped audit
principal. The callers cannot override project, actor, TTL, scopes or paths.

| RPC input | Result |
| --- | --- |
| `issue({fixture, kind, requestId})` | Fixture index 0 or 1, a unique UUID and `allowed`, `wrong-scope` or `ungranted`. Success is 201 with a key ID and a fresh secret. A matching replay returns only the key ID. |
| `rotate({fixture, keyId})` | Success is 201 with the replacement ID and secret. |
| `revoke({fixture, keyId})` | Success is 204. A duplicate reports conflict. |

Dry-run the deployable control and loopback caller separately:

```sh
node --test src/workers/talos/staging-keys/control.test.mjs
npx wrangler deploy --config src/workers/talos/staging-keys/wrangler.jsonc --env staging --dry-run
npx wrangler deploy --config src/workers/talos/staging-keys/wrangler.loopback.jsonc --dry-run
```

For authorized synthetic staging, deploy the control with `--secrets-file`
pointing to a protected JSON file containing `TALOS_MACHINE_FIXTURES`. For the
loopback caller, store a fresh random `TALOS_FIXTURE_LOOPBACK_TOKEN` in a
mode-0600 file and run:

```sh
npx wrangler dev --config src/workers/talos/staging-keys/wrangler.loopback.jsonc \
  --env-file "$TALOS_FIXTURE_LOOPBACK_ENV_FILE" --ip 127.0.0.1 --port 8791 --inspector-port 0
```

The loopback caller accepts only authenticated POST requests to `/issue`,
`/rotate` and `/revoke`. Keep returned keys and request IDs private, and revoke
disposable keys at the end of the run. The caller exists only for localhost
development. Do not deploy it.
