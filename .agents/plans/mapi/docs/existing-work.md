# Existing GitHub work

Snapshot from MaPi GitHub on November 30, 2026. The original four milestones and the Ory rollout remain authoritative for existing implementation issues. The local roadmap uses these links for existing dependencies. Status changes belong in GitHub.

## Phase 0 · Establish the baseline

| Issue | State | Title |
| --- | --- | --- |
| <a id="issue-23"></a>[#23](https://github.com/aRustyDev/MaPi/issues/23) | Closed | Reproduce the pinned MaPi and Nextgen baseline from a clean checkout |
| <a id="issue-24"></a>[#24](https://github.com/aRustyDev/MaPi/issues/24) | Closed | Compare the same password and session fixture across native, workerd, and Woven |
| <a id="issue-25"></a>[#25](https://github.com/aRustyDev/MaPi/issues/25) | Closed | Verify transactional audit rollback and local session persistence |
| <a id="issue-26"></a>[#26](https://github.com/aRustyDev/MaPi/issues/26) | Closed | Deploy and record the isolated empty-database Woven baseline |
| <a id="issue-27"></a>[#27](https://github.com/aRustyDev/MaPi/issues/27) | Closed | Rehearse compatible rollback and hosted single-object point-in-time recovery |
| <a id="issue-28"></a>[#28](https://github.com/aRustyDev/MaPi/issues/28) | Closed | Generate the pinned Nextgen parity inventory and identify test gaps |

## Phase 1 · Prove the runtime and storage boundaries

| Issue | State | Title |
| --- | --- | --- |
| <a id="issue-1"></a>[#1](https://github.com/aRustyDev/MaPi/issues/1) | Open | Reduce Phase 1 warm sign-in latency to the 3.5-second target |
| <a id="issue-4"></a>[#4](https://github.com/aRustyDev/MaPi/issues/4) | Open | Prove final Phase 1 Worker provenance and hosted runtime gates |
| <a id="issue-5"></a>[#5](https://github.com/aRustyDev/MaPi/issues/5) | Closed | Investigate the local owner cold-restart 503 |
| <a id="issue-6"></a>[#6](https://github.com/aRustyDev/MaPi/issues/6) | Closed | Make runtime diagnostic logging unable to interrupt requests |
| <a id="issue-7"></a>[#7](https://github.com/aRustyDev/MaPi/issues/7) | Open | Enforce authentication expiry at the authoritative commit boundary |
| <a id="issue-8"></a>[#8](https://github.com/aRustyDev/MaPi/issues/8) | Closed | Enforce bounded, exact SQLite results for MaPi |
| <a id="issue-9"></a>[#9](https://github.com/aRustyDev/MaPi/issues/9) | Closed | Close pinned SQLite statement and locking-equivalence evidence |
| <a id="issue-10"></a>[#10](https://github.com/aRustyDev/MaPi/issues/10) | Open | Resolve invalid UTF-8 SQLite TEXT round-trip ambiguity |
| <a id="issue-11"></a>[#11](https://github.com/aRustyDev/MaPi/issues/11) | Open | Preserve non-finite SQLite REAL values in relocation and digests |
| <a id="issue-12"></a>[#12](https://github.com/aRustyDev/MaPi/issues/12) | Open | Import platform-valid large SQLite rows with bounded fragments |
| <a id="issue-13"></a>[#13](https://github.com/aRustyDev/MaPi/issues/13) | Open | Implement complete, bounded and fresh relocation preflight |
| <a id="issue-14"></a>[#14](https://github.com/aRustyDev/MaPi/issues/14) | Open | Verify complete relocation history and fragmented checkpoints |
| <a id="issue-15"></a>[#15](https://github.com/aRustyDev/MaPi/issues/15) | Open | Re-run representative interrupted Nextgen import on final candidate |
| <a id="issue-16"></a>[#16](https://github.com/aRustyDev/MaPi/issues/16) | Open | Prove complete mutation fencing and drain legacy writers |
| <a id="issue-17"></a>[#17](https://github.com/aRustyDev/MaPi/issues/17) | Open | Establish independent archive custody and fail-closed cutover authority |
| <a id="issue-18"></a>[#18](https://github.com/aRustyDev/MaPi/issues/18) | Open | Implement coordinated restore and safe project reopening |
| <a id="issue-19"></a>[#19](https://github.com/aRustyDev/MaPi/issues/19) | Open | Prove bounded authenticated historical audit reads for reconciliation |
| <a id="issue-20"></a>[#20](https://github.com/aRustyDev/MaPi/issues/20) | Open | Complete isolated hosted singleton relocation rehearsal |
| <a id="issue-21"></a>[#21](https://github.com/aRustyDev/MaPi/issues/21) | Open | Prepare and gate the real singleton cutover |
| <a id="issue-22"></a>[#22](https://github.com/aRustyDev/MaPi/issues/22) | Open | Track Phase 1 runtime and storage sign-off |
| <a id="issue-29"></a>[#29](https://github.com/aRustyDev/MaPi/issues/29) | Closed | Establish project-owned SQLite Durable Objects and an origin registry |
| <a id="issue-30"></a>[#30](https://github.com/aRustyDev/MaPi/issues/30) | Closed | Serve official login assets outside the project object queue |
| <a id="issue-31"></a>[#31](https://github.com/aRustyDev/MaPi/issues/31) | Closed | Build and measure the initial flow, issuer, and management Worker graphs |
| <a id="issue-32"></a>[#32](https://github.com/aRustyDev/MaPi/issues/32) | Closed | Prove the initial SQLite bridge and migration path in workerd |
| <a id="issue-33"></a>[#33](https://github.com/aRustyDev/MaPi/issues/33) | Closed | Demonstrate two-project isolation on the initial hosted owner |
| <a id="issue-34"></a>[#34](https://github.com/aRustyDev/MaPi/issues/34) | Closed | Demonstrate a local representative-scale project transfer and checkpoint retry |

## Phase 2 · Ship the MVP

| Issue | State | Title |
| --- | --- | --- |
| <a id="issue-35"></a>[#35](https://github.com/aRustyDev/MaPi/issues/35) | Closed | Mount the MVP password flow and exercise the official login component |
| <a id="issue-36"></a>[#36](https://github.com/aRustyDev/MaPi/issues/36) | Closed | Prove MVP session exchange, probe, CSRF, logout, and lifetime in isolation |
| <a id="issue-37"></a>[#37](https://github.com/aRustyDev/MaPi/issues/37) | Closed | Prove isolated operator provisioning and login release workflows |
| <a id="issue-38"></a>[#38](https://github.com/aRustyDev/MaPi/issues/38) | Open | Qualify the hosted operator workflow on the MVP candidate |
| <a id="issue-39"></a>[#39](https://github.com/aRustyDev/MaPi/issues/39) | Closed | Prove the project bearer issuer code, S256 PKCE, token signing, and JWKS |
| <a id="issue-40"></a>[#40](https://github.com/aRustyDev/MaPi/issues/40) | Closed | Prove bearer userinfo, refresh rotation, revocation, and RP logout locally |
| <a id="issue-41"></a>[#41](https://github.com/aRustyDev/MaPi/issues/41) | Open | Resolve the official OIDF qualification route for mandatory S256 PKCE |
| <a id="issue-42"></a>[#42](https://github.com/aRustyDev/MaPi/issues/42) | Open | Publish accurate discovery for the approved project OIDC profile |
| <a id="issue-43"></a>[#43](https://github.com/aRustyDev/MaPi/issues/43) | Open | Pass the official OIDF suite for the advertised MVP issuer |
| <a id="issue-44"></a>[#44](https://github.com/aRustyDev/MaPi/issues/44) | Open | Validate two hosted independent RP journeys and immediate session revocation |
| <a id="issue-45"></a>[#45](https://github.com/aRustyDev/MaPi/issues/45) | Open | Qualify project issuer key rollover and emergency rotation |
| <a id="issue-46"></a>[#46](https://github.com/aRustyDev/MaPi/issues/46) | Open | Qualify MVP readiness, abuse controls and redacted traces |
| <a id="issue-47"></a>[#47](https://github.com/aRustyDev/MaPi/issues/47) | Open | Verify keyboard and mobile usability on the hosted official login journey |
| <a id="issue-48"></a>[#48](https://github.com/aRustyDev/MaPi/issues/48) | Open | Publish and rehearse the MVP operator recovery runbook |
| <a id="issue-49"></a>[#49](https://github.com/aRustyDev/MaPi/issues/49) | Open | Repeat the runtime release gate on the deployed MVP candidate |
| <a id="issue-50"></a>[#50](https://github.com/aRustyDev/MaPi/issues/50) | Open | Sign off the Woven MVP and pilot readiness |

## Phase 3 · Implement the rest of the shipped Nextgen surface

| Issue | State | Title |
| --- | --- | --- |
| <a id="issue-51"></a>[#51](https://github.com/aRustyDev/MaPi/issues/51) | Closed | Record the isolated account, user mutation, and self-service comparisons |
| <a id="issue-52"></a>[#52](https://github.com/aRustyDev/MaPi/issues/52) | Closed | Record the isolated passkey and full-session adapter comparisons |
| <a id="issue-53"></a>[#53](https://github.com/aRustyDev/MaPi/issues/53) | Closed | Prove pinned Console assets, runtime, password flow, and management reads locally |
| <a id="issue-54"></a>[#54](https://github.com/aRustyDev/MaPi/issues/54) | Closed | Record the pinned TypeScript API and session SDK slices |
| <a id="issue-55"></a>[#55](https://github.com/aRustyDev/MaPi/issues/55) | Closed | Record the isolated schema, branding, release, and frozen-variable comparisons |
| <a id="issue-56"></a>[#56](https://github.com/aRustyDev/MaPi/issues/56) | Closed | Record the isolated inline release-build comparison |
| <a id="issue-57"></a>[#57](https://github.com/aRustyDev/MaPi/issues/57) | Closed | Record isolated team, ownership coordination, and invitation administration proofs |
| <a id="issue-58"></a>[#58](https://github.com/aRustyDev/MaPi/issues/58) | Closed | Demonstrate a local Go-to-Worker IdP callback and durable state bridge |
| <a id="issue-59"></a>[#59](https://github.com/aRustyDev/MaPi/issues/59) | Closed | Record isolated event reads and combined owner capacity evidence |
| <a id="issue-60"></a>[#60](https://github.com/aRustyDev/MaPi/issues/60) | Open | Build the shared native-versus-Worker comparison harness |
| <a id="issue-61"></a>[#61](https://github.com/aRustyDev/MaPi/issues/61) | Open | Compose pinned public API ingress with real owner routing and route aliases |
| <a id="issue-62"></a>[#62](https://github.com/aRustyDev/MaPi/issues/62) | Open | Expose and compare health, readiness, OpenAPI, and built-in schema routes |
| <a id="issue-63"></a>[#63](https://github.com/aRustyDev/MaPi/issues/63) | Open | Preserve transactional product audit across integrated management mutations |
| <a id="issue-64"></a>[#64](https://github.com/aRustyDev/MaPi/issues/64) | Open | Port request audit collection and CSP report handling |
| <a id="issue-65"></a>[#65](https://github.com/aRustyDev/MaPi/issues/65) | Open | Qualify a private hosted HTTPS boundary for IdPs and remote schemas |
| <a id="issue-66"></a>[#66](https://github.com/aRustyDev/MaPi/issues/66) | Open | Pin the delegated and platform authorization comparison contract |
| <a id="issue-67"></a>[#67](https://github.com/aRustyDev/MaPi/issues/67) | Open | Enforce authoritative cross-owner authorization at commit |
| <a id="issue-68"></a>[#68](https://github.com/aRustyDev/MaPi/issues/68) | Open | Ship project provisioning, project CRUD, and origin management APIs |
| <a id="issue-69"></a>[#69](https://github.com/aRustyDev/MaPi/issues/69) | Open | Implement platform bootstrap and operator reconciliation |
| <a id="issue-70"></a>[#70](https://github.com/aRustyDev/MaPi/issues/70) | Open | Ship personal-team lifecycle and ownership-aware team APIs |
| <a id="issue-71"></a>[#71](https://github.com/aRustyDev/MaPi/issues/71) | Open | Ship the four project claim operations and protect ownership assignment |
| <a id="issue-72"></a>[#72](https://github.com/aRustyDev/MaPi/issues/72) | Open | Ship delegated grants, administrator lists, and revocation |
| <a id="issue-73"></a>[#73](https://github.com/aRustyDev/MaPi/issues/73) | Open | Implement cross-project discovery, team lists, and search visibility |
| <a id="issue-74"></a>[#74](https://github.com/aRustyDev/MaPi/issues/74) | Open | Ship invitation administration and pinned token-route behavior |
| <a id="issue-75"></a>[#75](https://github.com/aRustyDev/MaPi/issues/75) | Open | Prove delegated authority survives relocation, restore and tenant-filtered import |
| <a id="issue-76"></a>[#76](https://github.com/aRustyDev/MaPi/issues/76) | Open | Preserve cross-project authorization effects of permanent user deletion |
| <a id="issue-77"></a>[#77](https://github.com/aRustyDev/MaPi/issues/77) | Open | Ship resource schema management and remote schema validation |
| <a id="issue-78"></a>[#78](https://github.com/aRustyDev/MaPi/issues/78) | Open | Ship branding publication, lists and revision reads |
| <a id="issue-79"></a>[#79](https://github.com/aRustyDev/MaPi/issues/79) | Open | Ship policy publication, evaluation, and revision APIs |
| <a id="issue-80"></a>[#80](https://github.com/aRustyDev/MaPi/issues/80) | Open | Ship flow-definition publication, lists and reads |
| <a id="issue-81"></a>[#81](https://github.com/aRustyDev/MaPi/issues/81) | Open | Ship variables, secrets, and frozen deployment variable reads |
| <a id="issue-82"></a>[#82](https://github.com/aRustyDev/MaPi/issues/82) | Open | Ship release create, list, get, and revoke |
| <a id="issue-83"></a>[#83](https://github.com/aRustyDev/MaPi/issues/83) | Open | Ship deployment create, list, get, rollback, and preview management |
| <a id="issue-84"></a>[#84](https://github.com/aRustyDev/MaPi/issues/84) | Open | Ship native application publish and read APIs |
| <a id="issue-85"></a>[#85](https://github.com/aRustyDev/MaPi/issues/85) | Open | Match pinned OAuth settings and optional issuer scaffold behavior |
| <a id="issue-86"></a>[#86](https://github.com/aRustyDev/MaPi/issues/86) | Open | Ship IdP publication, queries and revision history |
| <a id="issue-87"></a>[#87](https://github.com/aRustyDev/MaPi/issues/87) | Open | Ship release bundle builds across all supported resource types |
| <a id="issue-88"></a>[#88](https://github.com/aRustyDev/MaPi/issues/88) | Closed | Classify native account lifecycle behavior and draft extensions |
| <a id="issue-89"></a>[#89](https://github.com/aRustyDev/MaPi/issues/89) | Open | Ship configured registration and full flow and authentication-attempt parity |
| <a id="issue-90"></a>[#90](https://github.com/aRustyDev/MaPi/issues/90) | Open | Ship self-service accounts and administrative user lifecycle |
| <a id="issue-91"></a>[#91](https://github.com/aRustyDev/MaPi/issues/91) | Open | Ship password-state reads and administrative reset policy parity |
| <a id="issue-92"></a>[#92](https://github.com/aRustyDev/MaPi/issues/92) | Open | Ship full session API parity and proof-bound session upgrade |
| <a id="issue-93"></a>[#93](https://github.com/aRustyDev/MaPi/issues/93) | Open | Ship passkey administration, enrollment and sign-in parity |
| <a id="issue-94"></a>[#94](https://github.com/aRustyDev/MaPi/issues/94) | Open | Prove deployed IdP revisions and frozen provider variables across rollback |
| <a id="issue-95"></a>[#95](https://github.com/aRustyDev/MaPi/issues/95) | Open | Wire the official login flow and both native IdP callbacks |
| <a id="issue-96"></a>[#96](https://github.com/aRustyDev/MaPi/issues/96) | Open | Ship IdP user linking, account creation, conflict handling and callback recovery |
| <a id="issue-97"></a>[#97](https://github.com/aRustyDev/MaPi/issues/97) | Open | Qualify hosted Google and generic OIDC provider journeys |
| <a id="issue-98"></a>[#98](https://github.com/aRustyDev/MaPi/issues/98) | Closed | Classify native issuer parity and separately commissioned extensions |
| <a id="issue-99"></a>[#99](https://github.com/aRustyDev/MaPi/issues/99) | Open | Ship event list and get parity with filtering and delegated access |
| <a id="issue-100"></a>[#100](https://github.com/aRustyDev/MaPi/issues/100) | Open | Port event retention, cleanup and the optional cron mount |
| <a id="issue-101"></a>[#101](https://github.com/aRustyDev/MaPi/issues/101) | Open | Port supported audit export and shipped event sinks |
| <a id="issue-102"></a>[#102](https://github.com/aRustyDev/MaPi/issues/102) | Open | Implement durable outbox, alarms, and queue delivery controls |
| <a id="issue-103"></a>[#103](https://github.com/aRustyDev/MaPi/issues/103) | Open | Confirm and wire explicitly selected email delivery journeys |
| <a id="issue-104"></a>[#104](https://github.com/aRustyDev/MaPi/issues/104) | Open | Serve the pinned Console SPA and CSP through hosted Static Assets |
| <a id="issue-105"></a>[#105](https://github.com/aRustyDev/MaPi/issues/105) | Open | Implement native Console runtime bootstrap and real sign-in |
| <a id="issue-106"></a>[#106](https://github.com/aRustyDev/MaPi/issues/106) | Open | Exercise real signed-in Console management screens and mutations |
| <a id="issue-107"></a>[#107](https://github.com/aRustyDev/MaPi/issues/107) | Open | Run pinned CLI setup, deploy, status, doctor, and project claim |
| <a id="issue-108"></a>[#108](https://github.com/aRustyDev/MaPi/issues/108) | Open | Run pinned browser journey and Console suites on one hosted candidate |
| <a id="issue-109"></a>[#109](https://github.com/aRustyDev/MaPi/issues/109) | Open | Run pinned SDK and framework conformance on the same hosted candidate |
| <a id="issue-110"></a>[#110](https://github.com/aRustyDev/MaPi/issues/110) | Open | Qualify the complete Phase 3 owner and auxiliary Worker composition |
| <a id="issue-111"></a>[#111](https://github.com/aRustyDev/MaPi/issues/111) | Open | Sign off implementation of the shipped Nextgen v0.7.0 surface |

## Ory Workers + Wasm rollout

| Issue | State | Title |
| --- | --- | --- |
| <a id="issue-128"></a>[#128](https://github.com/aRustyDev/MaPi/issues/128) | Open | Port Hydra to Cloudflare Workers and Wasm for the bearer issuer |
| <a id="issue-129"></a>[#129](https://github.com/aRustyDev/MaPi/issues/129) | Open | Port Kratos to Cloudflare Workers and Wasm with Zitadel login |
| <a id="issue-130"></a>[#130](https://github.com/aRustyDev/MaPi/issues/130) | Open | Port Keto to Cloudflare Workers and Wasm behind the permission adapter |
| <a id="issue-131"></a>[#131](https://github.com/aRustyDev/MaPi/issues/131) | Open | Port Talos API-key management to Cloudflare Workers and Wasm |
| <a id="issue-137"></a>[#137](https://github.com/aRustyDev/MaPi/issues/137) | Open | Decide whether to adopt Hydra for the MaPi bearer issuer |
| <a id="issue-139"></a>[#139](https://github.com/aRustyDev/MaPi/issues/139) | Open | Qualify the Talos edition and storage on Workers |
| <a id="issue-140"></a>[#140](https://github.com/aRustyDev/MaPi/issues/140) | Open | Port Keto to Workers + Wasm with hosted Postgres |
| <a id="issue-141"></a>[#141](https://github.com/aRustyDev/MaPi/issues/141) | Open | Decide whether to adopt Talos on Workers |
| <a id="issue-144"></a>[#144](https://github.com/aRustyDev/MaPi/issues/144) | Open | Prove Kratos port feasibility and compare session-authority options |
| <a id="issue-145"></a>[#145](https://github.com/aRustyDev/MaPi/issues/145) | Open | Port Talos to Workers and implement the API-key lifecycle |
| <a id="issue-146"></a>[#146](https://github.com/aRustyDev/MaPi/issues/146) | Open | Define and test the MaPi permission adapter and Keto authorization model |
| <a id="issue-147"></a>[#147](https://github.com/aRustyDev/MaPi/issues/147) | Open | Decide whether to adopt Kratos as MaPi’s session authority |
| <a id="issue-148"></a>[#148](https://github.com/aRustyDev/MaPi/issues/148) | Open | Integrate Keto with scoped MaPi Admin operations |
| <a id="issue-149"></a>[#149](https://github.com/aRustyDev/MaPi/issues/149) | Open | Publish Keto feasibility evidence and compare authorization paths |
| <a id="issue-150"></a>[#150](https://github.com/aRustyDev/MaPi/issues/150) | Open | Decide whether to adopt Keto for MaPi authorization |
| <a id="issue-151"></a>[#151](https://github.com/aRustyDev/MaPi/issues/151) | Open | Implement signed inbound webhooks and private queue delivery |
| <a id="issue-152"></a>[#152](https://github.com/aRustyDev/MaPi/issues/152) | Open | Integrate Talos with MaPi ingress and delegated authorization |
| <a id="issue-153"></a>[#153](https://github.com/aRustyDev/MaPi/issues/153) | Open | Decide whether to enable Oathkeeper for MaPi |
| <a id="issue-161"></a>[#161](https://github.com/aRustyDev/MaPi/issues/161) | Open | Resolve the intermittent staging failures |
| <a id="issue-162"></a>[#162](https://github.com/aRustyDev/MaPi/issues/162) | Open | Capture and investigate the memory failure |
| <a id="issue-163"></a>[#163](https://github.com/aRustyDev/MaPi/issues/163) | Open | Reconcile the issue’s acceptance criteria with the evidence |
| <a id="issue-164"></a>[#164](https://github.com/aRustyDev/MaPi/issues/164) | Open | Complete operational and security qualification |
| <a id="issue-165"></a>[#165](https://github.com/aRustyDev/MaPi/issues/165) | Open | Establish the separate independent authority |
| <a id="issue-166"></a>[#166](https://github.com/aRustyDev/MaPi/issues/166) | Open | Prepare inventory and control bootstrap while the independent authority is arranged |
| <a id="issue-167"></a>[#167](https://github.com/aRustyDev/MaPi/issues/167) | Open | Bootstrap real inventories and controls |
| <a id="issue-168"></a>[#168](https://github.com/aRustyDev/MaPi/issues/168) | Open | Rehearse recovery in staging while the independent authority is arranged |
| <a id="issue-170"></a>[#170](https://github.com/aRustyDev/MaPi/issues/170) | Open | Verify production recovery end to end |

## Linked Ory rollout issues without a milestone

| Issue | State | Title |
| --- | --- | --- |
| <a id="issue-132"></a>[#132](https://github.com/aRustyDev/MaPi/issues/132) | Open | Integrate Hydra Wasm with hosted Postgres and Nextgen sessions |
| <a id="issue-133"></a>[#133](https://github.com/aRustyDev/MaPi/issues/133) | Open | Qualify Hydra refresh rotation and session revocation |
| <a id="issue-134"></a>[#134](https://github.com/aRustyDev/MaPi/issues/134) | Open | Qualify the Hydra bearer issuer and OIDC profile |
| <a id="issue-135"></a>[#135](https://github.com/aRustyDev/MaPi/issues/135) | Open | Qualify hosted performance and rehearse Hydra cutover and rollback |
| <a id="issue-136"></a>[#136](https://github.com/aRustyDev/MaPi/issues/136) | Closed | Publish Hydra Phase 0 evidence and compare issuer delivery paths |
| <a id="issue-138"></a>[#138](https://github.com/aRustyDev/MaPi/issues/138) | Open | Deploy Kratos on Workers and Wasm with hosted PostgreSQL |
| <a id="issue-142"></a>[#142](https://github.com/aRustyDev/MaPi/issues/142) | Open | Integrate Kratos session authority and grant revocation |
| <a id="issue-143"></a>[#143](https://github.com/aRustyDev/MaPi/issues/143) | Open | Connect the official Zitadel login component to Kratos |
| <a id="issue-154"></a>[#154](https://github.com/aRustyDev/MaPi/issues/154) | Open | Qualify shared staging deployment boundary and legacy-writer drain |

## Component roadmap handoffs

Use the [application dependency register](workstream-dependencies.md) for current cross-workstream issue links and the release gate that consumes each handoff. The original issue inventory retains its historical review context.
