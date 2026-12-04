// Local-only remote service-binding caller. Never deploy this Worker.
import { readBoundedText } from '../../../worker/request-body.js';

const origins = { a: 'https://a.machine-stage.invalid', b: 'https://b.machine-stage.invalid' };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/ready') return new Response(null, { status: 204 });
    const match = /^\/(a|b)(\/_mapi\/(?:admin\/(?:init|projects|status)|machine\/project\/status))$/.exec(url.pathname);
    if (!match || url.search) return new Response(null, { status: 404 });
    const [, project, path] = match;
    const allowed = (path === '/_mapi/admin/init' && project === 'a' && request.method === 'POST') ||
      (path === '/_mapi/admin/projects' && project === 'a' && request.method === 'POST') ||
      (path === '/_mapi/admin/status' && request.method === 'GET') ||
      (path === '/_mapi/machine/project/status' && request.method === 'GET');
    if (!allowed) return new Response(null, { status: 404 });
    let body;
    if (request.method === 'POST') {
      try { body = await readBoundedText(request, 4096); } catch { return new Response(null, { status: 413 }); }
      if (path.endsWith('/projects')) {
        try { if (JSON.parse(body)?.origin !== origins.b) return new Response(null, { status: 403 }); }
        catch { return new Response(null, { status: 400 }); }
      }
    }
    const headers = new Headers(request.headers); headers.delete('host');
    const target = new Request(origins[project] + path, { method: request.method, headers, body, signal: request.signal });
    return env.APP.fetch(target, { redirect: 'manual', signal: request.signal });
  },
};
