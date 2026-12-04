// Fixture-only private binding. Its caller must authenticate and resolve scope.
// The graph selector is encoded as a pair so IDs containing separators cannot collide.
export async function decideProjectRead(graphs, input) {
  if (!input || !['tenantId', 'projectId', 'principalId'].every(k => typeof input[k] === 'string' && input[k]) ||
      input.action !== 'project.read' || input.resourceType !== 'project' || input.resourceId !== input.projectId) return 'unavailable';
  try {
    const graph = graphs.getByName(JSON.stringify([input.tenantId, input.projectId]));
    const result = await graph.check({ namespace: 'Project', object: input.resourceId, relation: 'read', subject_set: { namespace: 'User', object: input.principalId } });
    if (result?.status !== 200 || typeof result.allowed !== 'boolean') return 'unavailable';
    return result.allowed ? 'allow' : 'deny';
  } catch {
    return 'unavailable';
  }
}
