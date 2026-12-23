// Each run has an isolated certificate. Trust it only in the child Node
// process and the temporary Chromium profile. Never change a trust store.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { createHash, X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [build, mode] = process.argv.slice(2);
assert.ok(build && /^(direct|h2)-(postgres|fenced|sqlite|staged)$/.test(mode));
for (const name of ['KRATOS_HOSTED_URL','KRATOS_HOSTED_GATE','KRATOS_HOSTED_PG_FIXTURE',
                    'KRATOS_SOCKET_BRIDGE','KRATOS_TEST_EMAIL_FLOWS','KRATOS_STOCK_IMAGE']) {
  assert.ok(!process.env[name], 'incompatible fixture option');
}
const tmp = await mkdtemp(join(tmpdir(),'kratos-local-tls-'));
try {
  const env = {...process.env, KRATOS_MATRIX:mode, KRATOS_NATIVE_PROBE:'true',
    KRATOS_NATIVE_DISCONNECT:'true', KRATOS_TIMINGS:'true',
    KRATOS_STORAGE:/(postgres|fenced)$/.test(mode) ? 'postgres' : 'sqlite', KRATOS_WORKER_BUILD:resolve(build)};
  if (mode.startsWith('h2-')) {
    const cert = join(tmp,'loopback.crt');
    execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
      '-keyout',join(tmp,'loopback.key'),'-out',cert,'-subj','/CN=127.0.0.1',
      '-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
    env.NODE_EXTRA_CA_CERTS = cert;
    env.KRATOS_MATRIX_TLS = tmp;
    const spki = new X509Certificate(readFileSync(cert)).publicKey.export({format:'der', type:'spki'});
    env.KRATOS_MATRIX_SPKI = createHash('sha256').update(spki).digest('base64');
  }
  const child = spawn(process.execPath,['control.mjs'],{env, stdio:'inherit'});
  const [code] = await once(child,'exit');
  process.exitCode = code ?? 1;
} finally { await rm(tmp, {recursive:true,force:true}); }
