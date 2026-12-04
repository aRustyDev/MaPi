import { WorkerEntrypoint } from 'cloudflare:workers';
export class Route extends WorkerEntrypoint {
  resolve(projectId) { return projectId === 'project-a' ? {projectId,orgId:'org-a',database:'db-a',origin:'https://a.example.invalid',objectName:'a',generation:1} : projectId === 'project-b' ? {projectId,orgId:'org-b',database:'db-b',origin:'https://b.example.invalid',objectName:'b',generation:1} : null; }
}
export class Auth extends WorkerEntrypoint {
  authorize(operator) { return operator === 'allowed'; }
}
export default {async fetch(request,env) { return Response.json(await env.OPERATOR.read(await request.json())); }};
