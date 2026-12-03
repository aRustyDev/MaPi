const loginPath = '/self-service/login';
const routePaths = ['/', '/login', '/welcome', '/error', loginPath];
const mediaTypes = ['application/json', 'text/html', 'text/plain'];
const cookieAttributes = ['httponly', 'secure', 'samesite=lax', 'samesite=strict', 'samesite=none', 'path=/'];
const loginInputs = ['csrf_token', 'identifier', 'method', 'password'];
const errorIds = ['browser_location_change_required', 'security_csrf_violation', 'self_service_flow_return_to_forbidden'];

function known(value, allowed) {
  return value === undefined ? undefined : allowed.includes(value) ? value : 'other';
}

export async function normalizeResponse(response) {
  const headers = await response.headersArray();
  const location = headers.find(({ name }) => name.toLowerCase() === 'location')?.value;
  const mediaType = known(response.headers()['content-type']?.split(';')[0], mediaTypes);
  const cookies = headers
    .filter(({ name }) => name.toLowerCase() === 'set-cookie')
    .map(({ value }) => {
      const [pair, ...attributes] = value.split(';');
      const name = pair.split('=', 1)[0];
      return {
        name: /^csrf_token(_[0-9A-Za-z_-]+)?$/.test(name) ? 'csrf_token' : known(name, ['ory_kratos_session']),
        attributes: attributes
          .map(attribute => attribute.trim().toLowerCase())
          .filter(attribute => /^(httponly|secure|samesite=|path=)/.test(attribute))
          .map(attribute => known(attribute, cookieAttributes))
          .sort(),
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
  return {
    status: response.status(),
    ...(mediaType ? { mediaType } : {}),
    ...(location ? { redirectPath: known(new URL(location, response.url()).pathname, routePaths) } : {}),
    ...(cookies.length ? { cookies } : {}),
  };
}

function summarizeFlow(flow, responseURL) {
  return {
    type: known(flow.type, ['browser', 'api']),
    state: known(flow.state, ['choose_method', 'passed_challenge', 'sent_email']),
    method: known(flow.ui?.method, ['GET', 'POST']),
    actionPath: flow.ui?.action ? known(new URL(flow.ui.action, responseURL).pathname, routePaths) : undefined,
    inputs: flow.ui?.nodes.filter(node => node.type === 'input').map(node => known(node.attributes.name, loginInputs)).sort(),
    error: known(flow.error?.id, errorIds),
  };
}

export async function recordBrowserContract(context, base, password, extraHTTPHeaders, expectNative) {
  const noRedirects = { maxRedirects: 0 };
  const init = await context.request.get(base + loginPath + '/browser', noRedirects);
  const destination = init.headers().location;
  const flowId = destination && new URL(destination, base).searchParams.get('flow');
  if (!flowId) throw new Error('Browser initialization did not redirect with a flow ID');

  const flowURL = new URL(loginPath + '/flows', base);
  flowURL.searchParams.set('id', flowId);
  const read = await context.request.get(flowURL.href, noRedirects);
  const flow = await read.json();
  const csrf = flow.ui.nodes.find(node => node.attributes.name === 'csrf_token')?.attributes.value;
  const action = new URL(flow.ui.action, base);
  if (action.origin !== new URL(base).origin || action.pathname !== loginPath) {
    throw new Error('Unexpected fixture login action');
  }
  const submit = await context.request.post(action.href, {
    ...noRedirects,
    headers: { accept: 'application/json', origin: new URL(base).origin },
    data: { method: 'password', identifier: 'fixture@example.invalid', password, csrf_token: csrf },
  });
  const body = await submit.json().catch(() => ({}));
  const nativeContext = await context.browser().newContext({ extraHTTPHeaders });
  let nativeInit;
  try {
    const native = await nativeContext.request.get(base + loginPath + '/api', noRedirects);
    const nativeBody = await native.json().catch(() => ({}));
    nativeInit = { ...await normalizeResponse(native), ...summarizeFlow(nativeBody, native.url()) };
    if (expectNative && (native.status() !== 200 || nativeBody.type !== 'api')) {
      throw new Error('Expected a native API flow from stock Kratos');
    }
  } finally {
    await nativeContext.close();
  }
  return {
    browserInit: await normalizeResponse(init),
    browserRead: { ...await normalizeResponse(read), ...summarizeFlow(flow, read.url()), hasCsrf: Boolean(csrf) },
    browserJsonSubmit: {
      ...await normalizeResponse(submit),
      activeSession: body.session?.active === true,
      error: known(body.error?.id, errorIds),
    },
    nativeInit,
  };
}
