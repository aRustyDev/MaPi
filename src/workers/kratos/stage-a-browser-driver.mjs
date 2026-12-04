// Private, explicit synthetic staging proof. Never logs identities or secrets.
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { psqlEnvironment } from './stage-db-dsn.mjs';
import { stageAGuard, prepareSQL, cleanupSQL, sessionSQL, stageABrowserEnvironment, assertStageAAppURL, stageASession } from './stage-a-synthetic.mjs';
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';
const laneName = process.env.SYNTHETIC_STAGE_LANE;
let identityId='', email='', browser, setup=false, db;
const psql=(query)=>execFileSync('psql',['-X','-w','-qAt','-v','ON_ERROR_STOP=1'],{env:psqlEnvironment(db),input:query,encoding:'utf8',stdio:['pipe','pipe','pipe'],timeout:15000}).trim();
try {
  db=stageAGuard(process.env);
  const lane = stageALane(laneName);
  const origin = lane.scope.origin;
  const provision = loopbackOrigin(lane.ports.stockAdmin);
  const revoke = loopbackOrigin(lane.ports.revoke);
  email=`stage-a-${randomBytes(16).toString('hex')}@example.invalid`;
  const password=randomBytes(32).toString('base64url');
  const created=await fetch(provision+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email},credentials:{password:{config:{password}}}})});
  if(created.status!==201) throw Error();
  const identity=await created.json();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identity.id||'')) throw Error();
  identityId=identity.id;
  psql(prepareSQL(identityId,email,process.env.KRATOS_NETWORK_ID,process.env.KRATOS_DB_NAME,laneName));setup=true;
  const browserHostname = new URL(origin).hostname;
  const resolver = browserHostname === 'localhost' ? [] : ['--host-resolver-rules=MAP ' + browserHostname + ' 127.0.0.1'];
  browser=await chromium.launch({headless:true,env:stageABrowserEnvironment(process.env),args:resolver});
  const sessions=[];const contexts=[];const pages=[];
  for(let i=0;i<3;i++) {
    const before=psql(sessionSQL(identityId)).split('\n').filter(Boolean);
    const context=await browser.newContext({ignoreHTTPSErrors:true});contexts.push(context);
    const page=await context.newPage();pages.push(page);page.setDefaultTimeout(15000);
    const pageResult=await page.goto(origin+'/login');if(pageResult?.status()!==200) throw Error();
    await page.getByLabel('Email').fill(email);
    await page.getByTestId('zitadel-input-password').fill(password);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await page.waitForURL(origin+'/app');
    assertStageAAppURL(page.url(),laneName);
    if((await page.reload()).status()!==200) throw Error();
    assertStageAAppURL(page.url(),laneName);
    if((await stageASession(context,laneName)).status()!==200) throw Error();
    const after=psql(sessionSQL(identityId)).split('\n').filter(Boolean);
    const added=after.filter(id=>!before.includes(id));
    if(added.length!==1 || after.length!==i+1 || !/^[0-9a-f-]{36}$/i.test(added[0])) throw Error();
    sessions.push(added[0]);
  }
  const adminRevocation=await fetch(revoke+'/sessions/'+encodeURIComponent(sessions[0]),{method:'DELETE'});
  if(adminRevocation.status!==204 || (await stageASession(contexts[0],laneName)).status()!==401) throw Error();
  if((await stageASession(contexts[1],laneName)).status()!==200 || (await stageASession(contexts[2],laneName)).status()!==200) throw Error();
  const afterRevocation=psql(sessionSQL(identityId)).split('\n').filter(Boolean);
  if(afterRevocation.length!==2 || !afterRevocation.includes(sessions[1]) || !afterRevocation.includes(sessions[2])) throw Error();

  const cookie=(await contexts[1].cookies()).find(item=>item.name==='__Host-mapi_session');
  if(!cookie || (await contexts[1].request.post(origin+'/app/logout',{headers:{origin:'https://foreign.invalid'},maxRedirects:0})).status()!==403) throw Error();
  if((await stageASession(contexts[1],laneName)).status()!==200) throw Error();
  await pages[1].getByRole('button',{name:'Sign out',exact:true}).click();
  await pages[1].waitForURL(origin+'/login');
  if((await contexts[1].request.get(origin+'/app/session',{headers:{cookie:'__Host-mapi_session='+cookie.value},maxRedirects:0})).status()!==401 || (await stageASession(contexts[2],laneName)).status()!==200) throw Error();
  const remaining=psql(sessionSQL(identityId)).split('\n').filter(Boolean);
  if(remaining.length!==1 || remaining[0]!==sessions[2]) throw Error();
  console.log('PASS synthetic browser login, immediate Admin revocation, same-origin sign-out and neighboring session.');
} catch {
  console.error('Stage A synthetic browser proof failed; reconcile its synthetic identity privately.');process.exitCode=1;
} finally {
  await browser?.close().catch(()=>{});
  if(identityId) {
    let ownerRemoved=true;
    if(setup) {try {psql(cleanupSQL(identityId,email,process.env.KRATOS_NETWORK_ID));} catch {ownerRemoved=false;}}
    let deleted=false;try {deleted=(await fetch(loopbackOrigin(stageALane(laneName).ports.stockAdmin)+'/identities/'+encodeURIComponent(identityId),{method:'DELETE'})).status===204;} catch {}
    if(!ownerRemoved || !deleted) {console.error('Synthetic cleanup incomplete; reconcile privately.');process.exitCode=1;}
  }
}
