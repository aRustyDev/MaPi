// Review-only bootstrap: this Worker has no storage access, RPC methods,
// bindings, external calls, or configuration-controlled behavior. The class
// exists solely to create a new isolated SQLite namespace. A deployment and
// promotion still require independent namespace and version-history review.
import { DurableObject } from 'cloudflare:workers';

export class Issuer extends DurableObject {
  fetch() { return new Response(null, { status: 503 }); }
}

export default { fetch() { return new Response(null, { status: 404 }); } };
