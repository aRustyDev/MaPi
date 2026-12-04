import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const pin = '7fd7c2131500c3ce09006672e2aef66f9a96d9c3';
const source = resolve(process.env.TALOS_SOURCE || '.mapi/talos-upstream');
const work = resolve('.mapi/talos-poc');
const patched = resolve(work, 'source');
await mkdir(work, { recursive: true });
try { execFileSync('git', ['-C', source, 'cat-file', '-e', `${pin}^{commit}`]); }
catch {
  if (process.env.TALOS_SOURCE) throw Error('TALOS_SOURCE must contain the pinned commit');
  execFileSync('git', ['clone', 'https://github.com/ory/talos.git', source], { stdio: 'inherit' });
}
execFileSync('rm', ['-rf', patched]);
await mkdir(patched, { recursive: true });
const tar = resolve(work, 'source.tar');
execFileSync('git', ['-C', source, 'archive', '--format=tar', `--output=${tar}`, pin]);
execFileSync('tar', ['-xf', tar, '-C', patched]);
await cp('src/workers/talos/overlay', patched, { recursive: true });
const oracle = resolve(work, 'oracle');
execFileSync('rm', ['-rf', oracle]);
await mkdir(oracle, { recursive: true });
execFileSync('tar', ['-xf', tar, '-C', oracle]);
await mkdir(resolve(oracle, 'cmd/talos-sdk-probe'), { recursive: true });
await cp('src/experiments/talos-poc/sdk/main.go', resolve(oracle, 'cmd/talos-sdk-probe/main.go'));
const shared = resolve(patched, 'internal/persistence/sqlite/sqliteshared/shared.go');
let s = await readFile(shared, 'utf8');
s = s.replace('"github.com/XSAM/otelsql"', '"github.com/ory/talos/internal/cloudflarewasm"').replace('semconv "go.opentelemetry.io/otel/semconv/v1.39.0"', '').replace('_ "modernc.org/sqlite" // Pure Go SQLite driver', '');
const start = s.indexOf('func OpenDB('), end = s.indexOf('// Int32ToNullable', start);
if (start < 0 || end < 0) throw Error('pinned SQLite adapter changed');
s = s.slice(0, start) + `func OpenDB(_ string) (*sqlx.DB, error) { return sqlx.NewDb(cloudflarewasm.Open(), "sqlite"), nil }\n\nfunc WithTx(_ context.Context, _ *sqlx.DB, q *db.Queries, fn func(*db.Queries) error) error { return cloudflarewasm.Transaction(func() error { return fn(q) }) }\n\n` + s.slice(end);
await writeFile(shared, s);
const sqlcon = resolve(patched, 'oryx/sqlcon/error.go');
s = await readFile(sqlcon, 'utf8');
s = s.replace('\n\t"modernc.org/sqlite"', '').replace('if e, ok := stderrs.AsType[*sqlite.Error](err); ok {\n\t\treturn handleSqlite(e, err)\n\t}', 'var coded interface { Code() int }; if stderrs.As(err, &coded) && (coded.Code() == 2067 || coded.Code() == 1555) { return errors.WithStack(ErrUniqueViolation().WithWrap(err)) }');
await writeFile(sqlcon, s);
const sqliteErrorSource = resolve(patched, 'oryx/sqlcon/error_sqlite.go');
await writeFile(sqliteErrorSource, '//go:build !wasip1\n\n' + await readFile(sqliteErrorSource, 'utf8'));
const paginationHelper = resolve(patched, 'internal/service/pagination_helper.go');
s = await readFile(paginationHelper, 'utf8');
const scopeMarker = '\tpageSize := pagination.ValidatePageSize(reqPageSize)';
if (!s.includes(scopeMarker)) throw Error('pinned pagination helper changed');
s = s.replace(scopeMarker, '\tpagination.SetFilter(f.ActorID, int32(f.Status))\n\n' + scopeMarker);
await writeFile(paginationHelper, s);
const jaeger = resolve(patched, 'oryx/otelx/jaeger.go');
await writeFile(jaeger, '//go:build !wasip1\n\n' + await readFile(jaeger, 'utf8'));
await writeFile(resolve(patched, 'oryx/otelx/jaeger_wasip1.go'), `package otelx
import ("errors"; "go.opentelemetry.io/otel/trace")
func SetupJaeger(_ *Tracer, _ string, _ *Config) (trace.Tracer, error) { return nil, errors.New("jaeger unavailable") }
`);
const logrusDir = resolve(work, 'logrus');
execFileSync('rm', ['-rf', logrusDir]);
const env = { ...process.env, GOWORK: 'off', GOTOOLCHAIN: process.env.TALOS_GO_TOOLCHAIN || 'go1.26.9' };
const logrusModule = JSON.parse(execFileSync('go', ['mod', 'download', '-json', 'github.com/sirupsen/logrus'], { cwd: oracle, encoding: 'utf8', env }));
await cp(logrusModule.Dir, logrusDir, { recursive: true });
execFileSync('chmod', ['-R', 'u+w', logrusDir]);
await writeFile(resolve(logrusDir, 'terminal_check_wasip1.go'), 'package logrus\nfunc isTerminal(_ int) bool { return false }\n');
await writeFile(resolve(patched, 'go.mod'), (await readFile(resolve(patched, 'go.mod'), 'utf8')) + '\nreplace github.com/sirupsen/logrus => ../logrus\n');
const tracker = resolve(patched, 'internal/lastused/tracker.go');
s = await readFile(tracker, 'utf8');
s = s.replace('func New(ctx context.Context, flusher Flusher, cfg Config) *Tracker {', 'func New(ctx context.Context, flusher Flusher, cfg Config) *Tracker {\n return &Tracker{queue: make(chan entry, 1)}\n}\n\nfunc unusedNew(ctx context.Context, flusher Flusher, cfg Config) *Tracker {');
await writeFile(tracker, s);
const driver = resolve(patched, 'internal/cloudflarewasm/driver_wasip1.go');
s = await readFile(driver, 'utf8');
s = s.replace('"strconv"', '"strconv"\n "time"');
s = s.replace('case int64:', 'case time.Time:\n values = append(values, sqlValue{"", value.UTC().Format(time.RFC3339Nano)})\n case int64:');
s = s.replace('dest[i] = decoded', `if text, ok := decoded.(string); ok && (r.columns[i] == "created_at" || r.columns[i] == "updated_at" || r.columns[i] == "expires_at" || r.columns[i] == "last_used_at") {\n parsed, err := time.Parse(time.RFC3339Nano, text); if err != nil { return err }; dest[i] = parsed\n } else { dest[i] = decoded }`);
await writeFile(driver, s);
execFileSync('go', ['build', '-trimpath', '-o', resolve(work, 'talos'), '.'], { cwd: oracle, env, stdio: 'inherit' });
execFileSync('go', ['build', '-trimpath', '-o', resolve(work, 'sdk-probe'), './cmd/talos-sdk-probe'], { cwd: oracle, env, stdio: 'inherit' });
const wasm = resolve(work, 'talos.wasm');
const buildWasm = output => execFileSync('go', ['build', '-trimpath', '-ldflags=-s -w', '-buildmode=c-shared', '-o', output, './cmd/talos-wasm'], { cwd: patched, env: { ...env, GOOS: 'wasip1', GOARCH: 'wasm', CGO_ENABLED: '0' }, stdio: 'inherit' });
// The default retains the canonical Go build. The opt-in uses private paths
// on the same filesystem and publishes only after optimization and checks.
if (process.env.TALOS_BINARYEN_ARCHIVE === undefined) {
  buildWasm(wasm);
} else {
  if (process.platform !== 'darwin' || process.arch !== 'arm64') throw Error('Binaryen optimization requires macOS arm64');
  if (!process.env.TALOS_BINARYEN_ARCHIVE) throw Error('TALOS_BINARYEN_ARCHIVE must name the pinned archive');
  const archive = await readFile(resolve(process.env.TALOS_BINARYEN_ARCHIVE));
  const digest = createHash('sha256').update(archive).digest('hex');
  if (digest !== 'ad66da82ac13f163e424b1643f16c6dfcccc98b5966296b43e52d3cab04f84a8') throw Error('Binaryen archive SHA-256 mismatch');
  const temp = await mkdtemp(resolve(work, 'binaryen-'));
  try {
    const verifiedArchive = resolve(temp, 'binaryen.tar.gz');
    await writeFile(verifiedArchive, archive);
    const loaderEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('DYLD_') && !key.startsWith('LD_')));
    execFileSync('/usr/bin/tar', ['-xzf', verifiedArchive, '-C', temp], { env: loaderEnv });
    const optimizer = resolve(temp, 'binaryen-version_133/bin/wasm-opt');
    if (execFileSync(optimizer, ['--version'], { encoding: 'utf8', env: loaderEnv }).trim() !== 'wasm-opt version 133 (version_133)') throw Error('Unexpected Binaryen version');
    const raw = resolve(temp, 'talos.raw.wasm'), optimized = resolve(temp, 'talos.optimized.wasm');
    buildWasm(raw);
    execFileSync(optimizer, ['-Oz', '--enable-bulk-memory', '--enable-nontrapping-float-to-int', raw, '-o', optimized], { env: loaderEnv, stdio: 'inherit' });
    const before = await readFile(raw), after = await readFile(optimized);
    if (after.length >= before.length) throw Error('Optimized Wasm is not smaller');
    const originalModule = new WebAssembly.Module(before), optimizedModule = new WebAssembly.Module(after);
    for (const field of ['imports', 'exports']) {
      // Binaryen can deduplicate repeated imports; compare the unique interface.
      const entries = module => [...new Set(WebAssembly.Module[field](module).map(entry => JSON.stringify(entry)))].sort();
      if (JSON.stringify(entries(originalModule)) !== JSON.stringify(entries(optimizedModule))) throw Error(`Optimized Wasm ${field} changed`);
    }
    const rawDigest = createHash('sha256').update(before).digest('hex');
    const optimizedDigest = createHash('sha256').update(after).digest('hex');
    await rename(optimized, wasm);
    console.log(`Binaryen 133 optimized Talos Wasm: ${before.length} -> ${after.length} bytes; raw sha256 ${rawDigest}; optimized sha256 ${optimizedDigest}`);
  } finally { await rm(temp, { recursive: true, force: true }); }
}
const schema = await readFile(resolve(oracle, 'internal/persistence/migrations/sqlite/000001_initial_schema.up.sql'), 'utf8');
await writeFile(resolve(work, 'schema.json'), JSON.stringify(schema.split('\n').map(line => line.split('--')[0]).join('\n').split(';').map(x => x.trim()).filter(Boolean)));
console.log('Built Talos native and WASI artifacts at ' + pin);
