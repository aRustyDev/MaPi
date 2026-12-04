import { readFile } from 'node:fs/promises';

// Never include protected file contents in parsing errors.
export async function readProtectedJson(path) {
  const text = await readFile(path, 'utf8');
  try { return JSON.parse(text); } catch { throw Error('Invalid protected JSON'); }
}
