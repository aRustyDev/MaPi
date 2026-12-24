# Local Talos machine composition

This synthetic-only experiment asks whether the exact private machine project-status adapter can run through the real MaPi project registry and owner, private Talos named verification entrypoint, and Keto SQLite/OPL permission binding. Its Worker wraps the actual MaPi app and forwards the machine route to its normal entry point. The harness explicitly enables `MAPI_MACHINE_ENABLED=1` only in its disposable local fixture. Fixture control endpoints are unauthenticated synthetic test controls: **never deploy this Worker or expose it outside loopback**.

Prerequisites are Node 24+, Go 1.26.9, Wrangler, `just`, cached source/module dependencies or network access for the pinned builds. From the repository root:

```sh
npm ci
npm run build
npm run baseline
just -f src/experiments/talos-poc/.justfile build
just -f src/experiments/keto-sqlite-do/.justfile reactor
node src/experiments/talos-machine-composition/test-local.mjs
```

The harness creates a temporary Wrangler configuration, isolated storage, fresh synthetic keys and an ephemeral operator token. It binds only on loopback and removes its temporary state. It first checks the default-disabled route and enabled denials on an unregistered configured origin without creating a project reservation. It then provisions two project owners, maps their returned registry IDs to two synthetic tenants, issues Talos keys, grants the synthetic `Project.read` Keto policy, and sends the actual route. It checks two allows; wrong-project, wrong-scope, ungranted, mixed-credential and Admin cases; then pauses a request from the real owner in the private `HeldTalosMachine` wrapper immediately before the live Talos generation check, acknowledges a real Talos revoke, and checks both a new and held request deny. A fixture counter increments only after the owner returns an allowed status read. The harness compares the real application owners' project, user and event counts before and after the request matrix; these counts are a limited observation, not an exhaustive database mutation audit.

Expected output is `Actual MaPi owner, Talos verification and Keto OPL passed the local scoped and held-revocation cases.` See the [candidate report](../../../docs/src/reports/talos-machine-route.md) for the authorization matrix and limitations. This is not hosted evidence, a deployed product policy, or proof that cross-owner revocation and read are atomic.

The harness starts a separate local wrapper Worker and binds it to the real Talos named entrypoint. After project bootstrap it restarts workerd with an exactly two-project synthetic scope in the temporary config; the fixture control routes are loopback-only and must never be deployed. The wrapper is the unchanged production qualification fixture, not a test double.

The fixture also marks an active owner with a synthetic move ID. It checks that a machine read succeeds through the read-only registry recheck, then changes that ID while the final Talos generation check is held. The resumed request must return unavailable without completing a status read. This simulates local fence changes; it is not a hosted relocation or cross-object atomicity proof.

The fixture enables `MAPI_MACHINE_EVIDENCE=1` for the two provisioned owners and
the registry. The owner counts actual entries into the status handler after
the generation and route fences. Read-only snapshots capture that count, the
owner event count, connection change counters and schema digests. Matching boot
IDs are required for a comparison. The test distinguishes the deliberate
fixture fence writes from machine requests and compares state again before and
after releasing a stale request.

For later hosted qualification, use a distinct private application and owner namespace bound to the named wrapper, with a separately trusted control relay and the scoped real Talos control. Supply the two known synthetic IDs through the wrapper's protected scope secret. The local fixture's HTTP controls are not hosted glue. A private, scoped owner-evidence reader must be reviewed separately; its ability to observe must not expose an app test endpoint. Hosted execution remains gated by #195 and #205 and must record deployed versions and binding targets.

To exercise the optional admission timing logs, run `node src/experiments/talos-machine-composition/test-local.mjs --timing-sample`. The scoped local fixture checks the redacted ingress and final-generation events during the usual matrix and a 60-request sample at 3/s. The output reports local stage p95s and the generation p95 separately. The synthetic Keto, tenant, and owner fixture costs differ from the hosted profile.

## Local two-project capacity

With the same build inputs, run the local capacity fixture from the repository root. Use a new evidence path and choose a duration from 1 to 1,800 seconds.

```sh
node src/experiments/talos-machine-composition/capacity-local.mjs 120 /tmp/talos-local-capacity.json --reactors
```

The test binds to loopback, authenticates its fixture controls with a disposable token and deletes its local SQLite state on exit. It uses the actual MaPi application and owner classes, Talos authority and prepared Keto policy in separate local Workers, plus the real tenant, hold and outage services. It exercises the held-revoke and outage matrix before issuing 7,000 and 3,000 keys in two projects. The load schedules 100 status reads per second in a repeating seven-to-three split. It skips expired slots and caps outstanding requests at 128. The response must be exactly `200` with `{"ready":true}`. It checks the MaPi owners' handler-start counts against exact successful responses while comparing registry and owner boot IDs, schema digests, SQLite change counts and owner audit counts. The fixture exits unsuccessfully on an interrupted schedule, missed slot, error or missing or inconsistent final evidence, while preserving available aggregates.

The evidence file records source revision, dirty state, artifact hashes and sizes, local runtime versions, request timing and outcomes. The opt-in reactor events count local startup and replacement emissions and capture the largest observed ready buffer. They do not measure memory throughout the run. The app uses its default local schema and a loopback fixture control, which differ from the hosted OIDC build, schema target and control topology. Provisioning and the matrix can leave reactors warm before the schedule. The measured state excludes Talos, Keto and fixture coordination stores. Results do not qualify a hosted deployment. The [capacity report](../../../docs/src/reports/talos-admission-runner.md#local-two-project-capacity) records observations and the hosted run separately.

For a local concurrent held-revocation check, add `--held-load` to the capacity
command. After the normal grants and key preparation, the fixture issues one
separate probe key per project before taking the owner baselines. During the
same fixed load schedule it parks both probes at the actual final-generation
gate, confirms a scheduled same-project success completes while each is held,
then confirms revoke acknowledgment, a fresh 401 while still held, and a 401
when the held request is released. The fixed-label probe results are separate
from scheduled request statistics; the strict owner/registry comparison still
counts only scheduled successful reads. An incomplete or failed probe fails the
run. The fixture revokes the probe keys before releasing held requests and
attempts bounded cleanup before removing its disposable local store. A global
interruption cancels cleanup RPCs as well; the fixture still stops local workerd
and deletes its disposable storage. This
opt-in is disabled by default and never targets a hosted service. It adds
control traffic during the measured window, so compare its performance with
other runs accordingly. A short or saturated offer window may fail the probe
rather than imply that revocation passed under load.

For a local driver and HTTP transport control, add `--noop` instead of
`--held-load`. The startup admission matrix still exercises the real route.
After preparing the same 10,000 keys, the scheduled requests use the same hosts,
path and bearer keys, with two additional fixture-control headers. The
explicitly enabled, authenticated local wrapper returns the expected response
without calling admission services. The `loopback-noop-control` result measures
the local driver and HTTP path. The owner and
registry snapshots must match exactly, including zero owner handler starts.
The control cannot be combined with `--held-load`, whose probe requires real
scheduled owner traffic.

Add `--idle-sample` to keep the local runtime alive for 15 seconds after the
final owner and registry snapshots. The report records the idle start and end
timestamps for an external local process RSS sample. Interruptions cancel the
idle wait, retain the completed load evidence, and proceed to normal cleanup.

Use `--talos-only` to call the existing wrapped Talos verifier and fresh
generation check. `--keto-only` calls the existing wrapped permission binding
with the synthetic fixture scope selected by host.
Each retains the no-op control's authenticated wrapper, scheduled bearer keys,
startup matrix and unchanged owner and registry requirement. Keep those local
component measurements separate from end-to-end qualification. Compare arms
serially. Both component modes reject `--held-load`.

Add `--observe-during-load` to poll the same read-only evidence endpoint for
both projects every 3.5 seconds during the offer window. Each request is
bounded to 1.5 seconds; the report includes only attempt and failure counts.
The observer stops and settles before final snapshots and idle sampling. It
adds local control traffic and may affect latency, resource use, and object
lifetime; use the same setting across all compared arms. Final snapshot
comparison remains strict. On a registry mismatch, three fixed flags report
whether the boot ID, SQLite change count or schema digest differs. Raw registry
values stay private. A change of boot makes counter continuity uncertain.
Unknown fields still fail the comparison even if all three flags are false.

For a local-only authority-store observation of the startup admission matrix,
add `--authority-evidence`. Separate fixture-only Talos and Keto subclasses
observe both configured projects' schema digests, SQLite change counters,
object boot IDs and whether an alarm is scheduled. The authenticated local
control accepts a fixture index and derives both object names from the trusted
fixture configuration. The harness checks both stores around allows, denials,
outages and recovery. While a request is held it observes both stores before
revoke, then checks the first fresh denial and released denial against a
synchronous counter checkpoint captured in the Talos object after the revoke
transaction and before its acknowledgment. It checks follow-up denials against
that new baseline.

The final result contains aggregate success facts.
Deliberate provisioning, grant, issue, revoke and cleanup writes are outside
the no-write windows. The hold and outage coordinators are outside the observed
store set.
The counter checkpoint cannot distinguish additional writes inside the
intentional revoke itself. Alarm evidence compares only scheduled versus not
scheduled, so it cannot detect a change between two scheduled times. Object
replacement or incomplete observations fail the comparison. These local
snapshots cover the sampled boundaries of each store. Hosted effects and
cross-object atomicity require separate evidence.

## Compare registry continuity offline

Run `node --test src/experiments/talos-machine-composition/compare-registry.test.mjs`
from the repository root. To compare actual reports, use a clean build and
the local capacity command above with `--reactors --authority-evidence`.
Save the following five files in a new private directory. Run each separately
at the default 100 requests per second, without idle sampling or held load.

| File | Seconds | Additional flags |
| --- | ---: | --- |
| short.json | 5 | `--talos-only` |
| quiet.json | 15 | `--talos-only` |
| joined.json | 15 | None |
| observed.json | 15 | `--talos-only --observe-during-load` |
| both.json | 15 | `--observe-during-load` |

Keep reports even on a nonzero exit. Run
`node src/experiments/talos-machine-composition/compare-registry.mjs DIRECTORY --require-lifetime`.
Require the passive lifetime marker on every current arm. Omit the flag only
to inspect historical sets without markers. Mixing formats fails in both modes.
It reads saved evidence without contacting any object. Check the per-arm
completion, owner labels and pass flags. Incompatible inputs, missed requests,
incomplete readbacks and registry restarts produce a nonzero exit. A polled
run cannot clear an unobserved failure. A local pass confers no hosted credit.

### Passive registry lifetime measurement

The loopback capacity Worker records an ephemeral marker at construction
of the shared ProjectRegistry. The scheduled before and after evidence
reads return it to the local harness. The harness drops the marker before
comparing the original evidence and emits only `registryLifetime`. It never
makes a separate keepalive request. Reproduce with the 5-second and
15-second Talos-only arms and the joined 15-second arm, all without the
during-load observer. Run `node --test registry-lifetime.test.mjs` here
for mismatch controls. A changed marker with two changed boot observations
means one registry was reconstructed. Incomplete and conflicting observations
cannot prove continuity. The strict boot comparison and load gates still apply.

For a finer unpolled control, run clean local Talos-only capacity arms with
`--reactors --authority-evidence --talos-only` for 5, 9, 11, 15 and 15 seconds,
one at a time. Save each report separately. Pass the parsed reports as
`{short, nine, eleven, quiet, repeat}` to `compareQuiet` in
`compare-registry.mjs`. Require all five `passed` flags, distinct windows,
matched builds, full load, unchanged owners and one continuous registry in
each arm. Run `node --test compare-registry.test.mjs` for drift controls.
These samples can bracket a transition but cannot establish an eviction timer.

The same before and after evidence requests also retain each synthetic route
privately and emit only `durableRegistry`: whether both sampled active routes
and the registry schema match. Missing samples fail the run. This describes
only the two sampled routes and schema at the boundaries; it cannot establish
that no intervening writes occurred. In particular, SQLite `total_changes()`
is connection-local and cannot establish a no-write interval across registry
reconstruction. These supplemental checks do not change the strict lifetime,
owner, load, or comparison gates and add no requests during the offer window.

For a negative control only, run the joined arm with `--reactors
--authority-evidence --inject-route-drift`. After load drains, the local-only
fixture increments one synthetic active route generation before the existing
final snapshots. The report labels the injection, records route drift, and
must fail; comparators reject injected reports outright. This is a deliberate
write in disposable loopback storage and is not qualifying evidence.

### Registry continuity review

Run `node --test src/experiments/talos-machine-composition/{compare-registry,registry-lifetime,continuity-review}.test.mjs` from the repository root with shell brace expansion. The [ADR 0018 diagnostic](../../../.agents/plans/talos/adrs/0018-registry-continuity.md) compares six isolated, unpolled reports (5, 9, 10, 11, 15 and 15 seconds) against a separately recorded source, runtime and artifact pin. It preserves the strict comparator. The accepted criterion requires independent evidence before a deployment can qualify.

## Wave 1I independent local readback

Test whether Registry reconstruction preserves the two active owners and the
local authorization state. See the [results and hosted limits](../../../docs/src/reports/talos-registry-continuity.md).
Use the prerequisites above in a clean, isolated checkout. Compare all three
Wasm hashes and the baseline, policy and schema to the supplied fixture pins
before starting. Use a private home, scratch directory and no credentials.

```sh
umask 077
out=$(mktemp -d)
fixture=src/experiments/talos-machine-composition
for arm in short-5 nine-9 ten-10 eleven-11 quiet-15 repeat-15
do
  name=${arm%-*}
  code=0
  node "$fixture/capacity-local.mjs" "${arm#*-}" "$out/$name.json" \
    --reactors --authority-evidence --talos-only --post-drain --continuity \
    > "$out/$name.log" 2>&1 || code=$?
  printf '%s %s\n' "$name" "$code" >> "$out/exits"
  test -s "$out/$name.json" || exit 1
done
node --test "$fixture"/{continuity-readback,continuity-review,keeper-review}.test.mjs
```

Use separate output files for every attempt. Preserve each strict process
exit verbatim even when only the Registry changed. The two independent
read-only SQLite scans are outside the measured interval. No polling, idle
observer or during-load hold is permitted here. The deliberate workerd
restart follows all strict samples and post-drain requests. It must change
both owner boot IDs and retain the revoked credential denial. A restart
inside the measured interval is a failure. Simulated acknowledgment and
notification loss exercise the caller and local audit reader only.

The review input is one JSON object. Supply a separately recorded
`pin` with `source`, `runtime` and `artifacts`, plus `samples` (reports),
`codes` (integer exits) and `events` (ordered `talos.local.decision` log
events), each keyed by the six arm names. Keep only the labeled events.
Substitute a distinct random UUIDv4 per trace group, preserving its equality
and checking uniqueness before redaction. Do the same for each restart trace.
Verify private captures, temporary stores and processes are retired after
readback. Run `node src/experiments/talos-machine-composition/local-qualification.mjs INPUT.json`.
Exit 1 retains an incomplete or failed series. An absent supplemental proof
cannot pass. The keeper tests use injected offline readers and synthetic
signatures. They cannot authorize a serving version, reader or workload.

### Passive client timing (Wave 1J)

The capacity driver records per-slot scheduled, offered, admitted, sent and
completed monotonic offsets, backlog depth, in-flight count and client service
interval, plus a Node event-loop delay histogram. Skipped slots keep their
reason and are never retried. The copied scheduler is pinned to the shared
scheduler at the Wave 1J parent and adds observation only; it keeps the
original 100/s schedule, deadlines and 128-outstanding limit. Captures contain
no keys, credentials or request bodies. Client timings do not establish
server-side cause or hosted behavior. Collect them without in-window polling,
keep every strict exit and compare the original six windows independently.
