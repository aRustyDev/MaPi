import { timingSafeEqual } from 'node:crypto';
import { WorkerEntrypoint } from 'cloudflare:workers';
import { sameOperatorScope } from './scope.mjs';
export { OperatorRoutes } from './routes.mjs';

const token = /^[A-Za-z0-9_-]{43}$/;
const digest = /^[a-f0-9]{64}$/;

export class StageOperatorAuth extends WorkerEntrypoint {
  async authorize(credential, scope, action) {
    if (!['list', 'detail'].includes(action) || !sameOperatorScope(scope, this.env.OPERATOR_SCOPE) ||
        typeof credential !== 'string' || !token.test(credential) ||
        typeof this.env.OPERATOR_KEY_SHA256 !== 'string' || !digest.test(this.env.OPERATOR_KEY_SHA256)) return false;

    const expected = Uint8Array.from(this.env.OPERATOR_KEY_SHA256.match(/../g), part => Number.parseInt(part, 16));
    const supplied = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(credential)));
    return timingSafeEqual(supplied, expected);
  }
}

export default { fetch() { return new Response(null, { status: 404 }); } };
