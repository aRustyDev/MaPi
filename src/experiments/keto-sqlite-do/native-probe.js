// Loopback fixture only. Each listener has one case in flight. Observation
// outlives the client and is never itself a source of native cancellation.
let sample;
export async function nativeProbe(request, ctx) {
  const path = new URL(request.url).pathname;
  if (path === '/native/status') return Response.json(sample ?? {});
  if (path === '/native/clear') {
    if (sample && !sample.done) return new Response(null, { status: 409 });
    sample = undefined;
    return new Response(null, { status: 204 });
  }
  if (sample || request.method !== 'POST') return new Response(null, { status: 409 });
  await request.text();
  const mode = path.split('/').at(-1);
  const control = new AbortController();
  const guarded = new URL(request.url).searchParams.has('guarded') && ['client','close','reset'].includes(mode);
  const local = guarded ? AbortSignal.timeout(600) : mode === 'deadline' ? AbortSignal.timeout(50) : control.signal;
  const joined = AbortSignal.any([request.signal, local]);
  const row = sample = { mode, guarded, ready: true, native: false, joined: false, done: false };
  request.signal.addEventListener('abort', () => { row.native = true; }, { once: true });
  joined.addEventListener('abort', () => { row.joined = true; row.cause = request.signal.aborted ? 'native' : guarded || mode === 'deadline' ? 'deadline' : 'explicit'; }, { once: true });
  if (mode === 'explicit') control.abort();
  // The harness arms observation before closing the socket. A watchdog
  // bounds the case even if its controller disappears.
  const observe = async () => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    row.nativeFinal = request.signal.aborted;
    row.joinedFinal = joined.aborted;
    row.done = true;
  };
  const observed = observe();
  ctx.waitUntil(observed);
  await observed;
  return new Response(null, { status: 204 });
}
