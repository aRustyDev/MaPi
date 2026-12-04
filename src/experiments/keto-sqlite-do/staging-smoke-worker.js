const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const phases = new Set(["initial", "redeploy", "receipts"]);
const runFormat = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const { run, phase } = await request.json();
    if (!runFormat.test(run) || !phases.has(phase)) return new Response(null, { status: 400 });
    const user = { namespace: "User", object: `alice-${run}` };
    const group = `staff-${run}`, file = `design-${run}`, folder = `root-${run}`;
    const check = tuple("File", file, "view", user);
    const membership = tuple("Group", group, "members", user);
    const structure = [tuple("File", file, "parents", { namespace: "Folder", object: folder }),
      tuple("Folder", folder, "viewers", { namespace: "Group", object: group, relation: "members" })];
    const measurements = [];
    async function call(label, path, method, body, status, { allowed, key, project } = {}) {
      const start = performance.now();
      const headers = new Headers({ "content-type": "application/json" });
      if (key) headers.set("idempotency-key", key);
      if (project) headers.set("x-keto-fixture-project", project);
      const response = await env.KETO.fetch(`https://private${path}`, { method, headers, body: JSON.stringify(body) });
      const text = await response.text();
      measurements.push({ label, status: response.status, elapsedMs: +(performance.now() - start).toFixed(2) });
      if (response.status !== status || (allowed !== undefined && JSON.parse(text).allowed !== allowed) || (status === 204 && text !== "")) throw new Error(`${label}: unexpected response ${response.status} ${text}`);
    }
    const patch = (label, deltas, { status = 204, key, project } = {}) =>
      call(label, "/admin/relation-tuples", "PATCH", deltas, status, { key, project });
    const decision = (label, allowed, project) =>
      call(label, "/relation-tuples/check/openapi", "POST", check, 200, { allowed, project });
    const delta = (action, relation_tuple) => ({ action, relation_tuple });
    try {
      if (phase === "initial") {
        await patch("structure", structure.map((t) => delta("insert", t)));
        await decision("initial deny", false);
        await patch("grant", [delta("insert", membership)]);
        await decision("nested allow", true);
        await patch("revoke", [delta("delete", membership)]);
        await decision("first fresh deny", false);
      } else if (phase === "redeploy") {
        await decision("deny after redeploy", false);
        await patch("grant after redeploy", [delta("insert", membership)]);
        await decision("nested allow after redeploy", true);
        await patch("revoke after redeploy", [delta("delete", membership)]);
        await decision("fresh deny after redeploy", false);
      } else {
        const id = run.replaceAll("-", "");
        const first = `${id}-t0p0`, second = `${id}-t1p1`;
        const edges = structure.map(t => delta("insert", t));
        const grant = [delta("insert", membership)];
        const revoke = [delta("delete", membership)];
        await patch("structure in the first project", edges, { project: first });
        await patch("structure in the other tenant and project", edges, { project: second });
        await patch("grant with an operation key", grant, { key: "grant-v1", project: first });
        await decision("nested allow in the first project", true, first);
        await decision("same subject and object in the other project deny", false, second);
        await patch("revoke with an operation key", revoke, { key: "revoke-v1", project: first });
        await decision("first fresh deny after committed revoke", false, first);
        await patch("exact grant replay resolves without reapplying", grant, { key: "grant-v1", project: first });
        await decision("first project remains revoked after the older grant replay", false, first);
        await patch("changed replay conflicts", revoke, { status: 409, key: "grant-v1", project: first });
        await patch("same key can commit a different body in the other project", revoke, { key: "grant-v1", project: second });
        await decision("other project remains denied", false, second);
        await patch("remove synthetic structure in the first project", structure.map(t => delta("delete", t)), { project: first });
        await patch("remove synthetic structure in the other project", structure.map(t => delta("delete", t)), { project: second });
      }
      return Response.json({ run, phase, measurements });
    } catch (error) { return Response.json({ run, phase, error: String(error), measurements }, { status: 500 }); }
  },
};
