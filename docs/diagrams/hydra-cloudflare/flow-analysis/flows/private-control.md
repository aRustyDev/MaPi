# Private operations and issuer onboarding Workflow

**Proposed.** Use a dedicated Control Worker for operator entrypoints and lifecycle Workflows. One-time client secrets and raw passwords use scoped synchronous service calls. Workflow state carries operation references, expected generations, and redacted results.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  O01{"O01 Operator and Control Worker · Is operator authorized for command and scope?"}
  O02{"O02 Control Worker · Choose synchronous command or lifecycle run"}
  O03{"O03 Control and Authority Worker · Apply direct client or identity change?"}
  O04["O04 Control Worker and Workflow runtime · Start onboarding with stable operation ID"]
  O05{"O05 Workflow and Session Worker · Project owner reserved and provisioned?"}
  O06{"O06 Workflow and Issuer Worker · Issuer schema, both signing purposes and signed profile provisioned where enabled?"}
  O07{"O07 Workflow and both authorities · Readiness and activation conditions verified?"}
  O08(["O08 Control Worker · Return or record applied outcome"])
  O09(["O09 Control Worker and Workflow · Deny, retry exact command or keep held"])
  O01 -->|"Authorized"| O02
  O01 -->|"Denied"| O09
  O02 -->|"Direct scoped command"| O03
  O02 -->|"Issuer onboarding"| O04
  O03 -->|"Applied"| O08
  O03 -->|"Rejected or unknown"| O09
  O04 --> O05
  O05 -->|"Provisioned"| O06
  O05 -->|"Missing or conflict"| O09
  O06 -->|"Ready to check"| O07
  O06 -->|"Incomplete"| O09
  O07 -->|"Activated"| O08
  O07 -->|"Hold"| O09
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="o01"></a>`O01` Operator and Control Worker | Operator identity, role, origin/project/issuer, operation ID and expected generation | Private admin identity and authorized inventory | Append request/decision metadata when authorized. Scoped denial if not | PII operator identity and Restricted policy. Durable audit |
| <a id="o02"></a>`O02` Control Worker | Authorized operation and scoped arguments | Control policy and operation journal | Record stable intent ID. Distinguish accepted and applied | Restricted administrative intent. Durable |
| <a id="o03"></a>`O03` Control and Authority Worker | Client eligibility policy or email/password, expected owner/generation, operation ID | Scoped private provisioning/admin RPC. Existing exact ID or state | Owner commits local action and returns outcome. Direct one-time secret uses secure response. Ambiguity resolved by original ID. Lost one-time output requires retirement of the exact undelivered version and separate authorized reissue | PII user. Secret password/one-time secret transient. Verifiers and audit durable |
| <a id="o04"></a>`O04` Control Worker and Workflow runtime | Issuer/profile/project references, expected generation and auth record ID | Authorized intent and Workflow binding | Create/reuse instance for same authorized operation. Persist redacted handles only | Restricted workflow metadata. Bounded |
| <a id="o05"></a>`O05` Workflow and Session Worker | Canonical origin, project and expected config/policy, operation ID | Registry and Nextgen owner RPC. Approved intent | Write pending route, provision Nextgen owner idempotently. Target holds external OAuth admission closed | Restricted topology. Durable |
| <a id="o06"></a>`O06` Workflow and Issuer Worker | Canonical issuer, expected schema/profile, secret references and generation | Issuer admin RPC. Owner-bound secret configuration | Issuer creates/migrates scoped SQLite and pre-provisions separate access and ID keys and the combined public projection for the signed profile | Secret key material stays in issuer. Profile and readiness durable |
| <a id="o07"></a>`O07` Workflow and both authorities | Project owner, issuer version, public key/profile health and approved generation | Both private owners. Approved evidence | Fenced activation publishes current route/generation. Two-store partial progress stays held | Restricted integrity-critical state. Public metadata after readiness |
| <a id="o08"></a>`O08` Control Worker | Exact operation ID, applied generation, bounded status and secure direct credential only if issued | Authoritative receipts | Record redacted completion in journal. One-time response delivered separately | Restricted evidence. Secret direct response transient |
| <a id="o09"></a>`O09` Control Worker and Workflow | Original operation, generation, failure and receipts | Owner status and Workflow progress | Record failure/pending state. Retries reuse IDs and compare generation. No blind re-mutation after unknown result | Restricted operation metadata. Durable |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `O03` | [SG01 Signed client enrollment](signed-grant.md#sg01) |
| `O03` | [C03 Scoped client writer](client-registration.md#c03) |
| `O03` | [P05 Scoped user writer](project-and-user-admin.md#p05) |
| `O05` | [P02 Create owner under hold](project-and-user-admin.md#p02) |
| `O06` | [H09 Initialize supported schema](issuer-startup.md#h09) |

## Evidence

[Current project operation](../../../../../worker/app.js#L465) · [Current client owner check](../../../../../worker/app.js#L529) · [Workflow durability and retries](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)
