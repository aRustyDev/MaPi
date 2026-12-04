# Implementation prompt template

```text
Implement or execute [stage ID] from [stage Markdown] in the named workspace.
Scope: [contract, owned paths, environment and permitted side effects].
Prerequisites: [accepted handoffs, pin, tools and authorizations].
Read the repository instructions and linked evidence. Verify the actual entrypoint
and reproduce the relevant baseline. Make the smallest in-scope change. Exercise
the positive, negative, ordering and state-effect cases from the stage.
Keep protected material in the approved store. Prepare a short reviewable diff
and reproducible sanitized evidence. Verify cleanup and exact artifacts.
Acceptance: [observations and thresholds specific to this stage].
Stop: at the declared handoff or on a failed prerequisite; report PASS, FAIL or
HOLD with commands, effects, unresolved conditions and the exact revision.
```
