# Keto P18 scoped local ingress observation

This local fixture increment starts from MaPi main at
db0588ba95849f411014c295fb0dcde3f15de06b. The separate recovery branch
795387b5c792a4d3aa8bde2bfa9a8411c3594372 touches different fixture files.
The fixture selects synthetic identities and uses an opt-in observation flag.

The scoped check resolves its graph binding after permission scope validation. When
observation is enabled, ingress emits bounded decision and dispatch fields. The graph
fixture emits separate dispatch and return records using an internal correlation ID.
The fixture returns this reference to the local test runner in a response header.

The local scoped test checks 12 decisions and 16 graph boundary records, including
foreign-project and foreign-tenant denial with zero binding and dispatch, backend
failure and subsequent recovery, malformed JSON, grant/revoke and a redaction sentinel.
The existing permission adapter suite passes five tests. Reactor and policy digests are
dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf and
638c36bb7a8f8e107bbf8eaf7cdd61f2fd443a3e896b41f82e037d32b09255a0.
Node is 26.14.0. The initial sandboxed loopback test failed with EPERM. An authorized
loopback rerun passed.

These fixture records provide correlation and graph-call observations. They are not yet
proof of a real invocation trace, an independent effects journal, comprehensive automatic
capture redaction, or independent OBS-v1 acceptance. The reviewer must assess those gaps.
No D3 or hosted resource was used.

An independent synthetic probe found the local automatic observability collector retained
a query-string sentinel in spans and logs. The fixture disables that collector using
X_LOCAL_OBSERVABILITY=false. This contains that local capture and leaves the real-trace
and automatic-capture requirements open. The flag is not a claim about deployed Workers.

The independent review also identified that diagnostic sink exceptions were not
contained and that the test inferred graph calls from the instrumented counter. A
follow-up guards the sink and asserts a fixed expected per-request dispatch matrix
and exact event total. The fixture rerun passed, and six focused unit tests passed.
Independent review of this follow-up is required.
