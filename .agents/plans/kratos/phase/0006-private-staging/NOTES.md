# 0006 · Stage notes

## Known considerations

The common engines measured 41,817,731 bytes each, with 113/94 ms platform startup. After the failed streamed comparison, primary returned to e4ba7a70-58b0-4608-a187-b22c40438345 at 100% in deployment 2c95bf32-1371-4add-adb8-61cf8002bd78. Secondary retained ac8cffd4-a045-4a08-a06b-68b21eafd22b. These are published observations.

## Concrete scenario

The 338-entry stock migration ledger through 20260114175904000000 is historical evidence. A different candidate needs actual ledger and artifact observations.

## Watch for

Wrong account/database, TLS downgrade, caching on security lookups, unsupported migrations, pin drift, unsafe route, credential discontinuity or failing smoke keeps the change out of service.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

A dry run or submitted rollback is insufficient. Hold the lane until the serving versions, lifecycle and physical cleanup are observed, then release the reservation.

[#138](https://github.com/aRustyDev/MaPi/issues/138) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
