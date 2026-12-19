import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { eraseTripOwnerSources } from '../supabase/functions/_shared/trip-owner-erasure.js';
import { deleteCloudflareTrips, externalOwnerSubject, listCloudflareTrips, sha256Hex, verifyTripGatewaySignature }
  from '../supabase/functions/_shared/trip-storage.js';
import { inactivityNoticeBody } from '../supabase/functions/_shared/inactivity-notice-mail.mjs';
import { accountErasureCadenceDue, assertAutomaticAccountActivityHook, runAutomaticAccountErasureSchedule }
  from './run-automatic-account-erasure.mjs';
import { AUTOMATIC_ACCOUNT_ERASURE_HEADER, requireAccountAutomationRequest, runScheduledAccountErasure, runManualAccountErasure,
  MANUAL_ACCOUNT_ERASURE_CONFIRMATION, validateManualAccountErasurePayload }
  from '../supabase/functions/_shared/account-lifecycle.js';

// Execute the actual CLI body and actual signed gateway clients. Only the
// existing import seam, argv/env, log sink and fetch transport are supplied.
// No real process credentials, external HTTP, Worker or database is involved.
const cli = fs.readFileSync(new URL('../scripts/delete-trip-owner-data.mjs', import.meta.url), 'utf8')
  .replace(/^import[\s\S]*?;\r?\n/gm, '');
const ownerId = '11111111-1111-4111-8111-111111111111';
const gateway = 'https://synthetic-trip-storage.example.workers.dev';
const supabase = 'https://synthetic-trip-storage.supabase.co';
const secret = 'synthetic-shared-secret-for-local-test-only';
const routeOrder = ['intent-start', 'd1-delete', 'supabase-delete', 'd1-readback', 'supabase-readback', 'intent-complete'];

async function run({ body = [], status = 200, jsonError, firstError, failAt, confirmed = true,
  direct = false, targetUserId = ownerId, heldReadback = null,
  serviceKey = 'synthetic-service-key', intentBody = true } = {}) {
  const calls = [], logs = [];
  let bodyReads = 0;
  const fetchImpl = async (input, options) => {
    const url = new URL(input);
    assert.ok([gateway, supabase].includes(url.origin), 'Never use an external transport');
    if (url.origin === gateway) {
      assert.equal(options.method, 'POST');
      const payload = JSON.parse(options.body);
      assert.match(payload.owner_subject, /^usr_v1_/);
      assert.equal(options.body.includes(ownerId), false, 'The normal HMAC boundary excludes raw owner identity');
      assert.equal(await verifyTripGatewaySignature({ secret,
        timestamp: options.headers['X-RavRadar-Timestamp'], signature: options.headers['X-RavRadar-Signature'],
        method: options.method, pathname: url.pathname, bodyText: options.body }), true);
      if (url.pathname === '/v1/trips/delete-owner') {
        calls.push('d1-delete');
        if (failAt === 'd1-delete') throw firstError;
        return Response.json({ ok: true, deleted: 2 });
      }
      assert.equal(url.pathname, '/v1/trips/list');
      assert.equal(payload.limit, 1);
      calls.push('d1-readback');
      return Response.json({ ok: true, rows: failAt === 'd1-readback' ? [{}] : [] });
    }
    assert.equal(options.headers.apikey, serviceKey);
    assert.equal(new Headers(options.headers).get('authorization'),
      serviceKey.startsWith('sb_secret_') ? null : `Bearer ${serviceKey}`,
      'Supabase requests retain apikey and use Bearer only for legacy keys');
    if (url.pathname === '/rest/v1/rpc/record_trip_owner_erasure_intent') {
      assert.equal(options.method, 'POST');
      assert.equal(url.search, '');
      const payload = JSON.parse(options.body);
      const owner = await externalOwnerSubject({ userId: ownerId, secret });
      const completing = calls.length !== 0;
      assert.deepEqual(payload, { p_owner_subject: owner.subject, p_completed: completing });
      assert.equal(options.body.includes(ownerId), false);
      const phase = completing ? 'intent-complete' : 'intent-start';
      calls.push(phase);
      if (failAt === phase) return Response.json(true, { status: 503 });
      return Response.json(intentBody);
    }
    assert.equal(url.pathname, '/rest/v1/observations');
    assert.equal(url.searchParams.get('user_id'), `eq.${ownerId}`);
    if (options.method === 'DELETE') {
      calls.push('supabase-delete');
      assert.equal(options.headers.Prefer, 'return=minimal');
      return { ok: failAt !== 'supabase-delete', status: failAt === 'supabase-delete' ? 503 : 204 };
    }
    calls.push('supabase-readback');
    assert.equal(url.searchParams.get('select'), 'id');
    assert.equal(url.searchParams.get('limit'), '1');
    if (failAt === 'supabase-readback') throw firstError;
    return { ok: status >= 200 && status < 300, status, async json() {
      bodyReads += 1;
      if (heldReadback) { heldReadback.entered(); return await heldReadback.result; }
      if (jsonError) throw jsonError;
      return body;
    } };
  };
  const scope = {
    URL, console: { log: value => logs.push(value) }, fetch: fetchImpl, externalOwnerSubject,
    deleteCloudflareTrips: options => deleteCloudflareTrips({ ...options, fetchImpl }),
    listCloudflareTrips: options => listCloudflareTrips({ ...options, fetchImpl }),
    eraseTripOwnerSources: options => eraseTripOwnerSources({ ...options, fetchImpl }),
    process: {
      argv: ['node', 'synthetic-cli', ...(confirmed ? ['--confirm-delete-owner-data'] : [])],
      env: { TARGET_SUPABASE_USER_ID: targetUserId, TRIP_PSEUDONYM_SECRET_V1: secret,
        CLOUDFLARE_TRIP_GATEWAY_URL: gateway, TRIP_GATEWAY_SHARED_SECRET: secret,
        SUPABASE_URL: supabase, SUPABASE_SERVICE_ROLE_KEY: serviceKey },
    },
  };
  const result = await (direct
    ? scope.eraseTripOwnerSources({ userId: targetUserId, pseudonymSecret: secret,
      gatewayUrl: gateway, sharedSecret: secret, supabaseUrl: supabase, serviceKey })
    : vm.runInNewContext(`(async () => { ${cli}\n})()`, scope,
      { filename: 'actual-delete-owner-cli-with-synthetic-transport.js' }))
    .then(value => ({ ok: true, value }), error => ({ ok: false, error }));
  assert.deepEqual(calls, routeOrder.slice(0, calls.length), 'Preserve actual deletion/readback order; never retry');
  if (!result.ok) assert.deepEqual(logs, [], 'Failure cannot declare verified deletion');
  return { ...result, calls, logs, bodyReads };
}

test('actual CLI declares verified deletion only after an empty array readback', async () => {
  const result = await run();
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.calls, routeOrder);
  assert.equal(result.bodyReads, 1);
  assert.equal(result.logs.length, 1);
  assert.match(result.logs[0], /slettet og verificeret/);
  assert.equal(result.logs[0].includes(ownerId), false);
  assert.equal(result.logs[0].includes(secret), false);
});

for (const [name, serviceKey] of [
  ['opaque secret key', 'sb_secret_SYNTHETIC_ONLY_NOT_A_REAL_CREDENTIAL'],
  ['legacy service-role JWT', 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.SYNTHETIC_ONLY'],
]) {
  test(`actual CLI preserves both Supabase request headers for ${name}`, async () => {
    const result = await run({ serviceKey });
    assert.equal(result.ok, true, result.error?.message);
    assert.deepEqual(result.calls, routeOrder);
    assert.equal(result.bodyReads, 1);
    assert.equal(result.logs.length, 1);
    assert.match(result.logs[0], /slettet og verificeret/);
    assert.equal(result.logs[0].includes(serviceKey), false);
  });
}

for (const [name, body] of [
  ['empty object', {}], ['error object', { error: 'synthetic-readback-failure' }],
  ['array-like object', { length: 0 }], ['empty string', ''], ['number', 0], ['boolean', false],
  ['null', null], ['nonempty array', [{ id: 'synthetic-remaining' }]],
]) {
  test(`actual CLI refuses ${name} as proof of empty owner storage`, async () => {
    const result = await run({ body });
    assert.equal(result.ok, false, `${name} must not produce verified-deletion success`);
    assert.equal(result.logs.length, 0);
    assert.deepEqual(result.calls, routeOrder.slice(0, -1));
  });
}

test('HTTP failure stops before parsing even an apparently empty readback', async () => {
  const result = await run({ status: 503 });
  assert.equal(result.ok, false);
  assert.equal(result.bodyReads, 0);
  assert.match(result.error.message, /Supabase-verifikationen/);
});

test('malformed JSON preserves its first error and never reports success', async () => {
  const error = new SyntaxError('synthetic-malformed-json');
  const result = await run({ jsonError: error });
  assert.equal(result.ok, false);
  assert.equal(result.error, error);
  assert.equal(result.bodyReads, 1);
});

for (const failAt of routeOrder) {
  test(`failure at ${failAt} stops all later operations`, async () => {
    const error = new Error('synthetic-first-transport-error');
    const result = await run({ failAt, firstError: error });
    assert.equal(result.ok, false);
    assert.equal(result.calls.length, routeOrder.indexOf(failAt) + 1);
    if (failAt === 'd1-delete' || failAt === 'supabase-readback') assert.equal(result.error, error);
  });
}

test('a non-boolean intent receipt stops before any trip storage is touched', async () => {
  const result = await run({ intentBody: { ok: true } });
  assert.equal(result.ok, false);
  assert.deepEqual(result.calls, ['intent-start']);
});

test('missing explicit CLI confirmation reaches no transport', async () => {
  const result = await run({ confirmed: false });
  assert.equal(result.ok, false);
  assert.match(result.error.message, /eksplicitte flag/);
  assert.equal(result.calls.length, 0);
});

test('shared server erasure returns only the acknowledged trip-stage receipt', async () => {
  const result = await run({ direct: true });
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.calls, routeOrder);
  assert.deepEqual(result.logs, []);
  assert.deepEqual(result.value, { deletedFromD1: 2, d1DeleteAcknowledged: true,
    d1GuardedListEmpty: true, supabaseListEmpty: true });
  assert.equal(Object.isFrozen(result.value), true);
  assert.equal(JSON.stringify(result.value).includes(ownerId), false);
  assert.equal(JSON.stringify(result.value).includes(secret), false);
});

for (const failAt of ['d1-delete', 'supabase-readback']) {
  for (const firstError of [0, null]) {
    test(`shared server erasure preserves raw ${firstError} at ${failAt}`, async () => {
      const result = await run({ direct: true, failAt, firstError });
      assert.equal(result.ok, false);
      assert.equal(result.error, firstError);
      assert.equal(result.value, undefined);
      assert.equal(result.calls.length, routeOrder.indexOf(failAt) + 1);
    });
  }
}

test('shared server erasure rejects invalid owner before any transport', async () => {
  const result = await run({ direct: true, targetUserId: 'not-an-owner-uuid' });
  assert.equal(result.ok, false);
  assert.match(result.error.message, /TARGET_SUPABASE_USER_ID er ugyldigt/);
  assert.deepEqual(result.calls, []);
});

test('shared server erasure waits for actual Supabase body before any receipt', async () => {
  let entered, resolveReadback;
  const started = new Promise(resolve => { entered = resolve; });
  const readback = new Promise(resolve => { resolveReadback = resolve; });
  let settled = false;
  const pending = run({ direct: true, heldReadback: { entered, result: readback } })
    .finally(() => { settled = true; });
  try {
    await started;
    assert.equal(settled, false);
    resolveReadback([]);
    const result = await pending;
    assert.equal(result.ok, true);
    assert.equal(result.value.supabaseListEmpty, true);
    assert.deepEqual(result.calls, routeOrder);
  } finally {
    resolveReadback([]);
    await pending;
  }
});

// Actual thin controller and signed D1 client, with only their HTTP/env seam
// synthetic. These cases are not PG, GoTrue, Worker or production acceptance.
const lifecycleTarget='22222222-2222-4222-8222-222222222222', lifecycleOperation='33333333-3333-4333-8333-333333333333';
const lifecycleAttempt='44444444-4444-4444-8444-444444444444', lifecycleNext='55555555-5555-4555-8555-555555555555';
const nativeGeneration='2026-11-16T19:00:00.123456789Z';
const erasureServiceKey='sb_secret_synthetic_service_key_for_account_fixture';
async function lifecycleFixture(options={}) {
  const subject=(await externalOwnerSubject({userId:lifecycleTarget,secret})).subject;
  const testEmail = 'inactive@example.invalid';
  const workItem = { noticeId: lifecycleOperation, targetUserId: lifecycleTarget, actorId: ownerId, revision: '7',
    authUserCreatedAt: nativeGeneration, recipientDigest: await sha256Hex(JSON.stringify(inactivityNoticeBody(testEmail))),
    kind: options.resumeAuto ? 'RESUME' : 'STAGE' };
  const mode = options.automatic ? 'AUTOMATIC_INACTIVITY' : 'MANUAL_OWNER';
  const row={operationId:lifecycleOperation,targetUserId:lifecycleTarget,mode,state:'PREPARED',holdReason:null,
    pgStageCommitted:false,pgRowsRemoved:0,authAbsent:false,d1Acknowledged:false,d1DeletedCount:null,complete:false,
    authAttemptId:null,authUserCreatedAt:null,d1OwnerSubject:null,...options.row};
  const used=new Set(row.authAttemptId?[row.authAttemptId]:[]),calls=[];
  let present=options.initialAbsent!==true, deletes=0, claimLost=options.claimReplyLost, stageLost=options.stageReplyLost;
  const publicRow=()=>Object.fromEntries(Object.entries(row).filter(([key])=>!['authAttemptId','authUserCreatedAt','d1OwnerSubject'].includes(key)));
  const response=(data,status=200)=>Response.json(data,{status});
  const fetchImpl=async(input,init)=>{
    const url=new URL(input),body=init.body?JSON.parse(init.body):null;
    assert.ok([gateway,supabase].includes(url.origin),'No real transport');
    assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');
    if(url.origin===gateway){
      calls.push('d1');assert.equal(url.pathname,'/v1/trips/delete-owner');assert.equal(body.owner_subject,subject);
      assert.equal(JSON.stringify(body).includes(lifecycleTarget),false);
      assert.equal(await verifyTripGatewaySignature({secret,timestamp:init.headers['X-RavRadar-Timestamp'],
        signature:init.headers['X-RavRadar-Signature'],method:'POST',pathname:url.pathname,bodyText:init.body}),true);
      return response(options.d1Failure?{ok:false,deleted:2}:{ok:true,deleted:options.badCount??2});
    }
    if(url.pathname.startsWith('/rest/v1/rpc/')){
      const name=url.pathname.split('/').at(-1);calls.push(name);
      const isOwner=['prepare_account_erasure','get_account_erasure_status','stage_account_erasure_pg','list_account_erasure_operations'].includes(name);
      const headers=new Headers(init.headers);
      assert.equal(headers.get('apikey'),isOwner?'fixture-anon':erasureServiceKey);
      assert.equal(headers.get('authorization'),isOwner?'Bearer fixture-owner':null);
      if(name==='list_account_erasure_operations'){
        assert.deepEqual(body,{p_after:options.listCursor??null});
        if(options.ownerDenied)return response({message:'ACCOUNT_ERASURE_OWNER_REQUIRED'},403);
        return response(options.listResponse??{scope:'own-account-erasure-operations',rows:[publicRow()],truncated:false});
      }
      if(name==='list_account_automatic_erasure_work'){
        assert.deepEqual(body, {});
        return response({scope:'account-automatic-erasure-work',rows:options.noDueWork ? [] : options.duplicateDue ? [workItem,workItem] : [workItem]});
      }
      if(name==='stage_account_automatic_erasure'){
        assert.deepEqual(body,{p_notice:workItem.noticeId,p_revision:workItem.revision,
          p_auth_user_created_at:workItem.authUserCreatedAt,p_recipient_digest:workItem.recipientDigest});
        if(options.autoStageRefused)return response({message:'ACCOUNT_INACTIVITY_NOT_ELIGIBLE'},409);
        Object.assign(row,{state:'PG_STAGED_AUTH_PENDING',pgStageCommitted:true,pgRowsRemoved:3});
        if(stageLost){stageLost=false;throw new Error('unknown-auto-stage-reply');}
        return response({...row});
      }
      assert.equal(body.p_operation,lifecycleOperation);
      if(!isOwner)assert.equal(body.p_actor,ownerId);
      if(name==='get_account_erasure_service_status'){
        if(options.missingSchema)return response({code:'PGRST202'},404);
        if(options.ownerDenied)return response({message:'ACCOUNT_ERASURE_OWNER_REQUIRED'},403);
        if(options.oversizeStatus)return response({...row,unexpected:'x'.repeat(8193)});
        if(options.driftAfterStage&&row.pgStageCommitted)return response({...row,targetUserId:'66666666-6666-4666-8666-666666666666'});
        return response(options.badStatus?{...row,unexpected:'PRIVATE_SENTINEL'}:{...row});
      }
      if(name==='prepare_account_erasure'){assert.equal(body.p_target,lifecycleTarget);return response(publicRow());}
      if(name==='get_account_erasure_status')return response(publicRow());
      if(name==='stage_account_erasure_pg'){
        assert.equal(body.p_confirmation,'STAGE-MANUAL-ACCOUNT-PG-ERASURE');
        if(options.stageHold){Object.assign(row,{state:'HOLD_ACTIVITY_CHANGED',holdReason:'ACTIVITY_CHANGED'});return response(publicRow());}
        if(!options.stageNoCommit)Object.assign(row,{state:'PG_STAGED_AUTH_PENDING',pgStageCommitted:true,pgRowsRemoved:3});
        if(stageLost||options.stageNoCommit){stageLost=false;throw new Error('unknown-stage-reply');}
        return response(publicRow());
      }
      if(name==='claim_account_erasure_auth'){
        assert.equal(body.p_d1_subject,subject);assert.equal(body.p_auth_user_created_at,nativeGeneration);
        if(used.has(body.p_attempt))return response({...row,shouldIssueDelete:false});
        if(body.p_previous_attempt!==row.authAttemptId)return response({message:'ACCOUNT_ERASURE_ATTEMPT_CAS_CONFLICT'},409);
        used.add(body.p_attempt);Object.assign(row,{state:'AUTH_ATTEMPTED',authAttemptId:body.p_attempt,
          authUserCreatedAt:body.p_auth_user_created_at,d1OwnerSubject:subject,holdReason:null});
        if(claimLost){claimLost=false;throw new Error('unknown-claim-reply');}
        return response({...row,shouldIssueDelete:true});
      }
      if(name==='acknowledge_account_erasure_auth_absent'){
        assert.equal(present,false);assert.equal(body.p_previous_attempt,row.authAttemptId);assert.equal(body.p_d1_subject,subject);
        Object.assign(row,{state:'AUTH_ABSENT_D1_PENDING',authAbsent:true,authAttemptId:body.p_attempt,d1OwnerSubject:subject,holdReason:null});
        if(options.authAckLost)throw new Error('unknown-auth-ack-reply');
        return response({...row});
      }
      assert.equal(name,'acknowledge_account_erasure_d1');assert.equal(row.authAbsent,true);
      assert.equal(body.p_attempt,row.authAttemptId);assert.equal(body.p_d1_subject,subject);assert.equal(body.p_deleted_count,2);
      if(options.d1AckNoCommit)throw new Error('unknown-d1-ack-not-committed');
      Object.assign(row,{state:'COMPLETE',complete:true,d1Acknowledged:true,d1DeletedCount:2,holdReason:null});
      if(options.d1AckLost)throw new Error('unknown-d1-ack-reply');
      return response({...row});
    }
    assert.equal(url.pathname,'/auth/v1/admin/users/'+lifecycleTarget);
    if(init.method==='DELETE'){
      calls.push('auth-delete');deletes++;assert.deepEqual(body,{should_soft_delete:false});
      if(!options.deleteLeavesPresent)present=false;
      if(options.deleteReplyLost)throw new Error('unknown-native-delete-reply');
      return response({});
    }
    calls.push('auth-get');assert.equal(init.method,'GET');
    if(options.adminFailure)return response({code:options.adminFailure,error_code:'unavailable'},options.adminFailure);
    if(present)return response({id:options.wrongTarget?ownerId:lifecycleTarget,created_at:options.changedGeneration??nativeGeneration,
      email:options.changedContact || options.changeAfterStage && row.pgStageCommitted ? 'other@example.invalid' : testEmail});
    return response(options.false404?{error:'missing-route'}:{code:404,error_code:'user_not_found',msg:'User not found'},404);
  };
  const env={SUPABASE_URL:supabase,SUPABASE_ANON_KEY:'fixture-anon',SUPABASE_SERVICE_ROLE_KEY:erasureServiceKey,
    SUPABASE_SECRET_KEYS:JSON.stringify({default:erasureServiceKey}),
    TRIP_STORAGE_MODE:options.mode??'d1',TRIP_PSEUDONYM_SECRET_V1:secret,CLOUDFLARE_TRIP_GATEWAY_URL:gateway,TRIP_GATEWAY_SHARED_SECRET:secret};
  if(options.listOnly)for(const key of Object.keys(env))if(!['SUPABASE_URL','SUPABASE_ANON_KEY'].includes(key))delete env[key];
  async function invoke(payload={operation:'account-erasure-resume',operationId:lifecycleOperation,attemptId:lifecycleAttempt,
    confirmation:MANUAL_ACCOUNT_ERASURE_CONFIRMATION}){
    const savedFetch=globalThis.fetch,savedDeno=globalThis.Deno;globalThis.fetch=fetchImpl;globalThis.Deno={env:{get:name=>env[name]}};
    try{
      if(options.automatic){
        const headers={[AUTOMATIC_ACCOUNT_ERASURE_HEADER]:'schedule-v1',
          apikey:options.invalidServiceKey?'x'.repeat(erasureServiceKey.length):erasureServiceKey};
        if(options.browserOrigin)headers.origin='https://ravradar.dk';
        const request=new Request(supabase+'/functions/v1/trip-log',{method:'POST',headers});
        return {ok:true,value:await runScheduledAccountErasure(request)};
      }
      return {ok:true,value:await runManualAccountErasure(new Request(supabase+'/functions/v1/trip-log',{
        method:'POST',headers:{authorization:'Bearer fixture-owner'}}),ownerId,payload)};
    }
    catch(error){return {ok:false,error};}
    finally{globalThis.fetch=savedFetch;if(savedDeno===undefined)delete globalThis.Deno;else globalThis.Deno=savedDeno;}
  }
  return {row,calls,invoke,subject,deletes:()=>deletes};
}
test('actual account controller requires PG, qualified native absence and physical D1 ACK before durable COMPLETE',async()=>{
  const f=await lifecycleFixture({deleteReplyLost:true,d1AckLost:true,stageReplyLost:true}),r=await f.invoke();
  assert.equal(r.ok,true,r.error?.code);assert.equal(r.value.complete,true);assert.equal(f.deletes(),1);
  assert.deepEqual(f.calls.filter(x=>['auth-delete','d1','acknowledge_account_erasure_d1'].includes(x)),
    ['auth-delete','d1','acknowledge_account_erasure_d1']);
  assert.ok(f.calls.indexOf('stage_account_erasure_pg')<f.calls.indexOf('auth-delete'));
  for(const key of ['authAttemptId','authUserCreatedAt','d1OwnerSubject'])assert.equal(Object.hasOwn(r.value,key),false);
  assert.equal(JSON.stringify(r.value).includes(nativeGeneration),false);
});
test('automatic erasure stages a qualified notice before shared Auth and signed D1 deletion', async () => {
  const f = await lifecycleFixture({automatic:true,stageReplyLost:true,deleteReplyLost:true,d1AckLost:true});
  const outcome = await f.invoke();
  assert.deepEqual(outcome.value,{selected:1,completed:1,pending:0,failed:0});
  assert.equal(f.deletes(),1);
  assert.deepEqual(f.calls,[
    'list_account_automatic_erasure_work','auth-get','stage_account_automatic_erasure','get_account_erasure_service_status',
    'auth-get','claim_account_erasure_auth','auth-delete','auth-get','acknowledge_account_erasure_auth_absent',
    'd1','acknowledge_account_erasure_d1','get_account_erasure_service_status',
  ]);
});
test('automatic erasure resumes a committed operation without staging a second time', async () => {
  const f = await lifecycleFixture({automatic:true,resumeAuto:true,row:{state:'PG_STAGED_AUTH_PENDING',pgStageCommitted:true}});
  assert.equal((await f.invoke()).value.completed,1);
  assert.equal(f.calls.includes('stage_account_automatic_erasure'), false);
});
for (const options of [{changedContact:true},{changeAfterStage:true},{autoStageRefused:true}]) {
  test('automatic erasure stops on stale notice authority: '+JSON.stringify(options), async () => {
    const f = await lifecycleFixture({automatic:true,...options});
    assert.deepEqual((await f.invoke()).value,{selected:1,completed:0,pending:0,failed:1});
    assert.equal(f.deletes(),0);
    assert.equal(f.calls.includes('d1'),false);
    assert.equal(f.calls.includes('stage_account_automatic_erasure'), !options.changedContact);
  });
}
test('automatic dispatcher accepts an empty due list and rejects duplicate authority before mutation', async () => {
  const dry = await lifecycleFixture({automatic:true,noDueWork:true});
  assert.deepEqual((await dry.invoke()).value,{selected:0,completed:0,pending:0,failed:0});
  const duplicate = await lifecycleFixture({automatic:true,duplicateDue:true});
  assert.equal((await duplicate.invoke()).ok,false);
  assert.deepEqual(duplicate.calls,['list_account_automatic_erasure_work']);
});
test('scheduled account erasure refuses browser calls and unknown secrets before any lookup', async () => {
  for(const options of [{browserOrigin:true},{invalidServiceKey:true}]){
    const f=await lifecycleFixture({automatic:true,...options}),result=await f.invoke();
    assert.equal(result.error?.code,'ACCOUNT_ERASURE_SCHEDULE_FORBIDDEN');
    assert.deepEqual(f.calls,[]);
  }
});

const cadenceEnv = {
  GITHUB_REPOSITORY: 'jakobjorgensen82-commits/RavRadar', GITHUB_REPOSITORY_ID: '1306858343',
  GITHUB_REF: 'refs/heads/main', GITHUB_EVENT_NAME: 'workflow_run', GITHUB_RUN_ATTEMPT: '1',
  GITHUB_JOB: 'account-erasure', GITHUB_RUN_ID: '308', GITHUB_SHA: 'a'.repeat(40),
  GITHUB_WORKFLOW_REF: 'jakobjorgensen82-commits/RavRadar/.github/workflows/process-due-account-erasures.yml@refs/heads/main',
};
const noticeStep = 'Send or reconcile a bounded batch of account notices';
const erasureStep = 'Process a bounded batch of due account erasures';

function accountCadenceFixture(minute = 19) {
  const slot = '2026-12-07T12:' + String(minute).padStart(2, '0');
  const now = Date.parse(slot + ':00Z') + 65_000;
  const repository = { id: 1306858343, full_name: cadenceEnv.GITHUB_REPOSITORY };
  const owned = { repository, head_repository: repository, head_branch: 'main', head_sha: cadenceEnv.GITHUB_SHA, run_attempt: 1 };
  const current = { ...owned, id: 308, workflow_id: 433625860, event: 'workflow_run', status: 'in_progress',
    path: '.github/workflows/process-due-account-erasures.yml', created_at: slot + ':40Z' };
  const owner = { ...owned, id: 307, workflow_id: 368678463, event: 'workflow_dispatch', status: 'completed', conclusion: 'success',
    path: '.github/workflows/watch-missed-weather-schedule.yml', display_title: 'Guard external RavRadar weather cadence',
    actor: { id: 307218967 }, triggering_actor: { id: 307218967 }, created_at: slot + ':10Z' };
  const dispatch = { id: 501, run_id: 307, name: 'dispatch', head_branch: 'main', head_sha: owner.head_sha,
    run_attempt: 1, status: 'completed', conclusion: 'success', steps: [{
      name: 'Dispatch one ordinary current-weather run', status: 'completed', conclusion: 'success',
      started_at: slot + ':31Z', completed_at: slot + ':32Z',
    }] };
  const event = { repository, action: 'completed', workflow_run: structuredClone(owner) };
  const prior = { ...current, id: 306, event: 'schedule', status: 'completed', conclusion: 'failure',
    created_at: '2026-12-07T07:47:01Z' };
  const priorJob = { id: 500, run_id: 306, name: 'account-erasure', head_branch: 'main', head_sha: prior.head_sha,
    run_attempt: 1, status: 'completed', conclusion: 'failure', steps: [{
      name: 'Require the configured Auth activity hook before account automation', status: 'completed', conclusion: 'failure',
      started_at: '2026-12-07T09:10:01Z', completed_at: '2026-12-07T09:10:02Z',
    }] };
  const priorJobs = [priorJob];
  const calls = [];
  const runs = { total_count: 1, workflow_runs: [current] };
  const readMetadata = async route => {
    const root = '/repos/' + cadenceEnv.GITHUB_REPOSITORY + '/actions/';
    calls.push(route);
    if (route === root + 'runs/307') return owner;
    if (route === root + 'runs/307/attempts/1/jobs?per_page=100') return { total_count: 1, jobs: [dispatch] };
    if (route === root + 'workflows/433625860/runs?branch=main&created=%3E%3D2026-12-07T00%3A00%3A00.000Z&per_page=100') return runs;
    if (route === root + 'runs/306/attempts/1/jobs?per_page=100') return { total_count: priorJobs.length, jobs: priorJobs };
    assert.fail('unexpected GitHub metadata request: ' + route);
  };
  return { calls, current, owner, event, dispatch, runs, prior, priorJob, priorJobs, check: () => accountErasureCadenceDue({
    env: cadenceEnv, event, readMetadata, now,
  }), addPrior() {
    runs.total_count++;
    runs.workflow_runs.push(prior);
  } };
}

test('ordinary external cadence admits only the owned completed watchdog dispatch in the current UTC slot', async () => {
  const first = accountCadenceFixture();
  assert.equal(await first.check(), true);
  assert.equal(first.calls.length, 3);
  for (const minute of [20, 39, 40]) {
    const reserve = accountCadenceFixture(minute);
    assert.equal(await reserve.check(), true);
    assert.equal(reserve.calls.length, 3);
    reserve.dispatch.conclusion = 'skipped';
    reserve.dispatch.steps = [];
    assert.equal(await reserve.check(), false);
  }
  for (const minute of [38, 41]) {
    const denied = accountCadenceFixture(minute);
    assert.equal(await denied.check(), false);
    assert.deepEqual(denied.calls, []);
  }
  const minimalEvent = accountCadenceFixture();
  delete minimalEvent.event.workflow_run.triggering_actor;
  assert.equal(await minimalEvent.check(), true);
  minimalEvent.owner.triggering_actor.id = 99;
  await assert.rejects(minimalEvent.check(), /ACCOUNT_ERASURE_CADENCE_PARENT/);
  for (const change of [{ actor: { id: 99 } }, { triggering_actor: { id: 99 } }, { run_attempt: 2 },
    { display_title: 'Owner weather request' }, { head_repository: { id: 12 } }, { workflow_id: 1 },
    { created_at: '2026-12-07T12:21:00Z' }, { created_at: '2026-12-07T04:19:00Z' },
    { created_at: '2026-12-06T20:19:00Z' }]) {
    const denied = accountCadenceFixture();
    Object.assign(denied.event.workflow_run, change);
    assert.equal(await denied.check(), false);
    assert.deepEqual(denied.calls, []);
  }
  const altered = accountCadenceFixture();
  altered.owner.head_sha = 'b'.repeat(40);
  await assert.rejects(altered.check(), /ACCOUNT_ERASURE_CADENCE_PARENT/);
  const dry = accountCadenceFixture();
  dry.dispatch.conclusion = 'skipped';
  dry.dispatch.steps = [];
  assert.equal(await dry.check(), false);
  assert.equal(dry.calls.length, 2);
  const noDispatch = accountCadenceFixture();
  noDispatch.dispatch.steps[0].conclusion = 'skipped';
  assert.equal(await noDispatch.check(), false);
});

test('daily account cadence refuses duplicate Edge work or uncertain inventory and allows known prewrite stops', async () => {
  const prewrite = accountCadenceFixture();
  prewrite.addPrior();
  assert.equal(await prewrite.check(), true);
  const skipped = accountCadenceFixture();
  skipped.addPrior();
  skipped.prior.conclusion = 'skipped';
  skipped.priorJob.conclusion = 'skipped';
  skipped.priorJob.steps = [];
  assert.equal(await skipped.check(), true);
  skipped.priorJobs.length = 0;
  assert.equal(await skipped.check(), true);
  for (const name of [noticeStep, erasureStep]) {
    const ran = accountCadenceFixture(name === noticeStep ? 39 : 40);
    ran.addPrior();
    ran.priorJob.steps.push({
      name, status: 'completed', conclusion: 'failure', started_at: '2026-12-07T09:10:03Z',
    });
    assert.equal(await ran.check(), false);
    ran.priorJob.steps.at(-1).started_at = null;
    await assert.rejects(ran.check(), /ACCOUNT_ERASURE_CADENCE_STEP/);
  }
  const partial = accountCadenceFixture();
  partial.addPrior();
  partial.priorJob.steps = [];
  await assert.rejects(partial.check(), /ACCOUNT_ERASURE_CADENCE_STEP/);
  const truncated = accountCadenceFixture();
  truncated.runs.total_count++;
  await assert.rejects(truncated.check(), /ACCOUNT_ERASURE_CADENCE_INVENTORY/);
  const changed = accountCadenceFixture();
  changed.current.head_sha = 'c'.repeat(40);
  await assert.rejects(changed.check(), /ACCOUNT_ERASURE_CADENCE_CURRENT/);
});

test('only the scheduled runner sends one fixed request and checks the private receipt', async () => {
  const productionOrigin = 'https://afqhhdrkjfjtpadntdzo.supabase.co';
  const env={
    ...cadenceEnv, RAVRADAR_ACCOUNT_CADENCE_DUE: 'true',
    SUPABASE_URL:productionOrigin,SUPABASE_SERVICE_ROLE_KEY:erasureServiceKey,
  };
  const reply={selected:2,completed:1,pending:1,failed:0};
  const transport=async (url, init)=>{
    assert.equal(url,productionOrigin+'/functions/v1/trip-log');
    assert.equal(init.method,'POST');
    assert.equal(init.redirect,'error');
    assert.equal(init.headers[AUTOMATIC_ACCOUNT_ERASURE_HEADER], 'schedule-v1');
    assert.equal(init.headers.apikey,erasureServiceKey);
    assert.equal(init.headers.Authorization,undefined);
    return Response.json(reply);
  };
  assert.deepEqual(await runAutomaticAccountErasureSchedule(env,transport),reply);
  const neverContact=()=>assert.fail('unexpected private request');
  await assert.rejects(runAutomaticAccountErasureSchedule({...env,GITHUB_EVENT_NAME:'workflow_dispatch'},neverContact),/SCHEDULE_REQUIRED/);
  await assert.rejects(runAutomaticAccountErasureSchedule({...env,GITHUB_EVENT_NAME:'schedule'},neverContact),/SCHEDULE_REQUIRED/);
  await assert.rejects(runAutomaticAccountErasureSchedule({...env,RAVRADAR_ACCOUNT_CADENCE_DUE:'false'},neverContact),/CADENCE_REQUIRED/);
  await assert.rejects(runAutomaticAccountErasureSchedule({...env,GITHUB_JOB:'different-job'},neverContact),/SCHEDULE_REQUIRED/);
  await assert.rejects(runAutomaticAccountErasureSchedule({...env,SUPABASE_URL:'https://supabase.co.example.invalid'},neverContact),/TARGET_INVALID/);
  for (const kind of ['schedule-v1', 'notice-v1']) {
    await assert.rejects(
      runAutomaticAccountErasureSchedule({...env, SUPABASE_URL:supabase}, neverContact, kind),
      /ACCOUNT_ERASURE_TARGET_INVALID/,
    );
  }
  let queries=0;
  await assert.rejects(runAutomaticAccountErasureSchedule(env,async()=>{queries++;throw new Error('synthetic transport loss');}),/OUTCOME_UNKNOWN/);
  assert.equal(queries,1);
  await assert.rejects(runAutomaticAccountErasureSchedule(env,async()=>Response.json({}, {status:403})),
    /ACCOUNT_ERASURE_ACCESS_REJECTED/);
  await assert.rejects(runAutomaticAccountErasureSchedule(env,async()=>Response.json({...reply,extra:1})),/RESPONSE_INVALID/);
});

test('scheduled account requests match the reserved modern or legacy credential exactly', async () => {
  const previousDeno = globalThis.Deno;
  const legacy = 'synthetic-legacy-service-role-test-key-only';
  const secondary = 'sb_secret_synthetic_secondary_key_for_test_only';
  const env = {
    SUPABASE_SERVICE_ROLE_KEY: legacy,
    SUPABASE_SECRET_KEYS: JSON.stringify({default: erasureServiceKey, secondary}),
  };
  globalThis.Deno = {env: {get: name => env[name]}};
  const request = (kind, headers, body) => new Request(supabase + '/functions/v1/trip-log', {
    method: 'POST', headers: {[AUTOMATIC_ACCOUNT_ERASURE_HEADER]: kind, ...headers}, body, duplex: 'half',
  });
  try {
    for (const kind of ['notice-v1', 'schedule-v1']) {
      await requireAccountAutomationRequest(request(kind, {apikey: erasureServiceKey}), kind);
      await requireAccountAutomationRequest(request(kind, {authorization: 'Bearer ' + legacy}), kind);
      const emptyStream = new ReadableStream({ start(controller) { controller.close(); } });
      const edgeRequest = request(kind, {apikey: erasureServiceKey}, emptyStream);
      assert.notEqual(edgeRequest.body, null);
      await requireAccountAutomationRequest(edgeRequest, kind);
      await assert.rejects(requireAccountAutomationRequest(edgeRequest, kind), /ACCOUNT_ERASURE_SCHEDULE_FORBIDDEN/);
      await assert.rejects(requireAccountAutomationRequest(request(kind, {apikey: secondary}), kind),
        /ACCOUNT_ERASURE_SCHEDULE_FORBIDDEN/);
      await assert.rejects(requireAccountAutomationRequest(request(kind, {apikey: erasureServiceKey}, '{}'), kind),
        /ACCOUNT_ERASURE_SCHEDULE_FORBIDDEN/);
    }
    let streamCancelled = false;
    const stalledStream = new ReadableStream({ cancel() { streamCancelled = true; } });
    await assert.rejects(
      requireAccountAutomationRequest(request('notice-v1', {apikey: erasureServiceKey}, stalledStream), 'notice-v1'),
      /ACCOUNT_ERASURE_SCHEDULE_FORBIDDEN/,
    );
    assert.equal(streamCancelled, true);
    env.SUPABASE_SECRET_KEYS = '{invalid';
    await assert.rejects(requireAccountAutomationRequest(request('notice-v1', {apikey: erasureServiceKey}), 'notice-v1'),
      /ACCOUNT_ERASURE_SCHEDULE_FORBIDDEN/);
  } finally { globalThis.Deno = previousDeno; }
});

test('the scheduled login check reads only the expected Auth configuration and refuses changes', async () => {
  const env = {
    ...cadenceEnv, RAVRADAR_ACCOUNT_CADENCE_DUE: 'true',
    SUPABASE_ACCOUNT_HOOK_READ_TOKEN: 'test-hook-read-token',
    SUPABASE_ACCESS_TOKEN: 'unused-deployment-token',
  };
  const uri = 'pg-functions://postgres/public/account_native_activity_token_hook';
  const checks = [];
  const config = (enabled, hook) => async (url, init) => {
    checks.push({ url, method: init.method, body: init.body, authorization: init.headers.Authorization });
    return Response.json({
      hook_custom_access_token_enabled: enabled,
      hook_custom_access_token_uri: hook,
    });
  };
  await assertAutomaticAccountActivityHook(env, config(true, uri));
  assert.deepEqual(checks, [{
    url: 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/config/auth',
    method: 'GET',
    body: undefined,
    authorization: 'Bearer test-hook-read-token',
  }]);
  await assert.rejects(assertAutomaticAccountActivityHook({...env, SUPABASE_ACCOUNT_HOOK_READ_TOKEN:undefined}, () => assert.fail('deployment token must not be used')), /ACTIVITY_HOOK_UNVERIFIED/);
  await assert.rejects(assertAutomaticAccountActivityHook(env, config(false, uri)), /ACTIVITY_HOOK_UNVERIFIED/);
  await assert.rejects(assertAutomaticAccountActivityHook(env, config(true, uri + '_different')), /ACTIVITY_HOOK_UNVERIFIED/);
  await assert.rejects(assertAutomaticAccountActivityHook(env, async () => new Response(null, {status: 403})),
    /ACTIVITY_HOOK_UNVERIFIED/);
  await assert.rejects(assertAutomaticAccountActivityHook({ ...env, GITHUB_EVENT_NAME: 'workflow_dispatch' },
    () => assert.fail('unexpected private request')), /SCHEDULE_REQUIRED/);
  await assert.rejects(assertAutomaticAccountActivityHook({ ...env, RAVRADAR_ACCOUNT_CADENCE_DUE: undefined },
    () => assert.fail('unexpected private request')), /CADENCE_REQUIRED/);
});

test('manual continuation refuses an automatic operation', async () => {
  const f = await lifecycleFixture({row:{mode:'AUTOMATIC_INACTIVITY'}});
  assert.equal((await f.invoke()).ok,false);
  assert.deepEqual(f.calls,['get_account_erasure_service_status']);
});

test('unknown claim never issues DELETE; new explicit CAS attempt resumes while replay stays spent',async()=>{
  const f=await lifecycleFixture({claimReplyLost:true});
  assert.equal((await f.invoke()).value.complete,false);assert.equal(f.deletes(),0);
  assert.equal((await f.invoke()).value.complete,false);assert.equal(f.deletes(),0);
  const result=await f.invoke({operation:'account-erasure-resume',operationId:lifecycleOperation,attemptId:lifecycleNext,
    confirmation:MANUAL_ACCOUNT_ERASURE_CONFIRMATION});
  assert.equal(result.value.complete,true);assert.equal(f.deletes(),1);
});
test('initial qualified admin404 binds absence without inventing a DELETE claim or present generation',async()=>{
  const f=await lifecycleFixture({initialAbsent:true}),r=await f.invoke();assert.equal(r.value.complete,true);
  assert.equal(f.deletes(),0);assert.equal(f.calls.includes('claim_account_erasure_auth'),false);assert.equal(f.row.authUserCreatedAt,null);
});
test('a still-present native user remains pending after the single DELETE attempt',async()=>{
  const f=await lifecycleFixture({deleteLeavesPresent:true}),r=await f.invoke();
  assert.equal(r.value.complete,false);assert.equal(f.deletes(),1);assert.equal(f.calls.includes('d1'),false);
});
for(const options of [{missingSchema:true},{badStatus:true},{oversizeStatus:true},{ownerDenied:true},{stageNoCommit:true},
  {adminFailure:403},{adminFailure:503},{wrongTarget:true},{driftAfterStage:true},{initialAbsent:true,false404:true},{mode:'supabase'}]){
  test('actual account controller refuses missing/unknown authority before Auth mutation: '+JSON.stringify(options),async()=>{
    const f=await lifecycleFixture(options),r=await f.invoke();assert.equal(r.ok,false);assert.equal(f.deletes(),0);
    assert.equal(f.calls.includes('d1'),false);assert.equal(f.row.complete,false);
    if(options.missingSchema||options.badStatus||options.oversizeStatus||options.ownerDenied||options.mode)assert.equal(f.calls.includes('stage_account_erasure_pg'),false);
  });
}
test('full native created_at precision remains a hard generation boundary',async()=>{
  const f=await lifecycleFixture({row:{state:'AUTH_ATTEMPTED',pgStageCommitted:true,authAttemptId:lifecycleNext,
    authUserCreatedAt:'2026-11-16T19:00:00.123456788Z',d1OwnerSubject:(await externalOwnerSubject({userId:lifecycleTarget,secret})).subject}}),r=await f.invoke();
  assert.equal(r.ok,false);assert.equal(r.error.code,'ACCOUNT_ERASURE_AUTH_GENERATION_CHANGED');assert.equal(f.deletes(),0);
});
test('HOLD before PG stage and changed activity at stage never reach Auth or D1',async()=>{
  for(const options of [{row:{state:'HOLD_POLICY',holdReason:'PRIVILEGED_TARGET'}},{stageHold:true}]){
    const f=await lifecycleFixture(options),r=await f.invoke();assert.equal(r.ok,true);assert.equal(r.value.complete,false);
    assert.equal(f.deletes(),0);assert.equal(f.calls.includes('auth-get'),false);assert.equal(f.calls.includes('d1'),false);
  }
});
test('an explicitly resumed postPG Storage HOLD can be rechecked without a new operation',async()=>{
  const f=await lifecycleFixture({row:{state:'AUTH_ATTEMPTED',holdReason:'STORAGE_OWNERSHIP',pgStageCommitted:true,
    authAttemptId:lifecycleNext,authUserCreatedAt:nativeGeneration,
    d1OwnerSubject:(await externalOwnerSubject({userId:lifecycleTarget,secret})).subject}}),r=await f.invoke();
  assert.equal(r.value.complete,true);assert.equal(f.deletes(),1);assert.equal(f.calls.includes('stage_account_erasure_pg'),false);
});
test('a changed durable D1 subject refuses all native and D1 mutation',async()=>{
  const f=await lifecycleFixture({row:{state:'PG_STAGED_AUTH_PENDING',pgStageCommitted:true,d1OwnerSubject:'usr_v1_'+'a'.repeat(43)}}),r=await f.invoke();
  assert.equal(r.ok,false);assert.equal(r.error.code,'ACCOUNT_ERASURE_SUBJECT_CHANGED');
  assert.equal(f.deletes(),0);assert.equal(f.calls.includes('auth-get'),false);assert.equal(f.calls.includes('d1'),false);
});
test('lost Auth ACK is reconciled; an uncommitted D1 ACK remains pending',async()=>{
  const a=await lifecycleFixture({authAckLost:true});assert.equal((await a.invoke()).value.complete,true);
  const b=await lifecycleFixture({d1AckNoCommit:true}),r=await b.invoke();assert.equal(r.ok,true);
  assert.equal(r.value.authAbsent,true);assert.equal(r.value.d1Acknowledged,false);assert.equal(r.value.complete,false);
});
for(const options of [{d1Failure:true},{badCount:-1},{badCount:'2'}])test('D1 non-ACK cannot complete: '+JSON.stringify(options),async()=>{
  const f=await lifecycleFixture(options),r=await f.invoke();assert.equal(r.ok,false);assert.equal(f.row.authAbsent,true);
  assert.equal(f.row.complete,false);assert.equal(f.calls.includes('acknowledge_account_erasure_d1'),false);
});
test('public prepare/status retain owner JWT and manual payloads reject forged authority before transport',async()=>{
  const f=await lifecycleFixture();
  assert.equal((await f.invoke({operation:'account-erasure-prepare',operationId:lifecycleOperation,targetUserId:lifecycleTarget})).value.complete,false);
  assert.equal((await f.invoke({operation:'account-erasure-status',operationId:lifecycleOperation})).value.state,'PREPARED');
  for(const extra of [{actorId:ownerId},{d1OwnerSubject:'forged'},{complete:true},{authUserCreatedAt:nativeGeneration}])
    assert.throws(()=>validateManualAccountErasurePayload({operation:'account-erasure-resume',operationId:lifecycleOperation,
      attemptId:lifecycleAttempt,confirmation:MANUAL_ACCOUNT_ERASURE_CONFIRMATION,...extra}));
  assert.throws(()=>validateManualAccountErasurePayload({operation:'account-erasure-resume',operationId:lifecycleOperation,
    attemptId:lifecycleAttempt,confirmation:'STAGE-MANUAL-ACCOUNT-PG-ERASURE'}));
  assert.equal(f.deletes(),0);
});

test('pending discovery uses only owner JWT and keeps profile-gone/HOLD operations visible',async()=>{
  const f=await lifecycleFixture({listOnly:true,row:{state:'AUTH_ABSENT_D1_PENDING',holdReason:'STORAGE_OWNERSHIP',
    pgStageCommitted:true,authAbsent:true}}),r=await f.invoke({operation:'account-erasure-list'});
  assert.equal(r.ok,true,r.error?.code);assert.equal(r.value.rows[0].operationId,lifecycleOperation);
  assert.equal(r.value.rows[0].holdReason,'STORAGE_OWNERSHIP');assert.equal(r.value.rows[0].authAbsent,true);
  assert.deepEqual(f.calls,['list_account_erasure_operations']);assert.equal(f.deletes(),0);
});
test('the64-row list has a separate bounded read and explicit UUID keyset cursor',async()=>{
  const baseline=await lifecycleFixture(),{authAttemptId,authUserCreatedAt,d1OwnerSubject,...publicRow}=baseline.row;
  const rows=Array.from({length:64},(_,i)=>({...publicRow,state:'HOLD_POLICY',holdReason:'REFERENCE_POLICY',
    operationId:'70000000-0000-4000-8000-'+String(i+1).padStart(12,'0')}));
  assert(Buffer.byteLength(JSON.stringify(rows))>8192);
  const f=await lifecycleFixture({listOnly:true,listCursor:lifecycleOperation,
    listResponse:{scope:'own-account-erasure-operations',rows,truncated:true}}),r=await f.invoke({operation:'account-erasure-list',afterOperationId:lifecycleOperation});
  assert.equal(r.ok,true,r.error?.code);assert.equal(r.value.rows.length,64);assert.equal(r.value.truncated,true);
  assert.deepEqual(f.calls,['list_account_erasure_operations']);
});
test('pending discovery refuses owner denial and malformed or private list rows without partial success',async()=>{
  const denied=await lifecycleFixture({ownerDenied:true}),d=await denied.invoke({operation:'account-erasure-list'});
  assert.equal(d.ok,false);assert.equal(d.error.code,'ACCOUNT_ERASURE_OWNER_REQUIRED');
  const baseline=await lifecycleFixture(),{authAttemptId,authUserCreatedAt,d1OwnerSubject,...row}=baseline.row;
  for(const response of [
    {scope:'wrong',rows:[],truncated:false},{scope:'own-account-erasure-operations',rows:[],truncated:true},
    {scope:'own-account-erasure-operations',rows:[{...row,d1OwnerSubject:'PRIVATE_SENTINEL'}],truncated:false},
    {scope:'own-account-erasure-operations',rows:[row,row],truncated:false},
  ]){const f=await lifecycleFixture({listResponse:response}),r=await f.invoke({operation:'account-erasure-list'});
    assert.equal(r.ok,false);assert.equal(f.deletes(),0);assert.equal(f.calls.includes('d1'),false);}
});
test('pending discovery accepts only its optional cursor, never browser target, actor or ACK',()=>{
  assert.doesNotThrow(()=>validateManualAccountErasurePayload({operation:'account-erasure-list'}));
  for(const extra of [{operationId:lifecycleOperation},{targetUserId:lifecycleTarget},{actorId:ownerId},
    {complete:true},{afterOperationId:null},{afterOperationId:'unknown'}])
    assert.throws(()=>validateManualAccountErasurePayload({operation:'account-erasure-list',...extra}));
});

// The existing whole owner-erasure target also covers the additive app readback contract.
await import('./test-account-erasure-outbox.mjs');
