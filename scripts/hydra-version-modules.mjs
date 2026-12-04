import { createHash } from 'node:crypto';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// The version API's modules are base64; compare names and decoded bytes, not
// its opaque script etag. The caller is responsible for authenticating the
// response and checking deployment, routing, assets and bindings separately.
export function verifyVersionModules(manifest, label, expectedVersion, envelope) {
  assertMatchingCandidate(manifest, manifest);
  if (!['issuer', 'app'].includes(label) || !uuid.test(expectedVersion)) throw new Error('invalid expected Worker version');
  if (envelope?.success !== true || envelope.result?.id !== expectedVersion) throw new Error('version response identity mismatch');
  const version = envelope.result;
  if (version.compatibility_date !== manifest.toolchain.compatibilityDate) throw new Error('version compatibility date mismatch');
  if (!Array.isArray(version.modules) || version.modules.length === 0 || version.modules.length > 1000) throw new Error('version modules missing');
  const expected = manifest.packages[label].modules;
  const actual = new Map();
  for (const module of version.modules) {
    if (!module || typeof module.name !== 'string' || !module.name || actual.has(module.name) || typeof module.content_type !== 'string' || !module.content_type || typeof module.content_base64 !== 'string') throw new Error('invalid version module');
    const expectedType = module.name.endsWith('.js') ? 'application/javascript+module' : module.name.endsWith('.wasm') ? 'application/wasm' : null;
    if (!expectedType || module.content_type !== expectedType) throw new Error('unexpected version module type');
    // Buffer.from otherwise silently accepts malformed or noncanonical base64.
    const encoded = module.content_base64;
    if (encoded.length % 4 !== 0) throw new Error('invalid version module encoding');
    // Keep each regexp bounded: real Wasm modules encode to tens of MiB.
    for (let offset = 0; offset < encoded.length; offset += 65536) {
      const chunk = encoded.slice(offset, offset + 65536);
      const last = offset + 65536 >= encoded.length;
      if (!(last ? /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/ : /^(?:[A-Za-z0-9+/]{4})*$/).test(chunk)) throw new Error('invalid version module encoding');
    }
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.toString('base64') !== encoded) throw new Error('invalid version module encoding');
    actual.set(module.name, digest(bytes));
  }
  const names = Object.keys(expected);
  if (actual.size !== names.length || names.some(name => actual.get(name) !== expected[name])) throw new Error('version module set or digest mismatch');
  const main = label === 'issuer' ? 'worker.js' : 'app.js';
  if (version.main_module !== main || !actual.has(main)) throw new Error('version main module mismatch');
  return { package: label, versionIdSha256: digest(expectedVersion), moduleCount: actual.size, compatibilityDate: version.compatibility_date };
}
