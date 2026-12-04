# B · Nextgen session authority · Specification

The authority has an explicit unavailable result. No external await belongs inside issuer transactionSync. [Real Nextgen authority evidence](../../../../../docs/src/reports/hydra-live-authority-local.md)

| Stage | Observable acceptance |
| --- | --- |
| [H03](prompts/goal-03-authority-contract.md) | A valid, enabled local lookup returns active, stale or foreign identities return inactive, and missing or unavailable authority fails closed. Reject caller-supplied identity headers. The hosted disabled bootstrap returned unavailable for a real active session and inactive for a stale generation. An enabled hosted result requires H12/H13. |
| [H04](prompts/goal-04-nextgen-login-consent.md) | The bound session alone can release the authorized redirect; foreign or malformed flows are denied without grant creation. Report form and actual SDK/UI versus direct SDK-style route separately. |

Use the failure criteria and stop point in each stage. Preserve the [shared invariants](../../SPEC.md) and [trust boundaries](../../refs/boundaries.md).
