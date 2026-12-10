# Keto merged flow chart

Each labeled node has a data and state row in [Per-flow charts](flows.md). Solid arrows show control flow. Dotted arrows show private calls (the result resumes the originating step), asynchronous publication, scoped reconciliation, or an authority change that affects later requests.

The upstream reference lane is independent of the proposed MaPi runtime. Point checks, writes and list pages return synchronously. Only committed audit delivery and privileged jobs cross asynchronous boundaries.

For the proposed strong SQLite profile, G14–G16 and R14–R16 show independent journal acceptance followed by owner settlement. G18/R18 gate responses, keyed replay and outbox release. Recovery takes B11–B12 when the primary is unreachable before fencing. [Journal binding](index.md#int-history) · [Loss-before-fencing drill](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing)

The proposed machine lane M01–M08 uses a [credential-free PointCheck](../../../src/keto/service-contracts.md#machine-pointcheck-and-dispatch-fence). A covered revoke passes R19–R20 before success. MaPi reads the durable fence after the final Talos key check and starts the handler in the same turn. Joint approval remains open. [Machine flow](flows.md#op-machine-pointcheck)

[Mermaid source](full-flow.mmd) · [Architecture and store inventory](index.md)

```mermaid
flowchart TB
  subgraph flow_admission["Product admission and scope routing"]
    I01["I01 · MaPi HTTPS request or private Product caller"]
    I02["I02 · Validate identity, request and origin"]
    I03{"I03 · Required identity and request valid?"}
    I04["I04 · Derive scope and call a scoped owner entry point"]
    I05["I05 · Resolve the current graph owner"]
    I06{"I06 · Route eligible and owner ready?"}
    I07["I07 · Dispatch the allowed product action"]
    I08["I08 · Return scoped admission error"]
    I01 --> I02 --> I03
    I03 -->|Yes| I04 --> I05 --> I06
    I03 -->|No| I08
    I06 -->|Yes| I07
    I06 -->|No| I08
  end
  subgraph flow_check["Fresh point permission check"]
    Q01["Q01 · Accept named permission and canonical target"]
    Q02["Q02 · Read a fresh bounded graph view"]
    Q03{"Q03 · Usable and within budget?"}
    Q04["Q04 · Evaluate the scoped view with pinned Keto"]
    Q05{"Q05 · Decision current and scope released?"}
    Q06["Q06 · Return allow or deny"]
    Q07["Q07 · Return unavailable"]
    Q01 --> Q02 --> Q03
    Q03 -->|Yes| Q04 --> Q05
    Q03 -->|No| Q07
    Q05 -->|Yes| Q06
    Q05 -->|Repeat within budget| Q02
    Q05 -->|Held, invalid or budget exhausted| Q07
  end
  subgraph flow_machine_pointcheck["Proposed machine PointCheck and dispatch"]
    M01["M01 · Match the enrolled route and verify the key with Talos"]
    M02["M02 · Bind the verified principal, scope, route and operation"]
    M03["M03 · Call private credential-free PointCheck"]
    M04{"M04 · Keto decision matches and allows?"}
    M05["M05 · Run the final Talos key check"]
    M06{"M06 · Key current and local route, deadline and fence match?"}
    M07["M07 · Start the handler in the same MaPi owner turn"]
    M08["M08 · Deny or return unavailable with zero handler starts"]
    M01 -->|Verified key and route| M02 --> M03 --> M04
    M01 -->|Rejected or unavailable| M08
    M04 -->|Matching allow| M05 --> M06
    M04 -->|Denied, mismatched or unavailable| M08
    M06 -->|Verified| M07
    M06 -->|Invalid, stale or unavailable| M08
  end
  subgraph flow_evaluate["Shared private Keto evaluation"]
    E01["E01 · Accept bounded evaluation envelope"]
    E02{"E02 · Scope, policy and bounds valid?"}
    E03["E03 · Evaluate direct, nested and OPL branches"]
    E04["E04 · Return bound allow or deny"]
    E05["E05 · Return unavailable"]
    E01 --> E02
    E02 -->|Yes| E03
    E02 -->|No| E05
    E03 -->|Completed| E04
    E03 -->|Error or cap| E05
  end
  subgraph flow_create["Create an Admin grant"]
    G01["G01 · Authenticate intent and capture current authority"]
    G02["G02 · Evaluate delegation for create"]
    G03{"G03 · Valid allow received?"}
    G04["G04 · Open owner transaction and recheck current authority"]
    G05{"G05 · Current authority and proof valid?"}
    G06["G06 · Look up eligible keyed receipt"]
    G07{"G07 · Receipt result?"}
    G08["G08 · Resolve target and determine effect"]
    G09["G09 · Commit local result and any pending redo and fence"]
    G10["G10 · Return committed or replayed result"]
    G11["G11 · Return scoped error or unknown outcome"]
    G12["G12 · Return key conflict"]
    G13{"G13 · Required durability path?"}
    G14["G14 · Append or look up the exact pending redo"]
    G15["G15 · Independently accept or read back the matching receipt"]
    G16["G16 · Owner matches receipt and settles local ordinal"]
    G17["G17 · Hold scope and reconcile the original operation"]
    G18{"G18 · Scope open and result released?"}
    G01 -->|Admitted| G02 --> G03
    G01 -->|Reject or unavailable| G11
    G03 -->|Yes| G04 --> G05
    G03 -->|No| G11
    G05 -->|Yes| G06 --> G07
    G05 -->|No| G11
    G07 -->|Same digest after fresh authorization| G18
    G07 -->|Different digest| G12
    G07 -->|Absent or no key| G08 --> G09
    G09 -->|Known rollback| G11
    G09 -->|Committed| G13
    G13 -->|Strong journal profile| G14 --> G15
    G13 -->|Other profile durability verified| G18
    G13 -->|Durability uncertain| G17
    G14 -->|Call unavailable| G17
    G15 -->|Matching receipt returned| G16
    G15 -->|Reply or acceptance uncertain| G17
    G16 -->|Owner release verified| G18
    G16 -->|Readback uncertain| G17
    G18 -->|Verified| G10
    G18 -->|Closed or pending| G17 --> G11
    G17 -.->|Authorized exact journal reconciliation| G14
  end
  subgraph flow_delete["Delete or revoke an Admin grant"]
    R01["R01 · Authenticate intent and capture current authority"]
    R02["R02 · Evaluate delegation for delete"]
    R03{"R03 · Valid allow received?"}
    R04["R04 · Open owner transaction and recheck current authority"]
    R05{"R05 · Current authority and proof valid?"}
    R06["R06 · Look up eligible keyed receipt"]
    R07{"R07 · Receipt result?"}
    R08["R08 · Resolve target and determine effect"]
    R09["R09 · Commit local result and any pending redo and fence"]
    R10["R10 · Return committed or replayed result"]
    R11["R11 · Return scoped error or unknown outcome"]
    R12["R12 · Return key conflict"]
    R13{"R13 · Required durability path?"}
    R14["R14 · Append or look up the exact pending redo"]
    R15["R15 · Independently accept or read back the matching receipt"]
    R16["R16 · Owner matches receipt and settles local ordinal"]
    R17["R17 · Hold scope and reconcile the original operation"]
    R18{"R18 · Scope open and mutation durability verified?"}
    R19["R19 · Advance or look up the MaPi dispatch fence"]
    R20{"R20 · Matching durable fence receipt and current release authority?"}
    R21["R21 · Withhold success and reconcile the original fence"]
    R01 -->|Admitted| R02 --> R03
    R01 -->|Reject or unavailable| R11
    R03 -->|Yes| R04 --> R05
    R03 -->|No| R11
    R05 -->|Yes| R06 --> R07
    R05 -->|No| R11
    R07 -->|Same digest after fresh authorization| R18
    R07 -->|Different digest| R12
    R07 -->|Absent or no key| R08
    R08 -->|Found| R09
    R08 -->|Missing or foreign| R11
    R09 -->|Known rollback| R11
    R09 -->|Committed| R13
    R13 -->|Strong journal profile| R14 --> R15
    R13 -->|Other profile durability verified| R18
    R13 -->|Durability uncertain| R17
    R14 -->|Call unavailable| R17
    R15 -->|Matching receipt returned| R16
    R15 -->|Reply or acceptance uncertain| R17
    R16 -->|Owner release verified| R18
    R16 -->|Readback uncertain| R17
    R18 -->|Verified for other scope| R10
    R18 -->|Verified for covered machine permission| R19 --> R20
    R20 -->|Confirmed| R10
    R20 -->|Missing, stale or uncertain| R21 --> R11
    R21 -.->|Authorized exact fence reconciliation| R19
    R18 -->|Closed or pending| R17 --> R11
    R17 -.->|Authorized exact journal reconciliation| R14
  end
  subgraph flow_list["List project administrators and continue a page"]
    L01["L01 · Admit viewer and normalize page request"]
    L02["L02 · Evaluate list privilege"]
    L03{"L03 · Viewer allowed?"}
    L04["L04 · Open owner read transaction and verify exact view"]
    L05{"L05 · Cursor and view usable, scope released?"}
    L06["L06 · Read deterministic page from indexed roster"]
    L07["L07 · Sign next cursor if more rows remain"]
    L08["L08 · Return 200 rows or authorized empty"]
    L09["L09 · Return 409 restart required"]
    L10["L10 · Return invalid, denied or unavailable"]
    L01 -->|Admitted| L02 --> L03
    L01 -->|Reject or unavailable| L10
    L03 -->|Yes| L04 --> L05
    L03 -->|No| L10
    L05 -->|Current and valid| L06 --> L07 --> L08
    L05 -->|Authorized stale continuation| L09
    L05 -->|Held, invalid or unavailable| L10
  end
  subgraph flow_relay["Relay committed product audit"]
    O01["O01 · Wake for committed outbox work"]
    O02{"O02 · Active owner and outbox released?"}
    O03["O03 · Send each scoped event reference"]
    O04{"O04 · Broker acknowledged publication?"}
    O05["O05 · Advance relay state"]
    O06["O06 · Retry publication with the same event ID"]
    O07["O07 · Lease eligible rows in a bounded batch"]
    O08["O08 · Leave held or pending rows for reconciliation"]
    O01 --> O02
    O02 -->|Yes| O07 --> O03 --> O04
    O02 -->|Held or pending| O08
    O04 -->|Yes| O05
    O04 -->|No or unknown| O06 --> O01
    O05 -->|Aged and unresolved| O06
  end
  subgraph flow_delivery["Consume, deduplicate and settle audit delivery"]
    D01["D01 · Queue delivers scoped event reference"]
    D02["D02 · Fetch matching audit export record"]
    D03["D03 · Write or verify sink record by event ID"]
    D04["D04 · Confirm durable export to the owner"]
    D05["D05 · Acknowledge message"]
    D06["D06 · Retry or dead-letter"]
    D07["D07 · Inspect and redrive approved DLQ item"]
    D01 --> D02
    D02 -->|Verified record| D03
    D02 -->|Lookup fails| D06
    D03 -->|Stored or same digest| D04 -->|Confirmed| D05
    D03 -->|Write or verification fails| D06
    D04 -->|Confirmation fails| D06
    D06 -->|Retry| D01
    D06 -->|DLQ case accepted| D07 --> D01
  end
  subgraph flow_policy["Validate, stage and activate policy"]
    P01["P01 · Admit approved policy release job"]
    P02["P02 · Verify staged artifact and compile and compare"]
    P03{"P03 · Artifact compatible and evaluator ready?"}
    P04["P04 · Advance pointer in each authorized graph owner"]
    P05["P05 · Verify each scope and report status"]
    P06["P06 · Hold or remediate failed activation"]
    P01 --> P02 --> P03
    P03 -->|Yes| P04 -->|Committed| P05
    P03 -->|No| P06
    P04 -->|Stale or unavailable| P06
    P05 -->|More approved scopes| P04
    P05 -->|Sentinels fail| P06
  end
  subgraph flow_recovery["Checkpoint, fence, restore and hand off authority"]
    B01["B01 · Admit checkpoint or approved recovery job"]
    B02["B02 · Produce or select an owner checkpoint"]
    B03["B03 · Write or verify protected recovery artifacts"]
    B04["B04 · Planned handoff closes, drains and fences the old owner"]
    B05["B05 · Restore or import into isolated candidate"]
    B06["B06 · Validate loss objective and closure"]
    B07["B07 · Compare-and-switch owner then reopen"]
    B08["B08 · Record completed recovery"]
    B09["B09 · Record failure and preserve any existing fence"]
    B10["B10 · Record completed checkpoint"]
    B11["B11 · Close scoped admission through surviving authority"]
    B12["B12 · Independently exclude old writer and seal the accepted point"]
    B01 -->|Checkpoint or planned handoff| B02 --> B03
    B01 -->|Primary unreachable at detection| B11 -->|Closure verified| B12
    B11 -->|Closure uncertain| B09
    B12 -->|Exclusion and accepted point verified| B02
    B12 -->|Exclusion or accepted point uncertain| B09
    B03 -->|Checkpoint complete| B10
    B03 -->|Planned handoff| B04 -->|Fence and accepted point verified| B05
    B03 -->|Primary-loss artifact and independent fence verified| B05
    B04 -->|Old primary lost before exclusion verified| B11
    B05 -->|Replay verified| B06
    B02 -->|Checkpoint error| B09
    B03 -->|Artifact or manifest invalid| B09
    B04 -->|Fence uncertain with owner reachable| B09
    B05 -->|Replay unavailable| B09
    B06 -->|Verified| B07 -->|Readback passes| B08
    B06 -->|Unverified| B09
    B07 -->|Switch uncertain| B09
  end
  subgraph flow_lifecycle["Pause, drain and resume a scoped graph"]
    F01["F01 · Admit approved scope lifecycle job"]
    F02["F02 · Close scoped admission and gate in-flight work"]
    F03["F03 · Resolve the admitted work with scoped reconciliation"]
    F04["F04 · Observe paused or disabled state"]
    F05["F05 · Require fresh approval and validate resume"]
    F06["F06 · Advance fence and reopen"]
    F07["F07 · Return reopened status and allow eligible retries"]
    F08["F08 · Record rejected or uncertain transition"]
    F01 -->|Pause or disable| F02 -->|Fenced| F03 --> F04
    F01 -->|Resume request| F05
    F01 -->|Rejected| F08
    F02 -->|Fence uncertain| F08
    F03 -->|Unresolved| F08
    F04 -->|Subsequent approved resume| F05
    F05 -->|Ready| F06 -->|Verified| F07
    F05 -->|Not ready| F08
    F06 -->|Ambiguous| F08
  end
  subgraph flow_parity["Upstream and experimental Keto surfaces"]
    U01["U01 · Keto daemon starts or loads configuration"]
    U02["U02 · Dispatch by declared API or CLI operation"]
    U03["U03 · Check or BatchCheck"]
    U04["U04 · Raw tuple list / namespace list / Expand"]
    U05["U05 · Tuple PUT or PATCH / gRPC Transact"]
    U06["U06 · Filtered tuple DELETE"]
    U07["U07 · Validate syntax, serve metrics or migrate"]
    U08["U08 · Encode operation-specific result"]
    U01 --> U02
    U02 --> U03 --> U08
    U02 --> U04 --> U08
    U02 --> U05 --> U08
    U02 --> U06 --> U08
    U02 --> U07 --> U08
  end
  I07 -->|Check| Q01
  I07 -->|Create| G01
  I07 -->|Delete| R01
  I07 -->|List| L01
  M03 -.->|Credential-free PointCheck evaluation| Q01
  R19 -.->|Durable fence read at dispatch| M06
  Q04 -.->|Evaluation request| E01
  G02 -.->|Evaluation request| E01
  R02 -.->|Evaluation request| E01
  L02 -.->|Evaluation request| E01
  G18 -.->|New released outbox event| O01
  R18 -.->|New released outbox event| O01
  O03 -.->|Broker delivery| D01
  P04 -.->|New policy revision| I05
  B11 -.->|Close affected scope| I05
  B07 -.->|New owner generation| I05
  F02 -.->|Close scope| I05
  F06 -.->|Reopen on new fence| I05
  F07 -.->|Fresh authenticated retry| I01
```
