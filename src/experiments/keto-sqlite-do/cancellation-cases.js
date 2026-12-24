import handler from './staging-worker.js';
import { observeMutation } from './authority-observation.js';

const subject = { namespace:'User', object:'redaction-sentinel' };
const tuple = (namespace,object,relation,subject_set) => ({namespace,object,relation,subject_set});
const chain = [
  tuple('File','doc','parents',{namespace:'Folder',object:'root'}),
  tuple('Folder','root','viewers',{namespace:'Group',object:'staff',relation:'members'}),
  tuple('Group','staff','members',subject),
];
const check = tuple('File','doc','view',subject);
const change = (action, rows = chain) => rows.map(relation_tuple => ({action,relation_tuple}));
const selector = '1'.repeat(32) + '-t0p0';
const scoped = (signal) => new Request('https://private/relation-tuples/check/openapi', {
  method:'POST', body:JSON.stringify(check), signal,
  headers:{'x-keto-fixture-project':selector},
});
function require(value, name) { if (!value) throw Object.assign(Error(name), { name:'CaseFailure' }); }
function empty(counts) { return counts.tuples === 0 && counts.receipts === 0; }

// Separate runtimes for each comparison arm. The runner selects the arm
// at process startup. No request can change the checkpoint policy.
export async function sampleArm(env) {
  const graph = env.GRAPH.getByName('comparison');
  require((await graph.patch(change('insert'), undefined, 'seed')).status === 204, 'seed failed');
  const rows = [];
  for (let index = 0; index <= 10; index++) {
    const start = performance.now();
    const measurement = env.KETO_LOCAL_SAMPLE === 'sync'
      ? await graph.measured(check, 'normal')
      : await graph.cooperative(check, 'healthy', new AbortController().signal);
    const { generation, ...row } = measurement;
    require(row.status === 200 && row.allowed && !row.cancelled, 'comparison failed');
    rows.push({ ...row, rpcMs:performance.now()-start });
  }
  return Response.json({ arm:env.KETO_LOCAL_SAMPLE, rows });
}

export async function exercise(env) {
  const trace = crypto.randomUUID();
  const spans = [];
  const span = (role, operation, outcome, metrics = {}) =>
    spans.push({ trace, sequence:spans.length + 1, role, operation, outcome, ...metrics });
  let lookups = 0;
  const probe = { ...env, GRAPH:{ getByName(name) {
    lookups++;
    return env.GRAPH.getByName(name);
  } } };
  for (const mode of ['malformed','pre-cancelled']) {
    const request = scoped(mode === 'malformed' ? undefined : AbortSignal.abort());
    if (mode === 'malformed') request.headers.set('x-keto-fixture-project','invalid');
    const start = performance.now();
    const response = await handler.fetch(request,probe);
    require(!lookups && response.status === (mode === 'malformed' ? 400 : 503), 'routing');
    span('ingress',mode,'denied',{lookups,status:response.status,elapsedMs:performance.now()-start});
  }
  const sinkGraph = env.GRAPH.getByName('sink');
  const observed = [];
  const emit = event => observed.push(event.outcome);
  const before = await observeMutation(true, () =>
    sinkGraph.patch(change('insert'), undefined, 'grant'), emit);
  const lost = await observeMutation(true, () =>
    sinkGraph.patch(change('delete'), 'lost-ack', 'revoke'), () => { throw Error('redaction-sentinel'); });
  const denied = await sinkGraph.check(check);
  const restored = await observeMutation(true, () =>
    sinkGraph.patch(change('delete'), undefined, 'revoke'), emit);
  const counts = await sinkGraph.counts();
  require(before.status === 204 && lost.status === 503 && denied.status === 200 && !denied.allowed &&
    restored.status === 204 && counts.tuples === 0 && counts.receipts === 2 &&
    observed.join() === 'acknowledged,acknowledged', 'sink isolation');
  span('authority','sink-outage','recovered',{...counts, denied:true, recorded:observed.length});
  const graph = env.GRAPH.getByName('soak-' + selector);
  const cold = env.GRAPH.getByName('soak-' + '2'.repeat(32) + '-t1p1');
  const controller = new AbortController();
  const rpc = await graph.pending(change('insert'), 'pending', controller.signal, () => controller.abort());
  require(rpc.arrived && rpc.result.status === 503 && empty(rpc.before) && empty(rpc.after), 'rpc');
  span('authority','rpc','cancelled',{effects:0});
  const rollback = await graph.rollback(change('insert'), 'rollback');
  require(rollback.result.status === 503 && rollback.staged.tuples === 3 &&
    rollback.staged.receipts === 1 && empty(rollback.after), 'rollback');
  span('authority','staged','rollback',{tuples:3,receipts:1,effects:0});
  for (const owner of [graph,cold]) {
    require((await owner.patch(change('insert'), undefined, 'rollback')).status === 204, 'seed');
  }
  span('authority','patch','recovered',{effects:1});
  const neighbor = async () => {
    const result = await cold.check(check);
    require(result.status === 200 && result.allowed, 'neighbor');
    span('evaluation','neighbor','allow');
  };
  await neighbor();
  for (const mode of ['normal','inside','queued','recovery']) {
    const [row] = await Promise.all([graph.measured(check,mode), neighbor()]);
    const cancelled = mode === 'inside' || mode === 'queued';
    require(row.cancelled === cancelled && row.allowed === !cancelled &&
      row.status === (cancelled ? 503 : 200) && row.memory > 0, 'measurement');
    if (mode === 'inside') require(row.atReturn && row.stoppedAt === 1 && row.queries === 1 &&
      row.reactorStatus === 503 && row.callbacks === 1 && row.unwinds === 1 &&
      row.residualQueries === 0, 'active read not stopped');
    else if (mode === 'queued') {
      require(row.queries === row.stoppedAt && (row.atReturn
        ? row.reactorStatus === 503 && row.unwinds === 1
        : row.reactorStatus === 200 && row.queries >= 3), 'queued timing');
    } else require(row.queries >= 3 && row.reactorStatus === 200, 'deep lookup');
    require(row.queries <= 512 && row.rows <= 1000, 'read bounds');
    span('evaluation',mode,cancelled ? 'unavailable' : 'allow',{...row,fixtureDepth:3});
  }
  const trap = await graph.measured(check, 'fault');
  require(trap.traps === 1 && !trap.allowed && trap.status === 503 && !trap.unwinds, 'trap suppression');
  span('evaluation','host-fault','unavailable',trap);
  await neighbor();
  for (const mode of ['abort','deadline','queued','revoke','restore','budget','restart-failure','healthy']) {
    const control = new AbortController();
    const enter = async () => {
      if (mode === 'deadline') {
        const timer = AbortSignal.timeout(10);
        await new Promise(resolve => timer.addEventListener('abort', resolve, {once:true}));
        control.abort(timer.reason);
      } else if (mode === 'abort') control.abort();
      else {
        const key = 'checkpoint-' + mode;
        const revoked = change('delete', chain.slice(-1));
        require((await graph.patch(revoked, 'lost-ack', key)).status === 503, 'checkpoint revoke');
        const fresh = await graph.check(check);
        require(fresh.status === 200 && !fresh.allowed, 'checkpoint delegate');
        require((await graph.patch(revoked, undefined, key)).status === 204, 'checkpoint reconcile');
        if (mode === 'restore') {
          require((await graph.patch(change('insert'))).status === 204, 'checkpoint restore');
        }
      }
    };
    const barrier = ['abort','deadline','revoke','restore'].includes(mode);
    let row;
    const proxy = { ...env, GRAPH:{ getByName(name) {
      require(name === 'soak-' + selector, 'checkpoint route');
      return {
        current: generation => graph.current(generation),
        async check(body, fault, signal) {
          const result = await graph.cooperative(body, mode, signal, barrier ? enter : undefined);
          const { generation, ...metrics } = result;
          row = metrics;
          return { generation, status:result.status, allowed:result.allowed };
        },
      };
    } } };
    const [response] = await Promise.all([handler.fetch(scoped(control.signal), proxy), neighbor()]);
    require(row.unwinds === 1 && row.traps === 0 && row.memory > 0, 'checkpoint unwind');
    const ok = mode === 'healthy';
    require(row.allowed === ok && row.status === (ok ? 200 : 503), 'checkpoint release');
    require(response.status === row.status && (ok ? (await response.json()).allowed === true :
      (await response.arrayBuffer()).byteLength === 0), 'checkpoint response');
    const interrupted = barrier || mode === 'queued';
    require(row.restarts === (interrupted ? 0 : 1), 'restart count');
    if (interrupted) {
      const cancelled = ['abort','deadline','queued'].includes(mode);
      require(row.queries === 1 && row.cancelled === cancelled &&
        row.reason === (cancelled ? 'cancelled' : 'changed'), 'checkpoint signal or revision');
    } else {
      require(row.reason === (ok ? 'completed' : 'unavailable'), 'restart outcome');
      if (!ok) require(row.queries === 1, 'restart extra read');
    }
    span('evaluation','checkpoint-' + mode, ok ? 'recovered' : 'unavailable', {...row, fixtureDepth:3});
    if (mode === 'revoke') {
      const negative = await graph.cooperative(check, 'healthy', new AbortController().signal);
      require(negative.status === 200 && !negative.allowed && negative.restarts === 1 &&
        negative.reason === 'completed', 'negative restart parity');
      span('evaluation','restart-denial','denied',{queries:negative.queries,restarts:negative.restarts});
      require((await graph.patch(change('insert'))).status === 204, 'checkpoint reseed');
    }
  }
  for (const mode of ['revoked','reverted','cancelled','deadline']) {
    const abort = new AbortController();
    const proxy = {
      ...env,
      GRAPH:{ getByName(name) {
        require(name === 'soak-' + selector, 'scope');
        return {
          current: generation => graph.current(generation),
          async check(...args) {
            const answer = await graph.check(...args);
            require(answer.status === 200 && answer.allowed, 'initial allow');
            if (mode === 'cancelled') abort.abort();
            else if (mode === 'deadline') {
              const timer = AbortSignal.timeout(10);
              await new Promise(resolve => timer.addEventListener('abort',resolve,{once:true}));
              abort.abort(timer.reason);
            } else {
              const key = 'revoke-' + mode;
              const del = change('delete',chain.slice(-1));
              require((await graph.patch(del,'lost-ack',key)).status === 503, 'lost delete');
              const first = await graph.check(check);
              require(first.status === 200 && !first.allowed, 'first post-revoke');
              require((await graph.patch(del,undefined,key)).status === 204, 'same intent');
              require((await graph.patch(change('insert'),undefined,key)).status === 409, 'conflict');
              span('authority',mode,'denied',{postRevokeAllows:0,identical:204,conflict:409});
              if (mode === 'reverted') require((await graph.patch(change('insert'))).status === 204,'revert');
            }
            return answer;
          },
        };
      } },
    };
    const start = performance.now();
    const stale = await handler.fetch(scoped(abort.signal),proxy);
    require(stale.status === 503 && !(await stale.text()), 'released stale decision');
    span('ingress',mode,'unavailable',{cancelled:abort.signal.aborted,bytes:0,elapsedMs:performance.now()-start});
    if (mode === 'revoked') require((await graph.patch(change('insert'))).status === 204,'restore');
    lookups = 0;
    const recovered = performance.now();
    const fresh = await handler.fetch(scoped(),probe);
    require(lookups === 1 && fresh.status === 200 && (await fresh.json()).allowed, 'fresh');
    span('ingress',mode,'recovered',{lookups:1,elapsedMs:performance.now()-recovered});
  }
  // A positive generation check can arrive after a different transaction
  // has already replaced the queried graph. Exercise the exact RPC gap.
  for (const mode of ['withdraw','change-back','abort','unchanged']) {
    const controller = new AbortController();
    let samples = 0;
    const fenceSamples = [];
    const binding = {
      check: (...args) => graph.check(...args),
      async current(generation) {
        const allowed = await graph.current(generation);
        fenceSamples.push(allowed);
        if (++samples === 1) {
          require(allowed, 'initial scope');
          if (mode === 'abort') controller.abort();
          if (mode === 'withdraw' || mode === 'change-back') {
            require((await graph.patch(change('delete',chain.slice(-1)))).status === 204,'release revoke');
            const denied = await graph.check(check);
            require(denied.status === 200 && !denied.allowed,'release first denial');
            if (mode === 'change-back') require((await graph.patch(change('insert'))).status === 204,'release change-back');
          }
        }
        return allowed;
      },
    };
    const result = await handler.fetch(scoped(controller.signal), {
      ...env, GRAPH:{getByName(name) { require(name === 'soak-' + selector, 'release project'); return binding; }},
    });
    if (mode === 'unchanged') require(result.status === 200 && (await result.json()).allowed,'release recovery');
    else require(result.status === 503 && !await result.text(),'release stale result');
    require(samples === (mode === 'abort' ? 1 : 2), 'release sample bound');
    require(fenceSamples[0] === true && (mode === 'abort' ||
      fenceSamples[1] === (mode === 'unchanged')), 'release fence observations');
    if (mode === 'withdraw') require((await graph.patch(change('insert'))).status === 204,'restore release');
    span('ingress','release-' + mode,mode === 'unchanged' ? 'recovered' : 'unavailable',
      {samples,fenceSamples,suppressed:mode !== 'unchanged'});
  }
  // Measure queued task delivery around a bounded synchronous CPU slice.
  // No Wasm/SQL cancellation is inferred from this event-loop control.
  const cpu = new AbortController();
  const queuedStop = new Promise(resolve => setTimeout(() => { cpu.abort(); resolve(); }, 0));
  let work = 0;
  for (let step = 0; step < 65536 && !cpu.signal.aborted; step++) work++;
  const beforeYield = cpu.signal.aborted;
  await queuedStop;
  require(cpu.signal.aborted, 'queued cpu stop never delivered');
  span('evaluation','cpu-slice','unavailable',{work,beforeYield,afterYield:cpu.signal.aborted});
  const runs = spans.filter(row => row.role === 'evaluation' && row.fixtureDepth);
  const timedOut = runs.filter(row => row.operation === 'checkpoint-deadline' && row.cancelled);
  const metrics = {
    evaluations:runs.length,
    injectedTimeouts:timedOut.length,
    injectedTimeoutRate:timedOut.length / runs.length,
    neighborSuccesses:spans.filter(row => row.operation === 'neighbor' && row.outcome === 'allow').length,
    bounds:{ calls:512, rows:1000, requestBytes:65536 },
  };
  return {event:'keto.local.cancellation',trace,spans,metrics};
}

// Same reactor and graph as the synchronous control. Exercise the live
// suspending import, including RPC withdrawal while its Wasm stack is paused.
export async function verifySuspension(env) {
  const graph = env.GRAPH.getByName('suspending');
  const cold = env.GRAPH.getByName('suspending-neighbor');
  for (const owner of [graph,cold]) {
    require((await owner.patch(change('insert'))).status === 204,'seed graph');
  }
  const spans = [];
  const trace = crypto.randomUUID();
  const reference = await graph.measured(check,'normal');
  require(reference.status === 200 && reference.allowed && reference.queries > 4,'sync control');
  for (const mode of ['healthy','queued','later','rpc','revoke','restore','budget','fault','recovered']) {
    const abort = new AbortController();
    const entered = async () => {
      if (mode === 'rpc') { abort.abort(); return; }
      require((await graph.patch(change('delete',chain.slice(-1)))).status === 204,'withdraw');
      const fresh = await graph.check(check);
      require(fresh.status === 200 && !fresh.allowed,'fresh denial');
      if (mode === 'restore') require((await graph.patch(change('insert'))).status === 204,'restore');
    };
    const barrier = ['rpc','revoke','restore'].includes(mode);
    const [row,neighbor] = await Promise.all([
      graph.suspended(check,mode,abort.signal,barrier ? entered : undefined),cold.check(check),
    ]);
    const success = mode === 'healthy' || mode === 'recovered';
    const cancelled = ['queued','later','rpc'].includes(mode);
    require(neighbor.status === 200 && neighbor.allowed,'neighbor');
    require(row.status === (success ? 200 : 503) && row.allowed === success,'suspend status '+mode);
    require(row.cancelled === cancelled && row.restarts === 0 && row.memory > 0,'suspend cancellation '+mode);
    require(row.queries === (success ? reference.queries : mode === 'later' ? 4 : 1),'query boundary '+mode);
    require(row.suspensions === row.queries && row.traps === Number(mode === 'fault') &&
      row.unwinds === Number(!success && mode !== 'fault'),'single invocation '+mode);
    if (mode === 'queued' || mode === 'later') require(row.afterRequestQueries === 0,'extra read');
    if (mode === 'revoke') require((await graph.patch(change('insert'))).status === 204,'re-seed');
    spans.push({trace,role:'evaluation',operation:mode,neighbor:true,...row});
  }
  return {event:'keto.local.suspension',trace,normalQueries:reference.queries,spans};
}
