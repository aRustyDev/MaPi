import { WorkerEntrypoint } from 'cloudflare:workers';
import app from '../../../worker/app.js';
import { evidenceScope, readEvidence } from './evidence.js';
export { NextgenApplication, ProjectRegistry, RelocationCoordinator } from '../../../worker/app.js';
export { GithubPing } from './github-ping.js';

const webhookPath = '/webhooks/github/ping';
const noStore = { 'cache-control': 'no-store' };
const oauthToken = /^\/oauth\/proj_[A-Za-z0-9_-]+\/(?:token|userinfo)$/;
const oauthBrowser = /^\/oauth\/(?:continue|proj_[A-Za-z0-9_-]+\/authorize)$/;

export default {
  fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    const hasAuthorization = request.headers.has('authorization');
    const hasCookie = request.headers.has('cookie');
    const isAdmin = path === '/app' || path.startsWith('/_mapi/admin/');
    if ((isAdmin && hasAuthorization && hasCookie) || (oauthToken.test(path) && hasCookie) ||
        (oauthBrowser.test(path) && hasAuthorization)) return new Response(null, { status: 400, headers: noStore });
    if (path !== webhookPath) return app.fetch(request, env);
    const first = evidenceScope(env.MAPI_MACHINE_EVIDENCE_SCOPE)?.[0];
    if (!first || !env.GITHUB_PING || url.origin !== first.origin || url.search || request.method !== 'POST') {
      return new Response(null, { status: 404, headers: noStore });
    }
    return env.GITHUB_PING.getByName(first.projectId).fetch(request);
  },
};

// Available only to a caller with this named private service binding.
export class MachineEvidence extends WorkerEntrypoint {
  read(projectId) { return readEvidence(this.env, projectId); }
  webhook(projectId) {
    const first = evidenceScope(this.env.MAPI_MACHINE_EVIDENCE_SCOPE)?.[0];
    if (!first || first.projectId !== projectId || !this.env.GITHUB_PING) throw Error('Webhook evidence unavailable');
    return this.env.GITHUB_PING.getByName(projectId).evidence(projectId);
  }
}
