#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readAccountErasureSource,verifyInstalledAccountErasureSchema,readAccountInactivitySource,verifyInstalledAccountInactivitySchema,verifyInstalledAccountErasureExpertAddress} from './verify-account-erasure-schema.mjs';
import {ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION} from './lib/account-erasure-expert-address-source.mjs';
import {
  LATEST_REQUIRED_CUTOVER_MIGRATION,
  REQUIRED_CUTOVER_MIGRATIONS,
  ACCOUNT_ASSISTANT_SOURCE_MIGRATION,
  assertSupabaseMigrationPlan,
  verifyIntegratedDatabaseReadback,
  CHECKPOINT_SCALAR_WALK_MIGRATION,
  CHECKPOINT_BOUNDED_PRIVACY_MIGRATION,
  latestCheckpointPrivacyMigration,
  TRIP_ERASURE_RECOVERY_SQL,
  ACCOUNT_NOTICE_DELIVERY_MIGRATION,
  readAccountNoticeDeliverySql,
} from './integrated-cutover-readiness.mjs';
import * as accountInactivityCutover from './integrated-cutover-readiness.mjs';
const ACCOUNT_ERASURE_APP_MIGRATION=accountInactivityCutover.ACCOUNT_ERASURE_APP_MIGRATION;
const ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS=accountInactivityCutover.ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS;
const currentInactivityOff=accountInactivityCutover.DEFAULT_CUTOVER_SOURCE_PHASE==='assistant-after599-successor'&&ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS!==undefined;
import { CURRENT_GRID_MIGRATION } from './lib/current-grid-successor-source.mjs';

function argument(name) {
  const index = process.argv.indexOf(name);
  if (index < 0 || !process.argv[index + 1]) throw new Error('Missing ' + name);
  return process.argv[index + 1];
}

async function qualifyExactMergedFullSource(raw){
  assert(typeof raw==='string'&&Buffer.byteLength(raw)>0&&Buffer.byteLength(raw)<=16384);
  const reference=JSON.parse(raw),head=process.env.GITHUB_SHA;
  assert.match(head,/^[a-f0-9]{40}$/);assert.equal(reference.repository,process.env.GITHUB_REPOSITORY);
  assert.equal(reference.mergeCommit,head,'App installation requires the exact current FULL source reference');
  assert.match(reference.producerHead,/^[a-f0-9]{40}$/);
  const readGit=(args,options={})=>execFileSync('git',args,{maxBuffer:512*1024*1024,timeout:10000,...options,stdio:['pipe','pipe','pipe']});
  assert.equal(readGit(['rev-parse','HEAD']).toString().trim(),head);
  assert.equal(readGit(['status','--porcelain','--untracked-files=no']).toString().trim(),'');
  try{readGit(['cat-file','-e',reference.producerHead+'^{commit}']);}catch{
    // Exact source objects only; normal FULL verification still authenticates
    // the producer, immutable artifacts and all later negative evidence.
    readGit(['fetch','--no-tags','origin',reference.producerHead]);
  }
  const {sourceImpactEvidenceAccess}=await import('./native-postgres-evidence.mjs');
  const {qualifySourceImpactFullBaseline}=await import('./source-impact-full-baseline.mjs');
  const access=sourceImpactEvidenceAccess({env:process.env});
  return qualifySourceImpactFullBaseline({candidateCommit:head,reference},{...access,readGit});
}

async function qualifyCurrentAccountErasureChecks(receiptMode=false){
  assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_dispatch');assert.equal(process.env.GITHUB_REF,'refs/heads/main');
  assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');
  assert.equal(process.env[receiptMode?'RAVRADAR_ACCOUNT_NATIVE_RECEIPT_OPT_IN':'RAVRADAR_ACCOUNT_ERASURE_OPT_IN'],'true');
  if(receiptMode){
    assert.notEqual(process.env.RAVRADAR_ACCOUNT_ERASURE_OPT_IN,'true');
    assert.equal(process.env.GITHUB_REPOSITORY,'jakobjorgensen82-commits/RavRadar');
    assert.equal(process.env.GITHUB_JOB,'apply-binding');
    assert.equal(process.env.GITHUB_WORKFLOW_REF,'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main');
  }
  const head=process.env.GITHUB_SHA;
  const qualified=await qualifyExactMergedFullSource(process.env.RAVRADAR_ACCOUNT_ERASURE_SOURCE_REFERENCE);
  const {qualifiedAccountErasureChecks,qualifiedAccountInactivityChecks,qualifiedAccountNativeReceipt}=await import('./source-impact-full-baseline.mjs');
  const facit=qualifiedAccountErasureChecks(qualified);
  assert(facit&&facit.candidateCommit===head&&facit.migrationSQLSha256===readAccountErasureSource().sha256,
    'The exact qualified native phase must contain this app SQL CHECK facit');
  const inactivity=!currentInactivityOff?null:qualifiedAccountInactivityChecks(qualified);
  if(currentInactivityOff){
    const source=readAccountInactivitySource();
    assert(inactivity&&inactivity.candidateCommit===head&&inactivity.sourceSqlFileCount===79,
      'The current OFF pair requires its own qualified native79 result');
    assert.deepEqual(inactivity.migrations,source.migrations.map(({sql,id,...row})=>row));
  }
  const receipt=receiptMode?qualifiedAccountNativeReceipt(qualified):null;
  if(receiptMode){
    const {readFixedNativeActivityReceiptSource}=await import('./lib/account-native-activity-receipt-source.mjs');
    assert(receipt&&receipt.candidateCommit===head&&receipt.receipt.sourceSqlFileCount===80
      &&receipt.receipt.originalSqlScopeCount===79&&receipt.receipt.cases===9&&receipt.receipt.actualPostgres===true
      &&receipt.receipt.migrationSQLSha256===readFixedNativeActivityReceiptSource().sha256,'Exact qualified native80 required');
    assert(['EXECUTED','REUSED'].includes(receipt.execution.status));
    assert.equal(receipt.execution.executedInThisRun,receipt.execution.status==='EXECUTED');
    assert(inactivity,'The unchanged OFF CHECK reference remains mandatory');
  }
  return {manual:facit.checkReference,inactivity:inactivity?.checkReference??null,receipt};
}
const appProofMode=process.argv[2];
const backupAdminPrivacyQualification=appProofMode==='--qualify-backup-admin-privacy-source';
if(backupAdminPrivacyQualification||appProofMode==='--read-backup-admin-privacy-installed'){
  try{
    assert.equal(process.argv.length,3);
    assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_dispatch');
    assert.equal(process.env.GITHUB_REF,'refs/heads/main');
    assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');
    assert.equal(process.env.GITHUB_REPOSITORY,'jakobjorgensen82-commits/RavRadar');
    assert.equal(process.env.GITHUB_JOB,'apply-trip-recovery-schema');
    assert.equal(process.env.GITHUB_WORKFLOW_REF,
      'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main');
    assert.equal(process.env.RAVRADAR_TRIP_RECOVERY_SCHEMA_CONFIRMATION,'APPLY-BACKUP-ADMIN-PRIVACY');
    const head=execFileSync('git',['rev-parse','HEAD^{commit}'],{encoding:'utf8',timeout:10000}).trim();
    assert.match(head,/^[a-f0-9]{40}$/);
    assert.equal(head,process.env.GITHUB_SHA);
    if(backupAdminPrivacyQualification){
      const qualified=await qualifyExactMergedFullSource(process.env.RAVRADAR_BACKUP_ADMIN_PRIVACY_SOURCE_REFERENCE);
      const {qualifiedBackupAdminPrivacy}=await import('./source-impact-full-baseline.mjs');
      const {BACKUP_ADMIN_PRIVACY_MIGRATION}=await import('./lib/backup-admin-privacy-source.mjs');
      const native=qualifiedBackupAdminPrivacy(qualified);
      assert.equal(qualified.mergeCommit,head);
      assert.equal(native?.candidateCommit,head);
      assert.equal(native.migrationSha256,BACKUP_ADMIN_PRIVACY_MIGRATION.sha256);
      assert(native.receipt.actualPostgres&&native.receipt.sqlExecuted&&native.receipt.readOnlyServiceRoleMetadata
        &&native.receipt.matchesExistingTableGrants&&native.receipt.publicRolesDenied);
      console.log(JSON.stringify({kind:'QUALIFIED_BACKUP_ADMIN_PRIVACY_SOURCE',migrationSha256:native.migrationSha256,
        status:native.status,executedInThisRun:native.executedInThisRun}));
    }else{
      const {verifyInstalledBackupAdminPrivacy}=await import('./lib/private-trip-study-admin-transport.mjs');
      console.log(JSON.stringify(await verifyInstalledBackupAdminPrivacy({supabaseUrl:process.env.SUPABASE_URL,
        serviceRoleKey:process.env.SUPABASE_SERVICE_ROLE_KEY,publishableKey:process.env.SUPABASE_PUBLISHABLE_KEY})));
    }
  }catch{
    console.error(backupAdminPrivacyQualification?'BACKUP_ADMIN_PRIVACY_SOURCE_PROOF_REQUIRED':'BACKUP_ADMIN_PRIVACY_READBACK_REQUIRED');
    process.exitCode=1;
  }
  process.exit(process.exitCode??0);
}
const tripRecoveryQualification = appProofMode === '--qualify-trip-erasure-recovery-source';
if (tripRecoveryQualification || appProofMode === '--read-trip-erasure-recovery-installed') {
  try {
    assert.equal(process.argv.length, 3);
    assert.equal(process.env.GITHUB_EVENT_NAME, 'workflow_dispatch');
    assert.equal(process.env.GITHUB_REF, 'refs/heads/main');
    assert.equal(process.env.GITHUB_RUN_ATTEMPT, '1');
    assert.equal(process.env.GITHUB_REPOSITORY, 'jakobjorgensen82-commits/RavRadar');
    assert.equal(process.env.GITHUB_JOB, 'apply-trip-recovery-schema');
    assert.equal(process.env.GITHUB_WORKFLOW_REF,
      'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main');
    assert.equal(process.env.RAVRADAR_TRIP_RECOVERY_SCHEMA_CONFIRMATION, 'APPLY-TRIP-RECOVERY-SCHEMA');
    if (tripRecoveryQualification) {
      const qualified = await qualifyExactMergedFullSource(process.env.RAVRADAR_TRIP_RECOVERY_SOURCE_REFERENCE);
      const {qualifiedTripErasureRecovery} = await import('./source-impact-full-baseline.mjs');
      const trip = qualifiedTripErasureRecovery(qualified);
      assert(trip && trip.candidateCommit === process.env.GITHUB_SHA && trip.sqlFiles === 83);
      assert.equal(trip.receipt.migration, TRIP_ERASURE_RECOVERY_SQL.filename);
      assert.equal(trip.receipt.migrationSha256, TRIP_ERASURE_RECOVERY_SQL.sha256);
      assert.equal(trip.receipt.actualPostgres, true);
      assert.equal(trip.receipt.productionReleaseVerified, false);
      console.log(JSON.stringify({kind:'QUALIFIED_TRIP_ERASURE_RECOVERY_SOURCE', sqlFiles:trip.sqlFiles,
        migrationSha256:trip.receipt.migrationSha256, nativeInputSha256:trip.nativeInputSha256,
        status:trip.status, executedInThisRun:trip.executedInThisRun, activationAuthority:false}));
    } else {
      assert.match(process.env.GITHUB_SHA ?? '', /^[a-f0-9]{40}$/);
      const head = execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8', timeout:10000}).trim();
      assert.equal(head, process.env.GITHUB_SHA);
      const {verifyInstalledTripErasureRecoverySchema} = await import('./lib/reconcile-held-trip-erasures.mjs');
      console.log(JSON.stringify(await verifyInstalledTripErasureRecoverySchema({
        accessToken:process.env.SUPABASE_ACCESS_TOKEN, serviceKey:process.env.SUPABASE_SERVICE_ROLE_KEY,
      })));
    }
  } catch {
    console.error(tripRecoveryQualification ? 'TRIP_RECOVERY_QUALIFIED_SCHEMA_EVIDENCE_REQUIRED' : 'TRIP_RECOVERY_OPEN_SCHEMA_READBACK_REQUIRED');
    process.exitCode = 1;
  }
  process.exit(process.exitCode ?? 0);
}
async function verifyInstalledAccountNoticeDelivery() {
  const accessToken = process.env.SUPABASE_ACCESS_TOKEN;
  assert(typeof accessToken === 'string' && /^\S+$/.test(accessToken));
  const source = await readAccountNoticeDeliverySql();
  const body = source.split('$delivery$');
  assert.equal(body.length, 3);
  const expectedHash = createHash('sha256').update(body[1]).digest('hex');
  const query = `select
    (select count(*) = 1 and bool_and(
      p.proowner = n.relowner and p.prokind = 'f' and p.prosecdef and p.provolatile = 'v'
      and not p.proretset and not p.proisstrict and p.provariadic = 0
      and p.prolang = (select oid from pg_catalog.pg_language where lanname = 'plpgsql')
      and p.proconfig = array['search_path=""','lock_timeout=3s']
      and pg_catalog.pg_get_function_arguments(p.oid) = 'p_provider uuid, p_recipient_digest text, p_recipient_address_sha256 text'
      and pg_catalog.pg_get_function_result(p.oid) = 'text'
      and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p.prosrc, 'UTF8')), 'hex') = '${expectedHash}'
      and pg_catalog.has_function_privilege('service_role', p.oid, 'EXECUTE')
      and not pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
      and not pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
      and not pg_catalog.has_function_privilege('supabase_auth_admin', p.oid, 'EXECUTE')
      and not exists (select 1 from pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) a
        where a.grantee <> p.proowner and (pg_catalog.pg_get_userbyid(a.grantee)::text is distinct from 'service_role' or a.is_grantable)))
     from pg_catalog.pg_proc p
     join pg_catalog.pg_namespace s on s.oid = p.pronamespace and s.nspname = 'public'
     cross join pg_catalog.pg_class n
     where p.proname = 'confirm_account_notice_webhook_delivery' and n.oid = 'public.account_inactivity_notices'::regclass) as receipt_installed,
    (select count(*) = 1 and bool_and(not enabled) from public.account_automatic_notice_policy) as notices_off,
    (select count(*) = 1 and bool_and(not enabled) from public.account_automatic_erasure_policy) as erasure_off;`;
  const response = await fetch('https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query', {
    method:'POST', redirect:'error', cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(15_000),
    headers:{authorization:'Bearer ' + accessToken, 'content-type':'application/json'},
    body:JSON.stringify({query, read_only:true}),
  });
  assert(response.status === 201 && !response.redirected);
  const reader = response.body.getReader();
  let length = 0;
  const chunks = [];
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      assert((length += value.byteLength) <= 4096);
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const result = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(Buffer.concat(chunks, length)));
  const rows = Array.isArray(result) ? result : (result?.result ?? result?.data);
  assert.deepEqual(rows, [{receipt_installed:true, notices_off:true, erasure_off:true}]);
  return {kind:'ACCOUNT_NOTICE_DELIVERY_SCHEMA_INSTALLED', migrationVersion:ACCOUNT_NOTICE_DELIVERY_MIGRATION.version,
    automaticNoticesEnabled:false, automaticErasureEnabled:false, activationAuthority:false};
}

const automaticAccountOffModes = [
  '--qualify-automatic-account-off-source',
  '--read-automatic-account-off-predecessor',
  '--read-automatic-account-off-installed',
  '--qualify-account-notice-delivery-source',
  '--read-account-notice-delivery-predecessor',
  '--read-account-notice-delivery-installed',
  '--qualify-account-erasure-expert-address-source',
  '--read-account-erasure-expert-address-predecessor',
  '--read-account-erasure-expert-address-installed',
  '--qualify-account-session-activity-guard-source',
  '--read-account-session-activity-guard-before',
  '--read-account-session-activity-guard-installed',
  '--qualify-statistics-preference-profile-share-source',
  '--read-statistics-preference-profile-share-before',
  '--read-statistics-preference-profile-share-installed',
  '--qualify-automatic-admission-source',
  '--read-automatic-admission-before',
  '--read-automatic-admission-installed',
];
if (automaticAccountOffModes.includes(appProofMode)) {
  try {
    assert.equal(process.argv.length, 3);
    assert.equal(process.env.GITHUB_EVENT_NAME, 'workflow_dispatch');
    assert.equal(process.env.GITHUB_REF, 'refs/heads/main');
    assert.equal(process.env.GITHUB_RUN_ATTEMPT, '1');
    assert.equal(process.env.GITHUB_REPOSITORY, 'jakobjorgensen82-commits/RavRadar');
    assert.equal(process.env.GITHUB_JOB, 'apply-automatic-account-off');
    assert.equal(process.env.GITHUB_WORKFLOW_REF,
      'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main');
    const delivery = appProofMode.includes('account-notice-delivery');
    const expert = appProofMode.includes('account-erasure-expert-address');
    const sessionGuard = appProofMode.includes('account-session-activity-guard');
    const statisticsShare = appProofMode.includes('statistics-preference-profile-share');
    const automaticAdmission = appProofMode.includes('automatic-admission');
    const confirmation = automaticAdmission ? 'APPLY-ACCOUNT-AUTOMATIC-ADMISSION'
      : statisticsShare ? 'APPLY-STATISTICS-PREFERENCE-PROFILE-SHARE'
      : sessionGuard ? 'APPLY-ACCOUNT-SESSION-ACTIVITY-GUARD'
      : expert ? 'APPLY-ACCOUNT-EXPERT-ADDRESS'
      : delivery ? 'APPLY-ACCOUNT-NOTICE-DELIVERY' : 'APPLY-AUTOMATIC-ACCOUNT-OFF';
    assert.equal(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_CONFIRMATION, confirmation);
    assert.match(process.env.GITHUB_SHA ?? '', /^[a-f0-9]{40}$/);
    const head = execFileSync('git', ['rev-parse', 'HEAD^{commit}'], {encoding:'utf8', timeout:10000}).trim();
    assert.equal(head, process.env.GITHUB_SHA);

    if (appProofMode === '--qualify-automatic-admission-source') {
      const qualified=await qualifyExactMergedFullSource(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_SOURCE_REFERENCE);
      const {qualifiedAutomaticAdmission}=await import('./source-impact-full-baseline.mjs');
      const {ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION:migration}=await import('./lib/account-session-activity-guard-source.mjs');
      const native=qualifiedAutomaticAdmission(qualified);
      assert.equal(qualified.mergeCommit,head);
      assert.equal(native?.candidateCommit,head);
      assert.equal(native.migrationSha256,migration.sha256);
      assert.equal(native.receipt.migrationSha256,migration.sha256);
      console.log(JSON.stringify({kind:'QUALIFIED_ACCOUNT_AUTOMATIC_ADMISSION_SOURCE',migrationSha256:migration.sha256,
        status:native.status,executedInThisRun:native.executedInThisRun,activationAuthority:false}));
    } else if (automaticAdmission) {
      const {verifyInstalledAccountSessionActivityGuardSchema}=await import('./read-fixed-account-activity-hook.mjs');
      const {verifyAutomaticAdmissionSchema}=await import('./verify-account-automatic-off-schema.mjs');
      const phase=appProofMode==='--read-automatic-admission-before'?'before':'installed';
      const accessToken=process.env.SUPABASE_ACCESS_TOKEN;
      await verifyInstalledAccountSessionActivityGuardSchema({phase:'installed-off',accessToken});
      console.log(JSON.stringify(await verifyAutomaticAdmissionSchema({phase,accessToken})));
    } else if (appProofMode === '--qualify-statistics-preference-profile-share-source') {
      const qualified=await qualifyExactMergedFullSource(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_SOURCE_REFERENCE);
      const {qualifiedStatisticsPreferenceProfileShare}=await import('./source-impact-full-baseline.mjs');
      const {STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION:migration}=await import('./lib/statistics-preference-profile-share-source.mjs');
      const native=qualifiedStatisticsPreferenceProfileShare(qualified);
      assert.equal(qualified.mergeCommit,head);
      assert.equal(native?.candidateCommit,head);
      assert.equal(native.migrationSha256,migration.sha256);
      assert.equal(native.receipt.migrationSha256,migration.sha256);
      assert.equal(native.receipt.setterBodySha256,migration.setterBodySha256);
      for(const check of ['sqlExecuted','actualPostgres','catalogIdentityPreserved','predecessorRefusalVerified',
        'roleAndRevisionSemanticsVerified','automationOff','ledgerRollbackVerified']) assert.equal(native.receipt[check],true);
      console.log(JSON.stringify({kind:'QUALIFIED_STATISTICS_PREFERENCE_PROFILE_SHARE_SOURCE',migrationSha256:migration.sha256,
        status:native.status,executedInThisRun:native.executedInThisRun,activationAuthority:false}));
    } else if (statisticsShare) {
      const {verifyInstalledAccountSessionActivityGuardSchema}=await import('./read-fixed-account-activity-hook.mjs');
      const {verifyInstalledStatisticsPreferenceProfileShareSchema}=await import('./verify-account-assistant-schema.mjs');
      const phase=appProofMode==='--read-statistics-preference-profile-share-before'?'before':'installed';
      const accessToken=process.env.SUPABASE_ACCESS_TOKEN;
      await verifyInstalledAccountSessionActivityGuardSchema({phase:'installed-off',accessToken});
      console.log(JSON.stringify(await verifyInstalledStatisticsPreferenceProfileShareSchema({phase,accessToken})));
    } else if (appProofMode === '--qualify-account-session-activity-guard-source') {
      const qualified = await qualifyExactMergedFullSource(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_SOURCE_REFERENCE);
      const {qualifiedAccountSessionActivityGuard} = await import('./source-impact-full-baseline.mjs');
      const {ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION} = await import('./lib/account-session-activity-guard-source.mjs');
      const native = qualifiedAccountSessionActivityGuard(qualified);
      assert.equal(qualified.mergeCommit, head);
      assert.equal(native?.candidateCommit, head);
      assert.equal(native.migrationSha256, ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.sha256);
      assert.equal(native.receipt.migrationSha256, native.migrationSha256);
      for (const observed of ['actualPostgres','sqlExecuted','defaultOff','legacyHookBodyAndAclPreserved',
        'roleGuardsVerified','sessionBindingVerified','rollbackVerified']) assert.equal(native.receipt[observed], true);
      console.log(JSON.stringify({kind:'QUALIFIED_ACCOUNT_SESSION_ACTIVITY_GUARD_SOURCE',
        migrationSha256:native.migrationSha256,status:native.status,executedInThisRun:native.executedInThisRun,
        activationAuthority:false}));
    } else if (sessionGuard) {
      const {verifyInstalledAccountSessionActivityGuardSchema} = await import('./read-fixed-account-activity-hook.mjs');
      const phase = appProofMode === '--read-account-session-activity-guard-before' ? 'before' : 'installed-off';
      console.log(JSON.stringify(await verifyInstalledAccountSessionActivityGuardSchema({
        phase, accessToken:process.env.SUPABASE_ACCESS_TOKEN,
      })));
    } else if (appProofMode === '--qualify-account-notice-delivery-source') {
      const qualified = await qualifyExactMergedFullSource(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_SOURCE_REFERENCE);
      const {qualifiedAccountNoticeDelivery} = await import('./source-impact-full-baseline.mjs');
      const native = qualifiedAccountNoticeDelivery(qualified);
      assert.equal(native?.candidateCommit, head);
      assert.equal(native.migrationSha256, ACCOUNT_NOTICE_DELIVERY_MIGRATION.sha256);
      assert.equal(native.checkpointPrivacyMigrationSha256, CHECKPOINT_BOUNDED_PRIVACY_MIGRATION.sha256);
      assert(native.receipt.actualPostgres && native.receipt.sqlExecuted && !native.receipt.activationAuthority);
      console.log(JSON.stringify({kind:'QUALIFIED_ACCOUNT_NOTICE_DELIVERY_SOURCE', migrationSha256:native.migrationSha256,
        status:native.status, executedInThisRun:native.executedInThisRun, activationAuthority:false}));
    } else if (appProofMode === '--read-account-notice-delivery-installed') {
      console.log(JSON.stringify(await verifyInstalledAccountNoticeDelivery()));
    } else if (appProofMode === '--qualify-account-erasure-expert-address-source') {
      const qualified = await qualifyExactMergedFullSource(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_SOURCE_REFERENCE);
      const {qualifiedAccountErasureExpertAddress} = await import('./source-impact-full-baseline.mjs');
      const native = qualifiedAccountErasureExpertAddress(qualified);
      assert.equal(qualified.mergeCommit, head);
      assert.equal(native?.candidateCommit, head);
      assert.equal(native.migrationSha256, ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.sha256);
      assert(native.receipt.actualPostgres && native.receipt.sqlExecuted && !native.receipt.activationAuthority);
      console.log(JSON.stringify({kind:'QUALIFIED_ACCOUNT_ERASURE_EXPERT_ADDRESS_SOURCE',
        migrationSha256:native.migrationSha256,status:native.status,executedInThisRun:native.executedInThisRun,
        activationAuthority:false}));
    } else if (expert) {
      console.log(JSON.stringify(await verifyInstalledAccountErasureExpertAddress({
        accessToken:process.env.SUPABASE_ACCESS_TOKEN,
        allowPredecessor:appProofMode === '--read-account-erasure-expert-address-predecessor',
      })));
    } else if (appProofMode === '--qualify-automatic-account-off-source') {
      const {SOURCE_IMPACT_FULL_BASELINE_KIND} = await import('./source-impact-full-baseline.mjs');
      const qualified = await qualifyExactMergedFullSource(process.env.RAVRADAR_AUTOMATIC_ACCOUNT_OFF_SOURCE_REFERENCE);
      assert.equal(qualified.kind, SOURCE_IMPACT_FULL_BASELINE_KIND);
      assert.equal(qualified.mergeCommit, head);
      const {qualifyAutomaticAccountOffNative, installedManualAccountCheckReference} =
        await import('./lib/account-automatic-off-install-proof.mjs');
      const native = await qualifyAutomaticAccountOffNative(head);
      installedManualAccountCheckReference();
      console.log(JSON.stringify({kind:'QUALIFIED_AUTOMATIC_ACCOUNT_OFF_SOURCE', ...native, activationAuthority:false}));
    } else if (appProofMode === '--read-automatic-account-off-predecessor') {
      const {verifyInstalledTripErasureRecoverySchema} = await import('./lib/reconcile-held-trip-erasures.mjs');
      console.log(JSON.stringify(await verifyInstalledTripErasureRecoverySchema({
        accessToken:process.env.SUPABASE_ACCESS_TOKEN, serviceKey:process.env.SUPABASE_SERVICE_ROLE_KEY,
      })));
    } else {
      const {installedManualAccountCheckReference} = await import('./lib/account-automatic-off-install-proof.mjs');
      const {verifyInstalledAutomaticAccountOffSchema} = await import('./verify-account-automatic-off-schema.mjs');
      console.log(JSON.stringify(await verifyInstalledAutomaticAccountOffSchema({
        accessToken:process.env.SUPABASE_ACCESS_TOKEN, expectedManualCheckReference:installedManualAccountCheckReference(),
      })));
      if (appProofMode === '--read-account-notice-delivery-predecessor') {
        await verifyIntegratedDatabaseReadback({
          url:process.env.SUPABASE_URL, serviceRoleKey:process.env.SUPABASE_SERVICE_ROLE_KEY,
          checkpointScalarWalkInstalled:true,
          checkpointDistinctPrivacyInstalled:true,
          checkpointBoundedPrivacyInstalled:true,
        });
      }
    }
  } catch {
    const failure = appProofMode.includes('automatic-admission') ? 'ACCOUNT_AUTOMATIC_ADMISSION_INSTALL_REFUSED'
      : appProofMode.includes('statistics-preference-profile-share') ? 'STATISTICS_PREFERENCE_PROFILE_SHARE_INSTALL_REFUSED'
      : appProofMode.includes('account-session-activity-guard') ? 'ACCOUNT_SESSION_ACTIVITY_GUARD_INSTALL_REFUSED'
      : appProofMode.includes('account-erasure-expert-address') ? 'ACCOUNT_EXPERT_ADDRESS_INSTALL_REFUSED'
      : appProofMode.includes('account-notice-delivery') ? 'ACCOUNT_NOTICE_DELIVERY_INSTALL_REFUSED' : 'AUTOMATIC_ACCOUNT_OFF_INSTALL_REFUSED';
    console.error(failure, appProofMode);
    process.exitCode = 1;
  }
  process.exit(process.exitCode ?? 0);
}

const receiptProofModes=['--qualify-account-native-receipt-source','--read-account-native-receipt-before','--read-account-native-receipt-installed'];
if(receiptProofModes.includes(appProofMode)){
  let readbackPhase;
  try{
    assert.equal(process.argv.length,3);const checks=await qualifyCurrentAccountErasureChecks(true);
    if(appProofMode==='--qualify-account-native-receipt-source')console.log(JSON.stringify({kind:'QUALIFIED_ACCOUNT_NATIVE_RECEIPT_SOURCE',
      sourceSqlFileCount:80,originalSqlScopeCount:79,appendSha256:checks.receipt.receipt.migrationSQLSha256,
      execution:checks.receipt.execution.status,executedInThisRun:checks.receipt.execution.executedInThisRun,activationAuthority:false}));
    else {
      const {verifyFixedNativeActivityReceiptInstallState}=await import('./read-fixed-account-activity-hook.mjs');
      readbackPhase=appProofMode==='--read-account-native-receipt-before'?'before':'installed';
      console.log(JSON.stringify(await verifyFixedNativeActivityReceiptInstallState({
        phase:readbackPhase,accessToken:process.env.SUPABASE_ACCESS_TOKEN,
        expectedManualCheckReference:checks.manual,expectedInactivityCheckReference:checks.inactivity,
        expectedAppendSha256:checks.receipt.receipt.migrationSQLSha256})));
    }
  }catch(error){
    console.error('ACCOUNT_NATIVE_RECEIPT_QUALIFIED_INSTALL_EVIDENCE_REQUIRED');
    if(readbackPhase){
      // Log only known validator categories. Responses, catalog definitions,
      // error details and authentication settings must stay out of the run log.
      const knownReasons=new Set([
        'ACCOUNT_ERASURE_CATALOG_MISMATCH','ACCOUNT_ERASURE_CATALOG_DEADLINE',
        'ACCOUNT_ERASURE_CHECK_SEMANTICS_MISMATCH','ACCOUNT_INACTIVITY_CATALOG_MISMATCH',
        'ACCOUNT_INACTIVITY_CATALOG_DEADLINE','ACCOUNT_INACTIVITY_CHECK_SEMANTICS_MISMATCH',
        'NATIVE_RECEIPT_INSTALL_STATE_REQUIRED','NATIVE_RECEIPT_INSTALL_AUTH_DISABLED_REQUIRED',
        'NATIVE_RECEIPT_INSTALL_CATALOG_REQUIRED','NATIVE_RECEIPT_INSTALL_UNARMED_OFF_REQUIRED',
      ]);
      const reason=knownReasons.has(error?.message)?error.message:'READBACK_UNCLASSIFIED';
      console.error(JSON.stringify({kind:'ACCOUNT_NATIVE_RECEIPT_INSTALL_READBACK_REFUSED',phase:readbackPhase,reason}));
    }
    process.exitCode=1;
  }
}else if(['--qualify-account-erasure-source','--read-account-erasure-installed'].includes(appProofMode)){
  try{
    assert.equal(process.argv.length,3);const checks=await qualifyCurrentAccountErasureChecks();
    const expectedCheckReference=checks.manual;
    if(appProofMode==='--read-account-erasure-installed'){
      const receipt=await verifyInstalledAccountErasureSchema({accessToken:process.env.SUPABASE_ACCESS_TOKEN,expectedCheckReference});
      const {checkReference,...summary}=receipt;
      if(checks.inactivity){
        const {checkReference:noticeChecks,...off}=await verifyInstalledAccountInactivitySchema({accessToken:process.env.SUPABASE_ACCESS_TOKEN,expectedCheckReference:checks.inactivity});
        summary.inactivity={...off,checkDefinitions:noticeChecks.definitions.length,checkDefinitionsSha256:noticeChecks.definitionsSha256};
      }
      console.log(JSON.stringify({...summary,checkDefinitions:checkReference.definitions.length,
        postgresMajor:checkReference.postgresMajor,checkDefinitionsSha256:checkReference.definitionsSha256}));
    }else console.log(JSON.stringify({kind:'QUALIFIED_ACCOUNT_ERASURE_NATIVE_CHECKS',
      sourceSha256:readAccountErasureSource().sha256,postgresMajor:expectedCheckReference.postgresMajor,
      definitions:expectedCheckReference.definitions.length,definitionsSha256:expectedCheckReference.definitionsSha256,
      ...(checks.inactivity?{inactivity:{sourceSqlFileCount:79,definitions:checks.inactivity.definitions.length,definitionsSha256:checks.inactivity.definitionsSha256}}:{})}));
  }catch{console.error('ACCOUNT_ERASURE_QUALIFIED_SCHEMA_EVIDENCE_REQUIRED');process.exitCode=1;}
}else{
const latest = LATEST_REQUIRED_CUTOVER_MIGRATION;
const currentGridRoute = process.argv.includes('--current-grid-prewrite-plan');
const inactivityOffRoute=process.argv.includes('--account-erasure-plan');
const receiptRoute=process.argv.includes('--account-native-receipt-plan');
const scalarWalkRoute=process.argv.includes('--checkpoint-scalar-walk-plan');
const distinctPrivacyRoute = process.argv.includes('--checkpoint-distinct-privacy-plan');
const checkpointRoute = scalarWalkRoute || distinctPrivacyRoute;
const permittedMigration = distinctPrivacyRoute
  ? await latestCheckpointPrivacyMigration(path.resolve(argument('--migrations-directory')))
  : scalarWalkRoute ? CHECKPOINT_SCALAR_WALK_MIGRATION : latest;
if(checkpointRoute){
  assert.equal(process.argv.length,9);
  assert.deepEqual([process.argv[2],process.argv[3],process.argv[5],process.argv[7]],
    [distinctPrivacyRoute ? '--checkpoint-distinct-privacy-plan' : '--checkpoint-scalar-walk-plan',
      '--migration-list','--dry-run','--migrations-directory']);
  assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_dispatch');
  assert.equal(process.env.GITHUB_REF,'refs/heads/main');
  assert.equal(process.env.GITHUB_JOB,'apply-binding');
  assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');
  assert.equal(process.env.GITHUB_WORKFLOW_REF,
    'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main');
  if (distinctPrivacyRoute) assert.equal(process.env.RAVRADAR_CHECKPOINT_DISTINCT_PRIVACY_OPT_IN, 'true');
}
if(receiptRoute){
  assert.equal(process.argv.length,9);assert.deepEqual([process.argv[2],process.argv[3],process.argv[5],process.argv[7]],
    ['--account-native-receipt-plan','--migration-list','--dry-run','--migrations-directory']);
  assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_dispatch');assert.equal(process.env.GITHUB_REF,'refs/heads/main');
  assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');assert.equal(process.env.GITHUB_JOB,'apply-binding');
  assert.equal(process.env.RAVRADAR_ACCOUNT_NATIVE_RECEIPT_OPT_IN,'true');
  assert.equal(process.env.GITHUB_WORKFLOW_REF,'jakobjorgensen82-commits/RavRadar/.github/workflows/apply-weather-model-binding-only.yml@refs/heads/main');
  assert(!inactivityOffRoute&&!currentGridRoute&&!process.argv.includes('--require-prewrite-gate')&&!process.argv.includes('--account-assistant-prewrite-plan')&&!process.argv.includes('--expected-pending-version'));
  for(const name of ['RAVRADAR_ACCOUNT_ERASURE_OPT_IN','RAVRADAR_USERDATA_UPGRADE_OPT_IN','RAVRADAR_ACCOUNT_ASSISTANT_UPGRADE_OPT_IN',
    'RAVRADAR_CURRENT_GRID_UPGRADE_OPT_IN','RAVRADAR_ASSISTANT_LATER_H0_ORIGINAL_OPT_IN'])assert.notEqual(process.env[name],'true');
}
const selectedOffMigrations=inactivityOffRoute&&currentInactivityOff
  ?ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS:[ACCOUNT_ERASURE_APP_MIGRATION];
if(inactivityOffRoute){
  assert(ACCOUNT_ERASURE_APP_MIGRATION,'The explicit OFF route requires its current app descriptor');
  assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_dispatch');assert.equal(process.env.GITHUB_REF,'refs/heads/main');
  assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');assert.equal(process.env.RAVRADAR_ACCOUNT_ERASURE_OPT_IN,'true');
  assert(!currentGridRoute&&!process.argv.includes('--account-assistant-prewrite-plan')&&!process.argv.includes('--expected-pending-version'));
  for(const name of ['RAVRADAR_USERDATA_UPGRADE_OPT_IN','RAVRADAR_ACCOUNT_ASSISTANT_UPGRADE_OPT_IN',
    'RAVRADAR_CURRENT_GRID_UPGRADE_OPT_IN','RAVRADAR_ASSISTANT_LATER_H0_ORIGINAL_OPT_IN'])assert.notEqual(process.env[name],'true');
}
assert.ok(!(currentGridRoute && process.argv.includes('--account-assistant-prewrite-plan')),
  'Current-grid and account/assistant prewrite routes are separate');
assert.equal(latest, REQUIRED_CUTOVER_MIGRATIONS.at(-1));
const plan = await assertSupabaseMigrationPlan({
  migrationListText: await fs.readFile(argument('--migration-list'), 'utf8'),
  dryRunText: await fs.readFile(argument('--dry-run'), 'utf8'),
  migrationsDirectory: path.resolve(argument('--migrations-directory')),
  allowAccountAssistantPrewritePlan: process.argv.includes('--account-assistant-prewrite-plan'),
  allowAccountErasurePlan:inactivityOffRoute,
  allowAccountNativeReceiptPlan:receiptRoute,
  allowCheckpointScalarWalkPlan:scalarWalkRoute,
  allowCheckpointDistinctPrivacyPlan: distinctPrivacyRoute,
});
if(checkpointRoute){
  const pending = plan.pendingVersions.includes(permittedMigration.version);
  const bounded = permittedMigration === CHECKPOINT_BOUNDED_PRIVACY_MIGRATION;
  await verifyIntegratedDatabaseReadback({
    url:process.env.SUPABASE_URL,
    serviceRoleKey:process.env.SUPABASE_SERVICE_ROLE_KEY,
    checkpointScalarWalkInstalled:distinctPrivacyRoute || !pending,
    checkpointDistinctPrivacyInstalled: distinctPrivacyRoute ? bounded || !pending : undefined,
    checkpointBoundedPrivacyInstalled: bounded ? !pending : undefined,
  });
}
if (process.argv.includes('--require-prewrite-gate')
    && plan.pendingVersions.includes('20261010120000')) {
  assert.equal(process.env.RAVRADAR_ASSISTANT_PREWRITE_REQUIRED, 'true',
    'The pending assistant binding requires the completed normal original-preservation path');
}
if (plan.pendingVersions.includes('20261010130000')) {
  assert.equal(process.env.RAVRADAR_USERDATA_UPGRADE_OPT_IN, 'true',
    'The pending userdata binding requires explicit existing-owner-export opt-in');
  assert.ok(process.argv.includes('--require-prewrite-gate')
    && process.env.RAVRADAR_USERDATA_PREWRITE_REQUIRED === 'true'
    && process.env.RAVRADAR_USERDATA_PREWRITE_VERIFIED === 'true',
    'The pending userdata binding requires the completed normal original-preservation path');
}
if (plan.pendingVersions.includes(ACCOUNT_ASSISTANT_SOURCE_MIGRATION.version)) {
  assert.equal(process.env.RAVRADAR_ACCOUNT_ASSISTANT_UPGRADE_OPT_IN, 'true',
    'Pending account/assistant binding requires its named opt-in');
  assert.ok(process.argv.includes('--account-assistant-prewrite-plan')
    && process.argv.includes('--require-prewrite-gate')
    && process.env.RAVRADAR_ACCOUNT_ASSISTANT_PREWRITE_REQUIRED === 'true'
    && process.env.RAVRADAR_ACCOUNT_ASSISTANT_PREWRITE_VERIFIED === 'true',
    'Pending account/assistant binding requires actual same-original prewrite proof');
}
if (process.argv.includes('--expected-pending-version')) {
  const expected = argument('--expected-pending-version');
  assert.equal(expected, currentGridRoute
    ? CURRENT_GRID_MIGRATION.version : ACCOUNT_ASSISTANT_SOURCE_MIGRATION.version,
  currentGridRoute ? 'Only the fixed current-grid pending version can be pinned'
    : 'Only the fixed account/assistant pending version can be pinned');
  assert.deepEqual(plan.pendingVersions, [expected],
    'Pending plan changed or is already applied; do not reuse a one-install grant');
}
assert.ok(
  plan.pendingVersions.length === 0
    || (receiptRoute?plan.pendingVersions.length===1&&plan.pendingVersions[0]==='20261122200000'
      :inactivityOffRoute?plan.pendingVersions.length<=selectedOffMigrations.length
      &&plan.pendingVersions.every(version=>selectedOffMigrations.some(row=>row.version===version))
      :plan.pendingVersions.length===1&&plan.pendingVersions[0]===permittedMigration.version),
  'Code-only deployment may apply only the exact latest required integrated migration',
);
if (currentGridRoute || plan.pendingVersions.includes(CURRENT_GRID_MIGRATION.version)) {
  assert.equal(currentGridRoute, true,
    'Pending current-grid successor requires its exact prewrite route');
  assert.equal(process.env.RAVRADAR_CURRENT_GRID_UPGRADE_OPT_IN, 'true',
    'Pending current-grid binding requires its own named opt-in');
  assert.ok(process.argv.includes('--require-prewrite-gate')
    && process.env.RAVRADAR_CURRENT_GRID_PREWRITE_REQUIRED === 'true'
    && process.env.RAVRADAR_CURRENT_GRID_PREWRITE_VERIFIED === 'true',
  'Pending current-grid binding requires actual same-original prewrite proof');
  assert.equal(argument('--expected-pending-version'), CURRENT_GRID_MIGRATION.version,
    'Only the fixed current-grid pending version can be pinned');
  assert.deepEqual(plan.pendingVersions, [CURRENT_GRID_MIGRATION.version],
    'Current-grid plan changed or is already applied; do not reuse a one-install grant');
}
if(receiptRoute)console.log(JSON.stringify({kind:'ACCOUNT_NATIVE_RECEIPT_FINITE_PLAN',pendingVersions:plan.pendingVersions,activationAuthority:false}));
else console.log(
  plan.pendingVersions.length === 0
    ? 'Code-only migration is already applied; retry is safe.'
    : `Code-only migration dry-run contains exactly ${inactivityOffRoute?selectedOffMigrations.filter(row=>plan.pendingVersions.includes(row.version)).map(row=>row.filename).join(', '):permittedMigration.filename}.`,
);
}
