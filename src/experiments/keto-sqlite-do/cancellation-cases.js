import handler from './staging-worker.js';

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
  for (const mode of ['foreign','pre-cancelled']) {
    const request = scoped(mode === 'foreign' ? undefined : AbortSignal.abort());
    if (mode === 'foreign') request.headers.set('x-keto-fixture-project','invalid');
    const start = performance.now();
    const response = await handler.fetch(request,probe);
    require(!lookups && response.status === (mode === 'foreign' ? 400 : 503), 'routing');
    span('ingress',mode,'denied',{lookups,status:response.status,elapsedMs:performance.now()-start});
  }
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
      row.reactorStatus === 503, 'active read not stopped');
    else require(row.queries >= 3 && row.reactorStatus === 200, 'deep lookup');
    if (mode === 'queued') require(!row.atReturn && row.queries === row.stoppedAt, 'queued timing');
    require(row.queries <= 512 && row.rows <= 1000, 'read bounds');
    span('evaluation',mode,cancelled ? 'unavailable' : 'allow',{...row,fixtureDepth:3});
  }
  await neighbor();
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
  return {event:'keto.local.cancellation',trace,spans};
}
