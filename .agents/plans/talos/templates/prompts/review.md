# Review prompt template

```text
Independently review [stage ID] and exact evidence/diff at [revision or pin].
Scope: [observable contract, state effects, authorized environment and run scope].
Prerequisites: [stage plan, eligible inputs, protected evidence owner and hashes].
Confirm source, tests and artifacts match the real entrypoint and the reviewed
deployment or fixture. Check authorization, denial, race ordering, cleanup,
redaction, continuity and measurement scope as required by the stage.
Distinguish baseline gaps, candidate regressions and nonblocking follow-ups.
Acceptance: link each recorded criterion to an adequate current artifact.
Stop: return PASS, FAIL or HOLD with concrete findings, reproduction evidence,
remaining gates and the exact head reviewed. Keep the decision and evidence
inside the authorized review scope and hand it back to orchestration.
```
