// Create only the domain-separated input to an independently controlled
// Ed25519 signer. This command never reads or creates a private key.
import { readFile, writeFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { signaturePayload } from './verify-signed-hydra-evidence.mjs';

try {
  const [role, input, output, ...extra] = process.argv.slice(2);
  if (extra.length || !['selection', 'receipt'].includes(role) || !input || !output || !isAbsolute(input) || !isAbsolute(output)) throw Error('invalid inputs');
  const bytes = await readFile(input);
  if (bytes.length > 1024 * 1024) throw Error('input too large');
  await writeFile(output, signaturePayload(role, bytes), { mode: 0o600, flag: 'wx' });
  console.log(`Prepared ${role} signing payload.`);
} catch { console.error('Signing payload preparation failed; details suppressed.'); process.exitCode = 1; }
