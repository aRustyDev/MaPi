# Private synthetic browser composition

This local preparation targets #143. At the revision containing this report,
the candidate uses three private Workers: the existing
`mapi-kratos-staging-ingress`, `mapi-kratos-identity-owner-candidate`, and a
new synthetic scope registry `mapi-kratos-synthetic-scope-staging`. The
browser Worker has no routes, workers.dev or preview URL. The scope Worker
has no HTTP management API: its private `SyntheticBootstrap` RPC requires a
separately supplied token and can only create the fixed synthetic scope.
`ProjectRegistry` verifies the synthetic project owner's attestation before
activating the route. Scope initialization is idempotent and rejects conflicts.

The fixed scope is `https://localhost:18476`, project
`proj_mapi_synthetic_143`, organization `org-mapi-synthetic-143`, database ID
`kratos-staging-synthetic-143`, schema `default` version 1, generation 1.
The owner service must use the same organization and database ID, the actual
stock Kratos network UUID, and a dedicated, cache-disabled Hyperdrive bound to
the intended staging database. Its PostgreSQL project binding and synthetic
identity ownership rows must already match this scope. The owner service's
ASCII-only limitation and restricted database-role requirements remain in the
[owner report](kratos-owner-binding-local.md). Hosted provisioning, secrets,
identity lifecycle, remaining #143 journeys, and the #142 Hydra race have not
been qualified by this preparation.

## Approved journey scope for #143

The [#147 launch matrix](https://github.com/aRustyDev/MaPi/issues/147)
defines product scope. The [owner's private staging decision](https://github.com/aRustyDev/MaPi/issues/147#issuecomment-7399925678)
approves the synthetic password and session staging lane using Kratos OSS
v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5`; it does not approve
production cutover. Here **supported** means included in that launch scope,
not that every journey has passed hosted acceptance. **Retained** identifies
the existing baseline; **deferred** is outside the launch scope.

The official UI pin is [`@zitadel/components` 0.7.0](https://www.npmjs.com/package/@zitadel/components/v/0.7.0),
`dist/standalone.mjs`, SHA-256
`4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36`.
The browser Worker uses the Kratos-backed MaPi session interface. The
[hosted sign-in, revoke and sign-out runs](#positive-hosted-stage-a-browser-runs)
and [hosted expiry runs](#hosted-session-expiry) establish the stated checks
on two private lanes, not all rows below on one common candidate.

| Journey | Classification | Required success and denial or recovery checks | Evidence status |
| --- | --- | --- | --- |
| Password sign-in and live session | Supported | Correct password reaches the scoped app and a fresh session read succeeds; invalid credentials or scope must not create a session. Distinguish unauthenticated from unavailable authority. | Hosted synthetic sign-in and live reads passed in each lane. Invalid-credential and unavailable-authority browser outcomes still need qualification on the common candidate. |
| Sign-out, expiry and direct revocation | Supported | Sign-out invalidates the old application cookie; expired or revoked sessions receive 401 on the next live check while an unrelated session stays active. A foreign-Origin sign-out is denied with 403. | Both hosted lanes passed these checks, including an expired stock row still marked active. |
| Scoped session listing | Supported | Return only authorized sessions in the current scope; a known identity with no sessions yields an empty list, and foreign or unauthorized access grants nothing. Distinguish an unavailable authority from an empty result. | The [session parity contract](https://github.com/aRustyDev/MaPi/blob/main/.agents/plans/mapi/kratos/docs/source-spec.md#compatibility-and-acceptance-cases) defines the check; hosted browser qualification remains open. |
| Administrator provisioning and invitation activation | Supported | An authorized administrator provisions within scope; a single-use invitation activates that existing account only. Expired, consumed, foreign-scope or otherwise invalid invitations cause no second activation or account creation. | Hosted frontend and delivery qualification remain open. |
| Self-service password reset | Supported for projects with qualified recovery | A valid one-time code for the registered recovery address grants only restricted password settings. Successful reset revokes prior sessions and requires fresh sign-in; expired, replayed or foreign codes cannot change credentials. Public outcomes must meet the approved enumeration policy. | [Local stock PostgreSQL code-flow evidence](kratos-workers-poc.md#postgresql-browser-code-flows) is not hosted frontend or courier qualification. |
| Public self-registration and account creation through invitation redemption | Deferred | These entry points must be unavailable by direct link and create no account. | Disabled-route and negative browser checks remain open. |
| Step-up, legacy session upgrade, passkeys, admin-set password, password history and password-reuse guarantee | Deferred | No unsupported feature may be advertised; disabled journey links must be unavailable. No success or reuse guarantee is claimed for this release. | Deferred by #147; no hosted acceptance claim. |
| Hydra login and consent; first Hydra-only pilot session authority | Retained | MaPi retains Hydra login and consent ownership; Nextgen remains the first Hydra-only pilot's session authority. Kratos must not be treated as an adopted production authority by this staging result. | Hydra browser composition and the live grant/revocation race remain open in [#142](https://github.com/aRustyDev/MaPi/issues/142). |

External IdP, MFA enrollment and raw token journeys are outside the current
approved browser matrix; do not advertise them without a later decision and
qualification. All enabled journeys need their success and error or recovery
paths exercised against the same hosted candidate. The two-stage evidence
above does not close #143 or the exact common-build, two-project sustained
pilot qualification in [#227](https://github.com/aRustyDev/MaPi/issues/227).

From the repository root after `npm ci` and `npm run build:login-assets`, run
these local-only checks:

```sh
node src/workers/kratos/synthetic-scope-staging.test.mjs
node src/workers/kratos/synthetic-relay.test.mjs
node src/workers/kratos/synthetic-proxy.test.mjs
node src/workers/kratos/synthetic-bootstrap-client.test.mjs
XDG_CONFIG_HOME=/tmp/mapi-wrangler npx wrangler deploy --config src/workers/kratos/wrangler.synthetic-scope-staging.jsonc --dry-run
XDG_CONFIG_HOME=/tmp/mapi-wrangler npx wrangler deploy --config src/workers/kratos/wrangler.private-browser-staging.jsonc --dry-run
node src/workers/kratos/prepare-synthetic-owner.mjs /absolute/path/to/new-private-directory HYPERDRIVE_ID NETWORK_UUID
XDG_CONFIG_HOME=/tmp/mapi-wrangler npx wrangler deploy --config /absolute/path/to/new-private-directory/owner.json --dry-run
```

The owner generator creates the output directory exclusively and writes a
route-free config; it does not contact Cloudflare. Use synthetic placeholder
IDs for dry runs. A dry run checks packaging, not that the referenced services,
permissions, database or cache settings exist. The local workerd test checks
wrong-token denial, idempotent bootstrap, exact route, foreign-origin denial,
and a browser flow through separately bound synthetic services. The relay test
checks HTTPS loopback forwarding and rejects non-origin-form request targets.
Neither test contacts the hosted engine or proves hosted behavior.

After a separately approved provisioning plan, the operator can bind the
a cryptographically random bootstrap token using 32–512 base64url characters (letters, digits, `_`, or `-`) as the scope Worker's `SYNTHETIC_BOOTSTRAP_TOKEN` secret, run
`wrangler dev --config src/workers/kratos/wrangler.synthetic-bootstrap-local.jsonc --ip 127.0.0.1 --port 18789`, and pipe that token privately on stdin to
`node src/workers/kratos/synthetic-bootstrap-client.mjs`. For the browser,
run `wrangler dev --config src/workers/kratos/wrangler.synthetic-browser-local.jsonc --ip 127.0.0.1 --port 18788`, then run
`node src/workers/kratos/synthetic-https-relay.mjs KEY_FILE CERT_FILE` and open
`https://localhost:18476/login`. The two local Wrangler configs contain remote
bindings and therefore reach hosted Workers when run. They must not be deployed
or exposed beyond loopback. Provisioning and cleanup of synthetic database
rows and session revocation need their own approved procedure.

## Stage A guarded browser driver

`stage-a-browser-driver.mjs` prepares and removes one randomly named synthetic
identity and its exact MaPi owner row. It checks stock password-credential and
network association before inserting fixed organization/project binding rows,
grants only the owner lookup columns and required row-lock privileges to the
pre-existing dedicated `mapi_kratos_owner_143` role, and refuses a privileged
or inherited role or one that can read credential configuration. Table creation,
fixed binding rows and role grants persist after the proof; the driver deletes
only its exact owner row and synthetic identity. If creation or cleanup is
interrupted, reconcile the `stage-a-…@example.invalid` identity and its owner
row privately before another run. This procedure must only target a dedicated
synthetic database and requires separate authorization before hosted changes.

For an approved run, configure the independent expected values
`MAPI_STAGE_A_SYNTHETIC=dedicated-kratos-stage-a-143`,
`KRATOS_SYNTHETIC_DB_NAME`, `KRATOS_DB_NAME`, `KRATOS_DB_ORIGIN`,
`KRATOS_MIGRATION_ROLE`, `KRATOS_RUNTIME_ROLE`,
`KRATOS_OWNER_ROLE=mapi_kratos_owner_143`, and `KRATOS_NETWORK_ID`.
The two database names must match. Supply `KRATOS_MIGRATION_DSN` privately;
it must match the independent origin, database and migration role and use
`sslmode=verify-full` with an absolute CA path. Supply `KRATOS_STOCK_DSN`
privately for the separate restricted runtime role, and select the pinned stock
binary in `KRATOS_BINARY`. The owner role must already exist as a distinct,
non-administrative login with no role memberships. Do not use these commands
against a shared or production database.

The run uses only these fixed local listeners: `STAGE_A_PROVISION_URL=http://127.0.0.1:18791`,
`STAGE_A_REVOKE_URL=http://127.0.0.1:18790`, stock public 18792, browser
proxy 18788, bootstrap proxy 18789 and HTTPS browser origin 18476. Start
`node src/workers/kratos/stage-a-stock-admin.mjs` and the explicitly bound
`wrangler dev --config src/workers/kratos/wrangler.synthetic-admin-local.jsonc --ip 127.0.0.1 --port 18790`, alongside the bootstrap and browser proxies
and HTTPS relay above. Once the private services and owner database binding
are prepared, run `node src/workers/kratos/stage-a-browser-driver.mjs`. It
checks four separate component sign-ins and reloads and identifies each session
by private PostgreSQL readback. It revokes the first session through the engine's
private Admin entry point and checks immediate denial. It rejects a cross-origin
logout attempt for the second session, signs out through the browser, and checks
that replaying the old application cookie returns 401. After both operations,
PostgreSQL and the private browser still recognize the third session. The
fourth session is expired using the dedicated migration connection, scoped by
the exact synthetic owner, stock network, identity and session. The update
leaves its active flag set; the next private session check must return 401 while
the third session remains live. The expired row is removed with the synthetic
identity during cleanup. The
driver prints no identity, credential, session ID or DSN. Stop the local
proxies and stock admin afterwards.

Locally, `node src/workers/kratos/stage-a-synthetic.test.mjs` verifies the
synthetic guard, SQL input restrictions and revoke-only proxy. The disposable
stock PostgreSQL `identity-owner-native.test.mjs` also executes Stage A's
setup, least-privilege check and cleanup against the migrated stock schema.
It also verifies the expiry update against stock PostgreSQL, rejects mismatched
scope, and checks stock WhoAmI denial alongside a live neighbor. The disposable
`capacity-traffic-native.test.mjs` independently checks immediate private
browser denial and a live neighbor with stock Kratos and SQLite. The hosted
runs below execute the guarded PostgreSQL update.

## Private Stage A deployment

The Stage A composition was deployed in the Woven account using the existing dedicated primary Kratos database. The owner lookup connects through its own cache-disabled Hyperdrive binding with hostname-verified TLS. The new role passed a direct privilege check for database connection, with administrative privileges, schema creation and credential-configuration reads denied. The existing primary ingress and revoke-only Admin binding provide the Kratos paths for this fixture.

| Private Worker | Version at 100 percent | Deployment |
| --- | --- | --- |
| Owner lookup | `c1efb715-a2fd-40cc-9d81-f5cf80d53da1` | `cfbbac59-0a99-4b52-876b-132babfe9e0a` |
| Scope registry | `f61413f3-2039-4a73-8e53-8a82c271bfbb` | `afdef4bf-a179-47a4-911a-61ebe8393e41` |
| Browser | `22d0ba99-ffb1-4ae3-af9b-1d1faee23f39` | `b7449c86-33b6-43b9-8df7-a522416407f0` |

Cloudflare readback showed workers.dev and previews disabled and an empty custom-domain list for all three Workers. The browser asset was the retained ZITADEL standalone component 0.7.0, SHA-256 `4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36`. The Stage A fixture source was `8b3bd6777cb9cdea063463660bdcdd9eafa1107c`.

Before bootstrap, the hosted browser login returned 403. The private bootstrap proxy rejected an invalid synthetic credential with 403, and the next login attempt returned 403 again. The positive test must still check the fixed origin end to end and verify synthetic fixture cleanup. [Stage A acceptance #143](https://github.com/aRustyDev/MaPi/issues/143)

## Stage A browser sign-out deployment

On December 4, 2026 at 16:56 UTC, the synthetic Stage A browser Worker was updated from MaPi commit `79defcb688b734bc34c8405386a280abbf7c5e49`. The Worker retained the ZITADEL standalone component 0.7.0 with SHA-256 `4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36`. Wrangler reported a 39.10 KiB Worker upload and 1 ms startup. [Reviewed browser changes](https://github.com/aRustyDev/MaPi/pull/417)

Cloudflare confirmed deployment `f4034c97-dc80-4775-b3e8-860d25843bc0` serving version `8848e850-8473-4855-848c-bcceb9658beb` at 100%. The browser Worker has workers.dev and preview URLs disabled and no custom domains. The exact merged source passed the local Chromium fixture with stock Kratos v26.2.0 and workerd. Chromium signed in through the retained UI and signed out. A subsequent HTTPS request replaying the old application cookie returned 401. An independent stock session check found the target inactive and the neighboring session active.

Through the private remote service binding, requests to login, session validation, and sign-out each returned 403 while the synthetic scope was unbootstrapped. The positive hosted run requires the authorized staging credentials and synthetic bootstrap token. The updated driver keeps the independent PostgreSQL readback and exercises Admin revocation and browser sign-out on different sessions. [Hosted browser qualification #143](https://github.com/aRustyDev/MaPi/issues/143)

## Secondary browser lane preparation

The second Stage A package uses its own registry, browser, owner lookup, session namespaces, and bootstrap secret. The browser binds to the existing secondary Kratos ingress. The owner binds to its own Hyperdrive configuration for the dedicated secondary database. The two UI origins use distinct hostnames so the browser scopes its host-only session cookies separately. [Durable Objects and Worker environments](https://developers.cloudflare.com/durable-objects/reference/environments/)

| Secondary interface | Address or backing resource |
| --- | --- |
| Browser and local forwarding proxy | `https://kratos-secondary.localhost:18477` and `127.0.0.1:18793` |
| Bootstrap and revoke-only proxies | `127.0.0.1:18794` and `127.0.0.1:18795` |
| Stock Kratos Admin and public listeners | `127.0.0.1:18796` and `127.0.0.1:18797` |
| Dedicated PostgreSQL database and owner reader | `mapi_kratos_staging_secondary` and `mapi_kratos_owner_143_secondary` |

Build the pinned ZITADEL 0.7.0 asset with `npm run build:login-assets`. Supply a reviewed private JSON file with `account`, `primaryOwnerHyperdrive`, `ownerHyperdrive` for the secondary reader, and the secondary stock Kratos `network` UUID. The owner Hyperdrive identifiers must be distinct. Use the authorized Cloudflare account to read back each binding's actual database and role, cache-disabled setting, hostname-verified TLS and pinned CA. Confirm that the secondary reader can connect to the secondary database and has the expected column grants before running the identity fixture.

```sh
node src/workers/kratos/prepare-stage-a-secondary.mjs /absolute/private/pin.json /absolute/new/stage-a-secondary
```

The package contains `scope.json`, `owner.json`, and `browser.json` for private staging, the corresponding loopback proxy configs, and a manifest with the exact scope and ports. The stage uses an independent `SYNTHETIC_BOOTSTRAP_TOKEN` from the approved secret workflow. The local relay uses the `secondary` argument and a certificate for `kratos-secondary.localhost`. Start the browser, bootstrap, and Admin proxies using their explicit configs and the loopback ports above. With the bootstrap proxy active, feed the token on stdin to `node src/workers/kratos/synthetic-bootstrap-client.mjs secondary`.

To reuse the Stage A stock Admin and browser smoke, set `SYNTHETIC_STAGE_LANE=secondary`, `MAPI_STAGE_A_SYNTHETIC=dedicated-kratos-stage-a-143-secondary`, the exact secondary database and role references, and the secondary stock Admin and revoke-only proxy URLs. Both lane guards reject the other lane's reserved database. The current driver uses four independent browser contexts and verifies the unaffected session through the browser and direct PostgreSQL readback.

Local workerd started both private registries and browsers, refused the primary bootstrap token on the secondary lane, and confirmed that each browser rejected the other origin. The secondary role and ownership setup also passed against stock Kratos v26.2.0 and disposable PostgreSQL. Wrangler dry runs measured 87.65 KiB for scope, 189.71 KiB for owner lookup, and 39.67 KiB for the browser before compression. The deployment and hosted browser observations follow below. [Browser integration #143](https://github.com/aRustyDev/MaPi/issues/143) · [Capacity qualification #227](https://github.com/aRustyDev/MaPi/issues/227)

## Positive hosted Stage A browser runs

On December 4, 2026, both private Stage A lanes passed the credential-bound browser smoke. The primary browser ran from MaPi `79defcb688b734bc34c8405386a280abbf7c5e49` and the secondary package from `61c11a67670556fe6c1598d1530b7766b22dbf62`. Both retained the exact ZITADEL standalone component 0.7.0. The secondary browser used its own hostname, registry and PostgreSQL owner Hyperdrive. Cloudflare confirmed the separate secondary reader used the dedicated role, pinned CA, hostname-verified TLS and disabled query caching. workers.dev and previews were disabled and the secondary Workers had no custom domains.

| Lane and service | Active version | Deployment |
| --- | --- | --- |
| Primary browser | `8848e850-8473-4855-848c-bcceb9658beb` | `f4034c97-dc80-4775-b3e8-860d25843bc0` |
| Primary scope | `f61413f3-2039-4a73-8e53-8a82c271bfbb` | `afdef4bf-a179-47a4-911a-61ebe8393e41` |
| Primary owner | `c1efb715-a2fd-40cc-9d81-f5cf80d53da1` | `cfbbac59-0a99-4b52-876b-132babfe9e0a` |
| Secondary browser | `018cfc8c-61c6-4146-8244-ff59b87b0649` | `86b0d804-7832-47c0-8b45-e0936e165f85` |
| Secondary scope | `e61c00d2-8cec-46c9-bd75-6f3b33813c8e` | `c6e68220-4196-4d1b-8bc0-95c2d348fda6` |
| Secondary owner | `7777688c-b712-4cc4-99b2-b73656febbee` | `ca58eb6d-ee1e-418f-9b9d-487ad8517ebb` |

Each lane completed three independent password sign-ins and reloads. The private Admin DELETE returned 204 and the target's next session check returned 401. A cross-origin sign-out returned 403 for the second session, which then signed out through the MaPi browser. Replaying its old application cookie returned 401. The third session remained active through both operations and PostgreSQL readback. Each run rechecked all five Worker deployments at 100% and verified the 338-entry stock migration ledger through `20260114175904000000`. Each database contained zero identities, sessions, and fixture ownership rows after cleanup.

The primary engine and ingress remained at `f6f474f3-799b-4cde-8b94-65460549254d` and `dccf3339-5dc1-4b83-b73e-1c9f9e2f23a0`, with identity schema SHA-256 `5fb9d8106da2e29ccc362b43147148662668296e090ec6a4a9394d84053901bf`. The secondary engine and ingress remained at `db30e5fd-8aa4-4656-882f-89a754db5113` and `bc2dddb0-96fd-4d48-a0fe-d414b17bc233`, with identity schema SHA-256 `7b46df83b26688388afe1563bc5ec647e690dd3e539563871798855d6cb86081`.

The first secondary smoke used a process-scoped resolver to route the canonical secondary hostname to its IPv4 loopback relay while preserving its Host header and browser origin. [Browser acceptance #143](https://github.com/aRustyDev/MaPi/issues/143)

### Hosted session expiry

Both lanes passed the four-context expiry fixture on December 4, 2026, using the reviewed driver revision `692a4e0b747f531fbb90f8514ca0851404bb90f1` and the same ten Worker versions and two identity schemas recorded above. The driver used the built-in IPv4 loopback transport while preserving each browser origin. It required exactly one PostgreSQL update, scoped by the synthetic owner, network, identity and fourth session ID. The next live session check returned 401 for that session and 200 for the unaffected third session. PostgreSQL still showed the expired row with its active flag set. The same run independently passed immediate Admin revocation on the first session and browser sign-out on the second.

Each lane rechecked its five active Worker deployments at 100% and stock migration head `20260114175904000000` with 338 entries. Both databases returned to zero identities, sessions and synthetic ownership rows. Hydra login, consent and the hosted grant race remain open, as do qualification of a common exact build and the sustained workload. [Expiry driver review](https://github.com/aRustyDev/MaPi/pull/434) · [Session integration #142](https://github.com/aRustyDev/MaPi/issues/142) · [Capacity qualification #227](https://github.com/aRustyDev/MaPi/issues/227)
