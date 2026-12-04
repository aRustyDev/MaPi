# 0011 · Stage notes

## Known considerations

The established profile is 10,000 identities per lane. The hot lane receives 20 live reads/s and 2 password attempts/s for 30 minutes. The current runner also sends one read/s to the neighbor. Each browser mode runs 20 journeys per project at concurrency four.

## Concrete scenario

Record nearest-rank p95 from navigation through active session read. Include logout cleanup as an awaited requirement outside the measured sign-in interval.

## Watch for

Failed or missed arrivals, exceededMemory, unsupported metric presented as fact, unverified zero errors, lost version attribution, partial browser runs or incomplete cleanup means no passing #227.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

Stop on pin drift, a resource failure or loss of fixture isolation. Disclose unobserved work and metric coverage, tear down only this fixture, verify both ledgers/counts, and repeat a full clean window after repair. On success, hand off only the healthy workload receipt. Keep #227 open pending fault and runtime characterization.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
