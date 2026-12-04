# 0007 · Stage notes

## Known considerations

Hosted synthetic basic lifecycle is already documented. Full #143 also needs applicable negative and list cases and composed ownership via MaPi-managed Hydra consent.

## Concrete scenario

A foreign-Origin sign-out returns 403. A valid sign-out invalidates its prior application cookie while the neighboring session continues to return 200.

## Watch for

A matrix gap, silent fallback to the existing authority, unreviewed frontend, changed tenant context, or missing cleanup requires correction.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

Hand off the browser-only rows. Missing route implementation or a missing hosted case stays open. Final #143 needs MaPi-owned Hydra login/consent and the applicable activation/reset rows.

[#143](https://github.com/aRustyDev/MaPi/issues/143) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222)
