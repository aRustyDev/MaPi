import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

export const fixtureName = 'mapi-keto-scoped-independent-local';

// Obtain expected names from a different workerd instance with no application
// code, database files or observer inputs. Never infer identity from row order.
export async function fixtureIds() {
  const runtime = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [{
      name: fixtureName, compatibilityDate: '2026-11-18',
      modules: [{ type: 'ESModule', path: 'scope-reference.mjs', contents: `
        export class KetoGraph {}
        export class LocalAccessWitness {}
        export default {
          fetch(request, env) {
            const id = (tenant, project) => env.GRAPH.idFromName(JSON.stringify([tenant, project])).toString();
            return Response.json({
              alpha: id('tenant-a', 'project-a'), beta: id('tenant-a', 'project-b'),
              gamma: id('tenant-b', 'project-a'), delta: id('a:b', 'c'), epsilon: id('a', 'b:c'),
              witness: env.ACCESS_WITNESS.idFromName('isolated').toString(),
            });
          },
        };
      ` }],
      durableObjects: {
        GRAPH: { className: 'KetoGraph', useSQLite: true },
        ACCESS_WITNESS: { className: 'LocalAccessWitness', useSQLite: true },
      },
    }],
  }));
  try {
    const response = await runtime.dispatchFetch('http://localhost/ids');
    if (!response.ok) throw Error('local reference unavailable');
    return Object.freeze(await response.json());
  } finally { await runtime.dispose(); }
}
