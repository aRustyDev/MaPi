// Run in isolation on the same loopback port as the browser fixture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { connect, constants } from 'node:http2';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cancellationIngress } from './cancellation-ingress.mjs';

test('a canceled H2 stream only resets its dedicated connection', {timeout:10000}, async t => {
  const dir = await mkdtemp(join(tmpdir(),'kratos-stream-test-'));
  const entered = Promise.withResolvers(), dropped = Promise.withResolvers();
  const events = [], responses = new Map();
  let ingress, client;
  const server = createServer((req,res) => {
    req.resume();
    req.once('end', () => {
      responses.set(req.url,res);
      if (req.url.endsWith('?a')) res.once('close', () => dropped.resolve());
      if (responses.size === 2) entered.resolve();
    });
  });
  t.after(async () => {
    client?.destroy();
    await ingress?.close();
    server.closeAllConnections();
    server.close();
    await rm(dir,{recursive:true,force:true});
  });
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
    '-keyout',join(dir,'key'),'-out',join(dir,'cert'),'-subj','/CN=127.0.0.1',
    '-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
  const cert = await readFile(join(dir,'cert'));
  ingress = cancellationIngress({cert,key:await readFile(join(dir,'key'))}, e => events.push(e));
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  await ingress.listen(new URL('http://127.0.0.1:'+server.address().port));
  client = connect('https://127.0.0.1:4456',{ca:cert});
  const post = suffix => client.request({':method':'POST',':path':'/self-service/login?'+suffix});
  const a = post('a'), b = post('b');
  a.end('first');
  b.end('second');
  await entered.promise;
  const first = responses.get('/self-service/login?a'), other = responses.get('/self-service/login?b');
  assert.ok(first.socket !== other.socket);
  a.close(constants.NGHTTP2_CANCEL);
  await dropped.promise;
  assert.ok(!other.destroyed);
  const response = once(b,'response');
  other.writeHead(204).end();
  assert.equal((await response)[0][':status'],204);
  assert.deepEqual(events,['h2-stream','h2-stream','h2-cancel','upstream-reset']);
});
