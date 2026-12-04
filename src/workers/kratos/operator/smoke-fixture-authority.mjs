// Disposable local fixture only; the staged authority still uses real routing.
import { WorkerEntrypoint } from 'cloudflare:workers';
export { StageOperatorAuth } from './stage-authority.mjs';
export class Route extends WorkerEntrypoint {
  resolve(projectId) { return projectId === this.env.OPERATOR_SCOPE.projectId ? this.env.OPERATOR_SCOPE : null; }
}
export default { fetch() { return new Response(null,{status:404}); } };
