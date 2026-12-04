# 0012 · Stage notes

## Known considerations

The disposable fault-engine generator, local-only adapter, TLS hostname check and Wrangler dry runs are available. Hosted provisioning and credential handoff were previously blocked in the operating session. The reports establish local behavior only. Verify present resource authority before scheduling.

## Concrete scenario

Stop a test-only origin while its Worker configuration and hostname stay pinned. A replacement or misconfigured target must be recorded as a different run.

## Watch for

A shared-origin side effect, confirmed mint during outage, authentication availability conflated with success, no proof of restoration, or unknown pool behavior leaves the relevant #227 gate open.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

If authorization, origin identity or physical separation is missing, stop at the reviewed manifest. After an ambiguous stop, restore/read back that same container before retrying. Keep hosted fault and cold/saturation/pool-disposal results individually open until observed. On completion, record restoration, disposal and cleanup, then release the isolated topology. Production failover belongs to 0016.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
