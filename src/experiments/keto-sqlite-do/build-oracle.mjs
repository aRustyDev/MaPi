import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const commit = "e4393662cd2e744deeb79de77669e07b6ccf51f3";
const expected = "f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c";
const source = resolve(build, "source");
const archive = resolve(build, "source.tar.gz");
mkdirSync(build, { recursive: true });
if (!existsSync(archive)) {
  execFileSync("curl", ["-fsSL", "--retry", "3", "-o", archive,
    `https://codeload.github.com/ory/keto/tar.gz/${commit}`], { stdio: "inherit" });
}
const digest = createHash("sha256").update(readFileSync(archive)).digest("hex");
if (digest !== expected) throw new Error(`Keto source archive digest mismatch: ${digest}`);
if (!existsSync(resolve(source, ".mapi-source"))) {
  mkdirSync(source, { recursive: true });
  execFileSync("tar", ["-xzf", archive, "--strip-components=1", "-C", source], { stdio: "inherit" });
  writeFileSync(resolve(source, ".mapi-source"), `${commit}\n`);
}
const env = { ...process.env, GOWORK: "off", GOTOOLCHAIN: "go1.26.9", CGO_ENABLED: "1" };
execFileSync("go", ["build", "-mod=readonly", "-tags=sqlite", "-o", resolve(build, "keto"), "."],
  { cwd: source, env, stdio: "inherit" });
console.log(`Built Keto ${commit} in ${build}`);
