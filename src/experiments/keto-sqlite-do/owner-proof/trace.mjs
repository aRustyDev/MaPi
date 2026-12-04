import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { instantiateReactor } from './wasi.mjs';
const db=new DatabaseSync(':memory:');
db.exec('create table tuples(namespace text, object text, relation text, subject_namespace text, subject_object text, subject_relation text)');
const insert=db.prepare('insert into tuples values(?,?,?,?,?,?)');
insert.run('File','design','parents','Folder','root','');
insert.run('Folder','root','viewers','Group','staff','members');
insert.run('Group','staff','members','User','alice','');
const wasm=new WebAssembly.Module(readFileSync(process.env.MAPI_OWNER_PROOF_WASM));
const r=instantiateReactor(wasm,()=>({sql:()=>{throw Error('unexpected sql')},result:()=>{throw Error('unexpected result')},transaction:()=>{throw Error('unexpected transaction')}}),x=>process.stderr.write(x));
const policy=readFileSync(process.env.MAPI_OWNER_PROOF_POLICY,'utf8');
function check(user) {const rows=db.prepare('select * from tuples limit 101').all(); assert.ok(rows.length<=100);const tuples=rows.map(x=>({namespace:x.namespace,object:x.object,relation:x.relation,subject_set:{namespace:x.subject_namespace,object:x.subject_object,...(x.subject_relation?{relation:x.subject_relation}:{})}}));const input=new TextEncoder().encode(JSON.stringify({policy,tuples,check:{namespace:'File',object:'design',relation:'view',subject_set:{namespace:'User',object:user}}}));const p=r.keto_proof_alloc(input.length);new Uint8Array(r.memory.buffer,p,input.length).set(input);return r.keto_proof_check();}
assert.equal(check('alice'),1);assert.equal(check('bob'),0);db.prepare("delete from tuples where namespace='Group'").run();assert.equal(check('alice'),0);console.log('nested allow, unrelated deny, and post-revoke deny succeeded from fresh bounded SQLite projection');
