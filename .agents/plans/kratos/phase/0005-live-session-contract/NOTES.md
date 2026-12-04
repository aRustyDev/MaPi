# 0005 · Stage notes

## Known considerations

A release requires fresh Kratos session/identity state and the current MaPi scope. Acknowledged MaPi logout establishes durable close and cleanup intent. Direct Kratos revoke is observed on the next live authority read.

## Concrete scenario

An expired row can remain marked active in storage. The authority denies it because expiry is checked separately.

## Watch for

Treating cached, missing or unavailable state as active, using a bare session ID as tenant scope, or acknowledging logout without a durable intent blocks qualification.

## Working notes

Record nondeterministic outcomes and failed attempts before retrying. A run on another artifact, binding or schema is a separate observation. Put durable sanitized proof under the owning report, then link it here.

## Exit note

Hand off the proved local scope. A different credential reader or assurance policy needs a new comparison before release.

[#219](https://github.com/aRustyDev/MaPi/issues/219) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#92](https://github.com/aRustyDev/MaPi/issues/92)
