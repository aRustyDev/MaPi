# F08 · Flush last-used metadata and handle expiry

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

Production machine and final-gate calls do not produce last-used writes. The staging opt-in path demonstrates a durable pending table and DO alarm. Online expiry is immediate even if alarms never run. A scheduled expiry projection or cleanup is an optional extension beyond the mounted staging path.

```mermaid
flowchart TD
U1["U1 Compatibility direct verify emits minimal usage observation"]
  U2["U2 DO debounces and bounds pending usage rows"]
  U3["U3 Single DO alarm wakes bounded work"]
  U4{"U4 Same owner and key version; active and unexpired?"}
  U5["U5 Update last-used monotonically and delete pending row"]
  U6["U6 Discard stale/terminal observation; defer fenced owner work"]
  U7["U7 Online eligibility compares expiry using trusted clock"]
  U8["U8 Optional local expiry projection or approved retention cleanup"]
  U9["U9 Arm next wake for remaining work"]
  U1 --> U2 --> U3 --> U4
  U4 -->|yes| U5 --> U9
  U4 -->|no| U6 --> U9
  U3 -.->|optional bounded sweep| U8 --> U9
  U7 -.->|expiry is independent| U8
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| U1–U2 | Opaque project/key IDs, key version, observation timestamp from Authority and feature policy. | Insert bounded per-key pending row when due. Local candidate caps at 128 with a 30-second alarm and one-day debounce. | Last-used can reveal behavior. Keep project-local and time-limited. |
| U3–U4 | Pending table, due time, active owner epoch, current key status/version/expiry. | DO alarm resumes after restart. Recheck every row and enforce the owner fence. | Project-bound integrity. Scheduled metadata is not an authorization signal. |
| U5–U6 | Eligible current row and observed time or stale/fenced reason. | Transaction updates last_used_at only and clears consumed rows. Discard stale rows; defer on unavailable authority; retry safely. | Retain just the approved usage timestamp. Never change version or status here. |
| U7–U9 | Trusted time and expiration, retention policy and remaining work. | Verify reads expiry independently. Optional alarm maintains separate metadata or approved retention; reschedule bounded work. | Hard delete requires a separate lifecycle and recovery policy. Never sweep away required receipts or terminal history. |
