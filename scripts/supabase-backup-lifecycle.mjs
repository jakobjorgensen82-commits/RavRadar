import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const repository='jakobjorgensen82-commits/RavRadar',repositoryId=1306858343;
const need=(ok,code)=>{if(!ok){const error=new Error(code);error.code=code;throw error;}};
const id=value=>/^[1-9][0-9]{0,14}$/.test(String(value??''));
export const DATABASE_BACKUP_INTERVAL_MS=7*24*60*60*1000;
export const DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED='DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED';
export const databaseRestoreCommitment=index=>crypto.createHash('sha256')
  .update(JSON.stringify(['RavRadar/SupabaseArchiveRestore/v1/selector',index])).digest('hex');
export function confirmDatabaseBackupMain(env=process.env,{execute=execFileSync}={}){
  need(/^[a-f0-9]{40}$/.test(env.GITHUB_SHA??'')&&env.GITHUB_SHA===env.EXPECTED_HEAD_SHA,'DATABASE_BACKUP_MAIN');
  const childEnv=Object.fromEntries(['PATH','Path','HOME','USERPROFILE','SystemRoot','WINDIR','TEMP','TMP']
    .filter(key=>typeof env[key]==='string').map(key=>[key,env[key]]));
  childEnv.GIT_TERMINAL_PROMPT='0';
  const call=args=>{try{return execute('git',args,{env:childEnv,shell:false,windowsHide:true,
    timeout:60000,maxBuffer:65536,stdio:['ignore','pipe','pipe']}).toString('utf8').trim();}
    catch{need(false,'DATABASE_BACKUP_MAIN_UNAVAILABLE');}};
  call(['fetch','--no-tags','origin','+refs/heads/main:refs/remotes/origin/main']);
  for(const ref of ['HEAD^{commit}','origin/main^{commit}'])need(call(['rev-parse',ref])===env.GITHUB_SHA,'DATABASE_BACKUP_MAIN_CHANGED');
}
export function databaseReserveReceiptReady(report,{sourceHead,indexCommitment}={}){
  return report?.status==='PASS'&&report.scope==='authenticated-archive-isolated-sql-restore'
    &&/^[a-f0-9]{40}$/.test(sourceHead??'')&&report.sourceHead===sourceHead&&report.cliVersion==='2.117.0'
    &&/^rr-supabase-restore-v1:[a-f0-9]{64}$/.test(indexCommitment??'')
    &&report.archiveIndexCommitmentSha256===indexCommitment.slice('rr-supabase-restore-v1:'.length)
    &&['authenticatedFiveFileSqlExecuted','exactSqlBytesStreamed','isolatedAuthServiceHealthy',
      'localRestoredCatalogVerified','ownedDockerClosed','sourceDataParityVerified','authRestoreVerified',
      'fullDatabaseBackupVerified'].every(field=>report[field]===true)
    &&report.archiveDataParity?.status==='PASS'
    &&report.archiveDataParity.scope==='AUTHENTICATED_ARCHIVE_CONTENT_AND_DUPLICATES'
    &&/^[a-f0-9]{64}$/.test(report.archiveDataParity.digest??'')
    &&['productionDatabaseRestoreExecuted','productionBackupVerified','productionAuthRestoreVerified',
      'atomicDatabaseSnapshot','storageObjectBytesRestored','erasureBarriersVerified','freeReady']
      .every(field=>report[field]===false);
}
export function backupGithubReader(env=process.env,execute=execFileSync){
  return (suffix,{raw=false}={})=>{
    const childEnv=Object.fromEntries(['PATH','Path','HOME','USERPROFILE','SystemRoot','WINDIR','TEMP','TMP']
      .filter(key=>typeof env[key]==='string').map(key=>[key,env[key]]));
    childEnv.GH_TOKEN=env.GITHUB_TOKEN;
    try{
      need(!raw||/^jobs\/[1-9][0-9]{0,14}\/logs$/.test(suffix),'DATABASE_BACKUP_GITHUB_READ');
      const response=execute('gh',['api','--method','GET','-H','Accept: application/vnd.github+json',
        'repos/'+repository+'/actions/'+suffix],{env:childEnv,shell:false,windowsHide:true,
        timeout:10000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']});
      const text=new TextDecoder('utf-8',{fatal:true}).decode(response);
      return raw?text:JSON.parse(text);
    }
    catch{need(false,'DATABASE_BACKUP_GITHUB_READ');}
  };
}
function runIdentity(run,runId,path){
  const own=value=>value?.id===repositoryId&&value.full_name===repository;
  need(String(run?.id)===String(runId)&&run.run_attempt===1&&run.event==='workflow_dispatch'
    &&run.path===path&&run.head_branch==='main'&&own(run.repository)&&own(run.head_repository)
    &&run.status==='completed'&&run.conclusion==='success','DATABASE_BACKUP_SOURCE_RUN');
}
function jobs(read,runId){const result=read('runs/'+runId+'/attempts/1/jobs?per_page=100');
  need(Array.isArray(result?.jobs)&&result.jobs.length>0&&result.jobs.length<=100
    &&result.total_count===result.jobs.length,'DATABASE_BACKUP_JOB_LIST');return result.jobs;}
function successfulJob(list,name,runId,head){const matching=list.filter(job=>job.name===name);
  need(matching.length===1&&String(matching[0].run_id)===String(runId)&&matching[0].head_sha===head
    &&matching[0].status==='completed'&&matching[0].conclusion==='success','DATABASE_BACKUP_SOURCE_JOB');return matching[0];}
export function verifyDatabaseBackupTrigger(env=process.env,{read=backupGithubReader(env),now=Date.now}={}){
  const sourceId=env.SUPABASE_BACKUP_SOURCE_WEATHER_RUN_ID;
  need(id(sourceId)&&id(env.GITHUB_RUN_ID)&&sourceId!==env.GITHUB_RUN_ID
    &&env.GITHUB_REPOSITORY===repository&&env.GITHUB_REF==='refs/heads/main'
    &&env.GITHUB_RUN_ATTEMPT==='1'&&/^[a-f0-9]{40}$/.test(env.GITHUB_SHA??'')
    &&env.EXPECTED_HEAD_SHA===env.GITHUB_SHA&&env.SUPABASE_BACKUP_AUTOMATION==='weekly'
    &&env.GITHUB_WORKFLOW==='Maintain RavRadar admin document history'
    &&env.GITHUB_EVENT_NAME==='workflow_dispatch','DATABASE_BACKUP_TRIGGER');
  const run=read('runs/'+sourceId);
  runIdentity(run,sourceId,'.github/workflows/run-current-weather-once.yml');
  need(run.name==='Run current RavRadar weather once'&&run.head_sha===env.GITHUB_SHA
    &&run.actor?.login==='github-actions[bot]','DATABASE_BACKUP_SOURCE_HEAD');
  const list=jobs(read,sourceId);
  successfulJob(list,'Require a verified current-weather deployment',sourceId,run.head_sha);
  need(env.GITHUB_ACTOR==='github-actions[bot]','DATABASE_BACKUP_BOT_ROUTE');
  const handoff=successfulJob(list,'Hand off verified ordinary weather to admin document history',sourceId,run.head_sha);
  const binding=(handoff.steps??[]).filter(step=>step.name?.startsWith('Bind document history recipient '));
  need(binding.length===1&&binding[0].name==='Bind document history recipient '+env.GITHUB_RUN_ID
    &&binding[0].status==='completed'&&binding[0].conclusion==='success','DATABASE_BACKUP_RECIPIENT');
  const created=Date.parse(run.created_at),completed=Date.parse(run.updated_at),clock=now();
  need(Number.isFinite(created)&&Number.isFinite(completed)&&completed>=created&&clock>=completed
    &&new Date(created).toISOString().replace('.000Z','Z')===run.created_at,'DATABASE_BACKUP_SOURCE_TIME');
  // Bind to the source run's original slot, never a later window after queueing.
  const period=4*60*60*1000,base=Math.floor(created/period)*period+19*60*1000;
  const next=base<=created?base+period:base;
  return {sourceRunId:sourceId,nextWeatherSlot:new Date(next).toISOString(),
    proceed:next-clock>=35*60*1000,sourceCompletedAt:run.updated_at};
}
export function verifyDatabaseBackupReserve({indexSha256,restoreRunId},
  {env=process.env,read=backupGithubReader(env)}={}){
  need(/^[a-f0-9]{64}$/.test(indexSha256??'')&&id(restoreRunId),'DATABASE_BACKUP_RESERVE_SELECTOR');
  const run=read('runs/'+restoreRunId);
  runIdentity(run,restoreRunId,'.github/workflows/verify-supabase-cli-local-restore.yml');
  need(run.name==='Verify standard Supabase CLI local restore','DATABASE_BACKUP_RESERVE_WORKFLOW');
  const job=successfulJob(jobs(read,restoreRunId),'standard-local-restore',restoreRunId,run.head_sha);
  const name='Bind verified database reserve rr-supabase-restore-v1:'+databaseRestoreCommitment(indexSha256);
  const proof=(job.steps??[]).filter(step=>step.name===name);
  need(proof.length===1&&proof[0].status==='completed'&&proof[0].conclusion==='success',
    'DATABASE_BACKUP_RESERVE_NOT_RECOVERY_VERIFIED');
  return {indexSha256,restoreRunId:String(restoreRunId),sourceHead:run.head_sha};
}
const restoreStepName='Restore and seal current private Supabase archive';
const backupWriteSteps = new Set(['Capture private Supabase database', restoreStepName]);
const terminalStepConclusions = new Set(['success', 'failure', 'neutral', 'cancelled', 'skipped', 'timed_out', 'action_required']);
const terminalRunOrJobConclusions = new Set([...terminalStepConclusions, 'startup_failure', 'stale']);

function provesNoBackupAccess(run, job, writer) {
  if (run.path !== '.github/workflows/maintain-admin-document-history.yml'
    || run.head_branch !== 'main' || run.event !== 'workflow_dispatch' || run.actor?.login !== 'github-actions[bot]'
    || run.status !== 'completed' || run.conclusion !== 'success' || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')
    || job.name !== 'Maintain one due private database backup after document history'
    || String(job.run_id) !== String(run.id) || job.run_attempt !== 1 || job.head_sha !== run.head_sha
    || job.status !== 'completed' || job.conclusion !== 'success'
    || writer.status !== 'completed' || writer.conclusion !== 'success'
    || !Number.isSafeInteger(writer.number) || writer.number < 1) return false;

  const markers = job.steps.filter(step => step.name === 'Confirm backup stopped before private access');
  return job.steps.filter(step => backupWriteSteps.has(step.name)).length === 1
    && markers.length === 1 && markers[0].status === 'completed' && markers[0].conclusion === 'success'
    && Number.isSafeInteger(markers[0].number) && markers[0].number > writer.number;
}

function provesArchiveRestoreStoppedBeforeReceipt(run,job,step,read) {
  if (run.path !== '.github/workflows/maintain-admin-document-history.yml'
    || run.head_branch !== 'main' || run.event !== 'workflow_dispatch' || run.actor?.login !== 'github-actions[bot]'
    || run.status !== 'completed' || run.conclusion !== 'failure' || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')
    || run.repository?.full_name !== repository || run.head_repository?.full_name !== repository
    || job.name !== 'Maintain one due private database backup after document history' || !id(job.id)
    || String(job.run_id) !== String(run.id) || job.run_attempt !== 1 || job.head_sha !== run.head_sha
    || job.status !== 'completed' || job.conclusion !== 'failure'
    || step.name !== restoreStepName || step.status !== 'completed' || step.conclusion !== 'failure'
    || !Number.isSafeInteger(step.number) || step.number < 1
    || job.steps.filter(step => backupWriteSteps.has(step.name)).length !== 1) return false;

  const started=Date.parse(step.started_at), completed=Date.parse(step.completed_at);
  if (!Number.isFinite(started)||!Number.isFinite(completed)||completed<started) return false;
  let log;
  try {log=read('jobs/'+job.id+'/logs',{raw:true});} catch {return false;}
  if (typeof log!=='string'||Buffer.byteLength(log)>1024*1024) return false;

  // The runner attaches the time to the automatic caller's own structured result.
  // The isolated child is pipe-captured. This code can occur only before receipt storage.
  const prefix='{"status":"FAILED_CLOSED","code":"'+DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED+'",';
  const reports=log.split(/\r?\n/).filter(line=>line.includes(prefix));
  if (reports.length!==1) return false;
  const match=/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z) (\{[^\r\n]{1,1024}\})$/.exec(reports[0]);
  if (!match) return false;
  const at=Date.parse(match[1]);
  if (!Number.isFinite(at)||at<started||at>=completed+1000) return false;
  try {
    const report=JSON.parse(match[2]);
    const expected=['automaticRetry','code','freeReady','fullDatabaseBackupVerified','status'];
    if (Object.hasOwn(report,'restoreFailure')) {
      const diagnostic=report.restoreFailure;
      const label=value=>typeof value==='string'&&/^[A-Z][A-Z0-9_]{0,71}$/.test(value);
      if (!diagnostic||!label(diagnostic.stage)||!label(diagnostic.code)
        ||Object.keys(diagnostic).some(key=>!['stage','code','inputOwner','ownedDockerClosed'].includes(key))
        ||(Object.hasOwn(diagnostic,'inputOwner')&&!label(diagnostic.inputOwner))
        ||(Object.hasOwn(diagnostic,'ownedDockerClosed')&&typeof diagnostic.ownedDockerClosed!=='boolean')) return false;
      expected.push('restoreFailure');
    }
    if (Object.keys(report).sort().join(',')!==expected.sort().join(',')) return false;
    return report.status==='FAILED_CLOSED'&&report.code===DATABASE_BACKUP_ARCHIVE_RESTORE_FAILED
      &&report.automaticRetry===false&&report.fullDatabaseBackupVerified===false&&report.freeReady===false;
  } catch {return false;}
}

function manualBackupMayHaveWritten(run, jobList) {
  const [job] = jobList;
  if (run.head_branch !== 'main' || run.event !== 'workflow_dispatch' || run.status !== 'completed'
    || !terminalRunOrJobConclusions.has(run.conclusion) || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '') || jobList.length !== 1
    || job.name !== 'supabase-database-backup' || String(job.run_id) !== String(run.id)
    || job.run_attempt !== 1 || job.head_sha !== run.head_sha || job.status !== 'completed'
    || !terminalRunOrJobConclusions.has(job.conclusion) || !Array.isArray(job.steps)) return true;

  // Only capture executes both preparatory steps. The generic step also runs
  // diagnostics, so its conclusion alone cannot determine write authority.
  const stepNames = [
    'Check private bucket before capture-only CLI setup',
    'Set up the already used pinned Supabase CLI only for capture',
    'Run only the fixed backup operation',
  ];
  const matches = stepNames.map(name => job.steps.filter(step => step.name === name));
  if (!matches.every(steps => steps.length === 1)) return true;
  const [preflight, cli, execute] = matches.map(([step]) => step);
  if (![preflight, cli, execute].every(step => step.status === 'completed'
    && terminalStepConclusions.has(step.conclusion) && Number.isSafeInteger(step.number) && step.number > 0)
    || !(preflight.number < cli.number && cli.number < execute.number)
    || (preflight.conclusion === 'skipped' && cli.conclusion !== 'skipped')) return true;

  return execute.conclusion !== 'skipped'
    && (preflight.conclusion !== 'skipped' || cli.conclusion !== 'skipped');
}

export function requireNoUnresolvedDatabaseCapture(current,{env=process.env,read=backupGithubReader(env)}={}){
  // This bound uses workflow creation time and does not cover older queued runs.
  const since=encodeURIComponent('>='+current.completedAt);
  for(const workflow of ['maintain-admin-document-history.yml','backup-supabase-database.yml']){
    const result=read('workflows/'+workflow+'/runs?per_page=100&created='+since);
    need(Array.isArray(result?.workflow_runs)&&result.total_count===result.workflow_runs.length
      &&result.workflow_runs.length<=100,'DATABASE_BACKUP_CAPTURE_HISTORY_BOUND');
    for(const run of result.workflow_runs){
      need(id(run.id)&&run.path==='.github/workflows/'+workflow
        &&run.repository?.id===repositoryId&&run.head_repository?.id===repositoryId,'DATABASE_BACKUP_CAPTURE_HISTORY');
      if(String(run.id)===env.GITHUB_RUN_ID||String(run.id)===current.context.runId
        ||current.restoreRunIds?.includes(String(run.id)))continue;
      need(run.run_attempt===1,'DATABASE_BACKUP_CAPTURE_ATTEMPT_UNKNOWN');
      const jobList=jobs(read,String(run.id));
      const started=workflow==='backup-supabase-database.yml'?manualBackupMayHaveWritten(run,jobList)
        :jobList.some(job=>(job.steps??[]).some(step=>
          backupWriteSteps.has(step.name) && step.status!=='pending' && step.status!=='queued' && step.conclusion!=='skipped'
            && !provesNoBackupAccess(run,job,step) && !provesArchiveRestoreStoppedBeforeReceipt(run,job,step,read)));
      need(!started,'DATABASE_BACKUP_CAPTURE_OUTCOME_UNRESOLVED');
    }
  }
}
