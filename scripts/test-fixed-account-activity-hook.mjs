import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import syncFs from 'node:fs';
import { checkFixedSupabaseAccountReadIdle } from './check-fixed-supabase-account-read-idle.mjs';
import { readAccountInactivitySource, accountInactivityCatalogQuery, readAccountSessionActivityGuardSource,
  readFixedAccountInactivityCheckReference } from './verify-account-erasure-schema.mjs';
import { test } from 'node:test';
import { exerciseAccountNativeReceipt } from './lib/account-erasure-outbox-native-fixture.mjs';
import {
  createFixedAccountActivityHookController,
  readFixedAccountActivityCoverage,
  readFixedNativeActivityReceipt,
  readFixedNativeActivityReceiptSource,
  fixedNativeActivityReceiptArmQuery,
  fixedAccountActivityCoverageQuery,
  fixedAccountActivityCoverageStartQuery,
  isFixedActivityHookWriteOwner,
  isFixedActivityHookCatalogReadOwner,
  readFixedAccountActivityHookCatalog,
  runFixedAccountActivityCatalogRead,
  runFixedAccountActivityHookOperation,
  isFixedActivityHookReadOwner,
  readFixedAccountActivityHook,
  readFixedAccountActivityHookProjection,
  verifyInstalledAccountSessionActivityGuardSchema,
  beginFixedManagedOwnerLoginObservation,
  beginFixedSessionGuardEnableReadback,
  observeFixedSessionGuardEnableReadback,
  runFixedSessionGuardLoginReadback,
  runFixedGuardedCoverageStart,
  runFixedGuardedNoticeActivation,
  runFixedGuardedErasureActivation,
  verifiedErasureActivationQueries,
  classifyVerifiedErasureActivationReadback,
  verifyFixedRuntimeAccountSessionActivityGuard,
} from './read-fixed-account-activity-hook.mjs';
import './test-account-guarded-coverage-proof.mjs';

const expectedUri = 'pg-functions://postgres/public/account_native_activity_token_hook';
const syntheticSecret = 'SYNTHETIC_PRIVATE_CONFIG_VALUE';

test('one-time erasure activation holds live coverage and recovery locks through the sole OFF-to-ON write', () => {
  const proof = {
    kind: 'RAVRADAR_GUARDED_COVERAGE_PROOF', runId: 147, attempt: 1, sourceHead: 'b'.repeat(40),
    coverageStartedAt: '2026-12-01T10:01:03.975001Z', epochSha256: 'c'.repeat(64),
    armEpochSha256: 'd'.repeat(64), nativeCapturedAt: '2026-12-01T10:01:02.591002Z',
  };
  const { read, write } = verifiedErasureActivationQueries(proof);
  const policy = /where singleton and not enabled and not recovery_qualified/;
  assert.match(read, /^select\s/);
  assert.doesNotMatch(read, /\b(update|insert|delete|lock|grant)\b/i);
  const tableLocks = [...write.matchAll(/perform 1 from public\.(\w+)[\s\S]*?for (share|update) nowait;/g)]
    .map(match => match.slice(1));
  assert.deepEqual(tableLocks, [
    ['trip_erasure_recovery_gate', 'share'], ['account_automatic_notice_policy', 'share'],
    ['account_automatic_erasure_policy', 'update'], ['account_inactivity_policy', 'share'],
    ['account_native_activity_receipt', 'share'],
  ]);
  assert.match(write, /trip_erasure_recovery_gate where singleton and hold_id is null for share nowait/);
  assert.match(write, /account_automatic_notice_policy where singleton and enabled for share nowait/);
  assert.match(write, policy);
  assert.deepEqual([...write.matchAll(/^  (update|insert into|delete from) public\.(\w+)/gm)].map(match => match.slice(1)),
    [['update', 'account_automatic_erasure_policy']]);
  assert.match(write, /set enabled = true, recovery_qualified = true\s+where singleton and not enabled and not recovery_qualified/);
  assert.match(write, /^begin isolation level read committed;[\s\S]+\ncommit;$/);
  for (const query of [read, write]) {
    assert.match(query, /p\.session_guard_enabled and p\.coverage_status = 'CAPTURING'/);
    assert.match(query, /p\.notices_enabled and p\.delivery_qualified/);
    assert.match(query, /r\.coverage_epoch = p\.coverage_epoch/);
    for (const field of ['coverageStartedAt', 'nativeCapturedAt', 'epochSha256', 'armEpochSha256'])
      assert(query.includes("'" + proof[field] + "'"), field);
  }
  for (const wrong of [null, { ...proof, attempt: 2 }, { ...proof, nativeCapturedAt: '2026-12-02T10:01:02.591002Z' },
    { ...proof, coverageStartedAt: proof.coverageStartedAt + "'" }, { ...proof, armEpochSha256: 'bad' },
    { ...proof, sourceHead: null }, { ...proof, uncheckedDelivery: true }]) {
    assert.throws(() => verifiedErasureActivationQueries(wrong), /ACCOUNT_ERASURE_ACTIVATION_PROOF_REQUIRED/);
  }
});

test('one-time erasure activation accepts only exact qualified OFF or verified ON readback', () => {
  const off = { coverage_verified: true, notices_enabled: true, recovery_clear: true, erasure_off: true, erasure_enabled: false };
  const on = { ...off, erasure_off: false, erasure_enabled: true };
  assert.equal(classifyVerifiedErasureActivationReadback([off]), 'ACCOUNT_ERASURE_ACTIVATION_READY');
  assert.equal(classifyVerifiedErasureActivationReadback([on]), 'ACCOUNT_ERASURE_ACTIVATION_VERIFIED');
  for (const rows of [null, [], [off, on], [{ ...off, coverage_verified: false }],
    [{ ...off, notices_enabled: false }], [{ ...off, recovery_clear: false }],
    [{ ...off, erasure_off: false }], [{ ...on, erasure_off: true }],
    [{ ...off, erasure_enabled: null }], [{ ...off, erased_user: 'synthetic' }]]) {
    assert.equal(classifyVerifiedErasureActivationReadback(rows), 'ACCOUNT_ERASURE_ACTIVATION_PRECONDITION_REFUSED');
  }
});

test('projects only the exact expected Auth target and sends only the fixed GET', async () => {
  let calls = 0;
  const status = await readFixedAccountActivityHook({
    accessToken: 'synthetic-access-token',
    fetchImpl: async (url, request) => {
      calls++;
      assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/config/auth');
      assert.equal(request.method, 'GET');
      assert.deepEqual(request.headers, {
        Authorization: 'Bearer synthetic-access-token',
        Accept: 'application/json',
      });
      assert.equal(request.redirect, 'error');
      assert.equal(request.credentials, 'omit');
      assert.equal(request.cache, 'no-store');
      assert.equal(request.signal.aborted, false);
      return Response.json({
        hook_custom_access_token_enabled: true,
        hook_custom_access_token_uri: expectedUri,
        smtp_pass: syntheticSecret,
      });
    },
  });
  assert.equal(calls, 1);
  assert.equal(status, 'HOOK_ENABLED_EXPECTED');
});

test('reports disabled, different, or unknown configuration without revealing a target or secret', async () => {
  for (const [enabled, uri, expected] of [
    [false, expectedUri, 'HOOK_DISABLED'],
    [true, syntheticSecret, 'HOOK_ENABLED_DIFFERENT'],
    [true, null, 'CONFIG_UNAVAILABLE'],
    [true, ' ', 'CONFIG_UNAVAILABLE'],
    [null, expectedUri, 'CONFIG_UNAVAILABLE'],
    ['true', expectedUri, 'CONFIG_UNAVAILABLE'],
  ]) {
    const fetchImpl = async () => Response.json({
      hook_custom_access_token_enabled: enabled,
      hook_custom_access_token_uri: uri,
      smtp_pass: syntheticSecret,
    });
    assert.equal(await readFixedAccountActivityHook({ accessToken: 'test', fetchImpl }), expected);
  }
});

test('classifies the disabled target using only the four fixed values', async () => {
  for (const [uri, disabledHookUri] of [
    [null, 'EMPTY'],
    ['', 'EMPTY'],
    [expectedUri, 'EXPECTED'],
    [syntheticSecret, 'DIFFERENT'],
    [expectedUri + ' ', 'DIFFERENT'],
    [undefined, 'UNPROVED'],
    [' ', 'UNPROVED'],
    [{ secret: syntheticSecret }, 'UNPROVED'],
  ]) {
    let calls = 0;
    const fetchImpl = async (url, request) => {
      calls++;
      assert.equal(request.method, 'GET');
      return Response.json({
        hook_custom_access_token_enabled: false,
        hook_custom_access_token_uri: uri,
        smtp_pass: syntheticSecret,
      });
    };
    assert.deepEqual(await readFixedAccountActivityHookProjection({ accessToken: 'test', fetchImpl }), {
      status: 'HOOK_DISABLED', disabledHookUri,
    });
    assert.equal(calls, 1);
  }
});

test('leaves rejected HTTP bodies unread and hides malformed, oversized and transport results', async () => {
  for (const [status, expected] of [[401, 'PERMISSION_REFUSED'], [403, 'PERMISSION_REFUSED'], [500, 'CONFIG_UNAVAILABLE']]) {
    let bodyReads = 0;
    const fetchImpl = async () => ({
      status,
      get body() {
        bodyReads++;
        throw new Error(syntheticSecret);
      },
    });
    assert.equal(await readFixedAccountActivityHook({ accessToken: 'test', fetchImpl }), expected);
    assert.equal(bodyReads, 0);
  }
  for (const fetchImpl of [
    async () => new Response(syntheticSecret.repeat(4096)),
    async () => new Response('{}', { headers: { 'Content-Length': '65537' } }),
    async () => new Response(syntheticSecret),
    async () => { throw new Error(syntheticSecret); },
    async () => ({ status: 200, redirected: true }),
  ]) {
    assert.equal(await readFixedAccountActivityHook({ accessToken: 'test', fetchImpl }), 'CONFIG_UNAVAILABLE');
  }
  let calls = 0;
  const fetchImpl = async () => { calls++; };
  assert.equal(await readFixedAccountActivityHook({ accessToken: '', fetchImpl }), 'CREDENTIAL_UNAVAILABLE');
  assert.equal(calls, 0);
});

test('only the first hosted main attempt of the existing owner qualifies', () => {
  const hosted = {
    GITHUB_ACTIONS: 'true',
    RUNNER_ENVIRONMENT: 'github-hosted',
    GITHUB_REPOSITORY: 'jakobjorgensen82-commits/RavRadar',
    GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_REF: 'refs/heads/main',
    GITHUB_RUN_ATTEMPT: '1',
    GITHUB_WORKFLOW_REF: 'jakobjorgensen82-commits/RavRadar/.github/workflows/deploy-trip-storage.yml@refs/heads/main',
  };
  assert.equal(isFixedActivityHookReadOwner(hosted), true);
  for (const field of Object.keys(hosted)) {
    assert.equal(isFixedActivityHookReadOwner({ ...hosted, [field]: 'unexpected' }), false);
  }
});


const configResponse = (enabled, uri) => Response.json({
  hook_custom_access_token_enabled: enabled,
  hook_custom_access_token_uri: uri,
  smtp_pass: syntheticSecret,
});

function scriptedController(steps) {
  const requests = [];
  const controller = createFixedAccountActivityHookController({
    accessToken: 'synthetic-access-token',
    fetchImpl: async (url, request) => {
      assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/config/auth');
      assert.equal(request.redirect, 'error');
      assert.equal(request.credentials, 'omit');
      assert.equal(request.cache, 'no-store');
      assert.equal(request.signal.aborted, false);
      const index = requests.length;
      requests.push(request);
      assert.ok(index < steps.length, 'no unexpected request or automatic retry');
      assert.deepEqual(request.headers, {
        Authorization: 'Bearer synthetic-access-token', Accept: 'application/json',
        ...(request.method === 'PATCH' ? { 'Content-Type': 'application/json' } : {}),
      });
      if (request.method === 'PATCH') {
        assert.deepEqual(Object.keys(JSON.parse(request.body)), ['hook_custom_access_token_enabled', 'hook_custom_access_token_uri']);
      } else {
        assert.equal(request.method, 'GET');
        assert.equal(request.body, undefined);
      }
      return steps[index](request);
    },
  });
  return { controller, requests };
}

const expectPatch = (enabled, uri) => request => {
  assert.equal(request.method, 'PATCH');
  assert.deepEqual(JSON.parse(request.body), {
    hook_custom_access_token_enabled: enabled, hook_custom_access_token_uri: uri,
  });
  // The bounded management response is not the independent GET readback.
  return configResponse(enabled, uri);
};

test('enables once from disabled empty and restores the exact empty-string preimage only after a fresh own-state read', async () => {
  const { controller, requests } = scriptedController([
    () => configResponse(false, ''), expectPatch(true, expectedUri), () => configResponse(true, expectedUri),
    () => configResponse(true, expectedUri), expectPatch(false, ''), () => configResponse(false, ''),
  ]);
  assert.deepEqual(await controller.rollback(), { status: 'ROLLBACK_NOT_AVAILABLE' });
  assert.equal(requests.length, 0);
  assert.deepEqual(await controller.enable(), { status: 'HOOK_ENABLED_VERIFIED' });
  assert.deepEqual(await controller.enable(), { status: 'OPERATION_ALREADY_ATTEMPTED' });
  assert.equal(requests.length, 3);
  const result = await controller.rollback();
  assert.deepEqual(result, { status: 'HOOK_ROLLBACK_VERIFIED' });
  assert.equal(JSON.stringify(result).includes(syntheticSecret), false);
  assert.deepEqual(requests.map(request => request.method), ['GET', 'PATCH', 'GET', 'GET', 'PATCH', 'GET']);
  assert.deepEqual(await controller.rollback(), { status: 'ROLLBACK_NOT_AVAILABLE' });
});

test('preserves a null preimage without inventing nullable PATCH support; explicit own-hook disable remains available', async () => {
  const { controller, requests } = scriptedController([
    () => configResponse(false, null), expectPatch(true, expectedUri), () => configResponse(true, expectedUri),
    () => configResponse(true, expectedUri), expectPatch(false, expectedUri), () => configResponse(false, expectedUri),
  ]);
  assert.deepEqual(await controller.enable(), { status: 'HOOK_ENABLED_VERIFIED' });
  assert.deepEqual(await controller.rollback(), { status: 'ROLLBACK_URI_UNPROVED' });
  assert.equal(requests.length, 3);
  assert.deepEqual(await controller.disable(), { status: 'HOOK_DISABLED_VERIFIED' });
  assert.equal(requests.length, 6);
});

test('explicit disable accepts only the exact existing own hook and never changes the URI or other settings', async () => {
  const { controller, requests } = scriptedController([
    () => configResponse(true, expectedUri), expectPatch(false, expectedUri), () => configResponse(false, expectedUri),
  ]);
  assert.deepEqual(await controller.disable(), { status: 'HOOK_DISABLED_VERIFIED' });
  assert.deepEqual(await controller.disable(), { status: 'OPERATION_ALREADY_ATTEMPTED' });
  assert.deepEqual(await controller.rollback(), { status: 'ROLLBACK_NOT_AVAILABLE' });
  assert.equal(requests.length, 3);
});

test('refuses stale, foreign, malformed or missing enable/disable preconditions without a PATCH', async () => {
  for (const [operation, enabled, uri] of [
    ['enable', true, expectedUri], ['enable', false, expectedUri],
    ['enable', false, syntheticSecret], ['enable', false, undefined],
    ['enable', false, ' '], ['enable', null, ''], ['enable', 'false', ''],
    ['disable', true, syntheticSecret], ['disable', false, expectedUri],
    ['disable', false, ''], ['disable', true, expectedUri + ' '],
  ]) {
    const { controller, requests } = scriptedController([() => configResponse(enabled, uri)]);
    const result = await controller[operation]();
    assert.deepEqual(result, { status: 'PRECONDITION_REFUSED' });
    assert.equal(requests.length, 1);
    assert.equal(JSON.stringify(result).includes(syntheticSecret), false);
  }
});

test('keeps missing credentials, failed authority and unavailable GETs write-free', async () => {
  let calls = 0;
  const empty = createFixedAccountActivityHookController({ accessToken: '', fetchImpl: async () => { calls++; } });
  assert.deepEqual(await empty.enable(), { status: 'CREDENTIAL_UNAVAILABLE' });
  assert.equal(calls, 0);
  for (const [response, status] of [
    [() => new Response(null, { status: 401 }), 'PERMISSION_REFUSED'],
    [() => new Response(null, { status: 403 }), 'PERMISSION_REFUSED'],
    [() => new Response(null, { status: 500 }), 'CONFIG_UNAVAILABLE'],
    [() => new Response('{}', { headers: { 'Content-Length': '65537' } }), 'CONFIG_UNAVAILABLE'],
    [() => new Response(syntheticSecret), 'CONFIG_UNAVAILABLE'],
    [() => { throw new DOMException('synthetic', 'AbortError'); }, 'CONFIG_UNAVAILABLE'],
  ]) {
    const { controller, requests } = scriptedController([response]);
    assert.deepEqual(await controller.enable(), { status });
    assert.equal(requests.length, 1);
  }
});

test('PATCH authority refusal cannot become rollback authority and its body remains unread', async () => {
  for (const code of [401, 403]) {
    let bodyReads = 0;
    const { controller, requests } = scriptedController([
      () => configResponse(false, ''), () => ({ status: code, get body() { bodyReads++; throw new Error(syntheticSecret); } }),
    ]);
    assert.deepEqual(await controller.enable(), { status: 'PERMISSION_REFUSED' });
    assert.deepEqual(await controller.rollback(), { status: 'ROLLBACK_NOT_AVAILABLE' });
    assert.equal(requests.length, 2);
    assert.equal(bodyReads, 0);
  }
});

test('unknown or aborted PATCH is read back once but never grants retry/rollback authority, even on a matching observation', async () => {
  for (const patchResponse of [
    () => { throw new DOMException('synthetic', 'AbortError'); },
    () => { throw new Error(syntheticSecret); },
    () => new Response(null, { status: 503 }),
    () => ({ status: 200, redirected: true }),
    () => new Response(syntheticSecret),
    () => new Response('{}', { headers: { 'Content-Length': '65537' } }),
  ]) {
    const { controller, requests } = scriptedController([
      () => configResponse(false, ''), patchResponse, () => configResponse(true, expectedUri),
    ]);
    const result = await controller.enable();
    assert.deepEqual(result, { status: 'WRITE_UNRESOLVED', patchOutcome: 'UNKNOWN', readback: { status: 'HOOK_ENABLED_EXPECTED' } });
    assert.equal(JSON.stringify(result).includes(syntheticSecret), false);
    for (const operation of ['enable', 'disable', 'rollback']) {
      assert.deepEqual(await controller[operation](), { status: 'WRITE_UNRESOLVED' });
    }
    assert.equal(requests.length, 3);
    assert.equal(requests.filter(request => request.method === 'PATCH').length, 1);
  }
});

test('unknown write plus unchanged readback stays unresolved; a later durable PATCH is never automatically counterwritten', async () => {
  let originalPatch;
  const { controller, requests } = scriptedController([
    () => configResponse(false, ''), request => { originalPatch = JSON.parse(request.body); throw new Error('synthetic timeout'); },
    () => configResponse(false, ''),
  ]);
  assert.deepEqual(await controller.enable(), {
    status: 'WRITE_UNRESOLVED', patchOutcome: 'UNKNOWN', readback: { status: 'HOOK_DISABLED', disabledHookUri: 'EMPTY' },
  });
  // The first write may materialize after that GET. No new operation is sent.
  assert.deepEqual(originalPatch, { hook_custom_access_token_enabled: true, hook_custom_access_token_uri: expectedUri });
  assert.deepEqual(await controller.disable(), { status: 'WRITE_UNRESOLVED' });
  assert.equal(requests.length, 3);
});

test('an acknowledged PATCH alone cannot prove success when independent readback is foreign, stale, unavailable or unauthorized', async () => {
  for (const [readback, expected] of [
    [() => configResponse(true, syntheticSecret), { status: 'HOOK_ENABLED_DIFFERENT' }],
    [() => configResponse(false, ''), { status: 'HOOK_DISABLED', disabledHookUri: 'EMPTY' }],
    [() => new Response(syntheticSecret), { status: 'CONFIG_UNAVAILABLE' }],
    [() => new Response(null, { status: 403 }), { status: 'PERMISSION_REFUSED' }],
  ]) {
    const { controller, requests } = scriptedController([
      () => configResponse(false, ''), expectPatch(true, expectedUri), readback,
    ]);
    assert.deepEqual(await controller.enable(), { status: 'WRITE_UNRESOLVED', patchOutcome: 'ACKNOWLEDGED', readback: expected });
    assert.deepEqual(await controller.rollback(), { status: 'WRITE_UNRESOLVED' });
    assert.equal(requests.length, 3);
  }
});

test('rollback refuses a configuration changed since the acknowledged activation', async () => {
  const { controller, requests } = scriptedController([
    () => configResponse(false, ''), expectPatch(true, expectedUri), () => configResponse(true, expectedUri),
    () => configResponse(true, syntheticSecret),
  ]);
  assert.deepEqual(await controller.enable(), { status: 'HOOK_ENABLED_VERIFIED' });
  assert.deepEqual(await controller.rollback(), { status: 'PRECONDITION_REFUSED' });
  assert.equal(requests.length, 4);
  assert.equal(requests.filter(request => request.method === 'PATCH').length, 1);
});

test('one controller never overlaps its fixed transport operations', async () => {
  let release;
  const first = new Promise(resolve => { release = resolve; });
  const { controller, requests } = scriptedController([
    () => first, expectPatch(true, expectedUri), () => configResponse(true, expectedUri),
  ]);
  const enabling = controller.enable();
  assert.deepEqual(await controller.disable(), { status: 'OPERATION_IN_PROGRESS' });
  assert.equal(requests.length, 1);
  release(configResponse(false, ''));
  assert.deepEqual(await enabling, { status: 'HOOK_ENABLED_VERIFIED' });
  assert.equal(requests.length, 3);
});


// Reuse the normal current79 synthetic catalog shape; no native or hosted proof.
function hookCatalogRows(){
 const src=readAccountInactivitySource(),exposed=new Set(['record_account_lifecycle_activity','prepare_account_inactivity_notice','get_account_inactivity_notice_status','list_account_inactivity_notices']),
  server=new Set(['get_account_inactivity_notice_service_status','claim_account_inactivity_notice','hold_account_inactivity_notice','acknowledge_account_inactivity_notice']);
 const timed=new Set(['record_account_lifecycle_activity','prepare_account_inactivity_notice','claim_account_inactivity_notice','hold_account_inactivity_notice','acknowledge_account_inactivity_notice','account_native_activity_capture','account_native_activity_token_hook']);
 const functions=Object.fromEntries(Object.keys(src.bodies).map(name=>[name,{present:true,sameNameCount:1,definer:true,owner:'rr_native_test',ownerBypassesRls:true,
  kind:'f',language:'plpgsql',volatility:'v',returnsSet:false,argumentNames:src.argumentNames[name],argumentDefaults:src.argumentDefaults[name],
  result:name==='account_inactivity_notice_hold'?'text':'jsonb',configuration:['search_path=""',...(timed.has(name)?['lock_timeout='+(['record_account_lifecycle_activity','account_native_activity_capture','account_native_activity_token_hook'].includes(name)?'250ms':'5s')]:[])],
  bodySha256:src.bodies[name],publicExecute:false,anonExecute:false,authenticatedExecute:exposed.has(name),serviceExecute:server.has(name),authAdminExecute:name==='account_native_activity_token_hook',unexpectedAcl:false}]));
 const columns={
  account_inactivity_policy:[['singleton','bool',true,true,0],['notices_enabled','bool',true,true,0],['coverage_status','text',true,true,0],['coverage_epoch','uuid',true,true,0],['coverage_started_at','timestamptz',false,false,0],['delivery_qualified','bool',true,true,0]],
  account_lifecycle_activity:[['user_id','uuid',true,false,0],['revision','int8',true,false,0],['first_observed_at','timestamptz',true,false,0],['last_activity_at','timestamptz',true,false,0],['coverage_epoch','uuid',false,false,0]],
  account_inactivity_notices:[['notice_id','uuid',true,false,0],['target_user_id','uuid',true,false,0],['requested_by','uuid',true,false,0],['state','text',true,false,0],['hold_reason','text',false,false,0],['revision','int8',true,true,0],['activity_revision','int8',false,false,0],['activity_at','timestamptz',false,false,0],['coverage_epoch','uuid',false,false,0],['created_at','timestamptz',true,true,0],['attempt_id','uuid',false,false,0],['attempt_ids','_uuid',true,true,1],['recipient_digest','text',false,false,0],['auth_user_created_at','text',false,false,0],['claimed_at','timestamptz',false,false,0],['provider_id','uuid',false,false,0],['accepted_at','timestamptz',false,false,0],['delivered_at','timestamptz',false,false,0],['delete_not_before','timestamptz',false,false,0]],
 };
 const counts={account_inactivity_policy:4,account_lifecycle_activity:2,account_inactivity_notices:11};
 const tables=Object.fromEntries(Object.entries(columns).map(([name,fields])=>[name,{present:true,regular:true,rls:true,forceRls:true,owner:'rr_native_test',ownerBypassesRls:true,columns:fields,
  foreignKeys:name==='account_lifecycle_activity'?['FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE']:null,checks:counts[name],constraintCount:counts[name]+1+Number(name==='account_lifecycle_activity'),primaryKey:1,
  policies:0,userTriggers:0,unexpectedAcl:false,unexpectedColumnAcl:false,directAccess:false}]));
 const definitions=Object.entries(counts).flatMap(([name,count])=>Array.from({length:count},(_,i)=>[name+'.'+name+'_check'+String(i).padStart(2,'0'),'CHECK (SYNTHETIC_CURRENT79)'])).sort((a,b)=>a[0].localeCompare(b[0]));
 return [{metadata:{tables,functions,checks:{format:'PG_CONSTRAINTDEF_V1',postgresMajor:17,definitions},activeIndex:{unique:true,valid:true,ready:true,keys:'2',predicate:"(state <> 'CANCELLED'::text)"},
  policy:{rows:1,noticesEnabled:false,coverageStatus:'UNKNOWN',coverageStartedNull:true,deliveryQualified:false}}}];
}
function goodHookCatalog() {
  const rows = hookCatalogRows();
  rows[0].authAdminPublicUsage = true;
  for (const group of ['functions', 'tables']) for (const item of Object.values(rows[0].metadata[group])) item.owner = 'postgres';
  return rows;
}
function hostedHookOwner(operation) {
  return {
    GITHUB_ACTIONS: 'true', RUNNER_ENVIRONMENT: 'github-hosted',
    GITHUB_REPOSITORY: 'jakobjorgensen82-commits/RavRadar',
    GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/main',
    GITHUB_RUN_ATTEMPT: '1', GITHUB_SHA: 'a'.repeat(40),
    GITHUB_WORKFLOW_REF: 'jakobjorgensen82-commits/RavRadar/.github/workflows/deploy-trip-storage.yml@refs/heads/main',
    GITHUB_JOB: 'configure-fixed-account-activity-hook',
    RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: operation,
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: operation === 'enable'
      ? 'ENABLE-FIXED-ACCOUNT-ACTIVITY-HOOK'
      : operation === 'disable' ? 'DISABLE-FIXED-ACCOUNT-ACTIVITY-HOOK' : 'ARM-FIXED-ACCOUNT-ACTIVITY-RECEIPT',
  };
}
test('catalog uses the normal read-only endpoint and adds only fixed schema USAGE to the existing query', async () => {
  let calls = 0;
  const result = await readFixedAccountActivityHookCatalog({
    accessToken: 'synthetic-access-token', fetchImpl: async (url, request) => {
      calls++;
      assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query');
      assert.equal(request.method, 'POST');
      assert.equal(request.redirect, 'error');
      assert.equal(request.credentials, 'omit');
      assert.equal(request.cache, 'no-store');
      assert.equal(request.signal.aborted, false);
      assert.deepEqual(request.headers, {
        Authorization: 'Bearer synthetic-access-token', Accept: 'application/json', 'Content-Type': 'application/json',
      });
      assert.deepEqual(JSON.parse(request.body), {
        query: "select saved.metadata, pg_catalog.has_schema_privilege('supabase_auth_admin','public','USAGE') as \"authAdminPublicUsage\" from ("
          + accountInactivityCatalogQuery.trim().replace(/;$/, '') + ') as saved;',
        read_only: true,
      });
      return Response.json(goodHookCatalog(), { status: 201 });
    },
  });
  assert.equal(calls, 1);
  assert.deepEqual(result, { status: 'HOOK_CATALOG_VERIFIED', publicSchemaUsage: true,
    sourceBodyAndAclVerified: true, checkExpressionSemanticsVerified: false });
});
test('catalog refuses absent USAGE, changed body/ACL/policy and unexpected fields', async () => {
  for (const change of [
    rows => rows[0].authAdminPublicUsage = false,
    rows => delete rows[0].authAdminPublicUsage,
    rows => rows[0].authAdminPublicUsage = 'true',
    rows => rows[0].metadata.functions.account_native_activity_token_hook.bodySha256 = '0'.repeat(64),
    rows => rows[0].metadata.functions.account_native_activity_token_hook.authAdminExecute = false,
    rows => rows[0].metadata.functions.account_native_activity_token_hook.authenticatedExecute = true,
    rows => rows[0].metadata.functions.account_native_activity_capture.serviceExecute = true,
    rows => rows[0].metadata.policy.coverageStatus = 'CAPTURING',
    rows => rows[0].metadata.policy.noticesEnabled = true,
    rows => { for (const group of ['functions', 'tables']) for (const item of Object.values(rows[0].metadata[group])) item.owner = 'rr_native_test'; },
    rows => rows[0].extra = syntheticSecret,
    rows => rows[0].metadata.extra = syntheticSecret,
  ]) {
    const rows = goodHookCatalog(); change(rows);
    const result = await readFixedAccountActivityHookCatalog({
      accessToken: 'test', fetchImpl: async () => Response.json(rows, { status: 201 }),
    });
    assert.deepEqual(result, { status: 'HOOK_CATALOG_REFUSED' });
    assert.equal(JSON.stringify(result).includes(syntheticSecret), false);
  }
});
test('catalog transport is bounded and failure never reaches Auth configuration', async () => {
  for (const [response, expected, expectedReceipt] of [
    [() => new Response(null, { status: 403 }), 'HOOK_CATALOG_PERMISSION_REFUSED', 'NATIVE_RECEIPT_PERMISSION_REFUSED'],
    [() => new Response(null, { status: 200 }), 'HOOK_CATALOG_UNAVAILABLE', 'NATIVE_RECEIPT_UNAVAILABLE'],
    [() => new Response('{}', { status: 201, headers: { 'Content-Length': '65537' } }), 'HOOK_CATALOG_REFUSED', 'NATIVE_RECEIPT_UNAVAILABLE'],
    [() => new Response(syntheticSecret, { status: 201 }), 'HOOK_CATALOG_UNAVAILABLE', 'NATIVE_RECEIPT_UNAVAILABLE'],
    [() => { throw new DOMException('synthetic', 'AbortError'); }, 'HOOK_CATALOG_UNAVAILABLE', 'NATIVE_RECEIPT_UNAVAILABLE'],
    [() => Response.json({ result: goodHookCatalog(), extra: syntheticSecret }, { status: 201 }), 'HOOK_CATALOG_REFUSED', 'NATIVE_RECEIPT_REFUSED'],
  ]) {
    let catalogCalls = 0;
    const catalog = await readFixedAccountActivityHookCatalog({ accessToken: 'test', fetchImpl: async url => {
      catalogCalls++; assert.ok(url.endsWith('/database/query')); return response();
    }});
    assert.deepEqual(catalog, { status: expected });
    assert.equal(catalogCalls, 1);
    let calls = 0;
    const result = await runFixedAccountActivityHookOperation({
      operation: 'enable', env: hostedHookOwner('enable'), accessToken: 'test',
      fetchImpl: async url => { calls++; assert.ok(url.endsWith('/database/query')); return response(); },
    });
    assert.deepEqual(result, { status: expectedReceipt });
    assert.equal(calls, 1);
  }
});
test('write owner requires exact purpose, hosted first main attempt and the actual one job', async () => {
  const owner = hostedHookOwner('enable');
  assert.equal(isFixedActivityHookWriteOwner(owner, 'enable'), true);
  assert.equal(isFixedActivityHookWriteOwner(hostedHookOwner('disable'), 'disable'), true);
  for (const candidate of [null, {}, ...Object.keys(owner).map(key => ({ ...owner, [key]: 'unexpected' }))]) {
    let calls = 0;
    assert.equal(isFixedActivityHookWriteOwner(candidate, 'enable'), false);
    assert.deepEqual(await runFixedAccountActivityHookOperation({
      operation: 'enable', env: candidate, accessToken: 'test', fetchImpl: async () => { calls++; },
    }), { status: 'OWNER_REQUIRED' });
    assert.equal(calls, 0);
  }
  for (const operation of ['rollback', 'unknown', undefined]) assert.equal(isFixedActivityHookWriteOwner(owner, operation), false);
});
test('normal enable requires an armed receipt before fresh Auth state, one exact PATCH and readback', async () => {
  for (const [state, status, methods] of [
    ['UNARMED', 'NATIVE_RECEIPT_UNARMED', ['POST']],
    ['ARMED', 'HOOK_ENABLED_VERIFIED', ['POST', 'GET', 'PATCH', 'GET']],
    ['CAPTURED', 'NATIVE_CAPTURE_OBSERVED', ['POST']],
  ]) {
    const calls = [];
    const result = await runFixedAccountActivityHookOperation({
      operation: 'enable', env: hostedHookOwner('enable'), accessToken: 'test',
      fetchImpl: async (url, request) => {
        calls.push(request.method);
        if (calls.length === 1) {
          assert.ok(url.endsWith('/database/query'));
          assert.equal(request.method, 'POST');
          assert.equal(JSON.parse(request.body).read_only, true);
          return Response.json({ result: nativeReceiptRows(state) }, { status: 201 });
        }
        assert.ok(url.endsWith('/config/auth'));
        if (calls.length === 2) return configResponse(false, null);
        if (calls.length === 3) return expectPatch(true, expectedUri)(request);
        assert.equal(calls.length, 4); assert.equal(request.method, 'GET');
        return configResponse(true, expectedUri);
      },
    });
    assert.deepEqual(result, { status });
    assert.deepEqual(calls, methods);
  }
});
test('explicit disable remains possible if the database or coverage is invalid', async () => {
  const calls = [];
  const result = await runFixedAccountActivityHookOperation({
    operation: 'disable', env: hostedHookOwner('disable'), accessToken: 'test',
    fetchImpl: async (url, request) => {
      assert.ok(url.endsWith('/config/auth'), 'a DB read cannot block emergency disable');
      calls.push(request.method);
      if (calls.length === 1) return configResponse(true, expectedUri);
      if (calls.length === 2) return expectPatch(false, expectedUri)(request);
      return configResponse(false, expectedUri);
    },
  });
  assert.deepEqual(result, { status: 'HOOK_DISABLED_VERIFIED' });
  assert.deepEqual(calls, ['GET', 'PATCH', 'GET']);
});
test('actual workflow preserves old operations and gates the fixed job with weather then trip', async () => {
  const workflow = (await fs.readFile(new URL('../.github/workflows/deploy-trip-storage.yml', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const header = workflow.slice(0, workflow.indexOf('\njobs:\n'));
  assert.match(header, /default: full-install/);
  for (const option of ['full-install', 'existing-worker-repair', 'existing-owner-export-upgrade', 'existing-owner-erasure-guard',
    'typed-trip-catalog-read', 'fixed-account-activity-hook-read', 'fixed-account-activity-hook-catalog-read', 'fixed-account-activity-hook-enable', 'fixed-account-activity-hook-disable', 'fixed-account-activity-receipt-arm', 'fixed-account-activity-coverage-start', 'fixed-account-session-guard-login-readback']) {
    assert.ok(header.includes('          - ' + option + '\n'));
  }
  const expression = /^  group: [$][{][{]\s*(.*?)\s*[}][}]$/m.exec(header)?.[1];
  assert.ok(expression);
  const selectGroup = Function('contains','fromJSON','inputs','return '+expression.trim());
  const group = operation => selectGroup((values, value) => values.includes(value), JSON.parse, { operation });
  for (const suffix of ['hook-enable', 'hook-disable', 'receipt-arm', 'coverage-start']) {
    assert.equal(group('fixed-account-activity-'+suffix), 'ravradar-weather-production-v2');
  }
  assert.equal(group('fixed-account-session-guard-login-readback'), 'ravradar-weather-production-v2');
  assert.ok(header.includes('          - fixed-account-guarded-coverage-start\n'));
  assert.equal(group('fixed-account-guarded-coverage-start'), 'ravradar-weather-production-v2');
  assert.equal(group('fixed-account-notice-activation'), 'ravradar-weather-production-v2');
  for (const suffix of ['hook-read', 'hook-catalog-read']) {
    assert.equal(group('fixed-account-activity-'+suffix), 'ravradar-trip-storage-production');
  }
  assert.match(header, /concurrency:\n  group: [^\n]+\n  queue: max\n  cancel-in-progress: false/);
  assert.match(header, /permissions:\n  contents: read\n  actions: read\n  pull-requests: read\n/);
  const start = workflow.indexOf('\n  configure-fixed-account-activity-hook:\n');
  assert.ok(start > 0 && workflow.indexOf('\n  configure-fixed-account-activity-hook:\n', start + 1) < 0);
  const next = workflow.slice(start + 1).search(/\n  [a-zA-Z0-9_-]+:\n/);
  const job = next < 0 ? workflow.slice(start) : workflow.slice(start, start + next + 1);
  const admittedOperations = /^    if: [$][{][{] (.+) [}][}]$/m.exec(job)?.[1];
  assert.ok(admittedOperations);
  const admit = Function('inputs', 'return ' + admittedOperations);
  for (const operation of ['fixed-account-activity-hook-enable', 'fixed-account-activity-hook-disable',
    'fixed-account-activity-receipt-arm', 'fixed-account-activity-coverage-start', 'fixed-account-session-guard-login-readback',
    'fixed-account-guarded-coverage-start', 'fixed-account-notice-activation']) assert.equal(admit({ operation }), true);
  assert.equal(admit({ operation: 'full-install' }), false);
  assert.match(job, /concurrency:\n      group: ravradar-trip-storage-production\n      queue: max\n      cancel-in-progress: false/);
  const positions = [
    'Require the exact hook purpose before any credential', 'actions/checkout@v7',
    'node scripts/weather-source-gate.mjs check', 'Reject unavailable source authority before Auth configuration',
    'node --test scripts/test-fixed-account-activity-hook.mjs', 'node scripts/check-fixed-supabase-account-read-idle.mjs',
    'test "$(git rev-parse origin/main^{commit})" = "$EXPECTED_HEAD_SHA"',
    'SUPABASE_ACCESS_TOKEN:', 'node scripts/read-fixed-account-activity-hook.mjs --"$RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION"',
  ].map(text => {
    const at = job.indexOf(text); assert.ok(at >= 0, text);
    if (text !== 'SUPABASE_ACCESS_TOKEN:') assert.equal(job.indexOf(text, at + text.length), -1, text + ' must be unique');
    return at;
  });
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  assert.ok(job.includes('test "${{ steps.fixed_hook_source.outputs.required }}" = false'));
  assert.ok(job.includes('test "$GITHUB_RUN_ATTEMPT" = 1'));
  assert.match(job, /fixed-account-activity-receipt-arm\)\n\s+test "\$HOOK_CONFIRMATION" = ARM-FIXED-ACCOUNT-ACTIVITY-RECEIPT\n\s+echo "operation=arm" >> "\$GITHUB_OUTPUT"/);
  assert.ok(job.includes('RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: ${{ steps.fixed_hook_purpose.outputs.operation }}'));
  for (const confirmation of ['ENABLE-FIXED-ACCOUNT-ACTIVITY-HOOK', 'DISABLE-FIXED-ACCOUNT-ACTIVITY-HOOK', 'START-COVERAGE-AFTER-OBSERVED-ORDINARY-LOGIN']) {
    assert.ok(job.includes(confirmation));
  }
  assert.ok(workflow.includes("inputs.operation != 'fixed-account-session-guard-login-readback'"));
  assert.ok(job.includes('OBSERVE-FRESH-OWNER-LOGIN-WITH-SESSION-GUARD-OFF|OBSERVE-FRESH-OWNER-LOGIN-WITH-SESSION-GUARD-ON) ;;'));
  assert.ok(job.includes('echo "operation=session-guard-login-readback" >> "$GITHUB_OUTPUT"'));
  const fixedSteps = job.slice(job.indexOf('      - name: Configure the exact hook after catalog and state preconditions'));
  const [writer, prepare, calls, ...guardedSteps] = fixedSteps.split(/(?=      - name: )/).filter(Boolean);
  assert.match(writer,/outputs\.operation != 'session-guard-login-readback'/);
  assert.match(writer,/outputs\.operation != 'guarded-coverage-start'/);
  assert.match(prepare,/Capture the fixed owner login baseline[\s\S]+outputs\.operation == 'session-guard-login-readback'/);
  assert.match(prepare,/--prepare-session-guard-login-readback/);
  assert.match(calls,/Owner login window is open[\s\S]+outputs\.operation == 'session-guard-login-readback'/);
  assert.match(calls,/--session-guard-login-readback\n/);
  assert.match(calls,/timeout-minutes: 4/);
  assert.match(calls,/unset SUPABASE_ACCESS_TOKEN\n\s+git fetch --no-tags/);
  assert.ok(calls.includes('test "$(git rev-parse origin/main^{commit})" = "$GITHUB_SHA"'));
  assert.equal(guardedSteps.length, 5);
  for (const [index, command] of ['prepare-guarded-coverage-start', 'arm-guarded-coverage-start', 'guarded-coverage-start'].entries()) {
    assert.ok(guardedSteps[index].includes("outputs.operation == 'guarded-coverage-start'"));
    assert.ok(guardedSteps[index].includes('run: node scripts/read-fixed-account-activity-hook.mjs --' + command + '\n'));
  }
  const timeoutSeconds = step => Number(/timeout-minutes: (\d+)/.exec(step)?.[1]) * 60;
  const loginAndReadbackSeconds = 12 + 150 + 9 * 5 + 4 * 12;
  assert.ok(timeoutSeconds(guardedSteps[1]) > loginAndReadbackSeconds + 2 * 12,
    'After login, arming needs time for an idle check, write verification and the next anchor');
  assert.ok(timeoutSeconds(guardedSteps[2]) > loginAndReadbackSeconds,
    'After login, finalization needs time for an idle check and write verification');
  const [saveProof, enableNotices] = guardedSteps.slice(3);
  assert.match(saveProof, /Save the guarded account coverage proof[\s\S]+final_guarded_coverage.outcome == 'success'/);
  assert.match(saveProof, /--save-guarded-coverage-proof/);
  assert.doesNotMatch(saveProof, /secrets\.|SUPABASE_ACCESS_TOKEN/);
  assert.match(enableNotices, /'notice-activation'[\s\S]+save_guarded_coverage.outcome == 'success'/);
  assert.match(enableNotices, /--activate-verified-notices/);
  assert.ok(enableNotices.includes('RAVRADAR_NOTICE_DELIVERY_RUN_ID: ${{ inputs.notice_delivery_run_id }}'));
  assert.ok(timeoutSeconds(enableNotices) > 9 * 5 + 6 * 12 + 3 * 10,
    'Enabling notices has a separate time budget for its verification');
  assert.ok(guardedSteps[1].includes("!startsWith(inputs.activity_hook_confirmation, 'RESUME-FIRST-GUARDED-ACCOUNT-COVERAGE@')"));
  assert.ok(workflow.includes("inputs.operation != 'fixed-account-guarded-coverage-start'"));
  assert.match(job,/\[\[ "\$HOOK_CONFIRMATION" != START-FIRST-GUARDED-ACCOUNT-COVERAGE &&\s+"\$HOOK_CONFIRMATION" != START-FIRST-GUARDED-ACCOUNT-COVERAGE-AND-NOTICES-AFTER-VERIFIED-DELIVERY \]\]/);
  assert.ok(job.includes('[[ "$HOOK_CONFIRMATION" =~ ^RESUME-FIRST-GUARDED-ACCOUNT-COVERAGE@'));
  assert.deepEqual(job.match(/secrets\.[A-Z_]+/g), ['secrets.SUPABASE_ACCESS_TOKEN', 'secrets.SUPABASE_ACCESS_TOKEN']);
  assert.equal(/db push|functions deploy|wrangler|curl|notices_enabled|coverage_status\s*=|auth\.users/.test(job), false);
});


test('catalog-only read has its own exact read-job purpose and never qualifies as a writer', async () => {
  const readOwner = { ...hostedHookOwner('enable'), GITHUB_JOB: 'read-fixed-supabase-metadata', RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'catalog-read' };
  delete readOwner.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION;
  assert.equal(isFixedActivityHookCatalogReadOwner(readOwner), true);
  assert.equal(isFixedActivityHookWriteOwner(readOwner, 'enable'), false);
  for (const key of Object.keys(readOwner)) assert.equal(isFixedActivityHookCatalogReadOwner({ ...readOwner, [key]: 'unexpected' }), false);
  const workflow = (await fs.readFile(new URL('../.github/workflows/deploy-trip-storage.yml', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const begin = workflow.indexOf('\n  read-fixed-supabase-metadata:\n');
  const after = workflow.slice(begin + 1);
  const next = after.search(/\n  [a-zA-Z0-9_-]+:\n/);
  const job = next < 0 ? after : after.slice(0, next);
  assert.ok(begin > 0 && job.includes("inputs.operation == 'fixed-account-activity-hook-catalog-read'"));
  const source = job.indexOf('node scripts/weather-source-gate.mjs check');
  const idle = job.indexOf('node scripts/check-fixed-supabase-account-read-idle.mjs');
  const catalog = job.indexOf('node scripts/read-fixed-account-activity-hook.mjs --catalog');
  assert.ok(source >= 0 && idle > source && catalog > idle);
  assert.ok(job.includes('RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: catalog-read'));
  assert.ok(job.includes("if: inputs.operation == 'fixed-account-activity-hook-read'\n"));
});


test('a queued ordinary weather request or another real writer still refuses Auth admission before its credential step', async () => {
  for (const blocked of ['queued', 'in_progress']) {
    let calls = 0;
    await assert.rejects(checkFixedSupabaseAccountReadIdle({
      repository: 'jakobjorgensen82-commits/RavRadar', runId: 100, githubToken: 'SYNTHETIC',
      fetchImpl: async (url, request) => {
        calls++;
        assert.equal(request.method, 'GET');
        assert.ok(url.startsWith('https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/runs?'));
        if (url.includes('status=in_progress')) return Response.json({ total_count: 1, workflow_runs: [
          { id: blocked === 'in_progress' ? 101 : 100, status: 'in_progress', head_branch: 'main' },
        ] });
        assert.ok(url.includes('status=queued'));
        return Response.json({ total_count: 1, workflow_runs: [{
          id: 102, status: 'queued', head_branch: 'main', path: '.github/workflows/update-and-deploy.yml',
        }] });
      },
    }), /FIXED_READ_MAIN_NOT_IDLE/);
    assert.equal(calls, blocked === 'queued' ? 2 : 1);
  }
});


function coverageRows(state = 'UNKNOWN', startedAt = null) {
  return [{ observedAt: '2026-11-22T12:00:00.123456Z', policy: [{
    coverageStatus: state, coverageEpoch: '60000000-0000-4000-8000-000000000001',
    coverageStartedAt: startedAt, noticesEnabled: false, deliveryQualified: false,
  }] }];
}

test('coverage readback uses one fixed metadata-only read and cannot start coverage', async () => {
  let calls = 0;
  const rows = coverageRows();
  const result = await readFixedAccountActivityCoverage({
    accessToken: 'SYNTHETIC', fetchImpl: async (url, request) => {
      calls++;
      assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query');
      assert.equal(request.method, 'POST');
      assert.equal(request.redirect, 'error');
      assert.equal(request.credentials, 'omit');
      assert.equal(request.cache, 'no-store');
      assert.equal(request.signal.aborted, false);
      assert.deepEqual(JSON.parse(request.body), { query: fixedAccountActivityCoverageQuery, read_only: true });
      assert(!/\b(?:insert|update|delete|call|do|alter|create)\b/i.test(fixedAccountActivityCoverageQuery));
      assert(!/\bfrom\s+(?:public\.(?:profiles|account_activity_journal|account_lifecycle_activity|account_inactivity_notices)|auth\.)/i.test(fixedAccountActivityCoverageQuery));
      return Response.json(rows, { status: 201 });
    },
  });
  assert.equal(calls, 1);
  assert.equal(result.status, 'COVERAGE_UNKNOWN_OBSERVED');
  assert.equal(result.observedAt, rows[0].observedAt);
  assert.equal(result.coverageStartedAt, null);
  assert.match(result.coverageEpochSha256, /^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(result).includes(rows[0].policy[0].coverageEpoch), false);
  assert.equal(result.activityEligibility, 'HOLD');
  for (const key of ['noticesEnabled', 'deliveryQualified', 'automaticDeletionEnabled', 'authAcceptanceProved', 'activationAuthority'])
    assert.equal(result[key], false);
});

test('coverage readback preserves the closed epoch/start and keeps unknown or invalid activity on HOLD', async () => {
  const started = '2026-11-22T11:59:59.999999Z';
  let first;
  for (const wrapper of [rows => rows, rows => ({ result: rows }), rows => ({ data: rows })]) {
    const result = await readFixedAccountActivityCoverage({ accessToken: 'SYNTHETIC',
      fetchImpl: async () => Response.json(wrapper(coverageRows('CAPTURING', started)), { status: 201 }) });
    assert.equal(result.status, 'COVERAGE_CAPTURING_OBSERVED');
    assert.equal(result.coverageStartedAt, started);
    assert.equal(result.activityEligibility, 'HOLD');
    assert.equal(result.authAcceptanceProved, false);
    if (first) assert.deepEqual(result, first);
    first = result;
  }
  for (const startedAt of [null, started]) {
    const invalid = await readFixedAccountActivityCoverage({ accessToken: 'SYNTHETIC',
      fetchImpl: async () => Response.json(coverageRows('INVALID', startedAt), { status: 201 }) });
    assert.equal(invalid.status, 'COVERAGE_INVALID_OBSERVED');
    assert.equal(invalid.activityEligibility, 'HOLD');
    assert.equal(invalid.automaticDeletionEnabled, false);
  }
});

test('coverage readback refuses ambiguous, future, incomplete or wider policy metadata', async () => {
  const base = coverageRows('CAPTURING', '2026-11-22T11:00:00.000000Z');
  for (const mutate of [
    rows => rows.length = 0,
    rows => rows.push(structuredClone(rows[0])),
    rows => rows[0].extra = syntheticSecret,
    rows => rows[0].policy = null,
    rows => rows[0].policy.length = 0,
    rows => rows[0].policy.push(structuredClone(rows[0].policy[0])),
    rows => rows[0].policy[0].extra = syntheticSecret,
    rows => rows[0].policy[0].coverageEpoch = null,
    rows => rows[0].policy[0].coverageEpoch = '00000000-0000-0000-0000-000000000000',
    rows => rows[0].policy[0].noticesEnabled = true,
    rows => rows[0].policy[0].deliveryQualified = true,
    rows => rows[0].policy[0].coverageStatus = 'UNKNOWN',
    rows => rows[0].policy[0].coverageStatus = 'OTHER',
    rows => rows[0].policy[0].coverageStartedAt = null,
    rows => rows[0].policy[0].coverageStartedAt = '2026-11-22T12:00:00.123457Z',
    rows => rows[0].policy[0].coverageStartedAt = '2026-02-31T00:00:00.000000Z',
    rows => rows[0].observedAt = 'infinity',
    rows => rows[0].observedAt = '2026-11-22T12:00:00Z',
  ]) {
    const rows = structuredClone(base); mutate(rows);
    assert.deepEqual(await readFixedAccountActivityCoverage({ accessToken: 'SYNTHETIC',
      fetchImpl: async () => Response.json(rows, { status: 201 }) }), { status: 'COVERAGE_STATE_REFUSED' });
  }
});

test('coverage transport keeps permission, abort, size and malformed outcomes private and write-free', async () => {
  let calls = 0;
  assert.deepEqual(await readFixedAccountActivityCoverage({ accessToken: '', fetchImpl: async () => { calls++; } }),
    { status: 'CREDENTIAL_UNAVAILABLE' });
  assert.equal(calls, 0);
  for (const status of [401, 403, 500, 200]) {
    let read = false;
    const result = await readFixedAccountActivityCoverage({ accessToken: 'SYNTHETIC', fetchImpl: async () => ({
      status, get body() { read = true; throw new Error(syntheticSecret); },
    }) });
    assert.equal(read, false);
    assert.deepEqual(result, { status: [401, 403].includes(status) ? 'COVERAGE_PERMISSION_REFUSED' : 'COVERAGE_UNAVAILABLE' });
  }
  for (const fetchImpl of [
    async () => { throw new DOMException(syntheticSecret, 'AbortError'); },
    async () => new Response(syntheticSecret, { status: 201 }),
    async () => new Response('{}', { status: 201, headers: { 'content-length': '65537' } }),
    async () => new Response(new Uint8Array([0xff]), { status: 201 }),
    async () => ({ status: 201, redirected: true }),
  ]) assert.deepEqual(await readFixedAccountActivityCoverage({ accessToken: 'SYNTHETIC', fetchImpl }), { status: 'COVERAGE_UNAVAILABLE' });
});

test('existing owner cannot manufacture coverage-start authority from a caller date or acceptance flag', async () => {
  let calls = 0;
  const env = { ...hostedHookOwner('enable'), RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'coverage-start',
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'START-ACCOUNT-ACTIVITY-COVERAGE',
    RAVRADAR_AUTH_ACCEPTED: 'true', RAVRADAR_AUTH_ACCEPTED_AT: '2020-01-01T00:00:00Z' };
  assert.equal(isFixedActivityHookWriteOwner(env, 'coverage-start'), false);
  const result = await runFixedAccountActivityHookOperation({ operation: 'coverage-start', env, accessToken: 'SYNTHETIC',
    fetchImpl: async () => { calls++; throw new Error('No transport is authorized'); } });
  assert.deepEqual(result, { status: 'OWNER_REQUIRED' });
  assert.equal(calls, 0);
});


function nativeReceiptRows(state = 'UNARMED') {
  const rows = goodHookCatalog(), row = rows[0];
  row.metadata.functions.account_native_activity_token_hook.bodySha256 = readFixedNativeActivityReceiptSource().hookBodySha256;
  row.metadata.tables.account_native_activity_receipt = { ...structuredClone(row.metadata.tables.account_inactivity_policy),
    columns:[['singleton','bool',true,true,0],['arm_epoch','uuid',true,true,0],['coverage_epoch','uuid',false,false,0],
      ['armed_at','timestamptz',false,false,0],['native_started_at','timestamptz',false,false,0],['native_captured_at','timestamptz',false,false,0]],
    checks:7,constraintCount:8 };
  row.policyEpoch = '60000000-0000-4000-8000-000000000002';
  row.observedAt = '2026-11-22T12:00:03.000000Z';
  row.receipt = [{armEpoch:'60000000-0000-4000-8000-000000000003',
    coverageEpoch:state === 'UNARMED' ? null : row.policyEpoch,
    armedAt:state === 'UNARMED' ? null : '2026-11-22T12:00:00.000000Z',
    nativeStartedAt:state === 'CAPTURED' ? '2026-11-22T12:00:01.000000Z' : null,
    nativeCapturedAt:state === 'CAPTURED' ? '2026-11-22T12:00:02.000000Z' : null}];
  return rows;
}

function sessionGuardCatalogRows({fixedChecks = false} = {}) {
  const before = nativeReceiptRows('CAPTURED');
  if (fixedChecks) {
    const {definitionsSha256, ...checks} = readFixedAccountInactivityCheckReference();
    before[0].metadata.checks = checks;
  }
  before[0].sessionGuard = {
    managedSessionQualified:true, functions:[], triggers:[], observerEnabled:null, observerDefaultsOff:null,
    automaticNoticesOff:true, automaticErasureOff:true,
  };
  const installed = structuredClone(before);
  const source = readAccountSessionActivityGuardSource();
  installed[0].metadata.functions.account_native_activity_capture.bodySha256 = source.captureBodySha256;
  installed[0].metadata.tables.account_inactivity_policy.columns.push(['session_guard_enabled','bool',true,true,0]);
  installed[0].metadata.tables.account_lifecycle_activity.columns.push(['last_native_issue_xact','xid8',false,false,0]);
  installed[0].sessionGuard.observerEnabled = false;
  installed[0].sessionGuard.observerDefaultsOff = true;
  installed[0].sessionGuard.functions = [{identityMatches:true,private:true,bodySha256:source.guardBodySha256}];
  installed[0].sessionGuard.triggers = ['account_session_activity_admission','account_session_activity_verification']
    .map(name => ({name,bindingMatches:true,timingMatches:true}));

  const {definitions} = before[0].metadata.checks;
  const expectedCheckReference = {...before[0].metadata.checks,
    definitionsSha256:createHash('sha256').update(JSON.stringify(definitions)).digest('hex')};
  return { before, installed, expectedCheckReference };
}

test('fixed session guard checks bind the authentic 17 definitions to the native79 migration prefix', t => {
  const expected = readFixedAccountInactivityCheckReference();
  assert.equal(expected.postgresMajor,16);
  assert.equal(expected.definitions.length,17);
  assert.equal(expected.definitionsSha256,'cb310c1dd4f9c42a6ad9d0418acce6116e1b365b9306b0d6a0b5867150f5ebf2');
  const readFileSync = syncFs.readFileSync;
  t.mock.method(syncFs,'readFileSync',(filename,...args)=>{
    const raw = readFileSync(filename,...args);
    if (!String(filename).endsWith('20261117180000_account_inactivity_notice_off.sql')) return raw;
    const changed = Buffer.from(raw);
    changed[0] = changed[0] === 32 ? 45 : 32;
    return changed;
  });
  assert.throws(()=>readFixedAccountInactivityCheckReference(),/FIXED_INACTIVITY_SQL_PREFIX_CHANGED/);
});

test('session guard installer checks the exact before and installed OFF phases using only catalog reads', async () => {
  const { before, installed, expectedCheckReference } = sessionGuardCatalogRows({fixedChecks:true});
  const inspect = (phase, rows, {runtime = false, suppliedChecks = expectedCheckReference} = {}) =>
    (runtime ? verifyFixedRuntimeAccountSessionActivityGuard : verifyInstalledAccountSessionActivityGuardSchema)({
    phase, observerEnabled:phase === 'installed-on', expectedCheckReference:suppliedChecks, accessToken:'SYNTHETIC',
    fetchImpl:async (url,{method,body}) => {
      assert.match(url, /\/database\/query$/);
      assert.equal(method,'POST');
      const {query,read_only} = JSON.parse(body);
      assert.equal(read_only,true);
      assert.match(query,/pg_catalog\.pg_trigger/);
      assert.match(query,/pg_catalog\.pg_constraint/);
      assert.doesNotMatch(query,/from auth\.(?:users|sessions)\b/i);
      return Response.json(rows,{status:201});
    },
  });
  for (const [phase,rows] of [['before',before],['installed-off',installed]]) {
    assert.deepEqual(await inspect(phase,rows), {
      kind:'ACCOUNT_SESSION_ACTIVITY_GUARD_CATALOG',phase,catalogVerified:true,
      checkExpressionSemanticsVerified:true,
      observerEnabled:false,noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false,
    });
    const observed = structuredClone(rows);
    observed[0].metadata.policy.coverageStatus = 'CAPTURING';
    observed[0].metadata.policy.coverageStartedNull = false;
    assert.equal((await inspect(phase,observed)).catalogVerified,true);
    observed[0].metadata.policy.coverageStatus = 'INVALID';
    assert.equal((await inspect(phase,observed)).catalogVerified,true);
  }
  const refused = /ACCOUNT_SESSION_ACTIVITY_GUARD_CATALOG_REFUSED/;
  await assert.rejects(inspect('before',installed),refused);
  await assert.rejects(inspect('installed-off',before),refused);
  const enabled = structuredClone(installed);
  enabled[0].sessionGuard.observerEnabled = true;
  enabled[0].metadata.policy.coverageStatus = 'INVALID';
  enabled[0].metadata.policy.coverageStartedNull = false;
  await assert.rejects(inspect('installed-on',enabled),/ACCOUNT_SESSION_ACTIVITY_GUARD_PHASE_REQUIRED/);
  await assert.rejects(inspect('installed-on',installed,{runtime:true}),refused);
  await assert.rejects(inspect('installed-off',enabled,{runtime:true}),refused);
  assert.deepEqual(await inspect('installed-on',enabled,{runtime:true}),{
    kind:'ACCOUNT_SESSION_ACTIVITY_GUARD_CATALOG',phase:'installed-on',catalogVerified:true,
    checkExpressionSemanticsVerified:true,
    observerEnabled:true,noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false,
  });
  const drift = structuredClone(enabled);
  drift[0].metadata.checks.definitions[0][1] = 'CHECK (true)';
  const suppliedChecks = {...drift[0].metadata.checks,definitionsSha256:createHash('sha256')
    .update(JSON.stringify(drift[0].metadata.checks.definitions)).digest('hex')};
  await assert.rejects(inspect('installed-on',drift,{runtime:true,suppliedChecks}),refused);
  enabled[0].sessionGuard.automaticErasureOff = false;
  await assert.rejects(inspect('installed-on',enabled,{runtime:true}),refused);
  for (const change of [
    row => { row.metadata.policy.noticesEnabled = true; },
    row => { row.metadata.policy.deliveryQualified = true; },
    row => { row.metadata.policy.coverageStatus = 'CAPTURING'; },
    row => { row.sessionGuard.observerEnabled = true; },
    row => { row.sessionGuard.observerDefaultsOff = false; },
    row => { row.sessionGuard.automaticNoticesOff = false; },
    row => { row.sessionGuard.automaticErasureOff = false; },
    row => { row.sessionGuard.managedSessionQualified = false; },
    row => { row.sessionGuard.functions[0].private = false; },
    row => { row.sessionGuard.functions[0].bodySha256 = '0'.repeat(64); },
    row => { row.sessionGuard.triggers[0].bindingMatches = false; },
    row => { row.sessionGuard.triggers[1].timingMatches = false; },
    row => { row.sessionGuard.triggers.pop(); },
    row => { row.metadata.tables.account_lifecycle_activity.columns.pop(); },
    row => { row.metadata.functions.account_native_activity_capture.bodySha256 = '0'.repeat(64); },
    row => { row.metadata.functions.account_native_activity_token_hook.bodySha256 = '0'.repeat(64); },
    row => { row.metadata.tables.account_native_activity_receipt.directAccess = true; },
  ]) {
    const rows = structuredClone(installed);
    change(rows[0]);
    await assert.rejects(inspect('installed-off',rows),refused);
  }
});

test('managed owner login read binds two OFF catalog reads to exactly one fresh committed session without exposing markers', async () => {
  const {installed, expectedCheckReference} = sessionGuardCatalogRows();
  const anchor = {
    ownerHash:'a'.repeat(64), coverageHash:'b'.repeat(64),
    observedAt:'2026-12-01T11:00:00.123456Z', snapshotUpperXid:'4295067296',
  };
  const expectedResult = status => ({
    status, observerEnabled: false, noticesEnabled: false, automaticDeletionEnabled: false, activationAuthority: false,
  });
  const begin = (observation, {before = anchor, editAfter = () => {}} = {}) => {
    let calls = 0;
    return beginFixedManagedOwnerLoginObservation({
      expectedCheckReference, accessToken:'SYNTHETIC',
      fetchImpl:async (url,{method,body}) => {
        assert.match(url, /\/database\/query$/);
        assert.equal(method,'POST');
        const {query,read_only} = JSON.parse(body);
        assert.equal(read_only,true);
        assert.match(query,/pg_catalog\.pg_trigger/);
        assert.match(query,/from public\.profiles p join auth\.users u on u\.id = p\.id/);
        assert.match(query,/count\(\*\) from public\.profiles where role = 'owner'\) = 1/);
        assert.match(query,/p\.coverage_epoch, p\.coverage_status, pg_catalog\.to_char\(p\.coverage_started_at at time zone 'UTC'/);
        assert.match(query,/'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'\), p\.xmin::text/);
        const rows = structuredClone(installed);
        if (++calls === 1) {
          assert.doesNotMatch(query,/from auth\.sessions\b/);
          rows[0].managedOwnerLogin = before;
        } else {
          assert.ok(query.includes("coverage_hash = '"+anchor.coverageHash+"'"));
          assert.match(query,/s\.created_at > '2026-12-01T11:00:00\.123456Z'/);
          assert.match(query,/interval '5 minutes'/);
          assert.match(query,/trunc\([^;\n]+ \/ 4294967296\)/);
          assert.match(query,/upper_xid::text::numeric - 4295067296 > 1000000/);
          assert.match(query,/count\(\*\) from fresh_sessions\) <> 1/);
          assert.match(query,/last_native_issue_xact::text::numeric >= 4295067296/);
          assert.match(query,/mod\(a\.last_native_issue_xact::text::numeric, 4294967296\) = s\.row_xid/);
          assert.match(query,/pg_catalog\.pg_xact_status\(a\.last_native_issue_xact\) = 'committed'/);
          rows[0].managedOwnerLogin = observation;
          editAfter(rows[0]);
        }
        return Response.json(rows,{status:201});
      },
    });
  };
  for (const status of ['OBSERVED', 'OWNER_UNVERIFIED', 'COVERAGE_UNVERIFIED', 'WINDOW_UNVERIFIED', 'SESSION_UNVERIFIED', 'TRANSACTION_UNVERIFIED']) {
    const expected = 'MANAGED_OWNER_LOGIN_' + status;
    const finish = await begin(expected);
    assert.deepEqual(await finish(),expectedResult(expected));
  }
  for (const invalid of [null,{...anchor,ownerHash:null},{...anchor,coverageHash:null},{...anchor,observedAt:'2026-02-31T11:00:00.123456Z'},
    {...anchor,snapshotUpperXid:'0'},{...anchor,snapshotUpperXid:'18446744073709551616'},{...anchor,snapshotUpperXid:'3; SELECT'}]) {
    await assert.rejects(begin('MANAGED_OWNER_LOGIN_OBSERVED',{before:invalid}),/MANAGED_OWNER_LOGIN_BASELINE_REFUSED/);
  }
  const inconsistent = await begin('MANAGED_OWNER_LOGIN_OBSERVED',{
    editAfter:row => { row.sessionGuard.automaticNoticesOff = false; },
  });
  const malformed = await begin({...anchor,status:'MANAGED_OWNER_LOGIN_OBSERVED'});
  for (const finish of [inconsistent, malformed]) {
    assert.deepEqual(await finish(),{status:'MANAGED_OWNER_LOGIN_READ_REFUSED',activationAuthority:false});
  }
});

test('session guard enable readback keeps the initial hook and exact managed login anchor private in one process', async () => {
  const {installed} = sessionGuardCatalogRows({fixedChecks:true});
  const initial = {
    ownerHash:'a'.repeat(64), coverageHash:'b'.repeat(64),
    observedAt:'2026-12-01T11:00:00.123456Z', snapshotUpperXid:'4295067296',
  };
  const begin = ({before = 'CAPTURING', after = 'CAPTURING', hooks = [true, true],
    observations = ['MANAGED_OWNER_LOGIN_OBSERVED'], observeWindow = false, changedCheck = false,
    env, stage = 'one-step', observerEnabled = false, afterObserverEnabled = observerEnabled} = {}) => {
    const requests = [];
    const read = env ? runFixedSessionGuardLoginReadback
      : observeWindow ? observeFixedSessionGuardEnableReadback : beginFixedSessionGuardEnableReadback;
    const prepared = read({
      env, stage, onReady:status => requests.push(status),
      accessToken:'SYNTHETIC',
      fetchImpl:async (url,{method,body}) => {
        const stage = requests.push(method);
        if (method === 'GET') {
          assert.match(url,/\/config\/auth$/);
          return Response.json({hook_custom_access_token_enabled:hooks[stage === 1 ? 0 : 1],
            hook_custom_access_token_uri:expectedUri});
        }
        assert.equal(method,'POST');
        const {query,read_only} = JSON.parse(body);
        assert.equal(read_only,true);
        if (stage > 2) {
          assert.ok(query.includes("coverage_hash = '" + initial.coverageHash + "'"));
          assert.match(query,/when not exists \(select from fresh_sessions\) then 'MANAGED_OWNER_LOGIN_PENDING'/);
          assert.match(query,/when \(select count\(\*\) from fresh_sessions\) <> 1/);
          assert.match(query,/c\.upper_xid::text::numeric < 4295067296/);
          assert.match(query,/pg_catalog\.pg_xact_status\(a\.last_native_issue_xact\) = 'committed'/);
          assert.equal(query.includes('MANAGED_OWNER_LOGIN_MULTIPLE_ONE_MATCH'), Boolean(env));
        }
        const rows = structuredClone(installed);
        rows[0].sessionGuard.observerEnabled = stage === 2 ? observerEnabled : afterObserverEnabled;
        if (changedCheck) rows[0].metadata.checks.definitions[0][1] = 'CHECK (true)';
        rows[0].metadata.policy.coverageStatus = stage === 2 ? before : after;
        rows[0].metadata.policy.coverageStartedNull = false;
        rows[0].managedOwnerLogin = stage === 2 ? initial : observations.shift();
        return Response.json(rows,{status:201});
      },
    });
    return {prepared, requests};
  };
  const good = begin();
  const finish = await good.prepared;
  assert.deepEqual(await finish(),{status:'MANAGED_OWNER_LOGIN_OBSERVED',observerEnabled:false,
    noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false});
  assert.deepEqual(await finish(),{status:'MANAGED_OWNER_LOGIN_READ_REFUSED',activationAuthority:false});
  assert.deepEqual(good.requests,['GET','POST','POST','GET']);
  await assert.rejects(begin({hooks:[false]}).prepared,/MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED/);
  await assert.rejects(begin({before:'INVALID'}).prepared,/MANAGED_OWNER_LOGIN_BASELINE_REFUSED/);
  await assert.rejects(begin({changedCheck:true}).prepared,/MANAGED_OWNER_LOGIN_BASELINE_REFUSED/);
  for (const [options,status] of [
    [{after:'INVALID'},'MANAGED_OWNER_LOGIN_READ_REFUSED'],
    [{hooks:[true,false]},'MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED'],
    [{observations:['MANAGED_OWNER_LOGIN_TRANSACTION_UNVERIFIED']},'MANAGED_OWNER_LOGIN_TRANSACTION_UNVERIFIED'],
    [{observations:['MANAGED_OWNER_LOGIN_SESSION_UNVERIFIED']},'MANAGED_OWNER_LOGIN_SESSION_UNVERIFIED'],
  ]) {
    const refusal = await begin(options).prepared;
    const result = await refusal();
    assert.equal(result.status,status);
    assert.equal(result.activationAuthority,false);
    assert.equal((await refusal()).status,'MANAGED_OWNER_LOGIN_READ_REFUSED');
  }
  const delayed = begin({observations:['MANAGED_OWNER_LOGIN_PENDING','MANAGED_OWNER_LOGIN_OBSERVED']});
  const check = await delayed.prepared;
  assert.equal((await check()).status,'MANAGED_OWNER_LOGIN_PENDING');
  assert.equal((await check()).status,'MANAGED_OWNER_LOGIN_OBSERVED');
  assert.deepEqual(delayed.requests,['GET','POST','POST','POST','GET']);
  const sameProcess = begin({observeWindow:true});
  assert.equal((await sameProcess.prepared).status,'MANAGED_OWNER_LOGIN_OBSERVED');
  assert.deepEqual(sameProcess.requests,['GET','POST','MANAGED_OWNER_LOGIN_READY','POST','GET']);

  const env = { ...hostedHookOwner('enable'),
    RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION:'session-guard-login-readback',
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION:'OBSERVE-FRESH-OWNER-LOGIN-WITH-SESSION-GUARD-OFF',
    RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED:'false',
  };
  for (const field of Object.keys(env)) {
    const wrongOwner = begin({env:{...env,[field]:'unexpected'}});
    assert.deepEqual(await wrongOwner.prepared,{status:'OWNER_REQUIRED',activationAuthority:false});
    assert.deepEqual(wrongOwner.requests,[]);
  }
  assert.equal(isFixedActivityHookWriteOwner(env,'session-guard-login-readback'),false);
  const guarded = { ...env,
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION:'OBSERVE-FRESH-OWNER-LOGIN-WITH-SESSION-GUARD-ON',
  };
  assert.equal(isFixedActivityHookWriteOwner(guarded,'session-guard-login-readback'),false);
  const guardedRead = begin({env:guarded,observerEnabled:true});
  assert.deepEqual(await guardedRead.prepared,{status:'MANAGED_OWNER_LOGIN_OBSERVED',observerEnabled:true,
    noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false,authHookStatus:'HOOK_ENABLED_EXPECTED'});
  assert.deepEqual(guardedRead.requests,['GET','POST','MANAGED_OWNER_LOGIN_READY','POST','GET']);
  const wrongGuard = begin({env:guarded});
  assert.deepEqual(await wrongGuard.prepared,{status:'MANAGED_OWNER_LOGIN_BASELINE_REFUSED',activationAuthority:false});
  assert.deepEqual(wrongGuard.requests,['GET','POST']);
  const guardChanged = begin({env:guarded,observerEnabled:true,afterObserverEnabled:false});
  assert.deepEqual(await guardChanged.prepared,{status:'MANAGED_OWNER_LOGIN_READ_REFUSED',activationAuthority:false});
  assert.deepEqual(guardChanged.requests,['GET','POST','MANAGED_OWNER_LOGIN_READY','POST']);
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const runnerTemp = await fs.mkdtemp(join(tmpdir(), 'rr-owner-login-'));
  const hosted = { ...env, RUNNER_TEMP: runnerTemp, GITHUB_RUN_ID: '147' };
  try {
    const before = begin({ env: hosted, stage: 'prepare' });
    assert.deepEqual(await before.prepared, { status: 'MANAGED_OWNER_LOGIN_PREPARED', activationAuthority: false });
    assert.deepEqual(before.requests, ['GET','POST']);
    const duplicate = begin({ env: hosted, stage: 'prepare' });
    assert.equal((await duplicate.prepared).status, 'MANAGED_OWNER_LOGIN_READ_REFUSED');
    const after = begin({ env: hosted, stage: 'observe' });
    assert.equal((await after.prepared).status, 'MANAGED_OWNER_LOGIN_OBSERVED');
    assert.deepEqual(after.requests, ['GET','MANAGED_OWNER_LOGIN_READY','POST','GET']);
    assert.deepEqual(await fs.readdir(runnerTemp), []);
    const replay = begin({ env: hosted, stage: 'observe' });
    assert.equal((await replay.prepared).status, 'MANAGED_OWNER_LOGIN_READ_REFUSED');
    assert.deepEqual(replay.requests, []);
    const guardedHosted = { ...guarded, RUNNER_TEMP: runnerTemp, GITHUB_RUN_ID: '147' };
    const beforeGuarded = begin({ env: guardedHosted, stage: 'prepare', observerEnabled:true });
    assert.equal((await beforeGuarded.prepared).status, 'MANAGED_OWNER_LOGIN_PREPARED');
    const mismatchedMode = begin({ env: hosted, stage: 'observe' });
    assert.deepEqual(await mismatchedMode.prepared,{status:'MANAGED_OWNER_LOGIN_BASELINE_REFUSED',activationAuthority:false});
    assert.deepEqual(mismatchedMode.requests,[]);
    assert.deepEqual(await fs.readdir(runnerTemp), []);
    const wrongHeadBefore = begin({ env: hosted, stage: 'prepare' });
    assert.equal((await wrongHeadBefore.prepared).status, 'MANAGED_OWNER_LOGIN_PREPARED');
    const wrongHead = begin({ env: { ...hosted, GITHUB_SHA: '9'.repeat(40) }, stage: 'observe' });
    assert.equal((await wrongHead.prepared).status, 'MANAGED_OWNER_LOGIN_BASELINE_REFUSED');
    assert.deepEqual(wrongHead.requests, []);
  } finally {
    try { await fs.unlink(join(runnerTemp, 'ravradar-owner-login-147-1.json')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await fs.rmdir(runnerTemp);
  }
  const routed = begin({env});
  assert.deepEqual(await routed.prepared,{status:'MANAGED_OWNER_LOGIN_OBSERVED',observerEnabled:false,
    noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false,authHookStatus:'HOOK_ENABLED_EXPECTED'});
  assert.deepEqual(routed.requests,['GET','POST','MANAGED_OWNER_LOGIN_READY','POST','GET']);
  for (const suffix of ['NO_MATCH', 'ONE_MATCH', 'NONUNIQUE_MATCH']) {
    const status = 'MANAGED_OWNER_LOGIN_MULTIPLE_' + suffix;
    const diagnostic = begin({env,observations:[status]});
    assert.deepEqual(await diagnostic.prepared,{status,observerEnabled:false,
      noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false});
    assert.deepEqual(diagnostic.requests,['GET','POST','MANAGED_OWNER_LOGIN_READY','POST']);
    const strict = await begin({observations:[status]}).prepared;
    assert.deepEqual(await strict(),{status:'MANAGED_OWNER_LOGIN_READ_REFUSED',activationAuthority:false});
  }
  for (const [options,status,requests] of [
    [{observerEnabled:true},'MANAGED_OWNER_LOGIN_BASELINE_REFUSED',['GET','POST']],
    [{hooks:[false]},'MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED',['GET']],
  ]) {
    const refused = begin({env,...options});
    assert.deepEqual(await refused.prepared,{status,activationAuthority:false});
    assert.deepEqual(refused.requests,requests);
  }
});

test('guarded coverage starts at a fresh guarded login after two isolated proofs and stops on uncertain evidence', async () => {
  const { installed } = sessionGuardCatalogRows({ fixedChecks: true });
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const runnerTemp = await fs.mkdtemp(join(tmpdir(), 'rr-guarded-coverage-'));
  const env = {
    ...hostedHookOwner('enable'), RUNNER_TEMP: runnerTemp, GITHUB_RUN_ID: '147', GITHUB_TOKEN: 'SYNTHETIC_GITHUB',
    RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'guarded-coverage-start',
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'START-FIRST-GUARDED-ACCOUNT-COVERAGE',
    RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED: 'false',
  };
  const anchorFile = join(runnerTemp, 'ravradar-owner-login-147-1.json');
  try {
    for (const scenario of ['positive', 'wrong-hook', 'ambiguous', 'queued-weather', 'changed-main', 'lost-ack',
      'changed-receipt', 'missing-fence', 'hidden-auth-transactions', 'resumed', 'resume-stale', 'resume-changed-at-write',
      'notices-verified', 'notices-readback-changed', 'notices-lost-ack', 'notices-main-changed',
      'notices-missing-delivery', 'notices-delivery-other-head', 'notices-resume-unmatched-delivery',
      'notices-resume-already-enabled', 'notices-resume-partial', 'notices-resume-stale', 'notices-resume-off']) {
      const resume = scenario.startsWith('resume');
      const notices = scenario.startsWith('notices-');
      const time = (second, wholeMinute = false) => '2026-12-01T11:' + (wholeMinute ? '01:' : '00:') + second + '.123456Z';
      const provisional = time('03');
      const recoveringNotices = scenario.startsWith('notices-resume');
      const state = { enabled: resume, writes: [], command: 'prepare', hookReads: 0, resumedAt: null };
      const deliveryRun = 145;
      const repository = { id: 1306858343, full_name: env.GITHUB_REPOSITORY };
      const deliveryRunUrl = 'https://api.github.com/repos/' + repository.full_name + '/actions/runs/' + deliveryRun;
      const activationRequests = [];
      let savedProof;
      const runEnv = { ...env, RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: resume ?
        'RESUME-FIRST-GUARDED-ACCOUNT-COVERAGE@' + (scenario === 'resume-stale' ? time('00') : provisional)
        : notices ? 'START-FIRST-GUARDED-ACCOUNT-COVERAGE-AND-NOTICES-AFTER-VERIFIED-DELIVERY'
          : env.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION };
      const fetchImpl = async (url, request) => {
        if (state.command === 'activate') activationRequests.push(url);
        if (url.startsWith('https://api.github.com/')) {
          assert.equal(request.method, 'GET');
          assert.equal(request.headers.authorization, 'Bearer SYNTHETIC_GITHUB');
          if (url === deliveryRunUrl) {
            return Response.json({
              id: deliveryRun, run_attempt: 1, event: 'workflow_dispatch', workflow_id: 416498759,
              path: '.github/workflows/test-owner-notice-mail.yml', head_branch: 'main',
              head_sha: scenario === 'notices-delivery-other-head' ? 'f'.repeat(40) : env.GITHUB_SHA,
              repository, head_repository: repository, status: 'completed', conclusion: 'success',
            });
          }
          if (url === deliveryRunUrl + '/attempts/1/jobs?per_page=100') {
            return Response.json({ total_count: 1, jobs: [{
              name: 'owner-probe', run_id: deliveryRun, run_attempt: 1, head_sha: env.GITHUB_SHA,
              status: 'completed', conclusion: 'success', started_at: '2020-01-01T04:00:00Z',
              completed_at: '2020-01-01T04:10:00Z', steps: [{
                name: 'Open one fixed temporary owner window and remove only that probe',
                number: 8, status: 'completed', conclusion: 'success',
              }],
            }] });
          }
          if (url.endsWith('/git/ref/heads/main')) {
            const changed = scenario === 'changed-main' || (scenario === 'notices-main-changed' && state.command === 'activate');
            return Response.json({ ref: 'refs/heads/main', object: { type: 'commit', sha: changed ? 'f'.repeat(40) : env.GITHUB_SHA } });
          }
          if (url.endsWith('status=in_progress')) return Response.json({
            total_count: 1, workflow_runs: [{ id: 147, status: 'in_progress', head_branch: 'main' }],
          });
          if (url.endsWith('status=queued') && scenario === 'queued-weather')
            return Response.json({ total_count: 1, workflow_runs: [{ id: 148 }] });
          return Response.json({ total_count: 0, workflow_runs: [] });
        }
        if (url.includes('/analytics/endpoints/logs?')) {
          assert.equal(request.method, 'GET');
          assert.equal(request.headers.authorization, 'Bearer SYNTHETIC');
          const providerSha256 = 'c'.repeat(64);
          const sent = { kind: 'ACCOUNT_INACTIVITY_TEST_SEND_ACCEPTED', providerSha256, outcome: '' };
          return Response.json({ result: scenario === 'notices-resume-unmatched-delivery' ? [sent] : [sent, {
            kind: 'ACCOUNT_INACTIVITY_TEST_DELIVERY_SIGNATURE_VERIFIED', providerSha256, outcome: 'RETRY',
          }] });
        }
        if (request.method === 'GET') {
          state.hookReads += 1;
          return configResponse(!(scenario === 'wrong-hook' && state.command === 'arm' && state.hookReads === 2), expectedUri);
        }
        const { query, read_only } = JSON.parse(request.body);
        if (query.includes('as lifecycle_off')) {
          assert.equal(read_only, true);
          assert.doesNotMatch(query, /as session_fence_ok|as auth_transactions_visible/);
          assert.ok(query.includes('singleton and not notices_enabled and ' + (resume || state.command === 'activate' ? '' : 'not ') + 'session_guard_enabled'));
          return Response.json([{
            trip_ok: true, functions_ok: true, tables_ok: true, triggers_ok: true, erasure_off: true,
            notices_off: true, lifecycle_off: true, migration_rows: 1, named_rows: 1,
          }], { status: 201 });
        }
        if (query.includes('as session_fence_ok')) {
          assert.equal(read_only, false);
          assert.match(query, /^select coalesce\(pg_catalog.has_table_privilege\('auth\.sessions',/);
          assert.match(query, /as auth_transactions_visible;$/);
          assert.doesNotMatch(query, /\bfrom\b|\bupdate public\.|lock table/i);
          return Response.json([{session_fence_ok: scenario !== 'missing-fence',
            auth_transactions_visible: scenario !== 'hidden-auth-transactions'}], { status: 201 });
        }
        if (query.includes('$enable_verified_notices$')) {
          assert.equal(read_only, false);
          assert.equal(notices, true);
          assert.equal(state.command, 'activate');
          assert.deepEqual(state.writes, ['arm', 'start']);
          assert.ok(activationRequests.some(url => url.includes('/analytics/endpoints/logs?')));
          assert.match(query, /hold_id is null for share nowait/);
          assert.match(query, /account_automatic_erasure_policy where singleton and not enabled and not recovery_qualified/);
          assert.match(query, /set notices_enabled = true, delivery_qualified = true/);
          assert.match(query, /p\.coverage_started_at = '2026-12-01T11:01:03\.123456Z'::timestamptz/);
          assert.match(query, /r\.native_captured_at = /);
          assert.doesNotMatch(query, /update public\.account_automatic_erasure_policy|set coverage_started_at/);
          state.writes.push('notice');
          if (scenario === 'notices-lost-ack') throw new DOMException('Synthetic lost acknowledgement', 'AbortError');
          return Response.json(null, { status: 201 });
        }
        if (query.includes('as coverage_verified')) {
          assert.equal(read_only, true);
          const enabled = state.writes.includes('notice') || scenario === 'notices-resume-already-enabled';
          return Response.json([{
            coverage_verified: enabled && scenario !== 'notices-readback-changed',
            notices_enabled: enabled, erasure_off: true, recovery_clear: true,
          }], { status: 201 });
        }
        if (query.includes('as ready_to_enable')) {
          assert.equal(read_only, true);
          return Response.json([{ ready_to_enable: scenario !== 'notices-resume-partial' }], { status: 201 });
        }
        if (!read_only) {
          assert.match(query, new RegExp('p\\.session_guard_enabled = ' + state.enabled));
          assert.match(query, /coverage_started_at = pg_catalog\.clock_timestamp\(\)/);
          assert.match(query, /lock table auth\.sessions in share mode nowait/);
          if (state.command === 'start') {
            assert.match(query, /lock table auth\.sessions in share mode nowait;[\s\S]+from pg_catalog\.pg_stat_activity a/);
            assert.match(query, /a\.usename = 'supabase_auth_admin'[\s\S]+a\.state is null[\s\S]+a\.xact_start <= '2026-12-01T11:01:02.123456Z'/);
          } else {
            assert.doesNotMatch(query, /pg_stat_activity/);
          }
          assert.match(query, /where state <> 'CANCELLED'/);
          assert.match(query, /r\.native_captured_at = /);
          assert.match(query, /if not found then raise exception 'GUARDED_COVERAGE_STATE_CHANGED'/);
          if (resume) {
            assert.ok(query.includes("p.coverage_started_at = '" + provisional + "'::timestamptz"));
            if (scenario === 'resume-changed-at-write') {
              state.resumedAt = time('03', true);
              return Response.json(null, { status: 400 });
            }
            state.resumedAt = time('03', true);
          }
          state.writes.push(state.command);
          state.enabled = true;
          if (scenario === 'lost-ack') throw new DOMException('Synthetic lost acknowledgement', 'AbortError');
          return Response.json(null, { status: 201 });
        }
        if (query.includes("'observerEnabled', session_guard_enabled")) {
          const rows = coverageRows('CAPTURING', resume ? (state.resumedAt ?? provisional) : time('03', state.command === 'start'));
          rows[0].observedAt = time('04', resume || state.command === 'start');
          rows[0].policy[0].coverageEpoch = installed[0].policyEpoch;
          rows[0].policy[0].observerEnabled = state.enabled;
          return Response.json(rows, { status: 201 });
        }
        const rows = structuredClone(installed);
        rows[0].sessionGuard.observerEnabled = state.enabled;
        rows[0].metadata.policy.coverageStatus = 'CAPTURING';
        rows[0].metadata.policy.coverageStartedNull = false;
        rows[0].observedAt = time('02', state.command === 'start');
        if (query.includes('as "managedOwnerLogin"')) {
          rows[0].managedOwnerLogin = query.includes('fresh_sessions') ?
            (scenario === 'ambiguous' ? 'MANAGED_OWNER_LOGIN_SESSION_UNVERIFIED' : 'MANAGED_OWNER_LOGIN_OBSERVED')
            : { ownerHash: 'a'.repeat(64), coverageHash: (state.enabled ? 'c' : 'b').repeat(64),
              observedAt: time('01', state.enabled), snapshotUpperXid: '4295067296' };
        } else if (scenario === 'changed-receipt') {
          rows[0].receipt[0].armEpoch = '60000000-0000-4000-8000-000000000033';
        }
        return Response.json(rows, { status: 201 });
      };
      const run = stage => {
        state.command = stage;
        state.hookReads = 0;
        return runFixedGuardedCoverageStart({
          env: runEnv, accessToken: 'SYNTHETIC', stage, onReady() {}, onFinalProof: proof => { savedProof = proof; }, fetchImpl,
        });
      };
      const preflightRefusal = {
        'missing-fence': 'GUARDED_COVERAGE_SESSION_FENCE_UNAVAILABLE',
        'hidden-auth-transactions': 'GUARDED_COVERAGE_AUTH_TRANSACTIONS_UNAVAILABLE',
        'resume-stale': 'GUARDED_COVERAGE_PROVISIONAL_START_CHANGED',
      }[scenario];
      assert.equal((await run('prepare')).status, preflightRefusal ?? 'GUARDED_COVERAGE_BASELINE_READY', scenario);
      if (preflightRefusal) {
        assert.deepEqual(state.writes, []);
        continue;
      }
      const arm = await run('arm');
      if (resume) {
        assert.deepEqual(arm, { status: 'OWNER_REQUIRED', activationAuthority: false });
        assert.deepEqual(state.writes, []);
        const result = await run('start');
        if (scenario === 'resume-changed-at-write') {
          assert.equal(result.status, 'GUARDED_COVERAGE_WRITE_UNRESOLVED');
          assert.deepEqual(state.writes, []);
        } else {
          assert.equal(result.status, 'GUARDED_COVERAGE_STARTED');
          assert.deepEqual(state.writes, ['start']);
          assert.equal((await run('prepare')).status, 'GUARDED_COVERAGE_PROVISIONAL_START_CHANGED');
        }
        await assert.rejects(fs.access(anchorFile), { code: 'ENOENT' });
        continue;
      }
      const refusal = {
        'wrong-hook': 'MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED', ambiguous: 'MANAGED_OWNER_LOGIN_SESSION_UNVERIFIED',
        'queued-weather': 'FIXED_READ_MAIN_NOT_IDLE', 'changed-main': 'FIXED_READ_MAIN_CHANGED',
        'lost-ack': 'GUARDED_COVERAGE_WRITE_UNRESOLVED', 'changed-receipt': 'GUARDED_COVERAGE_WRITE_UNRESOLVED',
      }[scenario];
      assert.equal(arm.status, refusal ?? 'GUARDED_COVERAGE_PILOT_READY', scenario);
      assert.equal(arm.activationAuthority, false);
      if (refusal) {
        assert.deepEqual(state.writes, ['lost-ack', 'changed-receipt'].includes(scenario) ? ['arm'] : [], scenario);
      } else {
        const result = await run('start');
        assert.deepEqual(result, {
          status: 'GUARDED_COVERAGE_STARTED', coverageStartedAt: time('03', true),
          noticesEnabled: false, automaticDeletionEnabled: false, activationAuthority: false,
        }, scenario);
        assert.deepEqual(state.writes, ['arm', 'start']);
        assert.equal(savedProof.coverageStartedAt, result.coverageStartedAt);
        assert.equal(savedProof.runId, 147);
        if (notices) {
          state.command = 'activate';
          const activationEnv = recoveringNotices ? { ...env,
            RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'notice-activation',
            RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'ENABLE-VERIFIED-ACCOUNT-NOTICES@146',
          } : { ...runEnv, RAVRADAR_GUARDED_COVERAGE_PROOF: JSON.stringify(savedProof) };
          if (scenario !== 'notices-missing-delivery')
            activationEnv.RAVRADAR_NOTICE_DELIVERY_RUN_ID = String(deliveryRun);
          const activation = await runFixedGuardedNoticeActivation({
            env: activationEnv, accessToken: 'SYNTHETIC', fetchImpl,
            readProof: async args => {
              assert.equal(args.runId, 146);
              assert.equal(args.githubToken, 'SYNTHETIC_GITHUB');
              return { ...savedProof, runId: scenario === 'notices-resume-stale' ? 145 : 146 };
            },
          });
          const verified = ['notices-verified', 'notices-resume-off', 'notices-resume-already-enabled'].includes(scenario);
          const expectedStatus = verified ? 'ACCOUNT_NOTICE_ACTIVATION_VERIFIED' : ({
            'notices-main-changed': 'FIXED_READ_MAIN_CHANGED',
            'notices-resume-partial': 'ACCOUNT_NOTICE_ACTIVATION_PRECONDITION_REFUSED',
            'notices-resume-stale': 'ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED',
            'notices-missing-delivery': 'ACCOUNT_NOTICE_ACTIVATION_DELIVERY_PROOF_REQUIRED',
            'notices-delivery-other-head': 'ACCOUNT_NOTICE_ACTIVATION_DELIVERY_PROOF_REQUIRED',
            'notices-resume-unmatched-delivery': 'ACCOUNT_NOTICE_ACTIVATION_DELIVERY_PROOF_REQUIRED',
          }[scenario] ?? 'ACCOUNT_NOTICE_ACTIVATION_UNCONFIRMED');
          assert.deepEqual(activation, verified ? { status: expectedStatus, noticesEnabled: true, automaticDeletionEnabled: false }
            : { status: expectedStatus }, scenario);
          const wrote = ['notices-verified', 'notices-resume-off', 'notices-readback-changed', 'notices-lost-ack'].includes(scenario);
          assert.deepEqual(state.writes, wrote ? ['arm', 'start', 'notice'] : ['arm', 'start'], scenario);
          if (expectedStatus === 'ACCOUNT_NOTICE_ACTIVATION_DELIVERY_PROOF_REQUIRED') {
            const allowedReads = {
              'notices-missing-delivery': 0, 'notices-delivery-other-head': 1, 'notices-resume-unmatched-delivery': 3,
            };
            assert.equal(activationRequests.length, allowedReads[scenario], scenario);
          }
        }
      }
      await assert.rejects(fs.access(anchorFile), { code: 'ENOENT' });
    }
  } finally {
    try { await fs.unlink(anchorFile); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await fs.rmdir(runnerTemp);
  }
});

function coverageStartFixture({
  receipt = nativeReceiptRows('CAPTURED'),
  after, firstHookConfig = true, finalHookConfig = true, writeStatus = 201, loseWriteResponse = false,
} = {}) {
  if (after === undefined) {
    after = coverageRows('CAPTURING', '2026-11-22T12:00:04.000000Z');
    after[0].observedAt = '2026-11-22T12:00:05.000000Z';
    after[0].policy[0].coverageEpoch = receipt[0].policyEpoch;
  }
  const calls = [];
  const env = { ...hostedHookOwner('coverage-start'),
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'START-COVERAGE-AFTER-OBSERVED-ORDINARY-LOGIN',
    RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED: 'false' };
  const fetchImpl = async (url, request) => {
    assert.equal(request.redirect, 'error');
    assert.equal(request.credentials, 'omit');
    assert.equal(request.cache, 'no-store');
    if (request.method === 'GET') {
      assert.match(url, /\/config\/auth$/);
      const enabled = calls.length === 0 ? firstHookConfig : finalHookConfig;
      calls.push('hook');
      return configResponse(enabled, expectedUri);
    }
    assert.match(url, /\/database\/query$/);
    assert.equal(request.method, 'POST');
    const body = JSON.parse(request.body);
    if (body.read_only === false) {
      calls.push('start');
      assert.deepEqual(body, { query: fixedAccountActivityCoverageStartQuery, read_only: false });
      assert.match(body.query, /coverage_started_at = pg_catalog\.clock_timestamp\(\)/);
      assert.match(body.query, /p\.coverage_status = 'UNKNOWN' and p\.coverage_started_at is null/);
      assert.match(body.query, /r\.coverage_epoch = p\.coverage_epoch/);
      assert.match(body.query, /r\.native_captured_at >= r\.native_started_at/);
      assert.match(body.query, /not p\.notices_enabled and not p\.delivery_qualified/);
      assert.doesNotMatch(body.query, /set .*notices_enabled|auth\.users|public\.profiles|interval/i);
      if (loseWriteResponse) throw new DOMException('Synthetic lost acknowledgment', 'AbortError');
      return Response.json(null, { status: writeStatus });
    }
    assert.equal(body.read_only, true);
    if (body.query === fixedAccountActivityCoverageQuery) {
      calls.push('coverage');
      return Response.json(after, { status: 201 });
    }
    assert.match(body.query, /from public\.account_native_activity_receipt/);
    calls.push('receipt');
    return Response.json(receipt, { status: 201 });
  };
  return { calls, run: overrides => runFixedAccountActivityHookOperation({
    operation: 'coverage-start', env, accessToken: 'SYNTHETIC', fetchImpl, ...overrides,
  }) };
}

test('observed ordinary login and independent native capture start only the same live OFF epoch', async () => {
  const fixture = coverageStartFixture();
  assert.deepEqual(await fixture.run(), {
    status: 'COVERAGE_STARTED_VERIFIED', coverageStartedAt: '2026-11-22T12:00:04.000000Z',
    nativeCaptureObserved: true, operatorAttestedOrdinaryAuthResponse: true,
    noticesEnabled: false, deliveryQualified: false, automaticDeletionEnabled: false,
  });
  assert.deepEqual(fixture.calls, ['hook', 'receipt', 'start', 'coverage', 'hook']);

  const unsafe = coverageStartFixture();
  assert.deepEqual(await unsafe.run({ env: { ...hostedHookOwner('coverage-start'),
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'START-COVERAGE-AFTER-OBSERVED-ORDINARY-LOGIN',
    RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED: 'true' } }), { status: 'OWNER_REQUIRED' });
  assert.deepEqual(unsafe.calls, []);

  const pending = coverageStartFixture({ receipt: nativeReceiptRows('ARMED') });
  assert.deepEqual(await pending.run(), { status: 'COVERAGE_START_CAPTURE_REQUIRED', receiptStatus: 'NATIVE_RECEIPT_ARMED' });
  assert.deepEqual(pending.calls, ['hook', 'receipt']);

  const disabled = coverageStartFixture({ firstHookConfig: false });
  assert.deepEqual(await disabled.run(), { status: 'COVERAGE_START_AUTH_HOOK_REQUIRED' });
  assert.deepEqual(disabled.calls, ['hook']);
});

test('coverage start distinguishes definite permission failure and never retries a possible write', async () => {
  const denied = coverageStartFixture({ writeStatus: 403 });
  assert.deepEqual(await denied.run(), { status: 'COVERAGE_START_PERMISSION_REFUSED' });
  assert.deepEqual(denied.calls, ['hook', 'receipt', 'start']);

  const invalid = coverageRows('INVALID');
  const wrongEpoch = coverageRows('CAPTURING', '2026-11-22T12:00:04.000000Z');
  wrongEpoch[0].observedAt = '2026-11-22T12:00:05.000000Z';
  const olderStart = coverageRows('CAPTURING', '2026-11-22T12:00:00.000000Z');
  olderStart[0].policy[0].coverageEpoch = nativeReceiptRows('CAPTURED')[0].policyEpoch;
  for (const options of [
    { loseWriteResponse: true },
    { after: invalid },
    { after: wrongEpoch },
    { after: olderStart },
    { finalHookConfig: false },
  ]) {
    const fixture = coverageStartFixture(options);
    const result = await fixture.run();
    assert.equal(result.status, 'COVERAGE_START_UNRESOLVED');
    assert.deepEqual(fixture.calls, ['hook', 'receipt', 'start', 'coverage', 'hook']);
    assert.doesNotMatch(JSON.stringify(result), /60000000-|SYNTHETIC|@/);
  }
});

test('normal catalogue read qualifies the installed signup bootstrap without reading user rows', async () => {
  const env = { ...hostedHookOwner('enable'), GITHUB_JOB: 'read-fixed-supabase-metadata',
    RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'catalog-read' };
  delete env.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION;
  let calls = 0;
  const { installed } = sessionGuardCatalogRows({ fixedChecks: true });
  let rows;
  let hookResponse = () => configResponse(true, expectedUri);
  const fetchImpl = async (url, request) => {
    calls++;
    if (url.endsWith('/config/auth')) {
      assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/config/auth');
      assert.equal(request.method, 'GET');
      assert.equal(request.body, undefined);
      return hookResponse();
    }
    assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query');
    assert.equal(request.method, 'POST');
    const body = JSON.parse(request.body);
    assert.equal(body.read_only, true);
    assert.match(body.query, /from public\.account_native_activity_receipt/);
    assert.match(body.query, /account_session_activity_verification/);
    assert.match(body.query, /from pg_catalog\.pg_trigger t/);
    assert.match(body.query, /t\.tgtype = 21/);
    assert.match(body.query, /t\.tgattr::text = email\.attnum::text/);
    assert.match(body.query, /p\.oid = t\.tgfoid/);
    assert.match(body.query, /where cn\.nspname = 'auth' and c\.relname = 'users'/);
    assert.doesNotMatch(body.query, /\b(?:from|join)\s+(?:auth\.users|public\.profiles)\b/i);
    assert.doesNotMatch(body.query, /\b(?:insert|update|delete|create|alter|grant|revoke)\s/i);
    return Response.json(rows, { status: 201 });
  };
  const read = overrides => runFixedAccountActivityCatalogRead({ env, accessToken: 'test', fetchImpl, ...overrides });
  assert.deepEqual(await read({ env: { ...env, RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'enable' } }), { status: 'OWNER_REQUIRED' });
  assert.equal(calls, 0);
  const installedBody = async (file, lineEnding = '\n') => {
    const source = await fs.readFile(new URL('../supabase/' + file, import.meta.url), 'utf8');
    const body = /^create or replace function public\.handle_new_ravradar_user\(\)[\s\S]*?\bas\s+\$\$([\s\S]*?)\$\$;/mi
      .exec(source)?.[1];
    assert(body);
    const trimmed = body.replaceAll('\r\n', '\n').replace(/^[ \n\r\t]+|[ \n\r\t]+$/g, '');
    return createHash('sha256').update(trimmed.replaceAll('\n', lineEnding)).digest('hex');
  };
  const valid = { triggerMatches: true, functionMatches: true, ownerMatches: true,
    bodySha256: await installedBody('INSTALL-RAVRADAR-4.0.43.sql'), executeAcl: 'HISTORICAL_PUBLIC_EXECUTE' };
  const crlf = { ...valid, bodySha256: await installedBody('INSTALL-RAVRADAR-4.0.43.sql', '\r\n') };
  assert.notEqual(crlf.bodySha256, valid.bodySha256);
  const legacy = { ...valid, bodySha256: await installedBody('RavRadar-4.0.41-permissions.sql'),
    executeAcl: 'OWNER_ONLY' };
  const cases = [
    ['UNARMED', 'NATIVE_RECEIPT_UNARMED', [valid],
      { status: 'SIGNUP_BOOTSTRAP_CATALOG_VERIFIED', installerVersion: '4.0.43', executeAcl: valid.executeAcl }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [crlf],
      { status: 'SIGNUP_BOOTSTRAP_CATALOG_VERIFIED', installerVersion: '4.0.43', executeAcl: crlf.executeAcl }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [legacy],
      { status: 'SIGNUP_BOOTSTRAP_CATALOG_VERIFIED', installerVersion: '4.0.41', executeAcl: legacy.executeAcl }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', null, { status: 'SIGNUP_BOOTSTRAP_MISSING' }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [{ ...valid, triggerMatches: false }], { status: 'SIGNUP_BOOTSTRAP_REFUSED' }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [{ ...valid, functionMatches: false }], { status: 'SIGNUP_BOOTSTRAP_REFUSED' }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [{ ...valid, ownerMatches: false }], { status: 'SIGNUP_BOOTSTRAP_REFUSED' }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [valid, legacy], { status: 'SIGNUP_BOOTSTRAP_REFUSED' }],
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [{ ...valid, bodySha256: 'e'.repeat(64) }],
      { status: 'SIGNUP_BOOTSTRAP_UNRECOGNIZED_BODY' }],
    ...['DOCUMENTED_API_ROLE_GRANTS_ONLY', 'NON_OWNER_GRANT_OPTION', 'UNREVIEWED'].map(executeAcl =>
      ['ARMED', 'NATIVE_RECEIPT_ARMED', [{ ...valid, executeAcl }],
        { status: 'SIGNUP_BOOTSTRAP_UNREVIEWED_ACL', installerVersion: '4.0.43', executeAcl }]),
    ['ARMED', 'NATIVE_RECEIPT_ARMED', [{ ...valid, executeAcl: 'unknown-cluster-role' }],
      { status: 'SIGNUP_BOOTSTRAP_UNREVIEWED_ACL', installerVersion: '4.0.43', executeAcl: 'UNREVIEWED' }],
    ['CAPTURED', 'NATIVE_CAPTURE_OBSERVED', [valid],
      { status: 'SIGNUP_BOOTSTRAP_CATALOG_VERIFIED', installerVersion: '4.0.43', executeAcl: valid.executeAcl }],
  ];
  for (const [fixture, status, metadata, signupBootstrap] of cases) {
    rows = structuredClone(installed);
    rows[0].receipt = nativeReceiptRows(fixture)[0].receipt;
    rows[0].signupBootstrap = metadata;
    assert.deepEqual(await read(), {
      status, sourceBodyAndAclVerified: true, nativeCaptureObserved: fixture === 'CAPTURED',
      authResponseObserved: false, activityEligibility: 'HOLD', coverageStartAuthority: false,
      noticesEnabled: false, automaticDeletionEnabled: false, signupBootstrap, authHookStatus: 'HOOK_ENABLED_EXPECTED',
    });
  }
  hookResponse = () => new Response(syntheticSecret, { status: 403 });
  const configRefused = await read();
  assert.equal(configRefused.signupBootstrap.status, 'SIGNUP_BOOTSTRAP_CATALOG_VERIFIED');
  assert.equal(configRefused.authHookStatus, 'PERMISSION_REFUSED');
  assert(!JSON.stringify(configRefused).includes(syntheticSecret));

  rows = nativeReceiptRows('CAPTURED');
  rows[0].signupBootstrap = [valid];
  assert.deepEqual(await read(), { status: 'NATIVE_RECEIPT_REFUSED' });
  assert.equal(calls, 2 * (cases.length + 1) + 1, 'no Auth config transport after a catalogue refusal');
});

test('arm admits exactly unarmed, Auth disabled with an empty URI, and the same epochs on readback', async () => {
  const before = nativeReceiptRows();
  const after = nativeReceiptRows('ARMED');
  after[0].observedAt = '2026-11-22T12:00:05.000000Z';
  after[0].receipt[0].armedAt = '2026-11-22T12:00:04.000000Z';
  const owner = hostedHookOwner('arm');
  async function exercise({ prior = before, state = configResponse(false, null), current = after,
    write = () => Response.json([], { status: 201 }), env = owner } = {}) {
    const calls = [];
    const result = await runFixedAccountActivityHookOperation({
      operation: 'arm', env, accessToken: syntheticSecret,
      fetchImpl: async (url, request) => {
        if (url.endsWith('/config/auth')) {
          assert.equal(request.method, 'GET');
          calls.push('auth');
          return state;
        }
        assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query');
        assert.equal(request.method, 'POST');
        assert.equal(request.redirect, 'error');
        const body = JSON.parse(request.body);
        if (body.read_only) {
          assert.notEqual(body.query, fixedNativeActivityReceiptArmQuery);
          calls.push('read');
          return Response.json(calls.length === 1 ? prior : current, { status: 201 });
        }
        calls.push('arm');
        assert.deepEqual(body, { query: fixedNativeActivityReceiptArmQuery, read_only: false });
        return write();
      },
    });
    assert(!JSON.stringify(result).includes(syntheticSecret));
    return { result, calls };
  }

  const success = await exercise();
  assert.deepEqual(success.calls, ['read', 'auth', 'arm', 'read']);
  assert.equal(success.result.status, 'NATIVE_RECEIPT_ARMED_VERIFIED');
  assert.equal(typeof success.result.coverageEpochSha256, 'string');
  assert.equal(Object.hasOwn(success.result, 'policyEpochSha256'), false);
  for (const key of ['nativeCaptureObserved', 'authResponseObserved', 'noticesEnabled', 'automaticDeletionEnabled'])
    assert.equal(success.result[key], false);
  for (const uuid of [before[0].policyEpoch, before[0].receipt[0].armEpoch])
    assert(!JSON.stringify(success.result).includes(uuid));

  const deniedOwner = await exercise({ env: { ...owner, RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'wrong' } });
  assert.deepEqual(deniedOwner, { result: { status: 'OWNER_REQUIRED' }, calls: [] });
  const repeated = await exercise({ prior: after });
  assert.equal(repeated.result.status, 'NATIVE_RECEIPT_ARM_PRECONDITION_REFUSED');
  assert.deepEqual(repeated.calls, ['read']);
  const invalidPolicy = structuredClone(before);
  invalidPolicy[0].metadata.policy.coverageStatus = 'INVALID';
  const invalid = await exercise({ prior: invalidPolicy });
  assert.equal(invalid.result.status, 'NATIVE_RECEIPT_REFUSED');
  assert.deepEqual(invalid.calls, ['read']);

  for (const [enabled, uri] of [[true, expectedUri], [false, expectedUri], [false, 'other']]) {
    const wrongAuth = await exercise({ state: configResponse(enabled, uri) });
    assert.equal(wrongAuth.result.status, 'NATIVE_RECEIPT_ARM_AUTH_DISABLED_EMPTY_REQUIRED');
    assert.deepEqual(wrongAuth.calls, ['read', 'auth']);
  }
  const deniedWrite = await exercise({ write: () => new Response(null, { status: 403 }) });
  assert.equal(deniedWrite.result.status, 'NATIVE_RECEIPT_ARM_PERMISSION_REFUSED');
  assert.deepEqual(deniedWrite.calls, ['read', 'auth', 'arm']);
  const unknownWrite = await exercise({ write: () => { throw new DOMException(syntheticSecret, 'AbortError'); } });
  assert.deepEqual(unknownWrite.result, { status: 'NATIVE_RECEIPT_ARM_WRITE_UNRESOLVED', receiptStatus: 'NATIVE_RECEIPT_ARMED' });
  assert.deepEqual(unknownWrite.calls, ['read', 'auth', 'arm', 'read']);

  for (const mutate of [
    rows => { rows[0].policyEpoch = rows[0].receipt[0].coverageEpoch = '60000000-0000-4000-8000-000000000009'; },
    rows => { rows[0].receipt[0].armEpoch = '60000000-0000-4000-8000-000000000008'; },
    rows => { rows[0].receipt[0].armedAt = before[0].observedAt; },
  ]) {
    const current = structuredClone(after);
    mutate(current);
    const wrongReadback = await exercise({ current });
    assert.equal(wrongReadback.result.status, 'NATIVE_RECEIPT_ARM_WRITE_UNRESOLVED');
    assert.deepEqual(wrongReadback.calls, ['read', 'auth', 'arm', 'read']);
  }
});

test('current enable requires the exact installed SQL80 receipt and never falls back to the old catalog', async () => {
  const invalid = [
    goodHookCatalog(),
    ...[
      rows => rows[0].metadata.functions.account_native_activity_token_hook.bodySha256 = readAccountInactivitySource().bodies.account_native_activity_token_hook,
      rows => rows[0].metadata.functions.account_native_activity_token_hook.authAdminExecute = false,
      rows => rows[0].metadata.tables.account_native_activity_receipt.directAccess = true,
      rows => rows[0].authAdminPublicUsage = false,
      rows => rows[0].receipt[0].coverageEpoch = '60000000-0000-4000-8000-000000000009',
      rows => rows[0].metadata.policy.noticesEnabled = true,
    ].map(change => { const rows = nativeReceiptRows('ARMED'); change(rows); return rows; }),
  ];
  for (const rows of invalid) {
    let calls = 0;
    const result = await runFixedAccountActivityHookOperation({
      operation: 'enable', env: hostedHookOwner('enable'), accessToken: 'test',
      fetchImpl: async (url, request) => {
        calls++;
        assert.equal(url, 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query');
        assert.equal(request.method, 'POST');
        const body = JSON.parse(request.body);
        assert.equal(body.read_only, true);
        assert.match(body.query, /from public\.account_native_activity_receipt/);
        assert(!body.query.includes(fixedNativeActivityReceiptArmQuery));
        return Response.json(rows, { status: 201 });
      },
    });
    assert.deepEqual(result, { status: 'NATIVE_RECEIPT_REFUSED' });
    assert.equal(calls, 1, 'no fallback, Auth GET or PATCH after refused receipt');
    assert(!JSON.stringify(result).includes(syntheticSecret));
  }
});

test('native receipt append preserves the whole original hook except the explicit optional observer', () => {
  const old = readAccountInactivitySource().migrations[1].sql.match(/as \$token_hook\$\n([\s\S]*?)\n\$token_hook\$;/)[1];
  const append = readFixedNativeActivityReceiptSource();
  const body = append.sql.match(/as \$token_hook\$\n([\s\S]*?)\n\$token_hook\$;/)[1];
  const start = body.indexOf('  capture_result := public.account_native_activity_capture(target);');
  const end = body.indexOf("  return jsonb_build_object('claims',event->'claims');");
  assert(start > 0 && end > start);
  const inverse = (body.slice(0,start) + '  perform public.account_native_activity_capture(target);\n' + body.slice(end))
    .replace('declare target uuid; native_started timestamptz := pg_catalog.clock_timestamp(); capture_result jsonb;', 'declare target uuid;');
  assert.equal(inverse,old);
  assert.equal((append.sql.match(/create or replace function/g)||[]).length,1);
  assert.match(body,/if capture_result->'recorded' = 'true'::jsonb then/);
  assert.match(body,/native_started >= r\.armed_at/);
  assert.match(body,/for update nowait/);
  assert(!/update public\.account_inactivity_policy|raise notice|raise log/i.test(append.sql));
  const ddl = append.sql.slice(append.sql.indexOf('create table'),append.sql.indexOf('alter table'));
  assert(!/user_id|token|claims|email/i.test(ddl));
  assert(!/\$[0-9]|coverage_status\s*=\s*'CAPTURING'|gen_random_uuid|account_activity_journal/.test(fixedNativeActivityReceiptArmQuery));
  assert.match(fixedNativeActivityReceiptArmQuery,/r\.armed_at is null/);
  assert.match(fixedNativeActivityReceiptArmQuery,/armed_at = pg_catalog\.clock_timestamp\(\)/);
});

test('native receipt reader sends only the fixed read-only metadata query and never arms', async () => {
  let calls = 0, actualQuery;
  const result = await readFixedNativeActivityReceipt({ accessToken:'SYNTHETIC',fetchImpl:async(url,request)=>{
    calls++;assert.equal(url,'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query');
    assert.equal(request.method,'POST');assert.equal(request.redirect,'error');assert.equal(request.credentials,'omit');
    assert.equal(request.cache,'no-store');assert.equal(request.signal.aborted,false);
    const payload=JSON.parse(request.body);actualQuery=payload.query;assert.equal(payload.read_only,true);
    assert.match(payload.query,/\('account_native_activity_receipt'\)/);
    assert.match(payload.query,/from public\.account_native_activity_receipt/);
    // Privilege-name literals in the reused catalog are not SQL writes. The
    // fixed endpoint's read_only flag also enforces this independently.
    assert(!/\b(?:update|insert into|delete from)\s+public\./i.test(payload.query));
    assert(!payload.query.includes(fixedNativeActivityReceiptArmQuery));
    return Response.json(nativeReceiptRows(),{status:201});
  }});
  const tableSource = " from targets w left join pg_catalog.pg_class c on c.oid=pg_catalog.to_regclass('public.'||w.name)),";
  const receiptTableSource = " from (select name from targets union all values ('account_native_activity_receipt')) w left join pg_catalog.pg_class c on c.oid=pg_catalog.to_regclass('public.'||w.name)),";
  const split = actualQuery.split('\n    from (');
  assert.equal(split.length, 2);
  assert.ok(split[1].endsWith(') as saved;'));
  const inner = split[1].slice(0, -') as saved;'.length);
  assert.equal(inner.split(receiptTableSource).length, 2, 'only tables gains the receipt target');
  assert.equal(inner.replace(receiptTableSource, tableSource), accountInactivityCatalogQuery.trim().replace(/;$/, ''),
    'all legacy targets, CHECK definitions and other metadata remain the exact original query');
  assert.equal(calls,1);assert.equal(result.status,'NATIVE_RECEIPT_UNARMED');
  assert.equal(result.nativeCaptureObserved,false);assert.equal(result.authResponseObserved,false);
  assert.equal(result.coverageStartAuthority,false);assert.equal(result.activityEligibility,'HOLD');
  assert.equal(result.noticesEnabled,false);assert.equal(result.automaticDeletionEnabled,false);
});

test('native-only receipt retains exact times and epoch hashes without claiming login response or policy authority', async () => {
  for(const state of ['ARMED','CAPTURED']) {
    const rows=nativeReceiptRows(state);
    const result=await readFixedNativeActivityReceipt({accessToken:'SYNTHETIC',fetchImpl:async()=>Response.json(rows,{status:201})});
    assert.equal(result.status,state==='CAPTURED'?'NATIVE_CAPTURE_OBSERVED':'NATIVE_RECEIPT_ARMED');
    assert.equal(result.armedAt,rows[0].receipt[0].armedAt);assert.equal(result.nativeStartedAt,rows[0].receipt[0].nativeStartedAt);
    assert.equal(result.nativeCapturedAt,rows[0].receipt[0].nativeCapturedAt);
    assert.equal(result.sourceBodyAndAclVerified,true);assert.equal(result.nativeCaptureObserved,state==='CAPTURED');
    assert.equal(result.checkExpressionSemanticsVerified,false);assert.equal(result.authResponseObserved,false);
    assert.equal(result.coverageStartAuthority,false);assert.equal(result.automaticDeletionEnabled,false);
    for(const uuid of [rows[0].receipt[0].armEpoch,rows[0].receipt[0].coverageEpoch])assert(!JSON.stringify(result).includes(uuid));
    assert.match(result.armEpochSha256,/^[a-f0-9]{64}$/);assert.match(result.coverageEpochSha256,/^[a-f0-9]{64}$/);
  }
});

test('native receipt refuses old or changed source, rights, epoch, chronology and wider metadata', async () => {
  const base=nativeReceiptRows('CAPTURED');
  for(const mutate of [
    r=>r[0].metadata.functions.account_native_activity_token_hook.bodySha256=readAccountInactivitySource().bodies.account_native_activity_token_hook,
    r=>r[0].metadata.functions.account_native_activity_token_hook.authAdminExecute=false,
    r=>r[0].metadata.functions.account_native_activity_token_hook.serviceExecute=true,
    r=>r[0].metadata.tables.account_native_activity_receipt.directAccess=true,
    r=>r[0].metadata.tables.account_native_activity_receipt.unexpectedColumnAcl=true,
    r=>r[0].metadata.tables.account_native_activity_receipt.forceRls=false,
    r=>r[0].metadata.tables.account_native_activity_receipt.owner='rr_native_test',
    r=>r[0].metadata.policy.coverageStatus='INVALID',
    r=>r[0].authAdminPublicUsage=false,
    r=>r[0].policyEpoch='60000000-0000-4000-8000-000000000009',
    r=>r[0].receipt.push(structuredClone(r[0].receipt[0])),
    r=>r[0].receipt[0].userId=syntheticSecret,
    r=>r[0].receipt[0].armEpoch=null,
    r=>r[0].receipt[0].coverageEpoch=null,
    r=>r[0].receipt[0].nativeStartedAt='2026-11-22T11:59:59.999999Z',
    r=>r[0].receipt[0].nativeCapturedAt='2026-11-22T12:00:00.500000Z',
    r=>r[0].receipt[0].nativeCapturedAt=null,
    r=>r[0].observedAt='2026-11-22T12:00:01.500000Z',
  ]) {
    const rows=structuredClone(base);mutate(rows);
    assert.deepEqual(await readFixedNativeActivityReceipt({accessToken:'SYNTHETIC',fetchImpl:async()=>Response.json(rows,{status:201})}),{status:'NATIVE_RECEIPT_REFUSED'});
  }
});

test('native receipt cannot turn missing credentials, denied access, abort or incomplete JSON into positive evidence', async () => {
  let calls=0;
  assert.deepEqual(await readFixedNativeActivityReceipt({accessToken:'',fetchImpl:async()=>{calls++;}}),{status:'CREDENTIAL_UNAVAILABLE'});
  assert.equal(calls,0);
  for(const status of [401,403,500]) {
    let bodyRead=false;
    const result=await readFixedNativeActivityReceipt({accessToken:'SYNTHETIC',fetchImpl:async()=>({status,get body(){bodyRead=true;throw Error(syntheticSecret);}})});
    assert.equal(bodyRead,false);assert.deepEqual(result,{status:[401,403].includes(status)?'NATIVE_RECEIPT_PERMISSION_REFUSED':'NATIVE_RECEIPT_UNAVAILABLE'});
  }
  for(const fetchImpl of [
    async()=>{throw new DOMException(syntheticSecret,'AbortError');},
    async()=>new Response(syntheticSecret,{status:201}),
    async()=>new Response('{}',{status:201,headers:{'content-length':'65537'}}),
    async()=>({status:201,redirected:true}),
  ])assert.deepEqual(await readFixedNativeActivityReceipt({accessToken:'SYNTHETIC',fetchImpl}),{status:'NATIVE_RECEIPT_UNAVAILABLE'});
});

test('proposed native receipt fixture refuses any non-owned server before creation or SQL changes', async () => {
  let sqlCalls=0;
  await assert.rejects(exerciseAccountNativeReceipt({repositoryRoot:new URL('..',import.meta.url),
    psql:async()=>'*',runSql:async()=>{sqlCalls++;}}),/Existing owned native host only/);
  assert.equal(sqlCalls,0);
});

test('backend maintenance routes the two exact purposes to disjoint operations under both locks', async () => {
  const workflow = (await fs.readFile(new URL('../.github/workflows/apply-weather-model-binding-only.yml', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const [header, jobDefinitions] = workflow.split('\njobs:\n');
  const jobs = new Map([...jobDefinitions.matchAll(/^  ([a-z0-9-]+):\n([\s\S]*?)(?=^  [a-z0-9-]+:\n|(?![\s\S]))/gm)].map(([, name, body]) => [name, body]));
  const admit = (expression, confirmation) => Function('startsWith', 'inputs', 'return (' + expression + ')')(
    (value, prefix) => value.toLowerCase().startsWith(prefix.toLowerCase()), { confirmation });
  const maintenance = 'maintain-trip-log-and-erasure-policy';
  const edge = 'DEPLOY-TRIP-LOG-EDGE-ONLY';
  const erasure = 'ENABLE-VERIFIED-ACCOUNT-ERASURE@146@147';
  for (const confirmation of [edge, erasure]) {
    const selected = [...jobs].filter(([, job]) => admit(/^    if: (.+)$/m.exec(job)?.[1], confirmation));
    assert.deepEqual(selected.map(([job]) => job), [maintenance]);
  }
  const job = jobs.get(maintenance);
  assert.match(header, /concurrency:\n  group: ravradar-weather-production-v2\n  queue: max\n  cancel-in-progress: false/);
  assert.match(job, /concurrency:\n      group: ravradar-trip-storage-production\n      queue: max\n      cancel-in-progress: false/);
  const steps = job.split(/^      - /m).slice(1);
  const enabled = (name, confirmation) => {
    const step = steps.find(step => step.includes(name));
    assert.ok(step, name);
    return admit(/^        if: (.+)$/m.exec(step)?.[1] ?? /^if: (.+)$/m.exec(step)?.[1], confirmation);
  };
  for (const name of ['supabase/setup-cli@', 'Deploy trip-log and verify both Edge readbacks']) {
    assert.equal(enabled(name, edge), true);
    assert.equal(enabled(name, erasure), false);
  }
  for (const name of ['check-fixed-supabase-account-read-idle.mjs', '--activate-verified-erasures']) {
    assert.equal(enabled(name, edge), false);
    assert.equal(enabled(name, erasure), true);
  }
  const order = ['node scripts/weather-source-gate.mjs check', 'steps.account-source-proof.outputs.required',
    'node scripts/check-fixed-supabase-account-read-idle.mjs', 'SUPABASE_ACCESS_TOKEN:', '--activate-verified-erasures'];
  const positions = order.map(text => job.indexOf(text));
  assert.ok(positions.every(position => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
});

test('erasure activation cannot reach write access from an outside job or an unverified notice', async () => {
  const env = {
    ...hostedHookOwner('enable'), GITHUB_RUN_ID: '47733908399', GITHUB_TOKEN: 'synthetic-only',
    GITHUB_JOB: 'maintain-trip-log-and-erasure-policy',
    GITHUB_WORKFLOW_REF: 'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main',
    RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION: 'erasure-activation',
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'ENABLE-VERIFIED-ACCOUNT-ERASURE@146@147',
    RAVRADAR_AUTOMATIC_ACCOUNT_NOTICES_ENABLED: 'true', RAVRADAR_AUTOMATIC_ACCOUNT_ERASURE_ENABLED: 'false',
  };
  const writes = [];
  const run = (override, fetchImpl) => runFixedGuardedErasureActivation({
    env: { ...env, ...override }, accessToken: 'synthetic-access-token', fetchImpl,
  });
  const deniedFetch = async () => { writes.push('network'); throw new Error('test must remain offline'); };
  for (const override of [{ GITHUB_RUN_ATTEMPT: '2' }, { GITHUB_JOB: 'read-fixed-supabase-metadata' },
    { GITHUB_WORKFLOW_REF: hostedHookOwner('enable').GITHUB_WORKFLOW_REF },
    { RAVRADAR_AUTOMATIC_ACCOUNT_NOTICES_ENABLED: 'false' }, { RAVRADAR_AUTOMATIC_ACCOUNT_ERASURE_ENABLED: 'true' }]) {
    assert.deepEqual(await run(override, deniedFetch), { status: 'OWNER_REQUIRED' });
  }
  assert.deepEqual(await run({
    RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION: 'ENABLE-VERIFIED-ACCOUNT-ERASURE@146@47733908399',
  }, deniedFetch), { status: 'ACCOUNT_ERASURE_ACTIVATION_PROOF_REQUIRED' });
  assert.deepEqual(writes, []);
  const acceptedReads = [];
  assert.deepEqual(await run({}, async (url, options) => {
    acceptedReads.push(url);
    assert.equal(options.method, 'GET');
    assert.match(url, /^https:\/\/api\.github\.com\/repos\/jakobjorgensen82-commits\/RavRadar\/actions\/runs\//);
    return Response.json({}, { status: 404 });
  }), { status: 'ACCOUNT_ERASURE_ACTIVATION_PRECONDITION_REFUSED' });
  assert.equal(acceptedReads.length, 3);
});
