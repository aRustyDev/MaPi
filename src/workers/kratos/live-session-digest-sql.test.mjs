import assert from 'node:assert/strict';
import {liveSessionDigestSQL} from './live-session-digest-sql.mjs';
const input={database:'kratos_stage',ownerRole:'mapi_digest_owner',readerRole:'mapi_digest_reader',network:'11111111-1111-1111-1111-111111111111',project:'proj-a',organization:'org-a',schemaId:'default',generation:1,schemaVersion:1,requiredAal:'aal1'};
const text=liveSessionDigestSQL(input);
assert.match(text,/SECURITY DEFINER SET search_path=pg_catalog/);assert.match(text,/sha256\(pg_catalog.convert_to\(s.token,'UTF8'\)\)=p_digest/);assert.match(text,/REVOKE ALL ON FUNCTION .* FROM PUBLIC/);
for(const change of [{ownerRole:input.readerRole},{network:'bad'},{project:"x';DROP TABLE sessions;--"},{database:'bad;drop'},{generation:0},{schemaVersion:1.5},{requiredAal:''}])assert.throws(()=>liveSessionDigestSQL({...input,...change}));
console.log('PASS scoped digest routine installation guard');
