// Only pre-provisioned synthetic fixtures; credentials and IDs are never logged.
const uuid = v => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const token = v => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);
const fail = () => { throw new Error('Private operator fixture assertion failed'); };
const equal = (a,b) => a.length === b.length && a.every((x,i)=>x===b[i]);
const columns = ['created_at','id','schema_id','state','updated_at'];
function validate(input) {
  if (!input || !Array.isArray(input.tenants) || input.tenants.length !== 2) fail();
  for (const t of input.tenants) if (!t || typeof t.projectId !== 'string' || !t.projectId || !token(t.operator) || !Array.isArray(t.identities) || t.identities.length !== 3 || !t.identities.every(uuid) || new Set(t.identities).size !== 3 || !uuid(t.otherSchemaId) || !uuid(t.missingId) || !t.identities.includes(t.zeroSessionId) || typeof t.schemaId !== 'string' || !t.schemaId) fail();
  if (input.tenants[0].projectId === input.tenants[1].projectId || input.tenants[0].operator === input.tenants[1].operator || new Set(input.tenants.flatMap(t=>[...t.identities,t.otherSchemaId,t.missingId])).size !== 10) fail();
  return input.tenants;
}
export async function checkOperatorFixture(call, input, phase='before') {
  const tenants=validate(input); if (!['before','after'].includes(phase)) fail();
  const lanes=['primary','secondary'];
  const boundaries=[];
  for (let i=0;i<2;i++) {
    const own=tenants[i], foreign=tenants[1-i], lane=lanes[i];
    const request=(action,extra={})=>call(lane,{projectId:own.projectId,operator:own.operator,action,...extra});
    if (phase === 'after') {
      for (const id of own.identities) if ((await request('detail',{id})).status !== 'not_found') fail();
      const empty=await request('list',{limit:2,cursor:''});
      if (empty.status !== 'ok' || !Array.isArray(empty.identities) || empty.identities.length !== 0 || empty.nextCursor !== null) fail();
      continue;
    }
    let cursor='',rows=[];
    for (let page=0;page<3;page++) {
      const response=await request('list',{limit:2,cursor});
      if (response.status !== 'ok' || !Array.isArray(response.identities) || response.identities.length !== (page===0 ? 2 : 1)) fail();
      for (const item of response.identities) if (!item || !equal(Object.keys(item).sort(),columns) || item.schema_id !== own.schemaId || item.state !== 'active' || !uuid(item.id)) fail();
      rows.push(...response.identities); cursor=response.nextCursor;
      if (page===0) boundaries[i]=cursor;
      if (cursor === null) break;
      if (typeof cursor !== 'string' || !cursor || page === 2) fail();
    }
    if (!equal(rows.map(r=>r.id),own.identities) || rows[0].created_at !== rows[1].created_at) fail();
    for (const row of rows) { const detail=await request('detail',{id:row.id}); if (detail.status !== 'ok' || !detail.identity || !equal(Object.keys(detail.identity).sort(),columns) || columns.some(k=>detail.identity[k]!==row[k])) fail(); }
    for (const id of [foreign.identities[0],own.otherSchemaId,own.missingId]) if ((await request('detail',{id})).status !== 'not_found') fail();
    if ((await call(lane,{projectId:own.projectId,operator:foreign.operator,action:'list',limit:2,cursor:''})).status !== 'denied') fail();
    if ((await call(lane,{projectId:foreign.projectId,operator:own.operator,action:'detail',id:foreign.identities[0]})).status !== 'unavailable') fail();
  }
  if (phase === 'before') for (let i=0;i<2;i++) {
    const t=tenants[i];
    if ((await call(lanes[i],{projectId:t.projectId,operator:t.operator,action:'list',limit:2,cursor:boundaries[1-i]})).status !== 'invalid') fail();
  }
  return {status:'ok',phase,tenants:2};
}
