import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

if (!process.argv[2]) throw new Error('usage: node check-size.mjs <build directory>');
const build = resolve(process.argv[2]);
const wrangler = resolve('../../../node_modules/.bin/wrangler');
const limit = 55 * 1024 * 1024;
for (const backend of ['sqlite', 'hyperdrive']) {
  const scratch = await mkdtemp(join(tmpdir(), 'kratos-size-'));
  const output = join(scratch, 'modules');
  try {
    const result = execFileSync(wrangler, ['deploy', '--dry-run', '--config', join(build, `wrangler.${backend}.jsonc`), '--outdir', output], { encoding: 'utf8', env: { ...process.env, WRANGLER_LOG_PATH: join(scratch, 'logs') } });
    const files = await readdir(output);
    const modules = files.filter(file => file === 'worker.js' || file.endsWith('.wasm') || file.endsWith('.txt'));
    if (modules.length !== 4 || !modules.includes('worker.js') || modules.filter(f => f.endsWith('.wasm')).length !== 1 || modules.filter(f => f.endsWith('.txt')).length !== 2 || files.some(f => !modules.includes(f) && f !== 'worker.js.map' && f !== 'README.md')) {
      throw new Error(`unexpected Wrangler output: ${files.join(', ')}`);
    }
    const bytes = (await Promise.all(modules.map(file => stat(join(output, file))))).reduce((sum, info) => sum + info.size, 0);
    const printed = /Total Upload:\s*([\d,.]+) KiB/.exec(result);
    if (!printed || Math.abs(Number(printed[1].replaceAll(',', '')) - bytes / 1024) > 0.006) throw new Error('Wrangler upload total does not match output modules');
    console.log(`${backend}: ${bytes} bytes (${(bytes / 1024).toFixed(2)} KiB); gate ${limit} bytes`);
    if (bytes >= limit) throw new Error(`${backend} upload exceeds the 55 MiB gate`);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
