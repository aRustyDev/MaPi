# MaPi Admin private staging

This lane uses the production-tagged Nextgen owner in a dedicated SQLite namespace with a separate project registry. The private Phase 1 control Worker binds only to this owner. Both deployed configs disable workers.dev and previews and declare no routes. The local caller reaches them through authenticated remote service bindings.

Use a reviewed candidate that mounts `createGrant`, `deleteGrant`, and `listProjectAdmins` and reports a ready owner fence. The private config explicitly enables the Admin intake and owner. Provision synthetic projects and users here. The baseline commands below deploy native Nextgen for synthetic project and session bootstrap. The [split procedure](#private-staging-split-evaluator) then enables Keto-backed grant writes on the same private owner.

Select the authorized staging account through Wrangler. Build the pinned source and a verified empty baseline with the repository scripts. Generate secrets once for a fresh namespace and retain them securely across redeployments. The control uses a distinct operator secret and a scoped shared owner control secret.

```sh
npm ci
npm run build
npm run baseline
MAPI_ADMIN_OWNER_ENABLED=1 npm run build:phase1-owner
node src/workers/keto-admin/prepare-secrets.mjs
npx wrangler deploy --config src/workers/keto-admin/wrangler.staging.jsonc --dry-run
npx wrangler deploy --config src/workers/keto-admin/wrangler.control.jsonc --dry-run
npx wrangler deploy --config src/workers/keto-admin/wrangler.staging.jsonc --secrets-file .mapi/keto-admin-private/owner.json
npx wrangler deploy --config src/workers/keto-admin/wrangler.control.jsonc --secrets-file .mapi/keto-admin-private/control.json
npx wrangler dev --config src/workers/keto-admin/wrangler.smoke.jsonc --ip 127.0.0.1 --port 8787
node src/workers/keto-admin/smoke.mjs http://127.0.0.1:8787
```

The caller maps two run-scoped paths to two fresh registry origins and `/control` to the control Worker. The runner uses the operator and fenced project credentials to provision initial grants, then uses password-issued Nextgen sessions to verify scope, CSRF, create, list, revoke, first-request denial, and logout. It reports response statuses and creates new synthetic projects and users on each run. The caller and the secret files are local-only. Synthetic project data persists in the new namespace.

Run the caller unit check with `node --test src/workers/keto-admin/test-smoke-proxy.mjs`.

## Private staging split evaluator

This procedure was verified on the private synthetic staging lane. The owner
and evaluator configs disable routes, workers.dev and previews. See the
[hosted Admin record](../../../docs/src/reports/keto-owner-snapshot-local.md#hosted-private-admin-split)
for exact versions and remaining qualification. Retain and reuse the same owner
and control secret files across both phases. Keep keys, session cookies and CSRF
tokens out of logs. Use a dedicated SQLite namespace and synthetic users.

Prepare the pinned reactor and baseline, and create the private secrets only
once for a fresh namespace, as above. `just -f src/experiments/keto-sqlite-do/.justfile reactor`
rebuilds the evaluator from the pinned source. Before any authorized hosted
run, confirm the account and run the separate package dry runs:

```sh
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 node scripts/build-phase1-owner.mjs
npx wrangler deploy --config src/experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc --dry-run
npx wrangler deploy --config src/workers/keto-admin/wrangler.split-staging.jsonc --dry-run
```

For an authorized two-phase rehearsal, first deploy the evaluator and the
native owner using the same split owner config and existing owner secret file.
Deploy the existing private control config with its control secret file. These
commands target the private staging names declared in the configs:

```sh
npx wrangler deploy --config src/experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc
MAPI_ADMIN_OWNER_ENABLED=1 node scripts/build-phase1-owner.mjs
npx wrangler deploy --config src/workers/keto-admin/wrangler.split-staging.jsonc --secrets-file .mapi/keto-admin-private/owner.json
npx wrangler deploy --config src/workers/keto-admin/wrangler.control.jsonc --secrets-file .mapi/keto-admin-private/control.json
```

In another terminal start the existing loopback-only service-binding caller:

```sh
npx wrangler dev --config src/workers/keto-admin/wrangler.smoke.jsonc --ip 127.0.0.1 --port 8787
```

In an interactive terminal run `MAPI_KETO_SPLIT_PAUSE=1 node
src/workers/keto-admin/smoke.mjs http://127.0.0.1:8787`. The runner provisions
fresh synthetic projects, bootstraps their administrators through the native
project-credential path, and obtains user sessions. It pauses with cookies and
CSRF values in process memory. At that pause, in a separate terminal build and
upload the split owner to the **same** private owner config using the **same**
owner secrets:

```sh
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 node scripts/build-phase1-owner.mjs
npx wrangler deploy --config src/workers/keto-admin/wrangler.split-staging.jsonc --secrets-file .mapi/keto-admin-private/owner.json
```

Check `wrangler deployments status --config src/workers/keto-admin/wrangler.split-staging.jsonc --json` and wait for the intended split version at 100%. Stop the bootstrap loopback caller and restart it on the same address before pressing Enter. For continuation qualification, require a signed first-page token before collecting revision results. A caller retained across the version switch can still return native pagination. [Hosted C3 comparison](../../../docs/src/reports/keto-c3-497b933.md#refreshed-relay-and-restoration)

The resumed runner checks the ordinary authenticated create/list/revoke and
CSRF cases. Split mode rejects project-secret bootstrap, so bootstrap must
finish before the switch. This smoke does not establish a hosted held-write
race or recovery behavior; record those results separately before considering
release. Stop the local caller afterward.

## Private held delegation race

Use the same private staging account, secrets and synthetic bootstrap as the split
procedure above. This is a separate opt-in test: the race evaluator has no HTTP
control route, and the local relay must bind to `127.0.0.1`. The 30-second hold
returns unavailable if it expires or the gate fails. Only the exact scoped
project, principal and create decision can be held. Synthetic records persist.

Build the native owner and deploy it with `wrangler.staging.jsonc`, retaining
the existing owner secrets and namespace. If the pinned evaluator is absent,
deploy it using its existing private config. Deploy `wrangler.race-evaluator.jsonc`
before starting the loopback relay. Its gate stays closed until configured.
Start `wrangler.race-loopback.jsonc` locally with a fresh 32-byte hex
`MAPI_ADMIN_RACE_TOKEN` in a protected local env file and supply the same
value in the runner environment. Start the runner with both
`MAPI_KETO_SPLIT_PAUSE=1` and `MAPI_ADMIN_HELD_RACE=1`. At the first pause,
build the split owner and deploy it with the ordinary split config and retained
secrets. Resume. At the second pause the runner prints four synthetic scope
values; retain them for this run only.

Deploy `wrangler.race-evaluator.jsonc` with `MAPI_ADMIN_RACE_PROJECT` and
`MAPI_ADMIN_RACE_PRINCIPAL` set to the printed project and delegate. Deploy
`wrangler.race-owner.jsonc` using the split build and existing owner secrets,
with `MAPI_ADMIN_RACE_ORIGIN` and `MAPI_ADMIN_RACE_TARGET` set to the printed
origin and target. Deploy `wrangler.control.jsonc` with the existing control
secrets and the same two scope variables (retain `MAPI_ADMIN_OWNER_ENABLED=1`).
Pass these variables explicitly with Wrangler `--var` flags. Resume the runner
immediately. It requires a held allow, a different administrator's revoke 204,
one grant and one revoke audit for the delegate, denial of the held create,
zero target assignment rows and target grant/revoke audits, and a valid delegate
session. It reports statuses without cookies, CSRF tokens or credentials.

Restore the ordinary split owner and control configs with their existing secrets
when finished, and stop the loopback caller. The hold Worker has no public route;
its scoped control is exposed only via the authenticated loopback relay. Do not
interpret a timeout, an unavailable response, or a failed evidence query as a
race pass.

## C3 hosted list qualification

Use the C3 slot from the [release dispatch](../../../.agents/plans/keto/release-dispatch-098eece.md).
The [C3 stage](../../../.agents/plans/keto/stages/c3-qualify-hosted-list-contract.md) describes
the acceptance criteria. The private runner covers the full matrix and writes
alias-only records to `cases.jsonl`. The previous hosted report documents the
older candidate and remains a separate record.

### Prepare the slot

1. Record the reviewed PR head, passing Keto Admin CI run, squash merge and
   artifact digests. Build the split owner with the command above and package
   `wrangler.c3-owner.jsonc`, `wrangler.c3-control.jsonc`, and
   `wrangler.c3-evaluator.jsonc` with explicit Wrangler dry runs. Verify the
   private Woven account, Worker names, migrations, and bindings. Both temporary
   services have no public routes or previews.
2. Confirm the dispatch slot and acquire the same lock used by the B3 window.
   Run `mkdir -m 700 /private/tmp/mapi-keto-private-staging.lock` and stop if
   it fails. Hold it across all terminals and through verified restoration.
   Capture the 100% ordinary version IDs with
   `wrangler deployments status --config <config> --json`. Use the split owner,
   pinned evaluator, ordinary control and race evaluator configs from the A3
   report. Check that the two temporary C3 Worker names have no existing
   deployment. Record the private native bootstrap version, its binding
   compatibility and the ordinary rollback IDs before activating anything.
3. Activate the recorded native bootstrap owner with the existing ordinary
   secrets. Start the ordinary relay as above and run:

   ```sh
   c3_state=$(mktemp -d)
   chmod 700 "$c3_state"
   node scripts/admin-c3-hosted.mjs http://127.0.0.1:8787 "$c3_state" \
     .mapi/keto-admin-private/owner.json .mapi/keto-admin-private/control.json
   ```

   The runner pauses after native bootstrap. It retains sessions in memory and
   writes only the scoped deployment variables to `scope.json`. Keep the private
   directory available in a second terminal.

### Activate and verify

1. Use the protected secret workflow to generate distinct random 32-byte
   lowercase hex values for `MAPI_C3_FIXTURE_TOKEN` and
   `MAPI_C3_CONTROL_TOKEN`. Save the control token verbatim in
   `$c3_state/operator-token` at mode 0600. The owner secrets file for activation
   combines the existing ordinary owner secrets with `MAPI_C3_FIXTURE_TOKEN`.
   The C3 control secrets file contains both fixture tokens. Preserve the
   ordinary files. Supply the scope variables from `scope.json` to the C3 owner
   and C3 control configs. Supply the Alpha origin, project, outage viewer and
   fixture enable variables to the C3 evaluator config along with
   `MAPI_C3_FAILURE_ENABLED=1`. The evaluator needs no fixture secrets.
2. Stop the bootstrap caller. Deploy the C3 evaluator proxy, control and owner,
   in that order, using their explicit configs and recorded scope. Confirm the
   expected versions at 100%. In `$c3_state/versions.json`, record those actual
   IDs as `proxyVersion`, `controlVersion`, and `ownerVersion` and the pinned
   current list `policyDigest`. Use the unchanged pinned evaluator binding.
   Start the new relay with
   `npx wrangler dev --config src/workers/keto-admin/wrangler.c3-smoke.jsonc --ip 127.0.0.1 --port 8787`.
3. Before resuming the runner, start a JSON tail for the temporary evaluator
   with `npx wrangler tail --config src/workers/keto-admin/wrangler.c3-evaluator.jsonc --format json`.
   Keep only messages with event `mapi.c3.evaluator.unavailable` and the intended
   proxy version plus their timestamps. Discard unrelated events. Resume the
   runner only after the tail and fresh relay are ready. The runner verifies
   the Alpha runtime version IDs and owner schema 2 before it seeds users. It requires a
   signed first-page continuation before collecting the matrix. Before the
   authorized-empty case it separately verifies and records runtime versions
   and schema 2 from the Empty owner through the read-only C3 control. Accept the
   evaluator case only when the matching fault witness and both healthy control
   pages are present. Save the version IDs and product results together.
4. The runner requires a full traversal, below-bound empty and denied results,
   and ordinary-client restart after a grant, its revert, and a policy pin
   change. It attempts scoped policy and graph cleanup on error. If interrupted
   after policy activation, use the authenticated loopback C3 control with
   `{"action":"restore-policy"}` before withdrawing the controls. Verify the
   current pin from `state`. Preserve completed case records and start any
   interrupted traversal at page one with a fresh fixture.

### Restore the ordinary slot

Stop the fixture relay and tail. Restore the four ordinary IDs captured for
this window. Withdraw the temporary evaluator and control services and fixture
secrets after verifying the owner no longer binds to them. Run the ordinary
two-phase 40-assertion smoke with fresh synthetic owners, including stopping
and relaunching the relay across the native-to-split switch. Confirm all four
ordinary versions and bindings at 100% after the smoke, then stop the relay.
Run `rmdir /private/tmp/mapi-keto-private-staging.lock` after restoration and
smoke pass. Retain the lock if any restoration check is missing. Publish the redacted C3
report and link it from the dispatch entry and issues #207 and #148.

## Integrated Admin functional gate

The integrated fixture composes A3, B3 and C3 in one split owner. It keeps
the same project and registry namespaces, migrations and schema target.
Its evaluator uses the existing private race Worker name and the pinned
evaluator binding. A separate service-bound control handles C3, B3 and
scoped storage commands. The loopback relay exposes the usual Admin routes
and the private fixture calls. The storage probe arms one authenticated
Alpha writer's list or create snapshot read for 30 seconds. It fails once
at the owner's snapshot boundary before external evaluation or Go replay.

1. Match independent review and Keto Admin CI to the exact fixture PR head,
   record the merge SHA, then build the clean merged artifact. Package
   `wrangler.integrated-owner.jsonc`, `wrangler.integrated-control.jsonc` and
   `wrangler.integrated-evaluator.jsonc` with dry runs. Save the owner Wasm,
   pinned evaluator Wasm and current list and mutation policy digests. Start
   the revision-specific integrated report before recording hosted cases.
2. Acquire `/private/tmp/mapi-keto-private-staging.lock` as in C3. Verify and
   save the existing owner, pinned evaluator, control and race evaluator
   allocation and bindings, plus the private bootstrap version. Confirm
   there is no deployment under `mapi-keto-integrated-private-control`.
   Activate the captured native bootstrap owner. Start the ordinary
   loopback relay, then run:

   ```sh
   integrated_state=$(mktemp -d)
   chmod 700 "$integrated_state"
   node scripts/admin-c3-hosted.mjs http://127.0.0.1:8787 "$integrated_state" \
     .mapi/keto-admin-private/owner.json .mapi/keto-admin-private/control.json --integrated
   ```

   The runner pauses after native provisioning. Scope and credentials stay
   in the private directory or process memory. The scored fixture uses
   Alpha and Beta with shared B/C IDs and the auxiliary Empty owner.
3. Use existing C3 and B3 protected secret workflows to prepare distinct
   fresh 32-byte hex tokens for the C3 owner, C3 operator, B3 owner, B3
   operator and race operator. Put the C3, B3 and race operator tokens in
   private files named `operator-token`, `receipt-token` and
   `race-token` in the runner directory. Give the integrated control the
   C3/B3 owner and operator tokens. Give the integrated owner the two owner
   tokens and its existing ordinary owner secrets. Give the loopback
   relay the race token under `MAPI_ADMIN_RACE_TOKEN` via a protected env
   file. Use mode 0600 for each credential file.
4. Stop the bootstrap relay. Use the variables from `scope.json` for the
   integrated owner and control. Enable `MAPI_B3_ROLLBACK_ENABLED=1` on the
   owner only. Give the evaluator the `MAPI_ADMIN_RACE_PROJECT` and
   `MAPI_ADMIN_RACE_PRINCIPAL` values and the C3 Alpha origin, project,
   outage viewer and fixture enable variables. Set
   `MAPI_C3_FAILURE_ENABLED=1` on the evaluator only. Deploy the integrated
   evaluator first, then the dedicated control, then the integrated owner.
   Preserve the ordinary control and pinned evaluator at their captured
   versions. Confirm the merged candidate versions at 100%. Record exact
   IDs in `versions.json` under `ownerVersion`, `controlVersion`, and
   `proxyVersion`, and the pinned list digest under `policyDigest`.
5. Start a JSON evaluator tail and preserve the single version-matched
   `mapi.c3.evaluator.unavailable` witness. Start a fresh loopback relay with
   `npx wrangler dev --config src/workers/keto-admin/wrangler.integrated-smoke.jsonc --ip 127.0.0.1 --port 8787 --env-file <protected-race-env>`.
   Resume the runner. Require one fixed allocation from the signed-page
   preflight through the final readiness proof. Record each redacted
   checkpoint and the scoping manifest. Seeding and setup mutations use
   ordinary product routes, except the fixed synthetic overlapping users.
6. On success or interruption, clear the storage probe through
   `POST /integrated-storage` with action `storage-clear`. Use the receipt
   control's `disarm` and `clear-restart` actions. Check the C3 policy pin
   and restore it when needed. The held decision expires after 30 seconds.
   Stop the fixture relay and tail. Restore the ordinary owner and race
   evaluator and verify all four ordinary versions at 100%. Withdraw
   the integrated control and temporary credentials. Run the ordinary
   two-phase smoke with a fresh relay across the native-to-split change.
   Record all 40 passing assertions and recheck all four allocations before
   releasing the lock. Keep D3 held until the report records every
   integrated row passing on that single deployment.

### Admin 503 diagnostics

The integrated owner enables `MAPI_ADMIN_FAILURE_DIAGNOSTICS`. Its
`mapi.admin.unavailable` event has an operation, a phase and a fixed
reason code. It excludes URLs, project and principal identifiers,
credentials, request bodies and exception text. HTTP responses keep
their existing status and body.

| Phase | Where the 503 originated |
| --- | --- |
| `owner_ingress` | Maintenance, route state, owner identity or readiness, or an exception during ingress or owner RPC |
| `owner_preliminary` | Reactor initialization (`reactor_initialization`) or request execution (`request_execution`) before evaluation |
| `snapshot` | Snapshot capture or preparation before the evaluator call |
| `evaluator_binding` | The fetch rejected, returned a non-success status, or returned an invalid proof response |
| `owner_replay` | The owner threw or returned 503 during replay after an accepted evaluator response |

For an authorized private diagnostic window, verify the integrated owner
version at 100%, set `integrated_owner_version` to that version ID and
start the owner tail before issuing the scoped probe. Filter for the
logged operation so owner RPC markers are included. Retain only the
projected redacted event rows and stop the tail before releasing the slot.

```sh
npx wrangler tail --config src/workers/keto-admin/wrangler.integrated-owner.jsonc \
  --format json --version-id "$integrated_owner_version" --search mapi.admin.unavailable |
  jq --unbuffered -c '.logs[]? as $log | $log.message[]? | strings | fromjson? |
    select(.event == "mapi.admin.unavailable" and .operation == "delete") |
    {timestamp: $log.timestamp, event, operation, phase, reason}'
```

Keep capacity sign-off open and the qualifying soak on hold until the
failed revoke can be attributed. Record the exact owner version and
redacted event beside the corresponding scoped audit evidence.

#### Retained diagnostic canary

Use the reviewed merge and hold the exclusive private-staging slot from
deployment through restoration. Record the ordinary owner and evaluator
allocations and check that the owner has no attached tail consumer. Deploy
`wrangler.admin-diagnostics.jsonc` before `wrangler.integrated-owner.jsonc`.
The integrated owner sends events to this private Tail Worker, with owner
log persistence disabled. The Tail Worker retains allowlisted Admin phase
markers and a status-only record for grant DELETE 503 responses. It uses
the exact producer version carried by Cloudflare and drops request URLs,
identifiers, headers, arbitrary console output and exception text. The
Tail Worker has no public route. Its invocation logs and traces are off.

Verify the integrated owner at 100% and the tail attachment in the owner
script settings. Run the existing scoped evaluator-unavailable list canary
on its own synthetic project and require an empty HTTP 503. In Woven
Workers Observability, select Events, bound the time range to the canary,
and run the following query with the confirmed owner version.

```text
$workers.scriptName = "mapi-keto-admin-diagnostics-private-staging"
  AND ownerVersion = "<exact integrated owner version>"
  AND event = "mapi.admin.unavailable"
  AND operation = "list"
  AND phase = "evaluator_binding"
  AND reason = "http_status"
```

Require the retained row to match the canary timestamp and confirm that
querying for the prior ordinary owner version returns no canary in the same
window. Inspect the payload for the projected fields only and record the
owner version, Tail Worker version, source SHA and redacted row. Start the
four-project diagnostic only after this readback passes on the same owner
deployment. If a revoke returns 503, query for `operation = "delete"` on
that owner version and compare the source timestamps with the request and
the exact grant audit. A status record alone leaves the owner phase open.

Restore the ordinary versions and detach the Tail Worker before the ordinary
40-check smoke. The ordinary split config declares an empty consumer list.
Use that config when redeploying the pinned ordinary owner version with
`wrangler versions deploy` so Wrangler syncs the script-level setting, even
if the ordinary version is already serving. Verify the empty consumer list,
the ordinary allocations and all 40 smoke assertions before releasing the
slot. The detached Tail Worker preserves the retained diagnostic evidence.
D3 remains on hold.
