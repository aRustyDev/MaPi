<a id="app-talos"></a>
# Talos TADR-04 local qualification

December 8, 2026. The local ADR 0010 policy fence model passed **15 tests and subtests**. The run exercised the owner’s comparison and dispatch rule, with a test-controlled policy writer that advances the owner fence before acknowledging. Qualification of the distributed ordering and capacity remains with W-005 and W-006. [ADR 0010](../../../../.agents/plans/talos/adrs/0010-policy-revision-at-machine-dispatch.md) · [TADR-04 qualification](../../../../.agents/plans/talos/delivery/adr-resolution.md#qualify-policy-fence)

<a id="local-run"></a>
## Local run

Run from the MaPi root on Darwin arm64 with Node `v26.14.0`. The working tree base was `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. The fixture files were present in the working tree, so the digests below identify the exact tested inputs. Each case resets to synthetic in-memory project state. The test clock and a deferred final key comparison control ordering. The fixture records handler starts and effects in memory. The command exited 0 with 15 passed, 0 failed, and 0 skipped or cancelled. Experiment README (local source: `src/experiments/talos-adr-contracts/README.md`)

```sh
node --test --test-reporter=tap src/experiments/talos-adr-contracts/policy-dispatch.test.mjs
```

| Tested input | SHA-256 |
| --- | --- |
| Policy dispatch model (local source: `src/experiments/talos-adr-contracts/policy-dispatch.mjs`) | `b6760493b15010bdeb0a59bea7c11f54b78933c54f84a31cbc47b1d1177b3dfa` |
| Policy dispatch test (local source: `src/experiments/talos-adr-contracts/policy-dispatch.test.mjs`) | `51ab0789fa5337adf849235adc102cd8b527595fbc2072464d40b828986e6be8` |

| Case and expected outcome | Observed result |
| --- | --- |
| <a id="gate-policy-revoke-first"></a> Policy revoke wins before admission. Hold the request after the policy allow while the final key check is pending, keep the key valid, then advance the owner fence. | **Passed.** The request was denied with zero recorded handler starts and effects for project A. Project B admitted its own request. |
| <a id="gate-admission-first"></a> Admission wins before policy revoke. The handler can start, then a later request with the old policy revision must deny. | **Passed.** The handler started before the writer advanced the fence. The later request denied and the start count stayed at one. |
| <a id="gate-independent-key-check"></a> Talos key revoke or expiry wins during the final await. The policy allow cannot bypass key eligibility. | **Passed.** The revoked key denied with no recorded handler start. The key at its expiry boundary denied with no recorded effect. |
| <a id="gate-unavailable-or-mismatched-evidence"></a> Missing or invalid evidence prevents dispatch. | **Passed.** All 11 subtests returned unavailable with zero starts and effects. They cover a missing or unreadable owner fence, held or unreadable hold state, route generation mismatch, obsolete dataset, and a policy revision ahead of the fence. They also cover unavailable policy or key comparison, foreign scope and a mismatched resource type. |

## Exact candidate evidence still required

| Gate | Evidence to collect |
| --- | --- |
| <a id="gate-w005-policy-ordering"></a> **W-005-B/C · Distributed ordering.** | MaPi resource and Keto policy owners must identify each writer that can invalidate the approved route and agree on when the owner fence advances relative to policy commit and acknowledgment. Pin the actual Owner, Keto and Talos bindings and versions. On that candidate, independently witness the policy acknowledgment, owner fence revision, final key check, handler starts and protected effects for both orderings while the key remains valid. Verify the unaffected neighbor, fresh key reauthorization and separate Talos key-revoke control. Exercise a lost fence-update reply, retry under the original operation, owner restart and unavailable dependencies. The local fixture supplies the acknowledgment order as an assumption and tests handler start rather than completion of in-flight work. [W-005 specification](../../../../.agents/plans/talos/phase/0005-hosted-admission/spec.md) |
| <a id="gate-w006-policy-capacity"></a> **W-006 · Capacity and dependency impact.** | After W-005-D authenticates the same candidate and the observation window is approved, measure dispatch latency and availability under the admitted workload and verify fresh and held denial with zero rejected effects. Measure revoke acknowledgment latency and behavior during owner or policy unavailability against budgets agreed by the owners. Attribute measurements to the exact versions and reconcile them with the W-006 result. The local runner durations describe the fixture only. [W-006 specification](../../../../.agents/plans/talos/phase/0006-capacity-and-redaction/spec.md) |

ADR 0010 remains proposed. This run used no external endpoints or persistent resources.
