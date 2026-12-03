// Local-only Wrangler remote service-binding proxy. Do not deploy.
export default { fetch(request, env) { return env.TALOS.fetch(request); } };
