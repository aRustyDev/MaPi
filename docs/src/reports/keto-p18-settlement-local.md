# Keto P18 deferred reads and witness settlement

This follow-up to the [binding fixture](keto-p18-binding-local.md) starts at
`268f1416c9fd21869e28118c69f4155c78a06395`. It covers synthetic local ingress
only. The owner ran these checks on December 23, 2026. Independent acceptance
of this change is pending. KET-P-18 stays open.

## Evidence boundary

The observer supplies the scoped check with a per-request graph capability
and a bounded set of fixture flags. It records lookups before calling the
namespace, rejects access through other environment keys and tracks both RPCs
and nested work registered through the supplied `waitUntil`. It seals the
capability and any retained stubs before taking the snapshot, or when the
deadline expires. A direct plain check reaching the local graph emits a
diagnostic and attempts to leave a SQLite marker. An unexpected observed
check produces an extra graph journal row.

The decision returns without waiting for the outer witness. Graph journal
insertion starts before evaluation. Completion is staged after evaluation.
Both sync acknowledgements are required, with no guarantee that the first
sync finished before evaluation. Each graph and observer write has a single
1.5 second settlement deadline, including observer background drain. Failure,
timeout or missing acknowledgement rejects the evidence. A late reply cannot
promote an earlier timeout. Timing out does not cancel underlying storage work.

The runner waits up to five seconds for settlement records after the final
response, closes the child and its output streams, and reads the SQLite files
read-only. It derives expected IDs in a second, disposable Miniflare instance
without the candidate handler or observer. It verifies class directories,
filenames, exact record fields, canonical calls, attempt and response trace,
observed RPC trace, query counts and the SHA-256 digest of each saved row
against the separately captured receipt. An empty denial must match its own
attempt and trace. The malformed request has a separate attempt and null trace.

## Reproduce locally

Use a clean local checkout, pinned cached dependencies, a temporary home and
scratch directory, and an OS policy denying outbound connections except
loopback. The owner used Node 26.14.0, Wrangler 4.165.0, and the reactor and
policy hashes in the original binding report. The local runner uses
`src/experiments/keto-sqlite-do/scoped-independent.wrangler.jsonc`, the
default environment, synthetic selectors, no credential file and an isolated
storage directory. Disable metadata fetch, automatic collection, metrics and
update checks. From the repository root run

```sh
node --unhandled-rejections=strict --test src/experiments/keto-sqlite-do/scoped-*.test.mjs worker/permission-adapter.test.js
node src/experiments/keto-sqlite-do/test-scoped-local.mjs baseline
node src/experiments/keto-sqlite-do/test-scoped-controls-local.mjs
```

All 30 focused tests passed. The baseline returned the expected decisions
including recovery from a backend fault and the first denial after revoke.
It captured 12 ingress events, 12 metric samples, 16 graph events, eight
journal rows and 13 observer records, including malformed input. It verified
21 receipts and rejected all eight equal-count swaps. Missing reference
returned 400. All 13 negative children exited 1 with the expected reason.

| Injected control | Expected diagnosis |
| --- | --- |
| Pre-denial, deferred denial, alternate binding, throwing lookup | Access before scope denial |
| Wrong destination or extra deferred read after allow | Observer access mismatch |
| Extra deferred observed check | Witness count mismatch |
| Raw graph alias outside the facade | Unattributed graph access |
| Stalled background drain or delayed observer or graph acknowledgement | Witness timeout |
| Rejected observer or graph acknowledgement | Witness write failed |

Two initial control diagnoses were inconclusive. The deferred allow control
now excludes an empty malformed response before decoding. The checker now
reports explicit timeouts ahead of missing rows. The complete matrix passed
after these fixes. The runtime controls simulate failed and delayed replies
after the local sync call. Node tests also exercise rejected and pending sync
promises with a visible insert and verify the response and late disposition.

## Limits and custody

The runner removes its temporary fixture state on child closure. Retain the
local source, digest-matched ignored artifacts and redacted receipts for review.
The namespace reference shares the pinned emulator implementation. The digest
binds two local observations and cannot authenticate a compromised collector
or distinguish byte-identical records. The fixture covers its registered work
and graph methods. It cannot certify arbitrary external bindings, all SQL
attempts, native interruption, final authorization at release, comprehensive
redaction, or provider identity. The native collector is disabled. Keep D3 and
hosted work off. No shared stage or tracker changes are implied.
