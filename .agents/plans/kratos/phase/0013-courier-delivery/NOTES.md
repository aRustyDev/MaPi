# 0013 · Stage notes

## Known considerations

The local scheduler and Queue consumer recover opaque wakeups via PostgreSQL and a durable sweep cursor. The consumer retries each claim. Fenced completion, coordination with stock courier, expiry/suspension at dispatch and provider outcome reconciliation still need proof.

## Concrete scenario

A lost sender reply records an ambiguous dispatch under the same message ID. Retry follows the reviewed provider deduplication policy.

## Watch for

Lost eligible work, double confirmation, unapproved external send, stale-worker action, or unknown debug data blocks the selected courier journey.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

Hand off local proof immediately. For an adopted invitation or reset journey lacking authorized delivery, mark the hosted row blocked. Only an explicit product scope decision can exclude an adopted row from a pilot.

[#221](https://github.com/aRustyDev/MaPi/issues/221) · [#147](https://github.com/aRustyDev/MaPi/issues/147)
