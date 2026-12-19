import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [upstream, output, mode] = process.argv.slice(2);
assert.ok(upstream && output && (!mode || mode === '--cache-setup'), 'Usage: node build-profile.mjs <pinned-kratos-checkout> <output> [--cache-setup]');
const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../..', import.meta.url));
const fixture = 'src/experiments/kratos-workers-poc';
const source = '1f65ad4b72d16a84fdf4b51db54b3fdf2472e866';
const scratch = await mkdtemp(join(tmpdir(), 'kratos-go-profile-'));

try {
  const archive = execFileSync('git', ['archive', source, fixture, 'src/workers/kratos/telemetry.mjs', 'worker/sql.js', 'upstream/overlay', 'experiments/hydra-phase0'], { cwd: root, maxBuffer: 32 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', scratch], { input: archive });
  const entry = join(scratch, fixture, 'main.go');
  let go = await readFile(entry, 'utf8');
  function replace(original, updated) {
    assert.equal(go.split(original).length, 2, 'pinned Go profiling hook must match exactly once: ' + original);
    go = go.replace(original, updated);
  }
  replace('func run(host js.Value) (reply, error) {', `
// Names preserved in Wasm let the local V8 profiler identify these stack roots.
//go:noinline
func benchmarkRegistry(ctx context.Context, opts ...driver.RegistryOption) (*driver.RegistryDefault, error) {
	return driver.New(ctx, io.Discard, opts...)
}

//go:noinline
func benchmarkRoutes(work func()) {
	work()
}

//go:noinline
func benchmarkHandler(handler http.Handler, recorder http.ResponseWriter, req *http.Request) {
	handler.ServeHTTP(recorder, req)
}

func benchmarkPhase(host js.Value, phase string) func() {
	if host.Get("benchmarkGoPhase").Type() != js.TypeFunction { return func() {} }
	host.Call("benchmarkGoPhase", phase, true)
	start := time.Now()
	return func() {
		host.Call("benchmarkGoPhase", phase, false, float64(time.Since(start))/float64(time.Millisecond))
	}
}

func run(host js.Value) (reply, error) {`);
  replace('registry, err := driver.New(ctx, io.Discard,', `finishRegistry := benchmarkPhase(host, "registry")
	registry, err := benchmarkRegistry(ctx,`);
  replace('\n\tif err != nil {\n\t\tmessage := strings.ReplaceAll(err.Error(), dsn, "[database]")', '\n\tfinishRegistry()\n\tif err != nil {\n\t\tmessage := strings.ReplaceAll(err.Error(), dsn, "[database]")');
  replace('var handler http.Handler\n\tpublicRouter', 'var handler http.Handler\n\tfinishRoutes := benchmarkPhase(host, "routes")\n\tbenchmarkRoutes(func() {\n\tpublicRouter');
  replace('\n\treq := httptest.NewRequestWithContext', '\n\t})\n\tfinishRoutes()\n\treq := httptest.NewRequestWithContext');
  replace('\n\thandler.ServeHTTP(recorder, req)\n\tresponse :=', '\n\tfinishHandler := benchmarkPhase(host, "handler")\n\tbenchmarkHandler(handler, recorder, req)\n\tfinishHandler()\n\tresponse :=');
  await writeFile(entry, go);
  const buildScript = join(scratch, fixture, 'build.sh');
  let script = await readFile(buildScript, 'utf8');
  const wasmFlags = 'GOOS=js GOARCH=wasm "$go_command" -C "$source_dir" build -mod=readonly -ldflags="-s -w -buildid="';
  assert.equal(script.split(wasmFlags).length, 2, 'pinned Wasm build flags');
  script = script.replace(wasmFlags, wasmFlags.replace('-s -w', '-w'));
  if (mode) {
    const beforeWasmChanges = 'python3 - "$source_dir" "$scratch/docker-connections" "$experiment"';
    assert.equal(script.split(beforeWasmChanges).length, 2);
    script = script.replace(beforeWasmChanges, `node "$MAPI_KRATOS_SETUP_OVERLAY" "$source_dir"
CGO_ENABLED=0 "$go_command" -C "$source_dir" run -mod=readonly ./cmd/mapi-setup-cache "$source_dir"
CGO_ENABLED=0 "$go_command" -C "$source_dir" run -mod=readonly ./cmd/mapi-setup-cache "$source_dir" --verify
${beforeWasmChanges}`);
  }
  await writeFile(buildScript, script);
  execFileSync('bash', [buildScript, resolve(upstream), resolve(output)], {
    stdio: 'inherit',
    env: { ...process.env, MAPI_KRATOS_SETUP_OVERLAY: join(here, 'cache-setup-overlay.mjs') },
  });
} finally {
  await rm(scratch, { recursive: true, force: true });
}
