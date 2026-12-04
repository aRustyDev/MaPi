// Prototype seam: execute through a serialized per-scope Durable Object.
const noStore = { 'cache-control': 'no-store' };
const random = () => crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
const scoped = s => JSON.stringify([s.projectId, s.orgId, s.generation, s.origin]);
const error = (status = 400) => Response.json({ code: 'flow.unavailable', message: 'Sign-in could not be completed.' }, { status, headers: noStore });
const ID = /^[A-Za-z0-9_-]{16,128}$/;
async function digest(value) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
function cookie(request, name) {
  const values = (request.headers.get('cookie') || '').split(';').map(v => v.trim()).filter(v => v.startsWith(name + '='));
  return values.length === 1 ? values[0].slice(name.length + 1) : '';
}
function cookies(response, previous = '') {
  const jar = new Map(previous.split('; ').filter(Boolean).map(v => [v.split('=', 1)[0], v]));
  for (const value of response.headers.getSetCookie?.() || []) {
    const pair = value.split(';', 1)[0], name = pair.split('=', 1)[0];
    if (/^(csrf_token(?:_[A-Za-z0-9_-]+)?|ory_kratos_session)$/.test(name)) jar.set(name, pair);
  }
  return [...jar.values()].join('; ');
}
function step(id, invalid = false) {
  return { id, step: { name: 'identifier', texts: { title_key: 'identifier.title' }, fields: [
    { name: 'identifier', type: 'email', text_key: 'identifier.field.email', required: true },
    { name: 'password', type: 'password', text_key: 'identifier.field.password', required: true },
  ], actions: [{ name: 'submit', text_key: 'submit.signin', primary: true }], gates: {}, ...(invalid ? { error: 'error.invalid_credentials' } : {}) }, branding: {} };
}
async function json(message) {
  const reader = message.body?.getReader();
  if (!reader) throw Error('missing body');
  const parts = []; let size = 0;
  while (true) { const { value, done } = await reader.read(); if (done) break; size += value.length; if (size > 65536) { await reader.cancel(); throw Error('body too large'); } parts.push(value); }
  const bytes = new Uint8Array(size); let offset = 0; for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export class BrowserAdapter {
  constructor({ storage, service, baseURL, authority, admit }) {
    if (typeof admit !== 'function') throw new TypeError('A private identity admission callback is required');
    Object.assign(this, { storage, service, baseURL, authority, admit }); this.queue = Promise.resolve();
  }
  backend(path, method, jar = '', data) {
    return this.service.fetch(new Request(new URL(path, this.baseURL), { method, redirect: 'manual', headers: { accept: path === '/self-service/login/browser' ? 'text/html' : 'application/json', ...(jar ? { cookie: jar } : {}), ...(data ? { 'content-type': 'application/json', origin: new URL(this.baseURL).origin, referer: new URL('/login', this.baseURL).href } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) }));
  }
  async fetch(request, scope) {
    const work = this.queue.then(() => this.dispatch(request, scope));
    this.queue = work.catch(() => {});
    try { return await work; } catch { return error(503); }
  }
  async dispatch(request, scope) {
    const url = new URL(request.url);
    if (!scope?.projectId || !scope.orgId || (!Number.isSafeInteger(scope.generation) || scope.generation < 1) || url.origin !== scope.origin || new URL(scope.origin).protocol !== 'https:') return error(403);
    let path = url.pathname;
    if (path.startsWith('/__nextgen/')) path = path.slice('/__nextgen'.length);
    if (!path.startsWith('/api/v1/')) path = '/api/v1' + path;
    const match = /^\/api\/v1\/flows\/flow_([A-Za-z0-9_-]+)(\/submit)?$/.exec(path);
    const start = path === '/api/v1/flows';
    const exchange = path === '/api/v1/sessions/exchange';
    if (!start && !exchange && !match) return error(404);
    const allowed = match && !match[2] ? 'GET' : 'POST';
    if (request.method !== allowed) return Response.json({ code: 'flow.unavailable', message: 'Sign-in could not be completed.' }, { status: 405, headers: { ...noStore, allow: allowed } });
    const origin = request.headers.get('origin');
    if ((origin && origin !== scope.origin) || (request.method !== 'GET' && origin !== scope.origin)) return error(403);
    const projects = url.searchParams.getAll('project_id');
    if ([...url.searchParams.keys()].some(k => k !== 'project_id') || projects.length > 1 || projects.some(p => p !== scope.projectId) || (exchange && projects.length !== 1)) return error(403);
    if (start) {
      let input; try { input = await json(request); } catch { return error(); }
      if (input.project_id !== scope.projectId || input.purpose !== 'login' || Object.hasOwn(input, 'return_to')) return error(403);
      const init = await this.backend('/self-service/login/browser', 'GET');
      if (init.status !== 303 || !init.headers.get('location')) return error(502);
      const flowId = new URL(init.headers.get('location'), this.baseURL).searchParams.get('flow');
      if (!flowId || !/^[0-9a-f-]{36}$/i.test(flowId)) return error(502);
      let jar = cookies(init);
      const read = await this.backend('/self-service/login/flows?id=' + encodeURIComponent(flowId), 'GET', jar);
      if (!read.ok) return error(502);
      const flow = await json(read); jar = cookies(read, jar);
      const csrf = flow?.ui?.nodes?.find(n => n?.attributes?.name === 'csrf_token')?.attributes?.value;
      if (flow.type !== 'browser' || typeof csrf !== 'string' || !csrf || csrf.length > 4096 || !jar) return error(502);
      const id = random(), nonce = random();
      await this.storage.put('flow:' + id, { scope: scoped(scope), nonce, flowId, csrf, jar, expires: Date.now() + 600000, phase: 'ready' });
      return Response.json(step('flow_' + id), { status: 201, headers: { ...noStore, 'set-cookie': '__Host-mapi_flow=' + nonce + '; Path=/; Secure; HttpOnly; SameSite=Lax' } });
    }
    if (exchange) {
      let input; try { input = await json(request); } catch { return error(); }
      if (input && Object.hasOwn(input, 'return_to')) return error(403);
      if (typeof input?.handoff_token !== 'string' || input.handoff_token.length > 512) return error();
      const key = 'handoff:' + await digest(input.handoff_token);
      const binding = await this.storage.get(key);
      if (!binding || binding.scope !== scoped(scope) || binding.nonce !== cookie(request, '__Host-mapi_flow') || binding.expires < Date.now()) return error(403);
      await this.storage.delete(key);
      const handle = await this.authority.consume(scope, input.handoff_token);
      if (typeof handle !== 'string' || !ID.test(handle)) return error(403);
      return Response.json({}, { headers: { ...noStore, 'set-cookie': '__Host-mapi_session=' + handle + '; Path=/; Secure; HttpOnly; SameSite=Lax' } });
    }
    const id = match[1], state = await this.storage.get('flow:' + id);
    if (!ID.test(id) || !state || state.scope !== scoped(scope) || state.nonce !== cookie(request, '__Host-mapi_flow') || state.expires < Date.now() || state.phase !== 'ready') return error(403);
    if (request.method === 'GET') return Response.json(step('flow_' + id), { headers: noStore });
    let input; try { input = await json(request); } catch { return error(); }
    if (input && Object.hasOwn(input, 'return_to')) return error(403);
    const fields = input?.fields;
    if (input?.action !== 'submit' || typeof fields?.identifier !== 'string' || typeof fields?.password !== 'string' || fields.identifier.length > 1024 || fields.password.length > 4096) return error();
    // Admission is private and must prove that this identifier belongs to the
    // trusted scope before Kratos can create a session. Never pass the password.
    if (await this.admit({ scope, identifier: fields.identifier }) !== true) {
      return Response.json(step('flow_' + id, true), { status: 400, headers: noStore });
    }
    state.phase = 'submitting'; await this.storage.put('flow:' + id, state);
    const result = await this.backend('/self-service/login?flow=' + encodeURIComponent(state.flowId), 'POST', state.jar, { method: 'password', identifier: fields.identifier, password: fields.password, csrf_token: state.csrf });
    const jar = cookies(result, state.jar);
    if (result.status === 400 || result.status === 401) {
      state.phase = 'ready'; state.jar = jar; await this.storage.put('flow:' + id, state);
      return Response.json(step('flow_' + id, true), { status: 400, headers: noStore });
    }
    if (!result.ok || !jar.includes('ory_kratos_session=')) return error(502);
    if ((await json(result))?.session?.active !== true) return error(502);
    const handoff = await this.authority.issue(scope, jar);
    if (typeof handoff !== 'string' || handoff.length > 512) return error(502);
    await this.storage.put('handoff:' + await digest(handoff), { scope: state.scope, nonce: state.nonce, expires: state.expires });
    await this.storage.delete('flow:' + id);
    return Response.json({ id: 'flow_' + id, step: { name: 'complete', complete: 'show', gates: {} }, handoff_token: handoff, branding: {} }, { headers: noStore });
  }
}
