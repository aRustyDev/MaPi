import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const probe = fileURLToPath(new URL("h13-pair-probe.mjs", import.meta.url));

test("H13 requires the reviewed source before loading either adapter", async () => {
  const root = await mkdtemp(join(tmpdir(), "h13-source-"));
  function reject(args, reason) {
    const result = spawnSync(process.execPath, [probe, ...args], { encoding: "utf8", timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, reason);
  }
  try {
    reject([], /pass a checkout/);
    reject([root], /ENOENT/);
    const dir = join(root, "src/workers/hydra-issuer");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "worker.js"), "throw Error('unexpected execution');");
    reject([root], /unreviewed src\/workers\/hydra-issuer\/worker\.js/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
