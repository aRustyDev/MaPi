import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('native stock engine confines traffic to its private browser and revoke entrypoints', async () => {
  const calls = [];
  let adminCalls = 0;
  const engine = await build({
    entryPoints: [new URL('./native-engine.mjs', import.meta.url).pathname],
    bundle: true, write: false, format: 'esm', external: ['cloudflare:workers'],
  });
  const proxy = `export default { fetch(request, env) {
    const url = new URL(request.url);
    const target = url.searchParams.get('target');
    const binding = url.pathname === '/admin' ? env.ADMIN : env.PUBLIC;
    return binding.fetch(new Request(target, request));
  }};`;
  const modules = source => [{type:'ESModule', path:'index.mjs', contents:source}];
  const runtime = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1', port: 0, telemetry: {enabled:false},
    workers: [
      {name:'native-engine', compatibilityDate:'2026-11-25', modules:modules(engine.outputFiles[0].text),
        serviceBindings:{
          async KRATOS_NATIVE_PUBLIC(request) {
            calls.push({side:'public', url:request.url, method:request.method,
              body:await request.text(), cache:request.headers.get('cache-control')});
            if (new URL(request.url).pathname === '/sessions/whoami') {
              assert.equal(request.headers.get('cookie'), 'ory_kratos_session=synthetic');
              return Response.json({active:true});
            }
            const headers = new Headers({location:'http://127.0.0.1:8788/login'});
            headers.append('set-cookie', 'one=1; Path=/');
            headers.append('set-cookie', 'two=2; Path=/');
            return new Response(null, {status:303, headers});
          },
          async KRATOS_NATIVE_ADMIN(request) {
            calls.push({side:'admin', url:request.url, method:request.method});
            if (++adminCalls === 2) throw Error('private transport failed');
            return new Response(null, {status:204});
          },
        }},
      {name:'native-proxy', compatibilityDate:'2026-11-25', modules:modules(proxy),
        serviceBindings:{
          PUBLIC:{name:'native-engine',entrypoint:'KratosPublic'},
          ADMIN:{name:'native-engine',entrypoint:'KratosAdmin'},
        }},
    ],
  }));
  try {
    const publicURL = 'http://127.0.0.1:8788';
    const adminURL = 'http://127.0.0.1:8789';
    const id = '22222222-2222-2222-2222-222222222222';
    const submit = publicURL + '/self-service/login?flow=synthetic';
    const revoke = adminURL + '/sessions/' + id;
    const whoami = publicURL + '/sessions/whoami';
    const worker = await runtime.getWorker('native-proxy');
    const call = (side,target,options={}) => worker.fetch(
      'http://loopback.test/' + side + '?target=' + encodeURIComponent(target), {...options, redirect:'manual'},
    );
    assert.equal((await (await runtime.getWorker('native-engine')).fetch(submit)).status, 404);
    assert.equal((await call('public', publicURL+'/identities')).status, 404);
    assert.equal((await call('public', adminURL+'/sessions/whoami')).status, 404);
    assert.equal((await call('public', revoke, {method:'DELETE'})).status, 404);
    assert.equal((await call('public', submit, {method:'POST', body:'0'.repeat(65537)})).status, 413);
    assert.equal((await call('admin', revoke)).status, 404);
    assert.equal((await call('admin', revoke+'?other=1', {method:'DELETE'})).status, 404);
    assert.equal((await call('admin', adminURL+'/identities', {method:'DELETE'})).status, 404);
    assert.equal((await call('admin', revoke, {method:'DELETE', body:'unexpected'})).status, 404);
    assert.equal(calls.length, 0);
    const response = await call('public', submit, {method:'POST', body:'synthetic'});
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), publicURL+'/login');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(response.headers.getSetCookie(), ['one=1; Path=/', 'two=2; Path=/']);
    const session = await call('public', whoami, {headers:{cookie:'ory_kratos_session=synthetic'}});
    assert.deepEqual(await session.json(), {active:true});
    assert.equal(session.headers.get('cache-control'), 'no-store');
    assert.equal((await call('admin', revoke, {method:'DELETE', body:''})).status, 204);
    assert.equal((await call('admin', revoke, {method:'DELETE'})).status, 503);
    assert.deepEqual(calls, [
      {side:'public', url:submit, method:'POST', body:'synthetic', cache:'no-store'},
      {side:'public', url:whoami, method:'GET', body:'', cache:'no-store'},
      {side:'admin', url:revoke, method:'DELETE'},
      {side:'admin', url:revoke, method:'DELETE'},
    ]);
  } finally {
    await runtime.dispose();
  }
});

test('the native VPC transport uses separate fixed HTTPS services and replaces caller gate values', async () => {
  const browserOrigin = 'https://browser.a3.invalid';
  const adminOrigin = 'https://revoke.a3.invalid';
  const browserGate = 'a'.repeat(43);
  const revokeGate = 'b'.repeat(43);
  const calls = [];
  const deployed = await build({
    entryPoints: [new URL('./native-vpc-transport.mjs', import.meta.url).pathname],
    bundle: true, write: false, format: 'esm', external: ['cloudflare:workers'],
  });
  const modules = contents => [{type:'ESModule',path:'index.mjs',contents}];
  const record = kind => async request => {
    calls.push({
      kind, url:request.url, method:request.method, gate:request.headers.get('x-mapi-native-gateway'),
      cache:request.headers.get('cache-control'), body:await request.text(),
    });
    return new Response(null,{status:204});
  };
  const caller = `export default { fetch(request, env) {
    const url = new URL(request.url);
    const client = url.pathname === '/admin' ? env.ADMIN : env.PUBLIC;
    return client.fetch(new Request(url.searchParams.get('target'),request));
  }};`;
  const runtime = new Miniflare(convertV4MiniflareOptions({
    host:'127.0.0.1', port:0, telemetry:{enabled:false},
    workers:[
      {name:'native-transport',compatibilityDate:'2026-11-25',modules:modules(deployed.outputFiles[0].text),bindings:{
        KRATOS_BROWSER_ORIGIN:browserOrigin, KRATOS_BROWSER_GATE:browserGate,
        KRATOS_REVOKE_ORIGIN:adminOrigin, KRATOS_REVOKE_GATE:revokeGate,
      },serviceBindings:{KRATOS_BROWSER_VPC:record('browser'), KRATOS_REVOKE_VPC:record('revoke')}},
      {name:'native-transport-test',compatibilityDate:'2026-11-25',modules:modules(caller),serviceBindings:{
        PUBLIC:{name:'native-transport',entrypoint:'KratosNativePublicTransport'},
        ADMIN:{name:'native-transport',entrypoint:'KratosNativeAdminTransport'},
      }},
    ],
  }));
  try {
    const transport = await runtime.getWorker('native-transport');
    const worker = await runtime.getWorker('native-transport-test');
    const call = (role,target,options={}) => worker.fetch(
      'http://fixture.test/'+role+'?target='+encodeURIComponent(target), options,
    );
    assert.equal((await transport.fetch('http://fixture.test/')).status,404);
    assert.equal((await call('public','http://127.0.0.1:8789/sessions/whoami')).status,503);
    assert.equal(calls.length,0);
    const headers = {'x-mapi-native-gateway':'caller-value'};
    assert.equal((await call('public','http://127.0.0.1:8788/self-service/login?flow=fixture',
      {method:'POST',headers,body:'synthetic'})).status,204);
    assert.equal((await call('admin','http://127.0.0.1:8789/sessions/22222222-2222-2222-2222-222222222222',
      {method:'DELETE',headers})).status,204);
    assert.deepEqual(calls,[
      {kind:'browser',url:browserOrigin+'/self-service/login?flow=fixture',method:'POST',gate:browserGate,cache:'no-store',body:'synthetic'},
      {kind:'revoke',url:adminOrigin+'/sessions/22222222-2222-2222-2222-222222222222',method:'DELETE',gate:revokeGate,cache:'no-store',body:''},
    ]);
  } finally {
    await runtime.dispose();
  }
});
