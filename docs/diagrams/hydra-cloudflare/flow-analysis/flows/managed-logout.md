# Managed Nextgen logout

**Observed candidate.** The form POST and enabled SDK-style session DELETE share the issuer-close-before-session-delete ordering. A fence that committed stays closed if Nextgen deletion or response delivery fails.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  S01["S01 Browser and App · Request form or SDK logout"]
  S02{"S02 App and Nextgen DO · Session and CSRF valid for project?"}
  S03{"S03 App and Issuer DO · Close matching session fence?"}
  S04["S04 Issuer DO · Schedule local cleanup from committed job"]
  S05{"S05 App and Nextgen DO · Delete Nextgen session after close?"}
  S06(["S06 App and Browser · Clear cookie and confirm logout"])
  S07(["S07 App · Deny or report incomplete logout"])
  S01 --> S02
  S02 -->|"Valid"| S03
  S02 -->|"Invalid"| S07
  S03 -->|"Committed cleanup work"| S04
  S03 -->|"Committed epoch returned"| S05
  S03 -->|"No confirmed epoch"| S07
  S05 -->|"Deleted"| S06
  S05 -->|"Unavailable"| S07
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="s01"></a>`S01` Browser and App | Cookie, route, origin and CSRF proof | Browser session route | — | Secret cookie and CSRF. Transient |
| <a id="s02"></a>`S02` App and Nextgen DO | Current project, user, session, origin and expected CSRF | Nextgen session and secret-derived proof. Registry | — | Secret proofs and PII-linked identity |
| <a id="s03"></a>`S03` App and Issuer DO | Issuer, project, subject, session and generation | Nextgen resolved identity. Issuer fence and binding | One issuer transaction closes/increments session fence, closes matching grants and adds cleanup work. Returns committed epoch. Already closed is repeat-safe | Restricted security state and PII-linked identifiers. Durable |
| <a id="s04"></a>`S04` Issuer DO | Pending grant jobs and current object | Issuer SQLite | Set alarm after commit. Restart scan can rediscover work | Restricted schedule and job state. Durable |
| <a id="s05"></a>`S05` App and Nextgen DO | Original cookie, CSRF and same owner route. Committed epoch from issuer | Nextgen session store. Private close result | Nextgen commits session deletion or invalidation and produces cookie clearing response | Secret transient cookie. PII-linked mutation/audit durable |
| <a id="s06"></a>`S06` App and Browser | Native SDK success or form redirect and Set-Cookie | Nextgen response | Browser clears cookie. Form returns 303 to login | Secret cookie scope. No-store |
| <a id="s07"></a>`S07` App | Proof error, uncertain close, or unavailable deletion | Session checks and RPC results | No session deletion without committed close. A close that committed remains effective | Restricted outcome. No sensitive detail in errors |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `S04` | [H10 Current issuer alarm](issuer-startup.md#h10) |
| `S03` | [J01 Durable wakeup in target](post-commit-jobs.md#j01) |
| `S03` | [Y01 If stronger restore contract applies](independent-revocation-evidence.md#y01) |

## Evidence

Shared logout implementation (local source: `worker/hydra-revocation.js#L10`) · [SDK route](../../../../../worker/app.js#L507) · [Form route](../../../../../worker/app.js#L684) · [Fence before release race evidence](../../../../reports/hydra/logout-release-local.md)
