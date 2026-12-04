import { WorkerEntrypoint } from "cloudflare:workers";
export { RegistrationOwner } from "./registration-owner.mjs";
export class DatabaseService extends WorkerEntrypoint {
  async call(action, binding, code) {
    const response = await this.env.PG_NODE.fetch("http://fixture.invalid/", { method: "POST", body: JSON.stringify({ action, binding, code }) });
    if (!response.ok) throw new Error("database unavailable");
    return response.json();
  }
  create(binding, code) { return this.call("create", binding, code); }
  lookup(binding) { return this.call("lookup", binding); }
  cleanup(binding) { return this.call("cleanup", binding); }
}
export default {
  async fetch(request, env) {
    const { owner, operation, args = [] } = await request.json();
    if (!["reserve", "submit", "close", "reconcile", "state"].includes(operation)) return new Response(null, { status: 404 });
    return Response.json((await env.OWNER.getByName(owner)[operation](...args)) ?? null);
  },
};
