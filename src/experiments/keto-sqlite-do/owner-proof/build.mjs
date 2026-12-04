// Isolated experiment. Run from repository root after the existing Keto reactor build.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
const root=process.cwd(), experiment=resolve(root,'src/experiments/keto-sqlite-do');
const build=resolve(root,'.mapi/keto-sqlite-do'), work=mkdtempSync(resolve(tmpdir(),'mapi-keto-owner-proof-'));
const keto=resolve(work,'keto'), next=resolve(work,'nextgen');
mkdirSync(keto); mkdirSync(next);
cpSync(resolve(build,'candidate'),keto,{recursive:true});
const tar=resolve(work,'nextgen.tar');
execFileSync('git',['-C',resolve(root,'.mapi/nextgen'),'archive','--format=tar',`--output=${tar}`,'b0b74cd4a198428ea9b82910c217259ffc62b65c']);
execFileSync('tar',['-xf',tar,'-C',next]);
cpSync(resolve(root,'upstream/overlay'),next,{recursive:true});
execFileSync('git',['apply','--unidiff-zero',resolve(root,'upstream/audit-tracing.patch')],{cwd:next});
const api=resolve(next,'apps/api'), adapter=resolve(keto,'mapiadapter');mkdirSync(adapter);
cpSync(resolve(experiment,'owner-proof/adapter.go'),resolve(adapter,'adapter.go'));
cpSync(resolve(experiment,'owner-proof/check.go'),resolve(adapter,'check.go'));
cpSync(resolve(experiment,'owner-proof/export.go'),resolve(api,'cmd/mapi-wasm/keto_proof.go'));
for (const f of ['dialect','error','pool','with_transaction']) {const p=resolve(api,`internal/storage/dialect/sqlite/${f}.go`);writeFileSync(p,`//go:build !wasip1\n\n${readFileSync(p,'utf8')}`);}
const mount=resolve(api,'internal/api/cloudflare_wasip1.go');let content=readFileSync(mount,'utf8');const anchor='\tmux := http.NewServeMux()';if(!content.includes(anchor))throw Error('mount anchor changed');writeFileSync(mount,content.replace(anchor,`${anchor}\n configureMaPiReleaseDeployment(h, server, mux)`));
const env={...process.env,GOWORK:'off',GOTOOLCHAIN:'go1.26.9'};
execFileSync('go',['mod','edit','-require=github.com/ory/keto@v0.0.0',`-replace=github.com/ory/keto=${keto}`,`-replace=github.com/ory/keto/proto=${keto}/proto`,`-replace=github.com/ory/x=${keto}/oryx`,`-replace=github.com/sirupsen/logrus=${build}/modules/logrus`,`-replace=github.com/lib/pq=${build}/modules/pq`],{cwd:api,env,stdio:'inherit'});
const wasm=resolve(work,'combined.wasm');
execFileSync('go',['build','-mod=mod','-tags=mapi_release_deployment','-trimpath','-ldflags=-s -w','-buildmode=c-shared','-o',wasm,'./cmd/mapi-wasm'],{cwd:api,env:{...env,GOOS:'wasip1',GOARCH:'wasm',CGO_ENABLED:'0'},stdio:'inherit'});
execFileSync('node',[resolve(experiment,'owner-proof/trace.mjs')],{env:{...env,MAPI_OWNER_PROOF_WASM:wasm,MAPI_OWNER_PROOF_POLICY:resolve(keto,'contrib/rewrites-example/namespaces.keto.ts')},stdio:'inherit'});
console.log(`Proof artifact: ${wasm}`);
