import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyQualification} from './load-fixture.mjs';
const raw=JSON.stringify({issue:198,passed:true,deployment:{},evidenceSha256:'a'.repeat(64)});
const hash=createHash('sha256').update(raw).digest('hex');
const issue={state:'closed',state_reason:'completed'};
const comments=[[{author_association:'OWNER',body:`Talos #198 qualification SHA-256: ${hash}`}]];
test('requires closed completed issue and exact OWNER commitment over entire file',async()=>{
 assert.equal((await verifyQualification(raw,issue,comments)).issue,198);
 for(const [r,i,c] of [[raw,{...issue,state:'open'},comments],[raw,{...issue,state_reason:'not_planned'},comments],[raw,issue,[[{...comments[0][0],author_association:'MEMBER'}]]],[raw+' ',issue,comments],[raw,issue,[]],[raw,issue,[[comments[0][0],comments[0][0]]]]]) await assert.rejects(verifyQualification(r,i,c));
});
