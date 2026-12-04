# Orchestrate Hydra stages

Read the [master plan](../../PLAN.md) and [stage index](../../phase/INDEX.md). Use its dated dispatch column to distinguish an executable stage, offline preparation and a decision that must wait. Reserve one operator for changes to the staging pair and separate windows for scored load and conformance. Compare actual handoffs and candidate digests with the dependency matrix. Propose independent slots with non-overlapping files and isolated test state, one merge owner for shared paths, and one named deployment decision. Distinguish review-ready from implementation-ready and identify external owners for blocked items.

Do not start any stage merely because its planning predecessors are documented. Use the active request to establish execution and delegation scope. Return the ordered allocation, prerequisites, verification owner and stop point for each slot.
