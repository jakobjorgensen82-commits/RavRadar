import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {runHostedSupabaseBackup} from './run-hosted-supabase-backup.mjs';
import {inspectSupabaseDatabaseBackupLifecycle,rotateSupabaseDatabaseBackups,persistSupabaseDatabaseRestoreReceipt,
  DB_BACKUP_CAPTURE_RESERVATION_BYTES,DB_REMOTE_BACKUP_POLICY} from './archive-supabase-database-backup.mjs';
import {backupGithubReader,verifyDatabaseBackupTrigger,requireNoUnresolvedDatabaseCapture,DATABASE_BACKUP_INTERVAL_MS,DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED,
  databaseRestoreCommitment,databaseReserveReceiptReady} from './supabase-backup-lifecycle.mjs';

const need=(ok,code)=>{if(!ok){const e=new Error(code);e.code=code;throw e;}};
const pick=(env,keys)=>Object.fromEntries(keys.filter(k=>typeof env[k]==='string').map(k=>[k,env[k]]));
const restoreReportBytes=65_536;
const restoreLabel=/^[A-Z][A-Z0-9_]{0,71}$/;
const restoreInputOwners=new Set([
  'ROLES','ROLE_SWITCH','SCHEMA','SCHEMA_ROLE_CHECK','REPLICA_SETTING','RELATION_PREFLIGHT',
  'CHECK_SUSPEND','CHECK_RESTORE','DATA','DATA_ROLE_CHECK','HISTORY','UNKNOWN',
]);

function restoreFailureFromChild(error){
  const {status,signal,stdout}=error??{};
  if(status!==1||signal||!Buffer.isBuffer(stdout)||stdout.length>restoreReportBytes)return undefined;
  let report;
  try{report=JSON.parse(stdout.toString('utf8'));}
  catch{return undefined;}
  if(report?.status!=='FAILED_CLOSED'||report.scope!=='authenticated-archive-isolated-sql-restore')return undefined;
  const {stage,code,inputOwner}=report.firstFailure??{};
  if(typeof stage!=='string'||!restoreLabel.test(stage)||typeof code!=='string'||!restoreLabel.test(code))return undefined;
  return {stage,code,
    ...(restoreInputOwners.has(inputOwner)?{inputOwner}:{}),
    ...(typeof report.ownedDockerClosed==='boolean'?{ownedDockerClosed:report.ownedDockerClosed}:{})};
}
// This is the existing isolated archive CLI, not another restore implementation.
// Only the archive reader receives these credentials; its ordinary SQL/Docker
// children retain the existing clean environment and owned cleanup.
export function runCurrentDatabaseArchiveRestore(env,{execute=execFileSync,execPath=process.execPath,timeout=23*60_000}={}){
  need(Number.isSafeInteger(timeout)&&timeout>0&&timeout<=23*60_000,'DATABASE_BACKUP_RESTORE_DEADLINE');
  const child=pick(env,['PATH','Path','HOME','USERPROFILE','SystemRoot','WINDIR','TEMP','TMP','RUNNER_TEMP',
    'LANG','LC_ALL','GITHUB_ACTIONS','RUNNER_ENVIRONMENT','RUNNER_OS','GITHUB_REPOSITORY','GITHUB_SHA',
    'GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','GITHUB_REF','GITHUB_EVENT_NAME','EXPECTED_HEAD_SHA',
    'SUPABASE_INTERNAL_IMAGE_REGISTRY','RESTORE_ARCHIVE_INDEX_COMMITMENT','RESTORE_ARCHIVE_CONFIRMATION',
    'SUPABASE_SERVICE_ROLE_KEY','RAVRADAR_R2_ACCOUNT_ID','RAVRADAR_R2_ACCESS_KEY_ID','RAVRADAR_R2_SECRET_ACCESS_KEY']);
  let report;
  try{
    report=JSON.parse(execute(execPath,['scripts/test-supabase-cli-local-restore.mjs','--run-archive-restore'],{
      env:child,shell:false,windowsHide:true,timeout,maxBuffer:restoreReportBytes,stdio:['ignore','pipe','pipe']}).toString('utf8'));
  }catch(error){
    // The existing archive CLI emits a structured failure on stdout before exiting 1.
    // Project only labels and the cleanup flag, never stderr or the report payload.
    const failure=new Error(DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED);
    failure.code=failure.message;
    failure.restoreFailure=restoreFailureFromChild(error);
    throw failure;
  }
  need(databaseReserveReceiptReady(report,{sourceHead:env.GITHUB_SHA,
    indexCommitment:env.RESTORE_ARCHIVE_INDEX_COMMITMENT}),'DATABASE_BACKUP_ARCHIVE_RESTORE_NOT_VERIFIED');
  return report;
}

export async function runAutonomousDatabaseBackup({phase='plan'}={},dependencies={}){
  const env={...(dependencies.env??process.env),SUPABASE_BACKUP_OPERATION:'capture',
    SUPABASE_BACKUP_CONFIRMATION:'CAPTURE-PRIVATE-SUPABASE-DATABASE-BACKUP',SUPABASE_BACKUP_INDEX_SHA:''};
  const now=dependencies.now??Date.now;
  need(['plan','execute'].includes(phase),'DATABASE_BACKUP_PHASE');
  if(env.SUPABASE_BACKUP_AUTOMATION!=='weekly')return {
    status:'DATABASE_BACKUP_AUTOMATION_DISABLED',proceed:false,privateAccessStarted:false};
  const readGithub=dependencies.readGithub??backupGithubReader(env);
  const own={...dependencies,env,readGithub};
  const trigger=(dependencies.verifyTrigger??verifyDatabaseBackupTrigger)(env,{read:readGithub,now});
  if(!trigger.proceed)return {status:'DATABASE_BACKUP_SKIPPED_ORIGINAL_WEATHER_WINDOW',proceed:false,privateAccessStarted:false};
  // Source qualification is earlier in the ordinary workflow. Main, private
  // bucket and original weather window are checked again after setup/queueing.
  (dependencies.runHosted??runHostedSupabaseBackup)({phase:'preflight',automatic:true},own);
  const current=await (dependencies.inspectCurrent??inspectSupabaseDatabaseBackupLifecycle)(own);
  need(current?.remoteIndexAuthenticated===true&&typeof current.restoreVerified==='boolean'
    &&typeof current.rotationPending==='boolean'&&typeof current.rotationHeld==='boolean','DATABASE_BACKUP_CURRENT_NOT_QUALIFIED');
  (dependencies.requireSettled??requireNoUnresolvedDatabaseCapture)(current,{env,read:readGithub});
  const age=now()-Date.parse(current.completedAt);
  need(Number.isFinite(age)&&age>=0,'DATABASE_BACKUP_CURRENT_TIME');
  const measuredPlanStock = phase === 'plan' && Number.isSafeInteger(current.usedBytes) && current.usedBytes >= 0
    ? {backupBucketStock: {usedBytes: current.usedBytes, policyLimitBytes: DB_REMOTE_BACKUP_POLICY.maximumBucketBytes}}
    : {};
  if(current.rotationHeld)return {status:'DATABASE_BACKUP_RETENTION_HELD',proceed:false,
    privateAccessStarted:true,retentionReady:false,freeReady:false,...measuredPlanStock};
  // An owner-requested early capture applies to one existing archive in one
  // verified weather gap. A new archive or a later window makes it inapplicable.
  const earlyCapture = age < DATABASE_BACKUP_INTERVAL_MS && current.context?.runId && trigger.nextWeatherSlot
    && env.SUPABASE_BACKUP_EARLY_CAPTURE_OF === current.context.runId + '@' + trigger.nextWeatherSlot;
  // Do not create another generation while restore or retirement is unsettled.
  // Capture, restore and rotation each use a separate normal weather gap.
  const action=current.restoreVerified===false?'restore':current.rotationPending?'rotate'
    :age>=DATABASE_BACKUP_INTERVAL_MS||earlyCapture?'capture':null;
  const qualification = action === 'capture' && earlyCapture ? { earlyCapture: true } : {};
  if(!action)return {status:'DATABASE_BACKUP_SKIPPED_NOT_DUE',proceed:false,privateAccessStarted:true,...measuredPlanStock};
  if(action==='capture')need(Number.isSafeInteger(current.usedBytes)&&current.usedBytes>=0
    &&current.usedBytes+DB_BACKUP_CAPTURE_RESERVATION_BYTES<=DB_REMOTE_BACKUP_POLICY.maximumBucketBytes,
    'R2_CAPTURE_HEADROOM');
  if(phase==='plan')return {status:'DATABASE_BACKUP_MAINTENANCE_DUE',action,proceed:true,privateAccessStarted:true,...measuredPlanStock,...qualification};
  if(action==='restore'){
    const restoreEnv={...env,RESTORE_ARCHIVE_INDEX_COMMITMENT:'rr-supabase-restore-v1:'+databaseRestoreCommitment(current.indexSha256),
      RESTORE_ARCHIVE_CONFIRMATION:'RESTORE-PRIVATE-ARCHIVE-IN-ISOLATED-LOCAL-POSTGRES'};
    const untilNext=Date.parse(trigger.nextWeatherSlot)-now()-5*60_000;
    need(Number.isFinite(untilNext)&&untilNext>0,'DATABASE_BACKUP_RESTORE_DEADLINE');
    let report;
    try {
      report=await (dependencies.restore??runCurrentDatabaseArchiveRestore)(restoreEnv,{
        timeout:Math.min(23*60_000,untilNext)});
    } catch (error) {
      if (error?.code===DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED) error.restoreStoppedBeforeReceipt=true;
      throw error;
    }
    need(databaseReserveReceiptReady(report,{sourceHead:env.GITHUB_SHA,
      indexCommitment:restoreEnv.RESTORE_ARCHIVE_INDEX_COMMITMENT}),'DATABASE_BACKUP_ARCHIVE_RESTORE_NOT_VERIFIED');
    const receipt=await (dependencies.persistRestore??persistSupabaseDatabaseRestoreReceipt)({report,indexSha256:current.indexSha256},own);
    need(['DATABASE_RESTORE_RECEIPT_DURABLE','DATABASE_RESTORE_RECEIPT_ALREADY_DURABLE'].includes(receipt?.status),
      'DATABASE_BACKUP_RESTORE_RECEIPT');
    return {status:receipt.status,action,proceed:true,receiptWritten:receipt.receiptWritten,
      fullDatabaseBackupVerified:false,freeReady:false,automaticRetry:false};
  }
  if(action==='rotate'){
    const rotation=await (dependencies.rotate??rotateSupabaseDatabaseBackups)({},own);
    need(rotation?.status==='DATABASE_BACKUP_ONE_GROUP_RETIRED','DATABASE_BACKUP_RETENTION_NOT_SETTLED');
    return {status:rotation.status,action,proceed:true,deletedObjects:rotation.deletedObjects,
      fullDatabaseBackupVerified:false,freeReady:false,automaticRetry:false};
  }
  // The current generation is restore-qualified and safe retirement settled
  // BEFORE this capture. The fresh generation remains unverified until restore.
  const captured=(dependencies.runHosted??runHostedSupabaseBackup)({phase:'execute',automatic:true},own);
  return {status:'DATABASE_BACKUP_WEEKLY_CAPTURE_CREATED_RESTORE_PENDING',action,proceed:true,
    archiveWrittenThisOperation:captured.archiveWrittenThisOperation,centralLocatorVerified:captured.centralLocatorVerified,
    fullDatabaseBackupVerified:false,freeReady:false,automaticRetry:false,...qualification};
}
const backupPlanOutcomes = Object.freeze({
  DATABASE_BACKUP_AUTOMATION_DISABLED: 'disabled',
  DATABASE_BACKUP_SKIPPED_ORIGINAL_WEATHER_WINDOW: 'window-closed',
  DATABASE_BACKUP_RETENTION_HELD: 'retention-held',
  DATABASE_BACKUP_SKIPPED_NOT_DUE: 'not-due',
  DATABASE_BACKUP_MAINTENANCE_DUE: 'due',
});

export function databaseBackupWorkflowOutputs(phase, result) {
  if (phase === 'plan') {
    need(Object.hasOwn(backupPlanOutcomes, result.status), 'DATABASE_BACKUP_PLAN_OUTCOME');
    return 'proceed='+String(result.proceed)+'\n'+'action='+(result.action??'none')+'\n'
      +'plan_outcome='+backupPlanOutcomes[result.status]+'\n';
  }
  if (phase === 'execute' && result.code === DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED
    && result.restoreStoppedBeforeReceipt === true) return 'restore_stopped_before_receipt=true\n';
  if (phase === 'execute' && result.status === 'DATABASE_BACKUP_SKIPPED_ORIGINAL_WEATHER_WINDOW'
    && result.privateAccessStarted === false) return 'no_private_access=true\n';
  return '';
}
async function main(){const args=process.argv.slice(2);
  need(args.length===1&&['--plan','--execute'].includes(args[0]),'DATABASE_BACKUP_PHASE');
  const phase=args[0].slice(2);
  const result=await runAutonomousDatabaseBackup({phase});
  const outputs=databaseBackupWorkflowOutputs(phase,result);
  if(outputs&&process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,outputs);
  console.log(JSON.stringify(result));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(error=>{
  const outputs=process.argv[2]==='--execute' ? databaseBackupWorkflowOutputs('execute',error) : '';
  if(outputs&&process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,outputs);
  console.error(JSON.stringify({status:'FAILED_CLOSED',code:/^[A-Z][A-Z0-9_]{0,95}$/.test(error.code??'')?error.code:'DATABASE_BACKUP_FAILED_CLOSED',
    ...(error.code===DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED&&error.restoreFailure?{restoreFailure:error.restoreFailure}:{}),
    automaticRetry:false,fullDatabaseBackupVerified:false,freeReady:false}));process.exitCode=1;
});
