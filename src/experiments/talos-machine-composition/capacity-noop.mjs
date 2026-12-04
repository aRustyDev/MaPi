// Only the disposable capacity wrapper imports this synthetic control.
export async function capacityNoop(request, env) {
  if (!request.headers.has('x-capacity-noop')) return null;
  const url = new URL(request.url);
  const bearer = /^Bearer ([^\s,]{1,4096})$/.exec(request.headers.get('authorization') ?? '');
  if (env.MAPI_LOCAL_TEST !== '1' || env.MAPI_CAPACITY_NOOP !== '1' ||
      !env.MAPI_OPERATOR_TOKEN || request.headers.get('x-fixture-token') !== env.MAPI_OPERATOR_TOKEN ||
      request.headers.get('x-capacity-noop') !== '1' || request.method !== 'GET' ||
      url.pathname !== '/_mapi/machine/project/status' || url.search || !bearer) {
    return new Response(null, { status: 404 });
  }
  try {
    const mode = env.MAPI_CAPACITY_ARM || 'noop';
    if (mode !== 'noop') {
      const scopes = JSON.parse(env.MAPI_CAPACITY_ORIGINS);
      if (!Array.isArray(scopes) || scopes.length !== 2) throw Error();
      const scope = scopes.find(item => item.origin === url.origin);
      if (!scope || !scope.projectId || !scope.tenantId || !scope.principalId) throw Error();
      if (mode === 'talos-only') {
        const verified = await env.TALOS_MACHINE.verifyMachine({ project: scope.projectId, credential: bearer[1] });
        if (verified?.decision !== 'allow' || verified.project !== scope.projectId || verified.actorId !== scope.principalId ||
            typeof verified.keyId !== 'string' || !verified.keyId || typeof verified.generation !== 'string' || !verified.generation ||
            !Array.isArray(verified.scopes) || !verified.scopes.includes('project:read')) throw Error();
        const fresh = await env.TALOS_MACHINE.checkMachineGeneration({ project: scope.projectId, keyId: verified.keyId, generation: verified.generation });
        if (fresh?.decision !== 'allow') throw Error();
      } else if (mode === 'keto-only') {
        const decision = await env.MAPI_MACHINE_PERMISSION.decide({ tenantId: scope.tenantId, projectId: scope.projectId, principalId: scope.principalId, action: 'project.read', resourceType: 'project', resourceId: scope.projectId });
        if (decision !== 'allow') throw Error();
      } else throw Error();
    }
    return Response.json({ ready: true }, { headers: { 'cache-control': 'no-store' } });
  } catch { return new Response(null, { status: 503 }); }
}
