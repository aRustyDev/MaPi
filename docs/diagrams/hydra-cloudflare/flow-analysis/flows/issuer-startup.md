# Issuer startup, local cleanup and settlement

**Observed candidate.** Issuer startup and the DO alarm expose the maintenance seam already present. Legacy attempts can only be terminalized once the required writer barrier permits it. The isolated namespace flag attests a genuinely fresh namespace.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  H01{"H01 Issuer DO · Cold start, request initialization or alarm?"}
  H02{"H02 Issuer DO · Existing schema supported?"}
  H03["H03 Issuer DO · Capture startup and settlement boundary"]
  H04["H04 Issuer DO · Advance bounded mint reconciliation"]
  H05["H05 Issuer DO · Drain bounded closed-grant jobs when alarm runs"]
  H06{"H06 Issuer DO · More eligible work or startup wakeup needed?"}
  H07(["H07 Issuer DO · Ready or held per authority state"])
  H08(["H08 Issuer DO · Refuse unsupported startup or operation"])
  H09{"H09 Issuer DO · Initialize or migrate for exact issuer?"}
  H10["H10 Issuer DO · Read current barrier on alarm"]
  H01 -->|"Startup or init"| H02
  H01 -->|"Alarm"| H10
  H10 -->|"Barrier status loaded"| H04
  H02 -->|"Supported cold start"| H03
  H02 -->|"Supported request initialization"| H09
  H09 -->|"Initialized"| H07
  H09 -->|"Conflicting identity or schema"| H08
  H02 -->|"Incompatible"| H08
  H03 -->|"Barrier status known"| H04
  H03 -->|"Invalid barrier state"| H08
  H04 -->|"Alarm path"| H05
  H04 -->|"Startup path"| H06
  H05 --> H06
  H06 -->|"Later alarm"| H10
  H06 -->|"Ready or held"| H07
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="h01"></a>`H01` Issuer DO | Stable issuer name, alarm trigger, schema and configuration | Issuer SQLite. DO runtime | Block startup admission while checking state | Restricted authority identity. Durable |
| <a id="h02"></a>`H02` Issuer DO | Schema markers and available versions | Issuer SQLite and pinned schema guard | Read existing marker or allow fresh schema. Reject unexpected or malformed version before work | Restricted integrity controls. Durable |
| <a id="h03"></a>`H03` Issuer DO | Fresh namespace attestation or persisted barrier, prior attempt cutoff | Issuer SQLite and env | Initialize fence and barrier state and capture initial recovery cutoff | Restricted generation and recovery state. Durable |
| <a id="h04"></a>`H04` Issuer DO | Prior attempts, cutoff and affected grants with current barrier status | Issuer SQLite receipts and fences | Reconcile committed outcomes. Eligible reservations terminalize only under barrier. Keep scoped cleanup state | Restricted security data and PII-linked identifiers. Durable |
| <a id="h05"></a>`H05` Issuer DO | Grant ID, epoch, pending work and closed binding | Issuer SQLite cleanup and credential rows | Delete exact grant PKCE/OIDC/code/access/refresh rows and commit completion per job | Restricted PII-linked credential state. Durable until deletion |
| <a id="h06"></a>`H06` Issuer DO | Batch result and pending jobs | Issuer SQLite | Schedule next alarm if necessary. Startup scan covers committed job with no alarm | Restricted scheduling metadata. Bounded |
| <a id="h07"></a>`H07` Issuer DO | Schema, barrier, admission and pending-job status | Issuer state | Return applicable readiness. Pending barrier can keep minting blocked | Restricted status |
| <a id="h08"></a>`H08` Issuer DO | Malformed, unknown, future or incompatible state | Issuer schema and validation | Fail existing admission before advancing unsupported state | Restricted diagnostic |
| <a id="h09"></a>`H09` Issuer DO | Canonical issuer, saved identity and named schema migrations | Issuer SQLite and pinned schema | Request initializer commits identity and supported schema versions together. Rolls back on incompatible identity or schema | Restricted integrity controls. Durable |
| <a id="h10"></a>`H10` Issuer DO | Persisted writer barrier and current recovery cutoff | Issuer SQLite | Wakeup consumes the scheduled alarm. Choose allowed reconciliation from current barrier | Restricted recovery controls |

## Evidence

Issuer constructor, schema and alarm (local source: `src/workers/hydra-issuer/worker.js#L40`) · Settlement barrier (local source: `src/workers/hydra-issuer/mint-settlement-barrier.js`) · Grant cleanup (local source: `src/workers/hydra-issuer/grant-cleanup.js`) · [Local settlement evidence](../../../../reports/hydra/mvp-settlement.md)
