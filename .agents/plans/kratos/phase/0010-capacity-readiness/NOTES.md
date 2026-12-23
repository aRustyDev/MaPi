# 0010 · Stage notes

## Known considerations

The 45-second common and streamed builds completed 1/900 and 5/900 primary reads, 0/90 primary password attempts each, and 45/45 and 34/45 neighbor reads. Each failed all 80 browser journeys. Version-filtered tails observed 15 and 44 exceededMemory events. Neither run yielded a warm sign-in p95. Primary was restored to the common build.

## Concrete scenario

A lower memory copy overhead alone is insufficient if the exact hosted load still reports exceededMemory. Keep that result on the failed candidate.

## Watch for

Memory limit, open authorization discrepancy, unknown cleanup, missing instrumentation coverage or latency above the gate means the full run stays fenced until a new candidate is ready.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

A resource-limit event, credential or assurance mismatch, missed work, unknown coverage or pin change blocks the full run. End load, restore any experimental primary, observe 100% traffic and lifecycle, reconcile both databases, and retain the failed record. After a passing preflight, hand its unmodified candidate manifest to 0011 and end the stage.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## December 4 stop point

A3 is first in the Kratos queue and remains outside an active two-lane window. The database owner authorized verification and later approved a scoped ACL change preserving existing access on the Woven Neon origin. The origin still grants `PUBLIC CONNECT` on three foreign databases, so a new reader on this origin fails the prebinding check. The previous reader rehearsal found privileges on two foreign objects. The database owner owns the scope and approval of any isolation remediation. Sol owns the reservation, version readback and A3 admission.

| Open criterion | Evidence and owner |
| --- | --- |
| Isolated reader on the existing origin | The owner authorized scoped ACL remediation. Two of the three grants are on Neon-owned databases and neither approved login can revoke them. The other change alone leaves the gate failing. The owner needs a provider-supported isolation option or separate approval for another origin. [Remediation authority receipt](../../../../../docs/src/reports/kratos-private-staging.md#stage-0010-neon-acl-remediation-authority) |
| Exact private staging and restore target | The read-only serving baseline matched both lanes. At window admission Sol needs fresh version and binding readback, zone routes, the current verifier and Argon2 policy, exact TLS CA and role checks, and live schema and lifecycle evidence. [Serving baseline](../../../../../docs/src/reports/kratos-private-staging.md#stage-0010-serving-baseline-readback) · [Rollback runbook](../../../../../src/workers/kratos/staging-smoke.md#stock-whoami-restoration-readiness) |
| 45-second hosted evidence | Sol needs the guarded 24-identity inventories, independently matched stock Argon2 parameters, complete real traffic and overlap, exact version attribution, provider outcome coverage and independent two-lane cleanup. [Local runner limits](../../../../../docs/src/reports/kratos-capacity-traffic-local.md#short-workload-and-operator-overlap) |

After the managed `highest_available` installation is finalized, use the same reviewed install inputs for `liveSessionPrebindingSQL`. Check the approved origin over verified TLS. Confirm the separate non-login definer and exact login role, expected owner and body for `mapi_live_session.read_session_highest_available(uuid,uuid,bytea)`, and effective CONNECT and schema/routine grants. From the reader login, check the intended database and run positive and negative synthetic routine cases. Confirm all eight protected tables deny direct access, including column grants. Independently verify foreign object grants from authorized administrator metadata, without accessing foreign data. A failed check stops binding and activation. Re-run the checks on role, ACL or origin drift.

Hosted work was limited to a read-only catalog transaction against the primary origin and a read-only Cloudflare serving inventory. No role, grant, Worker or Hyperdrive configuration changed, and no hosted fixture was created. Stage 0010 remains incomplete and stage 0011 awaits a passing preflight on the same selected candidate.

## December 5 stop point

A3 advanced on the owner-approved dedicated PostgreSQL 18 origin. Reader isolation and end-to-end TLS passed, and both dedicated lanes passed lifecycle and operator smoke. The readiness run stopped during sustained traffic. The primary stock engine still recorded `exceededMemory` on WhoAmI. The short workload has complete scheduling accounting, incomplete delivery and no browser batch or mixed-mode result. The scoped reader passed its isolation gate, and the combined candidate failed capacity. Sol owns the next review and the exact candidate admission. Stage 0010 remains incomplete and 0011 awaits a passing 0010 preflight. [A3 evidence and both database cleanup checks](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-readiness-result)

## December 5 native retry stop point

The approved native stock runtime and scoped reader passed isolation, TLS, stock Argon2 and both hosted lifecycle probes on the reviewed pins. The native retry still failed readiness. It completed 477 of 1,035 scheduled calls and stopped during sustained traffic after 22.076 seconds. Primary password p95 was 7.48 seconds and the run had 537 misses. No Worker resource limits were observed in the available provider samples, and native container OOM counters were zero. The evidence points to measuring flow queueing before another hosted window. The shared admission state must remain bound to the correct project, identity and session in any concurrency repair. Stage 0011 stays blocked. [Hosted native retry evidence](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-native-retry)

The later hosted native window failed password latency and stopped before the browser batches. Local stop receipt `f350f159b78eff585b30586d6a63a70f1d82e7ba` records the stock restore and dedicated resource teardown. A3 remains first. The next candidate repairs browser flow serialization, passed an independent review and completed the full loopback workload. Sol still owns authorization and admission for a fresh window and reconciliation of its exact serving versions, stock Argon2 policy, headroom, workload, rollback and cleanup. [Local workload and remaining limits](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-local-browser-flow-concurrency)

Both candidate and stock variants built with route-free settings. Local stock restore preserved three sessions in each lane, then passed revocation, expiry, logout and independent SQL cleanup. [Two-lane package and rollback](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#local-package-and-two-lane-stock-restore)

The read-only Woven telemetry follow-up confirmed dataset access and empty historical samples for the three queried Workers. For the next window, verify the live version-filtered observations during warm-up and preserve stream overload and truncation alongside invocation outcomes. [Worker resource telemetry readback](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#worker-resource-telemetry-readback)

Both stock and candidate versions passed a second offline build using the version-upload entry point. The readback checks explicit browser variables and native VPC routing bindings at the version level. Verify the uploaded versions and both restore targets before changing traffic in the authorized window. [Version readback and activation order](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#inactive-version-and-serving-readback)

The fresh approved window passed live isolation, stock and scoped lifecycle, warm telemetry and stock Argon2 verification. Parallel browser flows did not meet the hosted password latency and scheduled-work gates. It remains the last hosted observation. Sol owns the next candidate review and admission. Stage 0011 remains blocked. [Hosted preflight and restore](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-two-flow-preflight)

### Wave 1I local cancellation

Reproduce direct disconnection, isolate caller ingress, then compare per-stream HTTP/2 cancellation and storage-specific publication guards. Check durable state at each barrier before a single retry, restart and scoped revoke. The [bounded results](../../../../../docs/src/reports/kratos-workers-poc.md#wave-1i-browser-cancellation) leave direct ingress and the unfenced PostgreSQL COMMIT race open. Keep native SQLite interruption, mixed capacity, 0011 and #458 independent.
