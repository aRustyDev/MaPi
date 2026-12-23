import { exercise, sampleArm, verifySuspension } from './cancellation-cases.js';
import handler from './staging-worker.js';
import { nativeProbe } from './native-probe.js';
export { KetoGraph } from './cancellation-graph.js';

const headers = { 'content-type': 'application/json', 'idempotency-key': 'cancel-test' };
const tuple = { namespace: 'File', object: 'design', relation: 'owners', subject_set: { namespace: 'User', object: 'alice' } };
const delta = (action) => [{ action, relation_tuple: tuple }];
const transportTuple = { ...tuple, object: 'transport-design' };
const transportDelta = (action) => [{ action, relation_tuple: transportTuple }];
function request(path, method, body, signal) {
  return new Request(`https://private${path}`, { method, headers, body: JSON.stringify(body), signal });
}
let releaseTransport;
let transportCommitted = false;
let transportSignalAborted = false;
let joinedStop = false;
let releasedStatus = null;
function assert(value, message) { if (!value) throw new Error(message); }
export default {
  async fetch(requestIn, env, ctx) {
    const path = new URL(requestIn.url).pathname;
    if (path.startsWith('/native/')) return nativeProbe(requestIn, ctx);
    if (path === '/sample' && ['sync','restart'].includes(env.KETO_LOCAL_SAMPLE)) {
      return sampleArm(env);
    }
    if (path === '/safety' || path === '/suspension') {
      try { return Response.json(await (path === '/safety' ? exercise(env) : verifySuspension(env))); }
      catch (error) {
        // Only bounded, known test names may leave the local runtime.
        return new Response(error.name === 'CaseFailure' ? error.message : 'runtime failure', {status:500});
      }
    }
    if (path === "/health") return new Response("ok");
    if (path === "/transport/status") return Response.json({ committed: transportCommitted, aborted: transportSignalAborted, joinedStop, releasedStatus });
    if (path === "/transport/release") { releaseTransport?.(); return new Response(null, { status: 204 }); }
    if (path === "/transport/hold") {
      const actual = env.GRAPH.getByName('staging-smoke');
      requestIn.signal.addEventListener('abort', () => { transportSignalAborted = true; });
      const proxy = { ...env, GRAPH: { getByName: () => ({ patch: async (...args) => {
        const signal = args.at(-1);
        assert(signal instanceof AbortSignal, 'local transport signal');
        signal.addEventListener('abort', () => { joinedStop = true; }, {once:true});
        const result = await actual.patch(...args);
        assert(result.status === 204, `transport patch failed: ${result.status}`);
        transportCommitted = true;
        // Keep an actual event pending while the client observes the commit.
        // An unresolved promise alone can be treated as a deadlocked request.
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            releaseTransport = undefined;
            reject(new Error('transport hold timed out'));
          }, 30000);
          releaseTransport = () => { clearTimeout(timer); releaseTransport = undefined; resolve(); };
        });
        return result;
      } }) } };
      const pending = handler.fetch(new Request('https://private/admin/relation-tuples', {
        method: 'PATCH', headers: { ...headers, 'idempotency-key': 'transport-loss' },
        body: JSON.stringify(transportDelta('insert')), signal: requestIn.signal,
      }), proxy);
      ctx.waitUntil(pending.then(response => { releasedStatus = response.status; }));
      return pending;
    }
    if (path === "/transport/replay") {
      const changed = new URL(requestIn.url).searchParams.has('changed');
      return handler.fetch(new Request('https://private/admin/relation-tuples', {
        method: 'PATCH', headers: { ...headers, 'idempotency-key': 'transport-loss' },
        body: JSON.stringify(transportDelta(changed ? 'delete' : 'insert')),
      }), env);
    }
    if (path === "/transport/check") return handler.fetch(request('/relation-tuples/check/openapi', 'POST', { ...transportTuple, relation: 'view' }), env);
    try {
      const patch = '/admin/relation-tuples';
      const check = '/relation-tuples/check/openapi';
      const controller = new AbortController();
      controller.abort();
      const cancelled = await handler.fetch(request(patch, 'PATCH', delta('insert'), controller.signal), env);
      assert(cancelled.status === 503, `cancelled patch ${cancelled.status}`);
      const read = await handler.fetch(request(check, 'POST', { ...tuple, relation: 'view' }), env);
      assert(read.status === 200 && !(await read.json()).allowed, 'cancelled grant changed graph');
      // A different body with the same ID succeeds only if no receipt was written.
      const retry = await handler.fetch(request(patch, 'PATCH', delta('delete')), env);
      assert(retry.status === 204, `cancelled grant wrote receipt: ${retry.status}`);
      const replay = await handler.fetch(request(patch, 'PATCH', delta('insert')), env);
      assert(replay.status === 409, `committed marker not retained: ${replay.status}`);
      // Model caller loss after a real transaction completes. The request gets
      // unavailable, while the operation ID still resolves to the committed body.
      const loss = new AbortController();
      const actual = env.GRAPH.getByName('staging-smoke');
      const proxy = { GRAPH: { getByName: () => ({ patch: async (...args) => {
        const result = await actual.patch(...args);
        loss.abort();
        return result;
      } }) } };
      const committedBody = delta('insert');
      const committedRequest = () => new Request(`https://private${patch}`, { method: 'PATCH', headers: { ...headers, 'idempotency-key': 'lost-reply' }, body: JSON.stringify(committedBody), signal: loss.signal });
      const lost = await handler.fetch(committedRequest(), proxy);
      assert(lost.status === 503, `lost response ${lost.status}`);
      const retryHeaders = { ...headers, 'idempotency-key': 'lost-reply' };
      const resolved = await handler.fetch(new Request(`https://private${patch}`, { method: 'PATCH', headers: retryHeaders, body: JSON.stringify(committedBody) }), env);
      assert(resolved.status === 204, `receipt replay ${resolved.status}`);
      const conflict = await handler.fetch(new Request(`https://private${patch}`, { method: 'PATCH', headers: retryHeaders, body: JSON.stringify(delta('delete')) }), env);
      assert(conflict.status === 409, `receipt conflict ${conflict.status}`);
      const allowed = await handler.fetch(request(check, 'POST', { ...tuple, relation: 'view' }), env);
      assert(allowed.status === 200 && (await allowed.json()).allowed, 'committed grant missing');
      // Observe the actual Wasm allow, then cancel before the ingress
      // publishes it. Revocation commits while the older reply is withheld.
      const trace = crypto.randomUUID();
      const start = performance.now();
      let lookups = 0;
      const poison = { GRAPH: { getByName() { lookups++; throw new Error('unexpected graph lookup'); } } };
      const invalid = new Request(request(check, 'POST', { ...tuple, relation: 'view' }));
      invalid.headers.set('x-keto-fixture-project', 'foreign');
      assert((await handler.fetch(invalid, poison)).status === 400, 'foreign selector');
      assert((await handler.fetch(request(check, 'POST', tuple, controller.signal), poison)).status === 503, 'early abort');
      assert(lookups === 0, 'pre-graph isolation');
      const stale = new AbortController(), revoked = new AbortController();
      const revoke = (action, signal) => new Request('https://private' + patch, {
        method:'PATCH', headers:{ ...headers, 'idempotency-key':'revoke-loss' },
        body:JSON.stringify(delta(action)), signal,
      });
      const measured = { GRAPH:{ getByName:name => ({ check:async (...args) => {
        assert(name === 'staging-smoke', 'wrong graph');
        const answer = await actual.check(...args);
        assert(answer.status === 200 && answer.allowed, 'expected real allow');
        const dropped = await handler.fetch(revoke('delete', revoked.signal), {
          GRAPH:{ getByName:() => ({ patch:async (...params) => {
            const outcome = await actual.patch(...params);
            assert(outcome.status === 204, 'delete failed');
            revoked.abort();
            return outcome;
          } }) },
        });
        assert(dropped.status === 503, 'revocation reply was not withheld');
        stale.abort();
        return answer;
      } }) } };
      const suppressed = await handler.fetch(request(check, 'POST', { ...tuple, relation:'view' }, stale.signal), measured);
      assert(suppressed.status === 503 && !(await suppressed.text()), 'stale allow escaped');
      assert((await handler.fetch(revoke('delete'), env)).status === 204, 'revocation did not converge');
      assert((await handler.fetch(revoke('insert'), env)).status === 409, 'revocation conflict accepted');
      const denied = await handler.fetch(request(check, 'POST', { ...tuple, relation:'view' }), env);
      assert(denied.status === 200 && (await denied.json()).allowed === false, 'revoked grant survived');
      const summary = { event:'keto.local.revocation', trace, lookups, stale:suppressed.status,
        denied:true, elapsedMs:performance.now()-start };
      let release, started;
      const entered = new Promise(resolve => { started = resolve; });
      const inFlight = new AbortController();
      const fake = { GRAPH: { getByName: () => ({ check: () => { started(); return new Promise(resolve => { release = resolve; }); } }) } };
      const pending = handler.fetch(request(check, 'POST', { ...tuple, relation: 'view' }, inFlight.signal), fake);
      await entered;
      inFlight.abort();
      release({ status: 200, allowed: true });
      const result = await pending;
      assert(result.status === 503, `cancelled check released allow: ${result.status}`);
      let releaseDeadline, deadlineStarted;
      const deadlineEntered = new Promise(resolve => { deadlineStarted = resolve; });
      const deadline = AbortSignal.timeout(250);
      const deadlineFake = { GRAPH: { getByName: () => ({ check: () => { deadlineStarted(); return new Promise(resolve => { releaseDeadline = resolve; }); } }) } };
      const deadlinePending = handler.fetch(request(check, 'POST', { ...tuple, relation: 'view' }, deadline), deadlineFake);
      await deadlineEntered;
      if (!deadline.aborted) await new Promise(resolve => deadline.addEventListener('abort', resolve, { once: true }));
      releaseDeadline({ status: 200, allowed: true });
      const deadlineResult = await deadlinePending;
      assert(deadlineResult.status === 503, `deadline released allow: ${deadlineResult.status}`);
      return Response.json(summary);
    } catch (error) { return new Response('cancellation assertion failed', { status: 500 }); }
  },
};
