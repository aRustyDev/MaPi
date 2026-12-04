# 0004.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0004 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0004-browser-contract/PLAN.md and the current authoritative evidence.

Scope
Project and Origin validation, method/path matrix, flow ownership, redirects, cookie and CSRF boundaries, accepted password flow and recovery from interrupted submit.
Current run boundary · Carry forward · Reuse the local route matrix. A changed component, Origin rule or browser adapter can be replayed independently of hosted stages.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001,0003. 0001 version ledger, 0003 owner contract, the verified @zitadel/components 0.7.0 standalone asset and independent local project fixtures. Record the retained component bytes and hash, two trusted origins, and separate cookie jars. Keep a stock control and capture both ends of an interrupted submit.

Tasks
- Publish the allowlisted methods and paths, approved returns and expected response taxonomy. Reconcile the contract with upstream and ZITADEL component behavior.
- Exercise local Chromium with two origins, independent cookie jars, real flow form submission and scoped arrival at the application.
- Try missing CSRF, foreign flow/cookie, expired flow, unsafe returns, trailing slashes, wrong methods, public native/admin routes and interrupted submit. A fresh flow must recover safely.

Acceptance criteria
- Both official component sign-ins create a session only in the correct scope, with the expected cookie and return behavior.
- Each negative route has a typed denial or controlled retry. No successful unauthorized release, unsafe redirect or unintended upstream dispatch occurs.
- For denied and interrupted flows, record the HTTP outcome, absence of a released usable cookie and fresh-flow recovery. Track unreleased stock sessions after an admission change separately under #306.

Stop point
Hand off the local route contract. Refer any backing-session cleanup gap to #306 before claiming that stronger property.
```
