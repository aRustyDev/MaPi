# 0009 · Stage notes

## Known considerations

The local stock held refresh and restart fixture proves grant-scoped cleanup. The route-free case package, ephemeral Stage A receipt input and fixed-case controller now exist. Their synthetic tests leave grant admission, caller authentication, deployed namespace identity and hosted recovery unproved.

## Concrete scenario

A held refresh for grant A loses after the stock revoke commits. Grant B for the same subject/client remains usable after cleanup and restart.

## Watch for

Any stale token release, missing durable intent, unexpected grant mutation, broad fixture control, invalid public route, or inability to prove real hosted mint and revoke blocks the stage.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

If a receipt expires, scope changes, hold/release is ambiguous or cleanup is interrupted, let the hold expire closed, restore the fixture and reconcile the grant and neighbor before retrying. A synthetic controller transcript cannot close #142.

[#142](https://github.com/aRustyDev/MaPi/issues/142) · [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222)
