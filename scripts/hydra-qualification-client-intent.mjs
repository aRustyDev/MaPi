// Record the synthetic client identity before a hosted registration attempt.
// Never include the operator token, client secret, user credentials or cookies.
import assert from 'node:assert/strict';
import { lstat, open } from 'node:fs/promises';
import { dirname, isAbsolute } from 'node:path';

export async function writeClientIntent(path, { candidateManifestSha256, clientId, redirectUri }) {
  assert.ok(typeof path === 'string' && isAbsolute(path));
  assert.match(candidateManifestSha256, /^[a-f0-9]{64}$/);
  assert.match(clientId, /^qualification-[0-9a-f-]{36}$/);
  const redirect = new URL(redirectUri);
  assert.equal(redirect.protocol, 'http:'); assert.equal(redirect.hostname, '127.0.0.1');
  assert.equal(redirect.pathname, '/callback'); assert.ok(redirect.port && !redirect.username && !redirect.password && !redirect.search && !redirect.hash);
  const parent = await lstat(dirname(path));
  assert.ok(parent.isDirectory() && !parent.isSymbolicLink() && (parent.mode & 0o077) === 0, 'intent directory must be private');
  const file = await open(path, 'wx', 0o600);
  try {
    await file.writeFile(JSON.stringify({ format: 'mapi-hydra-client-intent-v1', candidateManifestSha256, clientId, redirectUri, createdAt: new Date().toISOString() }));
    await file.sync();
  } finally { await file.close(); }
}
