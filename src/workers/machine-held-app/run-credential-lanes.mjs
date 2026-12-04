import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { open, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { hostedClient } from './run-admission.mjs';

const exec = promisify(execFile);
const area = resolve('.mapi/machine-held-private');
const ensure = (condition, label) => { if (!condition) throw Error(label); };
async function run() {
  if (process.argv.length !== 3 || process.argv[2] !== '--private-integrated-staging') throw Error('Explicit staging required');
  const client = await hostedClient(area);
  const suffix = randomUUID();
  const credentialFile = resolve(area, `oauth-run-${suffix}.json`);
  const journal = await open(resolve(area, `oauth-recovery-${suffix}.jsonl`), 'wx', 0o600);
  const grants = [], keys = [], credentials = [];
  let result;
  const record = async value => { await journal.write(JSON.stringify(value) + '\n'); await journal.sync(); };
  try {
    for (const fixture of [0, 1]) {
      await record({ operation: 'grant', fixture });
      grants.push(fixture);
      ensure(await client.grant(fixture, true) === 204, 'Permission setup failed');
      const input = { fixture, requestId: randomUUID(), kind: 'allowed' };
      await record({ operation: 'issue-request', ...input });
      const key = { input };
      keys.push(key);
      const issued = await client.key('issue', input);
      ensure(issued.status === 201 && typeof issued.body?.keyId === 'string' && typeof issued.body.secret === 'string', 'Key setup failed');
      key.keyId = issued.body.keyId;
      credentials.push(issued.body.secret);
      await record({ operation: 'key-id', fixture, keyId: key.keyId });
    }
    await writeFile(credentialFile, JSON.stringify({ credentials }), { mode: 0o600, flag: 'wx' });
    const child = await exec(process.execPath, [resolve('src/workers/machine-held-app/oauth-hosted.mjs'), credentialFile],
      { timeout: 180_000, maxBuffer: 16_384 });
    result = JSON.parse(child.stdout);
    ensure(result.machineCredentialCrossChecks === true && result.oauthProjects === 2, 'Credential result incomplete');
  } finally {
    let failed = false;
    try { await unlink(credentialFile); } catch (error) { if (error.code !== 'ENOENT') failed = true; }
    for (const key of keys) {
      try {
        if (!key.keyId) {
          const replay = await client.key('issue', key.input);
          ensure(replay.status === 201 && typeof replay.body?.keyId === 'string', 'Key recovery failed');
          key.keyId = replay.body.keyId;
          await record({ operation: 'key-id', fixture: key.input.fixture, keyId: key.keyId });
        }
        ensure([204, 409].includes((await client.key('revoke', { fixture: key.input.fixture, keyId: key.keyId })).status), 'Key retirement failed');
        await record({ operation: 'revoke', fixture: key.input.fixture, keyId: key.keyId });
      } catch { failed = true; }
    }
    for (const fixture of grants) {
      try {
        ensure(await client.grant(fixture, false) === 204, 'Grant retirement failed');
        await record({ operation: 'ungrant', fixture });
      } catch { failed = true; }
    }
    await journal.close();
    if (failed) throw Error('Credential fixture cleanup incomplete');
  }
  console.log(JSON.stringify(result));
}
try { await run(); } catch (error) {
  // Do not print upstream responses, cookies, OAuth tokens or key material.
  console.error(error.message === 'Credential fixture cleanup incomplete' ? error.message : 'Private credential lane failed. Use protected diagnostics.');
  process.exitCode = 1;
}
