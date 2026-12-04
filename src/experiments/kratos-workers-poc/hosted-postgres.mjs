import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';

const wrangler = resolve('../../../node_modules/.bin/wrangler');
const account = '4d90c2d31b480584f8f878d2f62848ab';

export async function provisionPostgres({ fixtureDir, port, password, secret }) {
  const metadata = JSON.parse(await readFile(join(fixtureDir, 'fixture.json'), 'utf8'));
  const environment = { ...process.env, CLOUDFLARE_ACCOUNT_ID: account, FORCE_COLOR: '0', NO_COLOR: '1' };
  const command = args => execFileSync(wrangler, args, { env: environment, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  let serviceID;
  let hyperdriveID;
  try {
    const options = ['--type', 'tcp', '--tunnel-id', metadata.tunnel, '--ipv4', '127.0.0.1', '--tcp-port', port, '--app-protocol', 'postgresql', '--cert-verification-mode', 'disabled'];
    const serviceName = `${metadata.gateway}-pg-${randomBytes(3).toString('hex')}`;
    const serviceOutput = command(['vpc', 'service', 'create', serviceName, ...options]);
    serviceID = serviceOutput.match(/Created VPC service:\s*([0-9a-f-]{36})/i)?.[1];
    if (!serviceID) throw new Error('VPC service ID was not returned');
    metadata.serviceID = serviceID;
    metadata.createdServices = [...(metadata.createdServices || []), serviceID];
    await writeFile(join(fixtureDir, 'fixture.json'), JSON.stringify(metadata), { mode: 0o600 });
    await new Promise(resolve => setTimeout(resolve, 8000));
    const hyperdriveOutput = command(['hyperdrive', 'create', serviceName, '--service-id', serviceID, '--database', 'kratos', '--user', 'kratos_runtime', '--password', password, '--scheme', 'postgresql', '--caching-disabled']);
    hyperdriveID = hyperdriveOutput.match(/config:\s*([0-9a-f]{32})/i)?.[1];
    if (!hyperdriveID) throw new Error('Hyperdrive ID was not returned');
    metadata.serviceID = serviceID;
    metadata.hyperdriveID = hyperdriveID;
    metadata.createdHyperdrives = [...(metadata.createdHyperdrives || []), hyperdriveID];
    await writeFile(join(fixtureDir, 'fixture.json'), JSON.stringify(metadata), { mode: 0o600 });
    const engine = JSON.parse(await readFile(join(fixtureDir, 'wrangler.hyperdrive.jsonc'), 'utf8'));
    engine.name = metadata.pgEngine;
    engine.hyperdrive[0].id = hyperdriveID;
    engine.services[0].service = metadata.verifier;
    engine.vars = { KRATOS_PUBLIC_URL: metadata.pgBase, KRATOS_UI_URL: metadata.pgBase, KRATOS_FIXTURE: 'true' };
    const gateway = {
      name: metadata.pgGateway, main: './gateway.mjs', compatibility_date: '2026-12-02', workers_dev: true,
      services: [{ binding: 'KRATOS', service: metadata.pgEngine }, { binding: 'ADMIN', service: metadata.pgEngine, entrypoint: 'KratosAdmin' }],
    };
    await writeFile(join(fixtureDir, 'pg-engine.json'), JSON.stringify(engine), { mode: 0o600 });
    await writeFile(join(fixtureDir, 'pg-gateway.json'), JSON.stringify(gateway), { mode: 0o600 });
    await writeFile(join(fixtureDir, 'pg-engine-secrets.json'), JSON.stringify({ KRATOS_SECRET: secret }), { mode: 0o600 });
    for (const [config, secrets] of [['pg-engine.json', 'pg-engine-secrets.json'], ['pg-gateway.json', 'gateway-secrets.json']]) {
      execFileSync(wrangler, ['deploy', '--config', join(fixtureDir, config), '--secrets-file', join(fixtureDir, secrets)], { env: environment, stdio: 'inherit' });
    }
    let ready = false;
    for (let i = 0; i < 60; i++) {
      try {
        const response = await fetch(`${metadata.pgBase}/welcome`, { headers: { 'x-mapi-fixture-gate': metadata.gate }, signal: AbortSignal.timeout(3000) });
        if (response.status === 200) { ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (!ready) throw new Error('hosted gateway did not become ready');
    let engineReady = false;
    for (let i = 0; i < 30; i++) {
      try {
        const response = await fetch(`${metadata.pgBase}/self-service/login/browser`, { headers: { 'x-mapi-fixture-gate': metadata.gate }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
        if (response.status === 302 || response.status === 303) { engineReady = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (!engineReady) throw new Error('hosted Kratos did not become ready');
    console.log('Dedicated VPC service and cache-disabled Hyperdrive configuration created.');
  } catch (error) {
    const message = String(error.stderr || error.message || 'provisioning failed').replaceAll(password, '[redacted]').replaceAll(secret, '[redacted]');
    console.error(message);
    throw new Error('isolated Hyperdrive provisioning failed');
  }
}
