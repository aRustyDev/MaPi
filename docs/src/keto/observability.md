# Keto observability and operator queries

The alert tables in the five Worker specifications assign an owner, a diagnostic query, an immediate action and a staging test. Treat thresholds and on-call roles as proposed until the service owner records the paging destination, backup and approval in the release packet. The signal contract applies to every environment and every serving or rollback-eligible script.

<a id="sig-outcome"></a>
## Collection and privacy

The indexed private staging and integrated Admin fixtures predate this target. In the integrated config, the owner disables Workers Observability and calls a diagnostic tail that retains allowlisted markers with invocation logs and traces off. On a new candidate, inventory each effective script configuration, prove redaction with synthetic requests and verify matching diagnostic records at the configured destinations. Keep the narrower canary evidence attributed to the run that produced it. [Integrated owner config](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/wrangler.integrated-owner.jsonc) · [Retained canary procedure](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/README.md#retained-diagnostic-canary)

Enable `observability.enabled`, Workers Logs, Traces, `observability.issues.enabled` and `logpush` for each script in the effective environment config. Verify the selected Wrangler version supports Issues, publish reviewed source maps and enable query redaction. Start with 10% production traces and 100% isolated qualification traces. Set the minimal structured outcome log stream to full collection. Derive safety counters and completion from authoritative receipt checks and independent probes as well as invocation outcomes. Sampling, truncation or a dropped invocation can otherwise hide an event. [Workers Issues settings](https://developers.cloudflare.com/workers/observability/issues/) · [Workers Logpush configuration](https://developers.cloudflare.com/workers/observability/logs/logpush/)

Record timestamp, environment, release, actual script/version, role, bounded operation/outcome/reason and opaque server-generated correlation for restricted troubleshooting. Span ingress → owner route → owner view → evaluation → final read/commit. At broker settlement, record the attempt only after reading the durable owner confirmation and verifying the sink digest. Correlate attempted acknowledgment with independent owner readback during drills. Treat a missing log as an unknown broker outcome. For an outbox event or job step, start a new trace per attempt, linked by protected, short-lived correlation. Separate Wasm load, trap, timeout and policy denial. Record latency distributions, eligible volume, healthy heartbeat, ready/paused reason, oldest pending age, attempts and durable completions. Exclude raw request URLs and queries, native credentials, CSRF, identifiers, grants, roster entries, event payloads, keys, SQL, exception text and snapshots. Keep IDs out of metric dimensions. Dashboards group by environment, release and role and show the operating thresholds beside user outcomes.

Send the account `workers_trace_events` dataset to private diagnostic R2 with an allowlist for active and rollback script names. Select only reviewed fields such as `ScriptName`, `EventTimestampMs`, `Outcome` and sanitized `Logs`. Restrict all console writers including dependencies. Exclude raw `Event` and `Exceptions`. Diagnostic R2, business audit R2 and recovery artifacts have separate access, encryption custody and retention. Workers have no diagnostic bucket binding. Proposed diagnostic retention is 30 days in production and seven days elsewhere, subject to Security approval. Verify deletion and legal-hold behavior under the approved policy.

<a id="sig-diagnostics"></a>
## Diagnostic queries

Use the following SQLite queries on a restricted, read-only investigation extract. The proposed adapter materializes `keto_signal(ts_ms, env, release, worker, signal, reason, value)` from allowlisted outcomes and measurements. `value` is 1 per occurrence or the measured gauge in its indicated unit. The operator binds the exact environment, release, worker and UTC interval. Produce the extract from the operational stream for incident response. Independently reconcile it to redacted R2 records in a Logpush incident. Preserve missing data as unknown. This design introduces no application database binding.

~~~sql
-- Q1. Counts and last occurrence for one bounded signal, grouped by reason.
SELECT reason, SUM(value) AS total, MAX(ts_ms) AS last_ms
FROM keto_signal
WHERE env=:env AND release=:release AND worker=:worker AND signal=:signal
  AND ts_ms>=:start_ms AND ts_ms<:end_ms
GROUP BY reason ORDER BY total DESC;

-- Q2. One eligible row per completed attempt. Failures / eligible attempts.
SELECT COUNT(*) AS eligible,
       SUM(CASE WHEN reason=:failure THEN 1 ELSE 0 END) AS failed,
       1.0 * SUM(CASE WHEN reason=:failure THEN 1 ELSE 0 END)
           / NULLIF(COUNT(*),0) AS fraction
FROM keto_signal
WHERE env=:env AND release=:release AND worker=:worker AND signal=:signal
  AND ts_ms>=:start_ms AND ts_ms<:end_ms;

-- Q3. One-minute readings for durable age, depth or consecutive probe failures.
SELECT CAST(ts_ms/60000 AS INTEGER) AS minute, MAX(value) AS peak,
       MAX(ts_ms) AS last_reading
FROM keto_signal
WHERE env=:env AND release=:release AND worker=:worker AND signal=:signal
  AND ts_ms>=:start_ms AND ts_ms<:end_ms
GROUP BY CAST(ts_ms/60000 AS INTEGER) ORDER BY minute;
~~~

For the strong SQLite profile, measure `oldest_history_pending_seconds` from the oldest durable owner transition awaiting verified journal readback. Emit zero when all local commits have cleared that fence. Correlate a page with append and lookup latency, independent head verification and the release manifest’s effective write deadline. Report seconds consistently across these readings and threshold evaluation.

For Q2, emit `dependency_failed` only for downstream 5xx/timeout and `budget_exceeded` only for exceeded evaluator caps. Count other eligible outcomes once, including authorized denials and successes. For Q3 the monitoring plane records one reading per minute, even at zero, and resets the consecutive-failures value after a successful probe. Require consecutive complete minutes for a sustained threshold. A gap in measurements opens a telemetry investigation. Link a failing time bucket to its restricted traces/receipts through authorized inspection. Use request volume, p95/p99 latency, and committed-to-confirmed audit lag alongside alert counts to judge recovery.

<a id="sig-archive"></a>
## Independent archive monitor

An out-of-band monitor invokes a synthetic operation through each role's normal entry point every five minutes, explicitly records its expected marker and release outside the Logpush destination, and reads the sanitized matching marker from R2 through a read-only operations credential. For Audit Delivery use an isolated synthetic event with a verified terminal receipt. For idle Control exercise the scoped status path. Never infer consumer health from receiving an empty batch. The monitor exports the age in seconds of the oldest overdue/unmatched expected marker as `archive_gap_seconds` on the independent operational channel (zero when all are matched). Record monitor heartbeat through that channel. If the monitor itself stops producing readings, the external scheduler's missed-run alarm pages Observability after two missed five-minute runs. Query its run history for the environment and slot, restore scheduling or access, and in Staging suspend two isolated runs then verify automatic resumption. A missing R2 record alone cannot identify whether issuance, selection, transfer or destination read failed.

| Alert | Owner | Diagnostic query | Runbook action and clearing condition | Staging qualification |
| --- | --- | --- | --- | --- |
| Archive marker outstanding over 900 s | Observability on-call | Q3 `archive_gap_seconds` plus independent expected-marker ledger and Logpush job status for the actual Worker name | Verify synthetic invocation, script opt-in, account selection, destination credentials and receipt. Clear after two consecutive matched markers and check the missing interval. | Exclude the synthetic slot from its isolated job, verify the independent page, restore selection and confirm two receipts. |
| Operational readings missing for two sampling intervals | Observability on-call | Q3 for the expected gauge and the independent scheduler's last successful run | Repair collector or permissions, confirm fresh zero and nonzero readings. Keep uncertain service state visible. | Stop the isolated collector, observe missing-data alert and restore it. |

<a id="gate-observability"></a>
## Release evidence

In Staging capture one success, ordinary denial, controlled sanitized error visible in Workers Issues, dependency timeout, recovery and both archive monitor failure modes. For each alert in the Worker specifications, run its fault drill, record the diagnostic query and values before/during/after, sight the notification at its proposed destination, verify the mitigation and clearing condition. For a zero-tolerance invariant, exercise the rejected unsafe operation as a negative control, then replay a labeled sanitized violation fixture into the isolated detector. Verify the first does not page for a committed violation and the second does. Never induce an unsafe production effect. Deduplicate by environment, role, signal and release. Clear latency, readiness and backlog alerts after two healthy evaluation windows. Clear integrity alerts only after the accountable owner verifies the invariant and authorizes reopening or settlement. Archive a redacted evidence reference and the exact query window. Production owners must approve target budgets and retention and qualify the end-to-end detector before claiming coverage.
