import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateExternalReceiptTimes } from './scoped-external-time.mjs';

const attempt = { observerAttempt: 'attempt', trace: 'trace', startedNs: 100n };
const timely = () => new Map([['observer:attempt', [109n]], ['graph:trace', [119n]]]);
test('accepts only one independently timed receipt for each actual dispatch', () => {
  validateExternalReceiptTimes([attempt], [1], timely(), 20n);
  validateExternalReceiptTimes([attempt], [0], new Map([['observer:attempt', [110n]]]), 20n);
});
test('rejects early, missing, duplicate and externally late receipts even if the Worker reports synced', () => {
  for (const samples of [undefined, [], [99n], [120n], [142n], [101n, 102n]]) {
    const arrivals = timely();
    if (samples === undefined) arrivals.delete('graph:trace'); else arrivals.set('graph:trace', samples);
    assert.throws(() => validateExternalReceiptTimes([attempt], [1], arrivals, 20n), /external receipt deadline/);
  }
});

test('a separate runner rejects a real stalled child whose two clocks underreport', { timeout: 3000 }, async () => {
  const { spawn } = await import('node:child_process');
  const { createInterface } = await import('node:readline');
  const moduleUrl = new URL('./scoped-settlement.js', import.meta.url).href;
  const program = `import { settleWitness } from ${JSON.stringify(moduleUrl)};
    let p=0,w=0; performance.now=()=>[100,101][Math.min(p++,1)]; Date.now=()=>[100,101][Math.min(w++,1)];
    console.log('ready'); process.stdin.once('data', async () => {
      let done; settleWitness({ waitUntil(p){ done=p; } }, 'observer', 'local', () => {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,42); return 'a'.repeat(64);
      }, () => {}, 20); await done; process.exit(0);
    });`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', program], { stdio: ['pipe', 'pipe', 'pipe'] });
  const exited = new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })));
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  try {
    assert.equal((await lines.next()).value, 'ready');
    const startedNs = process.hrtime.bigint();
    child.stdin.write('start\n');
    const line = (await lines.next()).value;
    const arrived = process.hrtime.bigint();
    assert.match(line, /"status":"synced"/); // Child clocks are deliberately false.
    assert.throws(() => validateExternalReceiptTimes(
      [{ observerAttempt: 'local', trace: null, startedNs }], [0],
      new Map([['observer:local', [arrived]]]), 20000000n), /external receipt deadline/);
    assert.deepEqual(await exited, { code: 0, signal: null });
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    child.stdin.destroy();
  }
});
