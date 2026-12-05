# Keto integrated Admin fixture preflight

The standalone prerequisites have separate deployed histories. The integrated
gate requires one reviewed assembly of the owner, evaluator and private
controls. This checkpoint records the fixture and the remaining hosted work.
[Integrated gate #148](https://github.com/aRustyDev/MaPi/issues/148)

| Prerequisite | Qualified source | Evidence |
| --- | --- | --- |
| A3 owner commit authority | `497b933` | [Held revoke and restoration](keto-a3-497b933.md#hosted-result) |
| B3 receipts | `93c9050b4a4f98513e21e79d60cf0ca61bde3601` | [Fixture merge #566](https://github.com/aRustyDev/MaPi/pull/566) and hosted window verified below |
| C3 listing | `7cc25399757c26b445ef5bd16fb8d7c80696c55c` | [C3 hosted pass](keto-c3-7cc2539.md) |
| C3 evidence merge | `1662fefa12fd1be2fd8161bb2eaa9ae2b7af45db` | [Evidence #573](https://github.com/aRustyDev/MaPi/pull/573) |

The B3 journal ties five acknowledged owner restarts, equal original and
replay responses, unchanged durable replay counts, and witnessed create
and delete rollback to owner version `9e2e2b7f-1e25-4637-8a60-4df895ae2baa`,
receipt control `03604e7b-0b50-45dd-af43-b445dce7f94e`, and pinned evaluator
`168fc83d-7646-48b3-a73a-5a784151593d`. The ordinary smoke passed all
40 assertions after teardown. [Exact-head Admin CI](https://github.com/aRustyDev/MaPi/actions/runs/47485786342)

## Integrated fixture

The split project owner exports the C3 and receipt controls on the same
Durable Object class. The evaluator composes the scoped C3 outage with the
A3 held decision and forwards healthy requests to the pinned evaluator.
The isolated storage control arms an in-memory, one-shot fault for the
declared writer and operation. It runs after product authentication during
owner snapshot capture. The authenticated operator can verify a hit and clear
the probe. A create fault leaves owner assignment, audit and receipt counts
unchanged. A list fault returns zero rows.

The runner starts with a signed listing on the recorded assembly, records
overlap and revision behavior, and then verifies cookie CSRF and the held
write against authoritative counts. It exercises the receipts and checks
revocation freshness and the retained session after an acknowledged owner
restart. The isolated storage and evaluator outcomes get separate rows.

## Hosted disposition

Prepared for independent review and exact-head CI. Record the final tested
merge, fixed Worker versions, artifact and policy digests, namespace and
schema, case journal and restoration smoke in a revision-specific report when
the integrated window runs. D3 is held pending that report.
