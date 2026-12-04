import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
export { RegistrationOwner } from "./registration-owner.mjs";

export class MockDatabase extends DurableObject {
  async configure(config) { await this.ctx.storage.put("config", config); }
  async create(binding, code) {
    const config = await this.ctx.storage.get("config") ?? {};
    if (config.failBefore) throw Error("before commit");
    // The synthetic authorization-code transaction resolves a fixed opaque ID.
    const grant = code === "code_a" ? "grant_a" : "grant_b";
    const key = `intent:${binding.registration}`;
    const previous = await this.ctx.storage.get(key);
    if (previous && (previous.session !== binding.session || previous.grant !== grant)) throw Error("conflicting intent");
    await this.ctx.storage.put(key, { status: "committed", ...binding, grant });
    if (config.loseAck) throw Error("lost commit acknowledgement");
  }
  async lookup(binding) {
    const config = await this.ctx.storage.get("config") ?? {};
    if (config.unavailable) throw Error("unavailable");
    return await this.ctx.storage.get(`intent:${binding.registration}`) ?? { status: "absent" };
  }
  async cleanup(binding) {
    const config = await this.ctx.storage.get("config") ?? {};
    if (config.cleanupUnavailable) throw Error("unavailable");
    const intent = await this.ctx.storage.get(`intent:${binding.registration}`);
    if (!intent || intent.session !== binding.session || intent.grant !== binding.grant) return false;
    await this.ctx.storage.put(`cleaned:${binding.grant}`, true);
    return true;
  }
  async isCleaned(grant) { return !!await this.ctx.storage.get(`cleaned:${grant}`); }
}

export class DatabaseService extends WorkerEntrypoint {
  db() { return this.env.DB.getByName("database"); }
  create(...args) { return this.db().create(...args); }
  lookup(...args) { return this.db().lookup(...args); }
  cleanup(...args) { return this.db().cleanup(...args); }
}

export default {
  async fetch(request, env) {
    const { owner, operation, args = [] } = await request.json();
    const allowed = ["reserve", "submit", "close", "reconcile", "state"];
    if (operation === "configure" || operation === "isCleaned") return Response.json((await env.DB.getByName("database")[operation](...args)) ?? null);
    if (!allowed.includes(operation)) return new Response(null, { status: 404 });
    return Response.json(await env.OWNER.getByName(owner)[operation](...args) ?? null);
  },
};
