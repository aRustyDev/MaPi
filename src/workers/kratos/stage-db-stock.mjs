// Temporary stock admin for provisioning synthetic identities in the staging DB.
import { randomBytes } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateDsn, stagingTarget, minimalEnvironment } from './stage-db-dsn.mjs';
const { KRATOS_BINARY: binary, KRATOS_STOCK_DSN: dsn } = process.env;
if (!binary || !dsn) throw new Error('Set KRATOS_BINARY and KRATOS_STOCK_DSN');
validateDsn(dsn, stagingTarget('KRATOS_RUNTIME_ROLE'));
let version;
try { version = execFileSync(binary, ['version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch { throw new Error('Cannot run Kratos binary'); }
if (!/\b(?:v)?26\.2\.0\b/.test(version)) throw new Error('Stock admin requires Kratos v26.2.0');
const dir = await mkdtemp(join(tmpdir(), 'kratos-stock-admin-'));
const config = {
  version: 'v1.3.0',
  serve: { public: { host: '127.0.0.1', port: 8791, base_url: 'http://127.0.0.1:8791/' }, admin: { host: '127.0.0.1', port: 8790, base_url: 'http://127.0.0.1:8790/' } },
  selfservice: { default_browser_return_url: 'http://127.0.0.1:8791/', allowed_return_urls: ['http://127.0.0.1:8791'], methods: { password: { enabled: true } }, flows: { login: { ui_url: 'http://127.0.0.1:8791/login' }, error: { ui_url: 'http://127.0.0.1:8791/error' }, registration: { ui_url: 'http://127.0.0.1:8791/registration' }, settings: { ui_url: 'http://127.0.0.1:8791/settings' }, recovery: { ui_url: 'http://127.0.0.1:8791/recovery' }, verification: { ui_url: 'http://127.0.0.1:8791/verification' }, logout: { after: { default_browser_return_url: 'http://127.0.0.1:8791/login' } } } },
  identity: { default_schema_id: 'default', schemas: [{ id: 'default', url: pathToFileURL(resolve('src/experiments/kratos-workers-poc/identity.schema.json')).href }] },
  hashers: { algorithm: 'argon2' },
  secrets: { cookie: [randomBytes(32).toString('hex')], cipher: [randomBytes(16).toString('hex')] },
  log: { level: 'error', leak_sensitive_values: false },
};
try {
  const path = join(dir, 'kratos.json');
  await writeFile(path, JSON.stringify(config), { mode: 0o600 });
  const child = spawn(binary, ['serve', '-c', path, '--dev'], { env: { ...minimalEnvironment(dsn), SERVE_PUBLIC_HOST: '127.0.0.1', SERVE_PUBLIC_PORT: '8791', SERVE_ADMIN_HOST: '127.0.0.1', SERVE_ADMIN_PORT: '8790' }, stdio: 'ignore' });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
  console.log('Stock admin starting on 127.0.0.1:8790; stop this process after the smoke');
  const code = await new Promise(resolveExit => { child.on('error', () => resolveExit(1)); child.on('exit', code => resolveExit(code ?? 1)); });
  if (code) { console.error('Stock admin exited unsuccessfully'); process.exitCode = 1; }
} finally { await rm(dir, { recursive: true, force: true }); }
