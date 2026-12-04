# W-004 specification · Expiry and maintenance fencing

C-002, F-003, F-004 · [#197](https://github.com/aRustyDev/MaPi/issues/197)

## W-004-A · Verify synchronous expiry and revocation

Expiry and revoke decisions come from current authoritative state and trusted time. A sweep updates inventory or retention independently.

**Observable contract**

- The first expired check under the documented clock denies before any sweep. Terminal predecessors deny independently.
- The verification lane does not write to renew or unblock a key.
- Show a valid pre-expiry control and the first denial at expiry while persisted status is still active. Acknowledged revoke remains terminal.

**Negative cases**

- An allow at or after the boundary, implicit renewal, or dependency on a sweep fails.

**Example** Keep the expiry alarm delayed past the cutoff and show the key already denies.

Clock and terminal-state matrix with synthetic timestamps. [Stage plan and prompt](prompts/goal-a-verify-synchronous-expiry.md)

## W-004-B · Fence delayed maintenance and restart

Last-used flushes and retention sweeps are bounded and generation-tagged. The project Durable Object owns current lifecycle rows.

**Observable contract**

- Delayed work is bounded and checks current project, generation and row identity.
- A restart preserves terminal state, no stale job changes eligibility, and only intentionally eligible scoped metadata updates occur.
- Verify recovery on the next eligible verify and the deterministic flush after restart. Only the active control advances; revoked, missing and neighboring rows remain unchanged.

**Negative cases**

- A stale write to terminal eligibility, foreign-project change, unbounded flush or unaccounted mutation fails.

**Example** A queued old-generation last-used event cannot make a revoked predecessor active or update the replacement.

Restart and delayed-work evidence with documented limits and W-004 disposition. [Stage plan and prompt](prompts/goal-b-delay-flush-across-restart.md)
