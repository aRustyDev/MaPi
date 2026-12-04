// Generate a private config only. This module never contacts Cloudflare.
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stageALane } from './stage-a-lanes.mjs';

export const hyperdriveId = /^[a-f0-9]{32}$/i;
export const networkId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function syntheticOwnerConfig(hyperdrive, network, laneName = 'primary') {
  if (!hyperdriveId.test(hyperdrive ?? '') || !networkId.test(network ?? '')) throw new Error('Invalid owner binding pin');
  const { scope } = stageALane(laneName);
  return {
    name: laneName === 'primary' ? 'mapi-kratos-identity-owner-candidate' : 'mapi-kratos-identity-owner-secondary-candidate',
    main: fileURLToPath(new URL('./identity-owner-service.mjs', import.meta.url)),
    compatibility_date: '2026-11-25', compatibility_flags: ['nodejs_compat'],
    workers_dev: false, preview_urls: false,
    hyperdrive: [{ binding: 'KRATOS_POSTGRES', id: hyperdrive }],
    vars: { OWNER_ORGANIZATION: scope.orgId, OWNER_DATABASE: scope.database, OWNER_NETWORK: network },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [directory, hyperdrive, network] = process.argv.slice(2);
  if (process.argv.length !== 5 || !isAbsolute(directory ?? '')) {
    throw new Error('usage: node prepare-synthetic-owner.mjs <absolute-new-directory> <hyperdrive-id> <network-uuid>');
  }
  const config = syntheticOwnerConfig(hyperdrive, network);
  await mkdir(directory, { mode: 0o700 });
  await writeFile(join(directory, 'owner.json'), JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
