/**
 * Check a resource on behalf of a caller already authenticated by MaPi.
 * Resolve caller and target scope from trusted routing and credential state.
 * Recheck authority at the owning write boundary.
 */
export function createPermissionAdapter({ actions, decide }) {
  const allowedActions = new Set(actions);

  return async function check(caller, target, { signal } = {}) {
    if (signal?.aborted) return 'unavailable';
    if (!caller?.principalId || !caller.tenantId || !caller.projectId ||
        !target?.resourceType || !target.resourceId ||
        caller.tenantId !== target.tenantId || caller.projectId !== target.projectId ||
        !allowedActions.has(target.action)) {
      return 'deny';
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
      if (signal?.aborted) return 'unavailable';
      if (decision === 'allow' || decision === 'deny') return decision;
    } catch {
      return 'unavailable';
    }
    return 'unavailable';
  };
}
