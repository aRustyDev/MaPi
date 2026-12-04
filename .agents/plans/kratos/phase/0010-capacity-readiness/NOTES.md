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
