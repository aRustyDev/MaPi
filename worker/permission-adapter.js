/**
 * Check a resource on behalf of a caller already authenticated by MaPi.
 * Resolve caller and target scope from trusted routing and credential state.
 * Recheck authority at the owning write boundary.
 */
export function createPermissionAdapter({ actions, decide }) {
  const allowedActions = new Set(actions);

  async function details(caller, target, { signal } = {}) {
    const started = Date.now();
    const finish = (outcome, stage) => {
      return { decision: outcome, observation: { outcome, stage, durationMs: Math.min(3600000, Math.max(0, Date.now() - started)) } };
    };
    if (signal?.aborted) return finish('unavailable', 'cancelled');
    if (!caller?.principalId || !caller.tenantId || !caller.projectId ||
        !target?.resourceType || !target.resourceId ||
        caller.tenantId !== target.tenantId || caller.projectId !== target.projectId ||
        !allowedActions.has(target.action)) {
      return finish('deny', 'scope');
    }

    try {
      const decision = await decide({
        tenantId: target.tenantId,
        projectId: target.projectId,
        principalId: caller.principalId,
        action: target.action,
        resourceType: target.resourceType,
        resourceId: target.resourceId,
      });
      if (signal?.aborted) return finish('unavailable', 'cancelled');
      if (decision === 'allow' || decision === 'deny') return finish(decision, 'backend');
    } catch {
      return finish('unavailable', 'backend');
    }
    return finish('unavailable', 'backend');
  }
  // Diagnostics are returned as bounded data, never dispatched to a callback
  // supplied by the caller on the authorization path.
  async function check(caller, target, options) {
    return (await details(caller, target, options)).decision;
  }
  check.withObservation = details;
  return check;
}
