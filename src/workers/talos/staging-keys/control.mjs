const issuePath = '/v2alpha1/admin/issuedApiKeys';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const projectId = /^proj_[A-Za-z0-9_-]{1,128}$/;
const identifier = /^[A-Za-z0-9_-]{1,64}$/;
const principal = 'synthetic-machine-staging-operator';
const unavailable = { status: 503 };
const auditOperations = ['issue', 'rotate', 'revoke'];

function fixtureScope(configured) {
  const scope = typeof configured === 'string' ? JSON.parse(configured) : null;
  if (!Array.isArray(scope) || scope.length !== 2 ||
      scope.some(entry => !entry || typeof entry.projectId !== 'string' || !projectId.test(entry.projectId) ||
        typeof entry.tenantId !== 'string' || !identifier.test(entry.tenantId) ||
        typeof entry.principalId !== 'string' || !identifier.test(entry.principalId)) ||
      ['projectId', 'tenantId', 'principalId'].some(field => scope[0][field] === scope[1][field])) {
    throw Error('Invalid synthetic project scope');
  }
  return scope;
}

export async function changeFixtureKey(env, operation, input) {
  const { fixture, kind, requestId, keyId } = input ?? {};
  if ((fixture !== 0 && fixture !== 1) ||
      !['issue', 'rotate', 'revoke'].includes(operation) ||
      (operation === 'issue' && (!['allowed', 'wrong-scope', 'ungranted'].includes(kind) ||
        typeof requestId !== 'string' || !uuid.test(requestId))) ||
      (operation !== 'issue' && (typeof keyId !== 'string' || !uuid.test(keyId)))) {
    return { status: 400 };
  }

  try {
    const scope = fixtureScope(env.TALOS_MACHINE_FIXTURES);
    const selected = scope[fixture];
    const other = scope[1 - fixture];
    const ungranted = selected.principalId + '-ungranted';
    if (ungranted === other.principalId) return unavailable;
    const object = env.PROJECTS.getByName(selected.projectId);
    const payload = operation === 'issue' ? {
      name: 'machine-staging',
      actor_id: kind === 'ungranted' ? ungranted : selected.principalId,
      scopes: [kind === 'wrong-scope' ? 'fixture:unrelated' : 'project:read'],
      request_id: requestId,
      ttl: '7200s',
    } : {};
    const request = {
      project: selected.projectId,
      method: 'POST',
      url: operation === 'issue' ? issuePath : `${issuePath}/${keyId}:${operation}`,
      body: btoa(JSON.stringify(payload)),
    };
    const result = operation === 'issue' ? await object.handleAuthorizedIssue(request, principal) :
      operation === 'rotate' ? await object.handleAuthorizedRotation(request, principal) :
        await object.handleAuthorizedRevoke(request, principal);
    if (result?.status === 201 && operation !== 'revoke') {
      const response = JSON.parse(new TextDecoder().decode(Uint8Array.fromBase64(result.body)));
      const id = response?.issued_api_key?.key_id;
      if (typeof id !== 'string' || !uuid.test(id) ||
          (response.secret !== undefined && typeof response.secret !== 'string') ||
          (operation === 'rotate' && !response.secret)) return unavailable;
      return response.secret ? { status: 201, keyId: id, secret: response.secret } : { status: 201, keyId: id };
    }
    if (result?.status === 204 && operation === 'revoke') return { status: 204 };
    return [400, 403, 404, 409, 500, 503].includes(result?.status) ? { status: result.status } : unavailable;
  } catch {
    return unavailable;
  }
}

function readInput(input) {
  if (!input || Object.keys(input).sort().join(',') !== 'fixture,keyId' ||
      (input.fixture !== 0 && input.fixture !== 1) ||
      typeof input.keyId !== 'string' || !uuid.test(input.keyId)) return null;
  return input;
}

export async function readFixtureAudit(env, input) {
  const request = readInput(input);
  if (!request) return { status: 400 };
  try {
    const selected = fixtureScope(env.TALOS_MACHINE_FIXTURES)[request.fixture];
    const token = env.TALOS_MACHINE_EVIDENCE_TOKEN;
    const project = env.TALOS_MACHINE_EVIDENCE_PROJECT;
    if (typeof project !== 'string' || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return unavailable;
    if (selected.projectId !== project) return { status: 404 };
    const counts = await env.PROJECTS.getByName(project).machineFixtureAudit(project, token, request.keyId);
    if (!counts || Object.keys(counts).sort().join(',') !== 'issue,revoke,rotate' ||
        auditOperations.some(op => !Number.isSafeInteger(counts[op]) || counts[op] < 0)) return unavailable;
    const { issue, rotate, revoke } = counts;
    return { status: 200, counts: { issue, rotate, revoke } };
  } catch {
    return unavailable;
  }
}

// A lost rotation reply can be reconciled once the predecessor is terminal.
export async function readFixtureRotationReceipt(env, input) {
  const request = readInput(input);
  if (!request) return { status: 400 };
  try {
    const { projectId } = fixtureScope(env.TALOS_MACHINE_FIXTURES)[request.fixture];
    const receipt = await env.PROJECTS.getByName(projectId).getAuthorizedRotationReceipt(projectId, principal, request.keyId);
    if (receipt === null) return { status: 404 };
    if (receipt?.predecessor !== request.keyId || typeof receipt.successor !== 'string' ||
        !uuid.test(receipt.successor) || receipt.successor === request.keyId) return unavailable;
    return { status: 200, keyId: receipt.successor };
  } catch {
    return unavailable;
  }
}
