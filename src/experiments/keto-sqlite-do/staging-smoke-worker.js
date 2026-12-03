const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const { run, phase } = await request.json();
    if (!/^[a-f0-9-]{36}$/.test(run) || !["initial", "redeploy"].includes(phase)) return new Response(null, { status: 400 });
    const user = { namespace: "User", object: `alice-${run}` };
    const group = `staff-${run}`, file = `design-${run}`, folder = `root-${run}`;
    const check = tuple("File", file, "view", user);
    const membership = tuple("Group", group, "members", user);
    const structure = [tuple("File", file, "parents", { namespace: "Folder", object: folder }),
      tuple("Folder", folder, "viewers", { namespace: "Group", object: group, relation: "members" })];
    const measurements = [];
    async function call(label, path, method, body, status, allowed) {
      const start = performance.now();
      const response = await env.KETO.fetch(`https://private${path}`, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const text = await response.text();
      measurements.push({ label, status: response.status, elapsedMs: +(performance.now() - start).toFixed(2) });
      if (response.status !== status || (allowed !== undefined && JSON.parse(text).allowed !== allowed) || (status === 204 && text !== "")) throw new Error(`${label}: unexpected response ${response.status} ${text}`);
    }
    const patch = (label, deltas) => call(label, "/admin/relation-tuples", "PATCH", deltas, 204);
    const decision = (label, allowed) => call(label, "/relation-tuples/check/openapi", "POST", check, 200, allowed);
    const delta = (action, relation_tuple) => ({ action, relation_tuple });
    try {
      if (phase === "initial") {
        await patch("structure", structure.map((t) => delta("insert", t)));
        await decision("initial deny", false);
        await patch("grant", [delta("insert", membership)]);
        await decision("nested allow", true);
        await patch("revoke", [delta("delete", membership)]);
        await decision("first fresh deny", false);
      } else {
        await decision("deny after redeploy", false);
        await patch("grant after redeploy", [delta("insert", membership)]);
        await decision("nested allow after redeploy", true);
        await patch("revoke after redeploy", [delta("delete", membership)]);
        await decision("fresh deny after redeploy", false);
      }
      return Response.json({ run, phase, measurements });
    } catch (error) { return Response.json({ run, phase, error: String(error), measurements }, { status: 500 }); }
  },
};
