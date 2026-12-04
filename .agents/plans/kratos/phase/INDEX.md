# Kratos stage index

Every stage plan is a standalone Markdown file with an embedded copy-ready prompt. Use the adjacent prompt link to copy only the stage goal. Snapshot dispositions are historical evidence.

## Dispatch now

Run 0002 (outstanding PoC probes), 0007 (browser cases), 0009 (Hydra adapters), 0010 (reader packaging and telemetry), 0012 (disposable fault preparation), 0013 (courier completion) and 0014 (account fixtures) in separate local environments. Give 0010 priority for the next two-lane staging window. The remaining stages either carry accepted evidence or await the gates below.

Ready locally permits the named implementation or tests. Ready to prepare permits only the listed preparation. Carry forward means reuse the published result after checking its scope. Blocked applies to acceptance execution. See the [parallel schedule](../ROADMAP.md) and [evidence review](../refs/mvp-review.md).

## PoC

| Stage and standalone Markdown | Prompt | Work | Run status | Evidence disposition |
| --- | --- | --- | --- | --- |
| [0001 · Stock Kratos compatibility baseline](0001-stock-contract/PLAN.md) | [Copy prompt](0001-stock-contract/PROMPT.md) | W-001 | **Carry forward** | Stock differential accepted (#212 closed) |
| [0002 · Workers and storage feasibility](0002-runtime-poc/PLAN.md) | [Copy prompt](0002-runtime-poc/PROMPT.md) | W-002 | **Ready locally** | Two-backend PoC passed bounded fixtures. W-002 and #144 are open. |

## Prototype

| Stage and standalone Markdown | Prompt | Work | Run status | Evidence disposition |
| --- | --- | --- | --- | --- |
| [0003 · Identity ownership and schema](0003-identity-ownership/PLAN.md) | [Copy prompt](0003-identity-ownership/PROMPT.md) | W-003 | **Carry forward** | Scoped ownership contract accepted locally (#214 closed) |
| [0004 · Retained browser adapter](0004-browser-contract/PLAN.md) | [Copy prompt](0004-browser-contract/PROMPT.md) | W-004 | **Carry forward** | Retained component and local adapter contract accepted (#216 closed) |
| [0005 · Live session authority and logout](0005-live-session-contract/PLAN.md) | [Copy prompt](0005-live-session-contract/PROMPT.md) | W-005 | **Carry forward** | Local scoped lifecycle accepted (#219 closed) |

## MVP

| Stage and standalone Markdown | Prompt | Work | Run status | Evidence disposition |
| --- | --- | --- | --- | --- |
| [0006 · Private staging and common candidate](0006-private-staging/PLAN.md) | [Copy prompt](0006-private-staging/PROMPT.md) | — | **Carry forward** | Hosted common baseline restored. #138 closed. |
| [0007 · Hosted ZITADEL journey qualification](0007-hosted-browser/PLAN.md) | [Copy prompt](0007-hosted-browser/PROMPT.md) | — | **Ready to prepare** | Hosted baseline passed. Adopted browser matrix remains partial. |
| [0008 · Private operator reads](0008-operator-reads/PLAN.md) | [Copy prompt](0008-operator-reads/PROMPT.md) | W-008 | **Carry forward** | Hosted private operator reads accepted (#223 closed) |
| [0009 · Hosted Hydra grant lifecycle](0009-hydra-grant-lifecycle/PLAN.md) | [Copy prompt](0009-hydra-grant-lifecycle/PROMPT.md) | — | **Ready to prepare** | Fixed-case controller and case-input contracts are local. #133 and hosted #142 remain open. |
| [0010 · Capacity readiness and candidate repair](0010-capacity-readiness/PLAN.md) | [Copy prompt](0010-capacity-readiness/PROMPT.md) | W-009 | **Ready locally** | Both hosted preflights failed. Scoped browser reader has local evidence. |
| [0011 · Full hosted capacity and latency](0011-sustained-capacity/PLAN.md) | [Copy prompt](0011-sustained-capacity/PROMPT.md) | W-009 | **Blocked** | Full 30-minute workload has no passing candidate preflight. |
| [0012 · Hosted outage and runtime characterization](0012-origin-outage/PLAN.md) | [Copy prompt](0012-origin-outage/PROMPT.md) | W-009 | **Ready to prepare** | Isolated package and local fault controls exist. Hosted fault topology and drill are outstanding. |
| [0013 · Conditional durable courier delivery](0013-courier-delivery/PLAN.md) | [Copy prompt](0013-courier-delivery/PROMPT.md) | W-006 | **Ready locally** | Local relay and lease passed. Fenced completion and actual delivery remain open. |
| [0014 · Conditional verification and recovery journeys](0014-account-recovery/PLAN.md) | [Copy prompt](0014-account-recovery/PROMPT.md) | W-007 | **Ready to prepare** | Local code flows exist. Hosted invitation and qualifying-project reset remain open. |
| [0015 · MVP acceptance and pilot handoff](0015-mvp-handoff/PLAN.md) | [Copy prompt](0015-mvp-handoff/PROMPT.md) | — | **Blocked** | Browser matrix, hosted grant race, full capacity and hosted outage remain open. |

## Production

| Stage and standalone Markdown | Prompt | Work | Run status | Evidence disposition |
| --- | --- | --- | --- | --- |
| [0016 · Production recovery rehearsal](0016-recovery-failover/PLAN.md) | [Copy prompt](0016-recovery-failover/PROMPT.md) | W-010 | **Blocked** | W-010 rehearsal awaits qualified W-009 and an isolated loss model. |
| [0017 · One-writer cohort migration and reversal](0017-cohort-cutover/PLAN.md) | [Copy prompt](0017-cohort-cutover/PROMPT.md) | W-011 | **Blocked** | One-writer rehearsal depends on 0016. |
| [0018 · Production dossier and release handoff](0018-production-handoff/PLAN.md) | [Copy prompt](0018-production-handoff/PROMPT.md) | W-012 | **Blocked** | Component handoff awaits pilot, recovery and cohort evidence. |
