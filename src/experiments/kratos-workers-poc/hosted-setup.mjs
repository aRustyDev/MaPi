import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmod, copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const build = resolve(process.argv[2] || '');
if (!process.argv[2]) throw new Error('usage: node hosted-setup.mjs <optimized build directory>');
const suffix = randomBytes(5).toString('hex');
const directory = await mkdtemp(join(tmpdir(), 'kratos-hosted-'));
await chmod(directory, 0o700);
const name = `mapi-kratos-poc-${suffix}`;
const verifier = `${name}-verifier`;
const engine = `${name}-sqlite`;
const gateway = `${name}-gateway`;
const base = `https://${gateway}.woven-4d9.workers.dev`;
const gate = randomBytes(32).toString('hex');
const secret = randomBytes(32).toString('hex');
const account = '4d90c2d31b480584f8f878d2f62848ab';
const wrangler = resolve('../../../node_modules/.bin/wrangler');

for (const file of ['worker.mjs', 'runtime.mjs', 'runtime-memory.mjs', 'telemetry.mjs', 'sql.js', 'wasm_exec.js', 'kratos.wasm', 'kratos.memory.txt', 'identity.schema.txt', 'verifier-worker.mjs', 'verifier-queue.mjs', 'Dockerfile.verifier', 'kratos-verifier-linux', 'wrangler.hyperdrive.jsonc']) {
  await copyFile(join(build, file), join(directory, file));
}
await copyFile('gateway.mjs', join(directory, 'gateway.mjs'));
const readConfig = async name => JSON.parse(await readFile(join(build, name), 'utf8'));
const verifierConfig = await readConfig('wrangler.verifier.jsonc');
verifierConfig.name = verifier;
const engineConfig = await readConfig('wrangler.sqlite.jsonc');
engineConfig.name = engine;
engineConfig.services[0].service = verifier;
engineConfig.vars = { KRATOS_PUBLIC_URL: base, KRATOS_UI_URL: base, KRATOS_FIXTURE: 'true' };
const gatewayConfig = {
  name: gateway, main: './gateway.mjs', compatibility_date: '2026-12-02', workers_dev: true,
  services: [
    { binding: 'KRATOS', service: engine },
    { binding: 'ADMIN', service: engine, entrypoint: 'KratosAdmin' },
    { binding: 'FIXTURE', service: engine, entrypoint: 'KratosFixture' },
  ],
};
for (const [file, config] of [['verifier.json', verifierConfig], ['engine.json', engineConfig], ['gateway.json', gatewayConfig]]) {
  await writeFile(join(directory, file), JSON.stringify(config, null, 2), { mode: 0o600 });
}
await writeFile(join(directory, 'engine-secrets.json'), JSON.stringify({ KRATOS_SECRET: secret }), { mode: 0o600 });
await writeFile(join(directory, 'gateway-secrets.json'), JSON.stringify({ FIXTURE_GATE: gate }), { mode: 0o600 });
await writeFile(join(directory, 'fixture.json'), JSON.stringify({ base, gate, verifier, engine, gateway }), { mode: 0o600 });
const childEnv = { ...process.env, CLOUDFLARE_ACCOUNT_ID: account };
function deploy(config, secrets) {
  const args = ['deploy', '--config', join(directory, config)];
  if (secrets) args.push('--secrets-file', join(directory, secrets));
  execFileSync(wrangler, args, { env: childEnv, stdio: 'inherit' });
}
console.log(`Hosted fixture directory: ${directory}`);
deploy('verifier.json');
deploy('engine.json', 'engine-secrets.json');
deploy('gateway.json', 'gateway-secrets.json');
console.log(`Hosted gateway: ${base}`);
