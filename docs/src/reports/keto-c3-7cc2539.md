# Keto C3 hosted Admin list qualification

## Candidate and fixture

The December 5, 2026 private Woven window exercised merged source
`7cc25399757c26b445ef5bd16fb8d7c80696c55c`. The release owner confirmed
independent approval before the merge. Keto Admin CI passed on the exact PR
head `e6eb2252cbd2df627bfe16542aa81248abe76264`. C1 and C2 provided the
local membership and continuation proofs. [Fixture PR #568](https://github.com/aRustyDev/MaPi/pull/568) · [Exact-head CI](https://github.com/aRustyDev/MaPi/actions/runs/47490825510) · [C1](keto-c1-035a710.md) · [C2](keto-c2-4668ea0.md)

| Role | Hosted version |
| --- | --- |
| Native bootstrap owner | `caf6d283-3509-4f4c-98d9-e82b08056f02` |
| C3 split Admin owner | `7879b668-6edc-4108-8172-193fb93ddbe2` |
| C3 control | `202b51a9-9501-4852-9d45-338d77c0f840` |
| C3 evaluator proxy | `be8efa80-b678-4e90-b56f-afd1cdf8e631` |
| Pinned evaluator behind the proxy | `168fc83d-7646-48b3-a73a-5a784151593d` |

The C3 owner retained the private `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`
bindings, migration tags `v1` and `v2`, and schema target 2. The scoped Alpha
and Empty owners both reported applied schema 2, owner generation 1, and the
expected owner, control, and proxy versions. A fresh loopback relay observed a
signed continuation before the matrix started. Wrangler confirmed the same
allocations after the matrix.

| Build input | SHA-256 |
| --- | --- |
| Split owner Wasm | `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd` |
| Pinned evaluator Wasm from the ordinary artifact record | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Current list policy | `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2` |

The declared fixture used password sessions on synthetic Alpha, Beta, and
Empty projects. Page size was 2. Members B and C had identical user IDs and
sort keys across Alpha and Beta. The Admin route used the ordinary
`decodeProjectAdminList` client mapping.

## Hosted results

| Case | HTTP | Ordered members | Continuation | Wire code and client result |
| --- | --- | --- | --- | --- |
| Alpha first page | 200 | A, B | Signed | `page` |
| Alpha valid next page | 200 | C | Absent | `page` |
| Beta overlap | 200 | B, C | Absent | `page` |
| Alpha cursor replayed in Beta | 400 | None | Absent | `req.invalid`, `error` |
| Authorized Empty viewer | 200 | None | Absent | `page` |
| Ungranted Alpha viewer | 404 | None | Absent | `proj.not_found`, `error` |
| Scoped evaluator unavailability | 503 | None | Absent | `error` |
| Healthy Alpha control | 200 | A, B | Signed | `page` |
| Healthy Beta control | 200 | B, C | Absent | `page` |
| Same Alpha cursor after grant | 409 | None | Absent | `mapi.admin_list_restart`, `list_restart_required` |
| Same Alpha cursor after reverted grant | 409 | None | Absent | `mapi.admin_list_restart`, `list_restart_required` |
| Fresh Alpha cursor after policy pin change | 409 | None | Absent | `mapi.admin_list_restart`, `list_restart_required` |

Independent Keto point decisions denied the known ungranted viewer and
allowed the outage viewer against the healthy evaluator. The proxy emitted
one version-matched fault event during the outage case. Grantee audit counts
were one grant and zero revokes after the create, then one grant and one
revoke after the revert. After both the graph and policy restart cases, a new
traversal returned A and B on page one, then C with no continuation.

The fixed earlier pin advanced the list revision from 2 to 3. The ordinary
list preflight restored the current policy digest at revision 4. The old
cursor returned the typed zero-row response. The control confirmed the
restored current digest before teardown.

## Restoration

The ordinary private owner was restored before fixture withdrawal. The first
ordinary smoke passed all 40 assertions. Wrangler flagged the temporary
evaluator as a dependency of the owner Worker. Version readback attributed
the reference to the inactive C3 version and showed the ordinary owner at
100% with its direct binding to the pinned evaluator. The controller removed
only the two temporary C3 services, repeated the full ordinary smoke after
both were gone, and verified all four ordinary versions at 100%.

| Restored role | Version at 100% |
| --- | --- |
| Admin owner | `062407ad-6349-4f7c-972b-cad1b0311bfa` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Admin control | `b4ed5144-2f22-4e61-a422-c33b1850f147` |
| Unscoped race evaluator | `8278a6ea-39da-482d-aaea-a39664aea0dc` |

The final smoke passed all 40 assertions at 02:06:28 EST. The
controller stopped the relay and released the shared lock at 02:06:34 EST.

## Reproduction and handoff

Run the [C3 hosted runbook](https://github.com/aRustyDev/MaPi/blob/7cc25399757c26b445ef5bd16fb8d7c80696c55c/src/workers/keto-admin/README.md#c3-hosted-list-qualification)
from the tested merge. The hosted client entry point is
`node scripts/admin-c3-hosted.mjs <loopback-url> <private-state-dir> <owner-json> <control-json>`.
Use the refreshed ordinary relay and the two-phase `smoke.mjs` command from
the same runbook for restoration. The retained operator journals contain
25 redacted case checkpoints, the evaluator witness, and the ordinary
smoke statuses.

**C3 passed on `7cc2539`.** Carry these results into the separately assembled
integrated Admin gate. [Listing #207](https://github.com/aRustyDev/MaPi/issues/207) · [Integrated Admin #148](https://github.com/aRustyDev/MaPi/issues/148)
