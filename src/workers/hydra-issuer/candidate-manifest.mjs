import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { uploadHeadroom } from './upload-size.mjs';

export async function sha256(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

// Hash paths as well as contents so additions, removals, and renames change the digest.
export async function treeDigest(root, paths) {
  const files = [];
  async function visit(path) {
    const entries = await readdir(path, { withFileTypes: true });
    for (const entry of entries) {
      const child = join(path, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith('.') && child !== join(root, 'worker', 'generated')) await visit(child);
      else if (entry.isDirectory()) continue;
      else if (entry.isFile()) files.push(child);
      else throw new Error(`Unsupported input in provenance tree: ${child}`);
    }
  }
  for (const path of paths) await visit(join(root, path));
  const hash = createHash('sha256');
  for (const path of files.sort()) hash.update(relative(root, path)).update('\0').update(await readFile(path)).update('\0');
  return hash.digest('hex');
}

// The manifest is intentionally strict: a replacement is a new evidence set.
export function assertMatchingCandidate(expected, actual) {
  for (const [name, candidate] of [['expected', expected], ['actual', actual]]) {
    if (!candidate || candidate.format !== 'mapi-hydra-candidate-v1') throw new Error(`${name}: unsupported or missing manifest format`);
    for (const key of ['inputs', 'toolchain', 'artifacts', 'packages']) {
      if (!candidate[key] || typeof candidate[key] !== 'object' || Array.isArray(candidate[key]) || !Object.keys(candidate[key]).length) throw new Error(`${name}: missing ${key}`);
    }
    for (const key of ['issuerTreeSha256', 'ingressTreeSha256', 'nextgenOverlaySha256', 'nextgenPatchSha256', 'nextgenBuildScriptSha256']) {
      if (!/^[a-f0-9]{64}$/.test(candidate.inputs[key] ?? '')) throw new Error(`${name}: invalid input ${key}`);
    }
    for (const key of ['hydraSourcePin', 'nextgenSourcePin']) {
      if (!/^[a-f0-9]{40}$/.test(candidate.inputs[key] ?? '')) throw new Error(`${name}: invalid input ${key}`);
    }
    for (const key of ['node', 'wrangler', 'workerd', 'declaredGo', 'declaredGarble', 'declaredBinaryen', 'compatibilityDate']) {
      if (typeof candidate.toolchain[key] !== 'string' || !candidate.toolchain[key]) throw new Error(`${name}: missing toolchain ${key}`);
    }
    for (const key of ['Nextgen Wasm', 'Nextgen baseline', 'Issuer Wasm', 'App source', 'Issuer source', 'App config', 'Issuer config', 'Bootstrap config']) {
      if (!/^[a-f0-9]{64}$/.test(candidate.artifacts[key] ?? '')) throw new Error(`${name}: invalid artifact ${key}`);
    }
    // Historical manifests predate static assets. New captures must carry all
    // asset inputs together; matching never treats a missing field as equal.
    if (candidate.artifacts['Login asset'] !== undefined || candidate.inputs.loginAssetBuildScriptSha256 !== undefined || candidate.inputs.packageLockSha256 !== undefined) {
      if (!/^[a-f0-9]{64}$/.test(candidate.artifacts['Login asset'] ?? '') ||
          !/^[a-f0-9]{64}$/.test(candidate.inputs.loginAssetBuildScriptSha256 ?? '') ||
          !/^[a-f0-9]{64}$/.test(candidate.inputs.packageLockSha256 ?? '')) throw new Error(`${name}: incomplete login asset provenance`);
    }
    for (const name of ['issuer', 'app', 'app-bootstrap']) {
      const pkg = candidate.packages[name];
      if (!pkg || !Number.isFinite(pkg.reportedKiB) || !Number.isFinite(pkg.gzipKiB) || pkg.gzipKiB <= 0 || !Number.isSafeInteger(pkg.minimumHeadroomBytes) || pkg.minimumHeadroomBytes <= 0 || !pkg.modules || !Object.keys(pkg.modules).length) throw new Error(`${name}: missing package or invalid size gate`);
      if (uploadHeadroom(`Total Upload: ${pkg.reportedKiB} KiB`).minimumHeadroomBytes !== pkg.minimumHeadroomBytes) throw new Error(`${name}: inconsistent size gate`);
      if (Object.values(pkg.modules).some(digest => !/^[a-f0-9]{64}$/.test(digest))) throw new Error(`${name}: invalid module digest`);
    }
  }
  function compare(a, b, path) {
    if (a === b) return;
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) compare(a[key], b[key], `${path}.${key}`);
      return;
    }
    throw new Error(`Candidate mismatch at ${path}`);
  }
  compare(expected, actual, 'manifest');
}
