# Keto retained-log revoke diagnostic on 451799f

The December 5, 2026 private Woven diagnostic used the clean #584 merge
`451799f7595f31d3af4bc33181b84c0cff9aa2b1`. The split owner Wasm had
SHA-256 `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`.
The generated-owner marker harness passed before deployment. The original
D1 scheduler offered 15 hot point checks, two hot Admin lists, one
serialized mutation and one independent cold check per second, with a
maximum of 16 outstanding. Four synthetic projects in two tenant scopes
had 25,000 indexed tuples each. The canary used a separate synthetic
project. [Retained diagnostics #584](https://github.com/aRustyDev/MaPi/pull/584) ·
[Earlier diagnostic #583](https://github.com/aRustyDev/MaPi/pull/583)

| Worker | Diagnostic version at 100% | Ordinary version after restoration |
| --- | --- | --- |
| Admin owner | `9da1212d-b144-4c23-b233-54e0745547bf` | `062407ad-6349-4f7c-972b-cad1b0311bfa` |
| Evaluator wrapper | `051e8383-0f46-468e-ad1f-50098887c0d1` | `8278a6ea-39da-482d-aaea-a39664aea0dc` |
| Retained diagnostics Tail Worker | `c09e1997-6ece-49ff-9204-513db1756ab2` | Detached from owner |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Audit control | `b4ed5144-2f22-4e61-a422-c33b1850f147` | `b4ed5144-2f22-4e61-a422-c33b1850f147` |
| Indexed graph | `9d32b060-53b8-43e4-acb6-cbd617977517` | `9d32b060-53b8-43e4-acb6-cbd617977517` |

## Retained canary and revoke

Before seeding, the scoped list canary returned an empty 503 at
`2026-12-06T00:24:22.854Z`. In Woven Workers Observability Events,
the Tail Worker name and exact integrated owner version returned one
`mapi.admin.unavailable` marker with `list / evaluator_binding / http_status`
and source timestamp `00:24:22.220Z`. The ordinary owner version returned
zero matching rows with the same `00:24:00–00:25:00Z` filter. The actual
projected payload and the sink version were verified before the runner
started. Owner log persistence was off. The sink retained custom logs
with invocation logs off.

The measured run began at `00:28:14.987Z`. Revoke 99 returned HTTP 503
between `00:35:47.989Z` and `00:35:48.077Z`. The runner stopped new
offers at **7m 33.090s** of the planned 10 minutes and drained. The
retained query for the same owner and `operation = "delete"` returned
one row in the `00:35:00–00:37:00Z` query window. Its source timestamp
`00:35:48.032Z` falls inside the failed DELETE, with
**`snapshot / capture`**. This phase precedes evaluator preparation and
the binding call. The live tail contained the canary marker.

The failed grant's exact audit returned HTTP 200 with one create and
zero revokes before and after restoration. **Revoke 99 did not
commit.** Each of the 98 acknowledged revokes had one create and one
revoke in the exact grant audit. The first product read after an
acknowledged revoke was denied. All six synthetic sessions logged out.

## Likely cause and local reproduction

The capture reads every `authz_assignments` row for the project, including
revoked grants, and rejects more than 100 rows. The pinned project
provisioning code inserts a project-secret setup assignment. The D1
bootstrap adds one actor assignment, and each cycle creates a distinct
delegate assignment whose revoke sets `revoked_at`. The two bootstrap
rows, 98 revoked rows and the freshly created 99th grant account for
101 rows without an increase in live delegation.

A disposable SQLite reproduction used the pinned Nextgen migrations and
the shipped owner capture code. The 100-row case produced a proof.
Adding the 101st row made projection throw `snapshot limit exceeded`
and capture return no proof. The pending grant remained unrevoked.
The hosted marker identifies the capture phase. The row-limit exception
was observed in the local reproduction.

## Partial-run measurements and restoration

| Lane | Offered | Attempted | Succeeded | Skipped | Errors | Successes/s | Successful p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hot point check | 6,797 | 3,415 | 3,415 | 3,382 | 0 | 7.537 | 2,728.35 ms |
| Hot Admin list | 907 | 427 | 336 | 480 | 91 | 0.742 | 320.61 ms |
| Serialized mutation | 454 | 198 | 197 | 256 | 1 | 0.435 | 510.40 ms |
| Independent cold check | 454 | 189 | 189 | 265 | 0 | 0.417 | 300.75 ms |

Of 427 scored authorized lists, 336 returned 200, 89 returned 404 and
two returned 503. The separate, expected first post-revoke denial brings
the raw list 404 count to 90. The retained DELETE marker attributes the
revoke failure. The causes of the two list error classes remain open.
The mutation lane recorded 99 creates with 201, 98 revokes with 204 and
one revoke with 503. The p95 for acknowledged writes alone was 510.12 ms
across 197 acknowledgments. Peak outstanding requests reached 16.

Ordinary staging was restored and the owner tail consumer detached.
The ordinary native and split smoke passed **40/40** at
`00:37:00.519Z`. The controller rechecked the ordinary versions and
the empty tail-consumer list before releasing the staging lock at
`00:37:09.622Z`.

**D3 remains on hold and capacity sign-off remains open.** The exact
deployment reproduced a revoke 503 and ran only a partial diagnostic.
The local worktree retains redacted checkpoints, the canary receipt,
the retained revoke row, the isolated reproduction command and the
restoration journal under `.mapi/diagnostic-retained/`.
