# Bounded private tail sampling

This is local tooling for the already approved #199 window. Do not run it before the exact hosted profile and #198 qualification are approved. From the repository root, with installed pinned Wrangler and the selected account authenticated, set `CLOUDFLARE_ACCOUNT_ID` to the account in the protected #198 qualification. Create a mode-0600 JSON file of synthetic known-secret canaries as `{ "canaries": ["..."] }`; do not put credential values in arguments, source or logs. Supply paths to mode-0600 qualification and canary JSON files:

```sh
node scripts/talos-telemetry-sampler.mjs .mapi/machine-held-private/qualification.json .mapi/machine-held-private/tail-canaries.json
```

The sampler opens two Wrangler `tail --format json` sessions for the app and Talos configuration only, sampling at 5% and filtering each by the version ID in the supplied qualification. It keeps events in bounded process memory, disables Wrangler disk logs and telemetry, suppresses raw output and stderr, terminates tails after 90 seconds, and prints only per-Worker counts and a detection flag. It exits nonzero on detection, stream failure, malformed or oversized events, missing observations, or premature tail exit. The sampling window includes connection startup; lack of confirmation that every invocation was streamed, version or deployment changes, and sampling drops limit its evidentiary value. A clean sample is not proof that all logs or traces are redacted and does not replace the required full telemetry review. This tool does not authenticate the #198 artifact or verify current deployment; perform the independent qualification and pin checks before and throughout the load run. The known-secret canaries are caller-supplied and do not automatically include the load fixture's in-memory keys.

Run `node --test scripts/talos-telemetry-sampler.test.mjs` for synthetic parser/redaction tests with no network. Never publish raw telemetry, canary files or protected qualifications.

## Reactor startup observations

On an approved candidate, enable `TALOS_REACTOR_OBSERVATION=1` for Talos and
`MAPI_KETO_LIFECYCLE_DIAGNOSTICS=1` for the held Keto Worker before qualifying
the exact versions. The flags emit fixed start and outcome events without
adding storage writes. Pin every changed Worker and rerun integrated admission
before sending the #199 load.

Capture Talos and Keto separately from before the measured interval until the
final arrivals finish. Use the approved account and exact versions with Wrangler
JSON tail. Filter Talos to `mapi.talos.reactor` and Keto to `mapi.keto.reactor`
using `--search` and keep each capture and its stderr private. The Talos config
is `src/workers/talos/wrangler.jsonc` with `--env staging`. The Keto config is
`src/workers/machine-held-support/wrangler.keto.jsonc`. Use `--version-id` for
each capture. Keep the completed JSON files and the verified deployment
inventory in mode-0600 files, then run the offline reducer with the exact UTC
window and a new private output path.

```sh
node scripts/talos-reactor-observations.mjs "$INVENTORY" "$START_ISO" "$END_ISO" \
  "$TALOS_CAPTURE" "$KETO_CAPTURE" "$PRIVATE_OUTPUT"
```

The reducer attributes each attempt by its log timestamp in the half-open
window and pairs its outcome within the same version-matched invocation frame.
Ready and failed pairs, unresolved attempts, and discarded observations are
counted separately. Run separate reductions for provisioning and the load
interval if both were captured. Include in-window fault and lifecycle probes
when interpreting totals. Sampled logs, stream gaps or duplicates may affect
the observed counts. Coverage stays unverified, and a zero observation gives no
proof of zero starts. These are reactor events. Durable Object sessions and
platform isolate startups need their own evidence. [Cloudflare real-time logs](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)
