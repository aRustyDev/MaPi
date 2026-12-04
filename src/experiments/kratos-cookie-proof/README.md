# Pinned Kratos cookie digest prototype

This local-only prototype decodes the configured session cookie using the Gorilla cookie store pinned by Kratos v26.2.0 (`9d7085948039ffb8960160d4979f71527b5cf4d5`). It pairs each ordered session secret with its SHA-256 digest as the encryption key, retains the default decoder age for nonpersistent cookies, and applies the configured lifespan for persistent cookies. It returns only SHA-256 of the verified nonempty string token. The caller must provide the trusted project's exact name, ordered keys and persistence profile, and must independently compare the digest with current authoritative session state. A valid cookie alone does not establish a live session. Duplicate cookie names fail closed. As conservative prototype limits, empty keys and persistent lifespans outside 1 through 2,147,483,647 whole seconds are rejected; these guards are not a claim about all stock configuration profiles. Fractional lifespans are truncated to whole seconds using integer arithmetic. Direct `New` avoids Gorilla's request-local session cache reusing a different store's result.

With Docker, Go 1.26.9, a pinned Kratos checkout and its checksum-verified stock binary:

```sh
bash src/experiments/kratos-cookie-proof/test.sh /path/to/kratos-source /path/to/stock-kratos
```

The fixture uses a disposable stock-migrated local PostgreSQL database and synthetic secrets. The pinned registry's actual cookie manager creates the oracle cookies; the standalone prototype checks rotation, foreign keys, tampering, duplicate and wrong names, token types, changed-token digests, and short persistent/nonpersistent age behavior. This is not an end-to-end browser-issued cookie test, a Wasm size measurement, or a deployed authority. No route or existing authentication path is changed.

## Private Worker-compatible bridge

The unbound `worker/` prototype compiles the same codec to js/wasm and exposes only the named `KratosCookieDigest.verify` RPC. It accepts a caller-supplied scope that the caller must already have resolved and authorized, checks its configured project, organization, database, origin, owner, generation and schema, and returns only a verified token digest or a typed invalid/unavailable result. The default Worker fetch returns 404. Nothing wires or deploys this entrypoint; it cannot establish session liveness, identity state or AAL. A caller must fall back to the existing authoritative WhoAmI path for unavailable, invalid or unsupported profiles.

`stage-nonpersistent-v1` accepts only `ory_kratos_session` and nonpersistent decoding, matching the current staged engine's default profile. Its ordered `KRATOS_COOKIE_KEYS` must be supplied as a private JSON-array secret matching the deployed `secrets.cookie`; the current staged engine passes a single `KRATOS_SECRET` as that array. The bridge never reads a vault or provisions these values. Key ordering supports rotation, but any future custom name or persistent profile requires separate validation. Secret configuration and per-call inputs must never be sent over public ingress or logged.

Build locally with `bash src/experiments/kratos-cookie-proof/worker/build.sh /path/to/pinned-kratos /private/tmp/cookie-build`, then run `node src/experiments/kratos-cookie-proof/worker/test.mjs /private/tmp/cookie-build` with repository dependencies. The local workerd test uses a synthetic Gorilla-generated cookie, checks rotated and foreign keys, tampering, duplicate names, wrong scope and unsupported profile, and verifies only the digest is returned. The earlier stock RegistryDefault oracle independently verifies the same cookie construction. Run `node src/experiments/kratos-cookie-proof/worker/stock-browser.test.mjs /private/tmp/cookie-build /path/to/stock-kratos` to exercise the named workerd binding against two synthetic native stock browser-flow cookies. The test independently hashes each stock SQLite session token, checks both digests, and rejects a tampered cookie and a foreign key. The output directory also contains a local-only synthetic cookie fixture executable; do not include it in a deployment package.

## Private staging package preparation

`worker/prepare-private.mjs` produces a route-free package for the named
`KratosCookieDigest` entrypoint under the fixed Worker name
`mapi-kratos-staging-cookie-digest-227`. It copies only `worker.mjs`,
`wasm_exec.js` and `cookie.wasm`; the synthetic `cookie-fixture` executable is
not packaged. The generated Wrangler config disables workers.dev and preview
URLs, declares no routes, and requires the `KRATOS_COOKIE_KEYS` Worker secret
without setting its value. Its non-secret vars are the fixed cookie name,
`stage-nonpersistent-v1` profile, and the exact reviewed eight-field
`COOKIE_SCOPE`. The browser binding and live-session reader are separate
prerequisites and are not created or changed here.

Prepare an owner-only JSON pin with `confirmation` equal to
`private-kratos-cookie-digest-227`, an explicit lowercase 32-hex `account`,
`kratos` equal to `9d7085948039ffb8960160d4979f71527b5cf4d5`, the reviewed
`scope` object, and a `sha256` object containing exact lowercase digests for
all three packaged files. The pin must be independently reviewed against the
specific build; matching a supplied digest alone does not prove source
provenance. The generator also requires `worker.mjs` to match the checked-in
bridge, requires a valid Wasm header, and refuses an existing output directory.
No cookie key or credential belongs in this pin or the output directory.

```sh
node src/experiments/kratos-cookie-proof/worker/prepare-private.mjs /absolute/private/cookie-build /absolute/new/private-package /absolute/private/pin.json
node src/experiments/kratos-cookie-proof/worker/prepare-private.test.mjs /absolute/private/cookie-build
```

The generator writes `wrangler.json` and a digest/size manifest beside the
runtime modules. It does not deploy, set secrets, or verify account exposure.
Before a separately authorized activation, independently verify that this
fixed Worker name is the intended target and that workers.dev, previews and
custom domains remain disabled. Provision the ordered cookie-key array through
the existing private Worker-secret workflow, and bind only the named RPC to
the separately reviewed caller. The caller must already authorize the scope;
this verifier does not determine session liveness or assurance. The matching
stock keys are sensitive, so no other service or public request should receive
this binding. Review the exact deployment and secret permissions separately;
Cloudflare identifies [Workers Editor for Worker deployments](https://developers.cloudflare.com/workers/authorization/). This package has no Hyperdrive,
KV, R2, route or Secrets Store binding, and its local dry run needs no account
credentials. A Worker secret update itself is a deployment operation.

At MaPi base `a96b87ca140c94911a764d72041d80c1b0745ff6`, a fresh local build
from the pinned Kratos source produced `cookie.wasm` SHA-256
`cb6b605fa3ff29d5a9037fbd763cb970ff2323459882aba8b0ac32ee6ae3e235`
and 5,887,680 bytes. The route-free package dry run reported 5,772.30 KiB
uncompressed and 1,611.77 KiB compressed. The local package test exercised
its named RPC with synthetic keys and confirmed the default 404, wrong-scope
and duplicate-cookie denials. The separate native stock browser fixture passed
for two browser-issued cookies and independently calculated token digests.
Build paths and toolchain can change Wasm bytes; re-pin the exact artifact for
another build. These checks do not establish hosted deployment, endpoint
isolation, concurrent load or authorization of a live session.
