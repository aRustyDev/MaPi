import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const source = resolve(build, "source");
const candidate = resolve(build, "candidate");
rmSync(candidate, { recursive: true, force: true });
cpSync(source, candidate, { recursive: true });
mkdirSync(resolve(candidate, "cmd/mapi-keto-reactor"), { recursive: true });
cpSync(resolve(here, "reactor/main.go"), resolve(candidate, "cmd/mapi-keto-reactor/main.go"));
cpSync(resolve(here, "reactor/adapter.go"), resolve(candidate, "cmd/mapi-keto-reactor/adapter.go"));
writeFileSync(resolve(candidate, "internal/driver/config/mapi_wasip1.go"), `package config
import "github.com/ory/keto/internal/namespace"
func (k *Config) SetMemoryNamespaces(nn ...*namespace.Namespace) { k.nm = NewMemoryNamespaceManager(nn...) }
`);
writeFileSync(resolve(build, "policy.js"), `export default ${JSON.stringify(readFileSync(resolve(source, "contrib/rewrites-example/namespaces.keto.ts"), "utf8"))};\n`);
const env = { ...process.env, GOWORK: "off", GOTOOLCHAIN: "go1.26.9" };
for (const [name, version, dir] of [
  ["github.com/sirupsen/logrus", "v1.9.3", "logrus"],
  ["github.com/lib/pq", "v1.10.9", "pq"],
]) {
  const info = JSON.parse(execFileSync("go", ["mod", "download", "-json", `${name}@${version}`], { cwd: candidate, env, encoding: "utf8" }));
  const destination = resolve(build, "modules", dir);
  rmSync(destination, { recursive: true, force: true });
  cpSync(info.Dir, destination, { recursive: true });
  execFileSync("chmod", ["-R", "u+w", destination]);
  execFileSync("go", ["mod", "edit", `-replace=${name}=../modules/${dir}`], { cwd: candidate, env });
}
const logrus = resolve(build, "modules/logrus");
writeFileSync(resolve(logrus, "terminal_check_wasip1.go"), 'package logrus\n\nfunc isTerminal(int) bool { return false }\n');
const pq = resolve(build, "modules/pq/user_other.go");
writeFileSync(pq, readFileSync(pq, "utf8").replace("//go:build js || android || hurd || zos", "//go:build js || android || hurd || zos || wasip1").replace("// +build js android hurd zos", "// +build js android hurd zos wasip1"));
const jaeger = resolve(candidate, "oryx/otelx/jaeger.go");
writeFileSync(jaeger, `//go:build !wasip1\n\n${readFileSync(jaeger, "utf8")}`);
writeFileSync(resolve(candidate, "oryx/otelx/jaeger_wasip1.go"), `package otelx\n\nimport ("errors"; "go.opentelemetry.io/otel/trace")\n\nfunc SetupJaeger(*Tracer, string, *Config) (trace.Tracer, error) { return nil, errors.New("Jaeger unavailable on WASI") }\n`);
execFileSync("go", ["build", "-mod=readonly", "-buildvcs=false", "-trimpath", "-ldflags=-s -w", "-buildmode=c-shared", "-o", resolve(build, "reactor.wasm"), "./cmd/mapi-keto-reactor"], {
  cwd: candidate, env: { ...env, GOOS: "wasip1", GOARCH: "wasm", CGO_ENABLED: "0" }, stdio: "inherit",
});
console.log("Built the Keto WASI evaluator reactor.");
