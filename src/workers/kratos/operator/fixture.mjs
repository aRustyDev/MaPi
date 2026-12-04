import { WorkerEntrypoint } from 'cloudflare:workers';
export class Route extends WorkerEntrypoint {
  resolve(projectId) { return projectId === 'project-unicode' ? {projectId,orgId:'org-a',database:'db-a',origin:'https://a.example.invalid',objectName:'🚀'.repeat(200),generation:1} : projectId === 'project-a' ? {projectId,orgId:'org-a',database:'db-a',origin:'https://a.example.invalid',objectName:'a',generation:1} : projectId === 'project-b' ? {projectId,orgId:'org-b',database:'db-b',origin:'https://b.example.invalid',objectName:'b',generation:1} : null; }
}
let releaseChecks = 0;
let terminationChecks = 0;
export class Auth extends WorkerEntrypoint {
  async authorize(operator) { if (operator === 'terminate-backend' && ++terminationChecks === 2) { await new Promise(resolve => setTimeout(resolve, 850)); return true; } if (operator === 'terminate-backend') return true; if (operator === 'delayed-release' && ++releaseChecks === 2) { await new Promise(resolve => setTimeout(resolve, 1800)); return true; } if (operator === 'delayed-release') return true; if (operator === 'delayed') { await new Promise(resolve => setTimeout(resolve, 1800)); return true; } return operator === 'allowed'; }
}
export default {async fetch(request,env) { return Response.json(await env.OPERATOR.read(await request.json())); }};
