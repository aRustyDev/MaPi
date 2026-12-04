import { WorkerEntrypoint } from 'cloudflare:workers';
export { StageOperatorAuth } from './stage-authority.mjs';

const primary = { orgId: 'org-a', database: 'db-a', origin: 'https://a.example.invalid', objectName: 'a', generation: 1, schemaId: 'default', schemaVersion: 1 };
export class Route extends WorkerEntrypoint {
  resolve(projectId) {
    switch (projectId) {
      case 'project-a': return { ...primary, projectId };
      case 'project-unicode': return { ...primary, projectId, objectName: '🚀'.repeat(200) };
      case 'project-stale-schema': return { ...primary, projectId, schemaVersion: 2 };
      case 'project-b': return { ...primary, projectId, orgId: 'org-b', database: 'db-b', origin: 'https://b.example.invalid', objectName: 'b' };
      default: return null;
    }
  }
}

let releaseChecks = 0;
let terminationChecks = 0;
export class Auth extends WorkerEntrypoint {
  async authorize(operator, scope, action) {
    // The following controls exist only in the disposable local fixture.
    if (operator === 'terminate-backend') {
      if (++terminationChecks === 2) await new Promise(resolve => setTimeout(resolve, 850));
      return true;
    }
    if (operator === 'delayed-release') {
      if (++releaseChecks === 2) await new Promise(resolve => setTimeout(resolve, 1800));
      return true;
    }
    if (operator === 'delayed') {
      await new Promise(resolve => setTimeout(resolve, 1800));
      return true;
    }
    if (operator === 'unicode-test') return scope.projectId === 'project-unicode';
    if (operator === 'schema-test') return scope.projectId === 'project-stale-schema';
    return this.env.STAGE_AUTH.authorize(operator, scope, action);
  }
}

export default { async fetch(request, env) { return Response.json(await env.OPERATOR.read(await request.json())); } };
