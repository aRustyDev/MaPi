# 0003 · Stage notes

## Known considerations

Kratos owns identity and credential storage. MaPi owns scoped routing and its policy mapping. An email or client-provided ID alone confers no authority.

## Concrete scenario

The same external identifier can correspond to different stock UUIDs under separate organizations. Replay under a different owner has an independent result.

## Watch for

Ambiguous identity ownership, leakage across organization or network, or acknowledging a mutation without durable ownership and receipt semantics blocks the stage.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

Publish the exact supported identity profile. A changed lookup needs a stock comparison before its results can be used for release.

[#214](https://github.com/aRustyDev/MaPi/issues/214) · [#129](https://github.com/aRustyDev/MaPi/issues/129)
