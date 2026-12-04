import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { operatorScopeFields, validOperatorScope } from './scope.mjs';

const [input, output] = process.argv.slice(2);
if (process.argv.length !== 4 || !isAbsolute(input) || !isAbsolute(output)) {
  throw new Error('Supply an absolute reviewed configuration file and a new absolute output directory');
}
const target = JSON.parse(await readFile(input, 'utf8'));
if (!target || !/^[a-f0-9]{32}$/.test(target.account ?? '') || !/^[a-f0-9]{32}$/.test(target.hyperdrive ?? '') ||
    !['primary', 'secondary'].includes(target.lane) || !/^[a-z][a-z0-9-]{2,62}$/.test(target.registry ?? '') ||
    !/^[a-f0-9]{64}$/.test(target.credentialSha256 ?? '') || !validOperatorScope(target.scope)) {
  throw new Error('Operator staging configuration is invalid');
}

const scope = Object.fromEntries(operatorScopeFields.map(field => [field, target.scope[field]]));
const name = `mapi-kratos-operator-${target.lane}-staging`;
const shared = {
  account_id: target.account, compatibility_date: '2026-11-25', compatibility_flags: ['nodejs_compat'],
  workers_dev: false, preview_urls: false, observability: { enabled: false },
};
const source = file => fileURLToPath(new URL(file, import.meta.url));
const authority = {
  ...shared, name: name + '-authority', main: source('./stage-authority.mjs'),
  vars: { OPERATOR_SCOPE: scope, OPERATOR_KEY_SHA256: target.credentialSha256 },
  durable_objects: { bindings: [
    { name: 'REGISTRY', class_name: 'ProjectRegistry', script_name: target.registry },
    { name: 'BINDINGS', class_name: 'SyntheticScopeBindings', script_name: target.registry },
  ] },
};
const engine = {
  ...shared, name: name + '-engine', main: source('./worker.mjs'),
  vars: { DATABASE_ID: scope.database },
  services: [
    { binding: 'AUTH', service: authority.name, entrypoint: 'StageOperatorAuth' },
    { binding: 'ROUTES', service: authority.name, entrypoint: 'OperatorRoutes' },
  ],
  hyperdrive: [{ binding: 'KRATOS_POSTGRES', id: target.hyperdrive }],
};

await mkdir(output, { mode: 0o700 });
for (const [file, config] of [['authority.json', authority], ['engine.json', engine]]) {
  await writeFile(join(output, file), JSON.stringify(config, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
}
