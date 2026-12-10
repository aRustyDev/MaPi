# Woven account-token catalogue, Logpush occupancy and R2 delivery

Run each check independently from the MaPi repository root with Python 3.8 or later. The script sends HTTPS GETs to `api.cloudflare.com` and prints an allowlisted JSON result only after the check completes. Run the command under the identity that owns the corresponding capability. Read-only script (local source: `scripts/check-woven-cloudflare.py`) · [Keto permissions map and dated Woven evidence](../../reports/keto/cloudflare-permissions-map.md#woven-account-verification)

## Minimum permissions

| Check | Minimum bearer-token permission and resource | Requests under `/client/v4/accounts/{account_id}` |
| --- | --- | --- |
| Catalogue | `Account API Tokens Read`, Woven account only | GET `/tokens/permission_groups`. Returns group definitions and whether the caller may select them. [Cloudflare catalogue API](https://developers.cloudflare.com/api/accounts/tokens/permission-groups/methods/list/) |
| Jobs | `Logs Write` (dashboard **Account → Logs → Edit**), Woven account only | GET `/logpush/jobs`. Cloudflare requires a write-capable identity for this read. Have an existing Logpush operator run this one command and return its counts when investigators may hold only read grants. [Job list API](https://developers.cloudflare.com/api/logpush/account-jobs/methods/list/) · [Dashboard permission](https://developers.cloudflare.com/workers/observability/logs/logpush/) |
| Delivery | `Workers R2 Storage Bucket Item Read`, only the diagnostic destination bucket in Woven | GET `/r2/buckets/{bucket}/objects` with a prefix, then GET `/r2/buckets/{bucket}/objects/{key}` for candidate batches. The credential grants bucket-level access. The prefix limits this scan. Use the archive reader's Cloudflare API bearer token. Keep the Logpush writer's S3 access key and secret with its custodian. [R2 list API](https://developers.cloudflare.com/api/r2/objects/methods/list/) · [R2 get API](https://developers.cloudflare.com/api/r2/objects/methods/get/) |

## Commands

Use Bash or zsh. Replace the quoted placeholders locally. Copy Woven's account ID from the dashboard and compare it to the account selected for staging in `wrangler.app.jsonc`. Each command prompts privately for its own token. An unattended runner can inject the corresponding secret as `WOVEN_CATALOGUE_TOKEN`, `WOVEN_LOGPUSH_TOKEN` or `WOVEN_R2_TOKEN` for that process. Keep token values out of command arguments, shell history and transcripts.

```sh
export WOVEN_ACCOUNT_ID='<Woven account ID>'
umask 077
evidence_dir="$(mktemp -d)"
```

### Export the account-token permission catalogue

```sh
python3 scripts/check-woven-cloudflare.py catalogue > "$evidence_dir/catalogue.json"
```

The export includes each public permission-group ID, name, scope types and the caller's `is_selectable` flag. A missing optional field is `null`. Record the reader's role class separately, for example “account-token catalogue reader”. A positive flag describes that reader at the check time. Testing issuance or a principal's actual grants is a separate operation. [Cloudflare catalogue semantics](https://developers.cloudflare.com/api/accounts/tokens/permission-groups/methods/list/)

### Count account Logpush jobs

```sh
python3 scripts/check-woven-cloudflare.py jobs > "$evidence_dir/jobs.json"
```

`account_jobs` counts all account-level jobs returned across datasets. `workers_trace_events` counts just that dataset. Each reports configured, enabled and disabled jobs. Compare **configured Workers Trace Events jobs**, including disabled jobs, with the last observed Woven allocation of four. Reconfirm the current entitlement before reserving a slot. An enabled job alone gives no evidence of receipt. [Woven entitlement observation](../../reports/keto/cloudflare-permissions-map.md#woven-account-verification)

### Verify a previously issued marker in R2

Get the exact Worker script name, unique opaque marker and invocation time from the independent synthetic monitor's receipt for the intended slot and release. Get the bucket, jurisdiction and narrow delivery prefix from the diagnostic destination owner. Never paste a destination URL or query string into these variables. The command only reads existing batches. [Keto monitor and overdue-marker procedure](observability.md) · [Workers Trace Events fields](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/)

```sh
export R2_BUCKET='<diagnostic bucket name>'
export R2_PREFIX='<actual delivery prefix including the UTC date>/'
export R2_JURISDICTION='default'  # replace for a jurisdictional bucket
export EXPECTED_WORKER='<exact script name from the monitor>'
export EXPECTED_MARKER='<unique synthetic marker from the monitor>'
export PROBE_UTC='<invocation time in UTC, e.g. 2026-12-09T03:50:00Z>'
python3 scripts/check-woven-cloudflare.py delivery > "$evidence_dir/delivery.json"
```

The scan follows R2 listing cursors. It reads plain or gzip newline-delimited JSON from objects modified at or after the start of the event window. A receipt requires the exact `ScriptName`, integer `EventTimestampMs` within two minutes of the recorded invocation, and the distinct marker in a console `Logs[].Message` string from that same event. A match confirms delivery of that invocation to the selected destination. It does not establish continuous delivery or cover another script or release.

| Exit | Meaning and operator action |
| --- | --- |
| 0 | Catalogue or counts exported, or R2 delivery confirmed. |
| 3 | R2 scan completed with `delivery: unconfirmed`. Check the expected marker, Worker, configured fields, sampling and batch delay. If delivery could cross UTC midnight, repeat with the next actual date prefix. Use a separate output file to preserve both observations. Follow the overdue-marker procedure after 900 seconds. |
| 1 | Check incomplete. A 401 or 403 calls for checking the credential and its selected resource with the owner. For an R2 failure also verify jurisdiction, prefix and batch format. For pagination or transport failure, repeat the check. Treat any empty output file as missing evidence. |

## What to share

| Safe for the Keto permissions review | Keep in the restricted operator environment |
| --- | --- |
| `catalogue.json` with UTC time, count, public **group** IDs, group names, scope *types* and selectability. Include only the generic reader role class alongside it. | Token IDs or values, token policy/assignments, selected resource IDs, account and zone IDs, email addresses, principal names and authorization headers. |
| `jobs.json` with UTC time and the two sets of aggregate counts. | Raw job list, job IDs or names, script filters, destination name or configuration, destinations with embedded credentials, and free-text API errors. |
| `delivery.json` with UTC time, `confirmed` or `unconfirmed`, and number of batches examined. For an incomplete check, share the check name and HTTP status if available. | Bucket, prefix, object keys and metadata, Worker name, probe marker, raw events, exception text, URLs, cookies, secrets and terminal transcripts. |

Review the individual JSON files before attaching them. Keep the independent monitor receipt with its owner for reconciliation. Limit circulation of caller-specific selectability and capacity figures to the intended review audience.
