// Only the disposable capacity wrapper imports this synthetic control.
export function capacityNoop(request, env) {
  if (!request.headers.has('x-capacity-noop')) return null;
  const url = new URL(request.url);
  if (env.MAPI_LOCAL_TEST !== '1' || env.MAPI_CAPACITY_NOOP !== '1' ||
      !env.MAPI_OPERATOR_TOKEN || request.headers.get('x-fixture-token') !== env.MAPI_OPERATOR_TOKEN ||
      request.headers.get('x-capacity-noop') !== '1' || request.method !== 'GET' ||
      url.pathname !== '/_mapi/machine/project/status' || url.search ||
      !/^Bearer \S+$/.test(request.headers.get('authorization') ?? '')) {
    return new Response(null, { status: 404 });
  }
  return Response.json({ ready: true });
}
