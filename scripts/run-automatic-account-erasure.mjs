import {appendFile, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildSupabaseAdminHeaders} from './lib/supabase-admin-rest.mjs';
import {FIXED_ACCOUNT_SUPABASE_ORIGIN, readFixedAccountActivityHookProjection} from './read-fixed-account-activity-hook.mjs';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const REPOSITORY_ID = 1306858343;
const WATCHDOG = {id: 368678463, path: '.github/workflows/watch-missed-weather-schedule.yml'};
const ACCOUNT = {id: 433625860, path: '.github/workflows/process-due-account-erasures.yml'};
const ACCOUNT_JOB = 'account-erasure';
const WATCHDOG_TITLE = 'Guard external RavRadar weather cadence';
const WATCHDOG_OWNER_ID = 307218967;
const NOTICES_STEP = 'Send or reconcile a bounded batch of account notices';
const ERASURE_STEP = 'Process a bounded batch of due account erasures';
const PREWRITE_STEPS = new Set([
  'Reconfirm the current main revision before access',
  'Verify the external cadence and that neither account operation ran today',
  'Require the configured Auth activity hook before account automation',
]);
const WAITING = new Set(['queued', 'pending', 'waiting', 'requested']);
const API = '/repos/' + REPOSITORY + '/actions/';
const exactSha = value => /^[a-f0-9]{40}$/.test(value ?? '');
const positiveId = value => Number.isSafeInteger(value) && value > 0;
const utcTime = value => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value ?? '') ? Date.parse(value) : NaN;

function refuse(code) {
  throw new Error(code);
}

function requireAccountCadenceContext(env) {
  if (env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_REPOSITORY_ID !== String(REPOSITORY_ID)
    || env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_EVENT_NAME !== 'workflow_run'
    || env.GITHUB_RUN_ATTEMPT !== '1' || env.GITHUB_JOB !== ACCOUNT_JOB
    || env.GITHUB_WORKFLOW_REF !== REPOSITORY + '/' + ACCOUNT.path + '@refs/heads/main'
    || !exactSha(env.GITHUB_SHA) || !positiveId(Number(env.GITHUB_RUN_ID))) {
    refuse('ACCOUNT_ERASURE_SCHEDULE_REQUIRED');
  }
}

function requireAutomaticAccountSchedule(env) {
  requireAccountCadenceContext(env);
  if (env.RAVRADAR_ACCOUNT_CADENCE_DUE !== 'true') refuse('ACCOUNT_ERASURE_CADENCE_REQUIRED');
}

function ownedRepository(value) {
  return value?.id === REPOSITORY_ID && value.full_name === REPOSITORY;
}

function exactRun(run, workflow) {
  return positiveId(run?.id) && run.workflow_id === workflow.id && run.path === workflow.path
    && ownedRepository(run.repository) && ownedRepository(run.head_repository) && run.head_branch === 'main'
    && exactSha(run.head_sha) && Number.isFinite(utcTime(run.created_at));
}

function namedRunJob(jobs, run, name) {
  const matches = jobs.filter(job => job?.name === name);
  if (matches.length > 1) refuse('ACCOUNT_ERASURE_CADENCE_JOB');
  const [job] = matches;
  if (job && (job.run_id !== run.id || job.run_attempt !== 1 || job.head_sha !== run.head_sha
    || job.head_branch !== 'main' || !Array.isArray(job.steps))) refuse('ACCOUNT_ERASURE_CADENCE_JOB');
  return job;
}

function inventory(reply, key) {
  const rows = reply?.[key];
  if (!Array.isArray(rows) || rows.length > 100 || reply.total_count !== rows.length
    || rows.some(row => !positiveId(row?.id)) || new Set(rows.map(row => row.id)).size !== rows.length)
    refuse('ACCOUNT_ERASURE_CADENCE_INVENTORY');
  return rows;
}

function namedStep(job, name) {
  const matches = job.steps.filter(step => step?.name === name);
  if (matches.length > 1) refuse('ACCOUNT_ERASURE_CADENCE_STEP');
  return matches[0];
}

function previousAttemptMayHaveWritten(run, jobs, now) {
  const job = namedRunJob(jobs, run, ACCOUNT_JOB);
  if (!job) {
    if (jobs.length === 0 && (WAITING.has(run.status)
      || (run.run_attempt === 1 && run.status === 'completed' && run.conclusion === 'skipped'))) return false;
    refuse('ACCOUNT_ERASURE_CADENCE_JOB');
  }
  if (WAITING.has(job.status) && job.steps.every(step => WAITING.has(step?.status) && !step.started_at)) return false;
  const steps = [namedStep(job, NOTICES_STEP), namedStep(job, ERASURE_STEP)];
  const skipped = step => step?.status === 'completed' && step.conclusion === 'skipped';
  for (const step of steps) {
    if (!step || skipped(step)) continue;
    const started = utcTime(step.started_at);
    if (!Number.isFinite(started) || started < utcTime(run.created_at) || started > now)
      refuse('ACCOUNT_ERASURE_CADENCE_STEP');
    return true;
  }
  if (job.status === 'completed' && ((job.conclusion === 'skipped' && job.steps.length === 0)
    || steps.every(skipped)
    || (['failure', 'cancelled'].includes(job.conclusion) && job.steps.some(step =>
      PREWRITE_STEPS.has(step?.name) && step.status === 'completed' && ['failure', 'cancelled'].includes(step.conclusion)
      && utcTime(step.started_at) >= utcTime(run.created_at) && utcTime(step.completed_at) <= now
      && utcTime(step.started_at) <= utcTime(step.completed_at))))) return false;
  refuse('ACCOUNT_ERASURE_CADENCE_STEP');
}

export async function accountErasureCadenceDue({env, event, readMetadata, now = Date.now()}) {
  requireAccountCadenceContext(env);
  if (!Number.isFinite(now) || typeof readMetadata !== 'function') refuse('ACCOUNT_ERASURE_CADENCE_CONTEXT');
  const day = Date.parse(new Date(now).toISOString().slice(0, 10) + 'T00:00:00Z');
  const parent = event?.workflow_run;
  const verifiedParent = run => exactRun(run, WATCHDOG) && run.head_sha === env.GITHUB_SHA
    && run.event === 'workflow_dispatch' && run.run_attempt === 1 && run.status === 'completed'
    && run.conclusion === 'success' && run.display_title === WATCHDOG_TITLE
    && run.actor?.id === WATCHDOG_OWNER_ID;
  if (event?.action !== 'completed' || !ownedRepository(event.repository) || !verifiedParent(parent)
    || (parent.triggering_actor != null && parent.triggering_actor.id !== WATCHDOG_OWNER_ID)) return false;
  const parentCreated = utcTime(parent.created_at);
  const slot = new Date(parentCreated);
  if (parentCreated < day || parentCreated > now || ![8, 12, 16, 20].includes(slot.getUTCHours())
    || ![19, 20, 39, 40].includes(slot.getUTCMinutes())) return false;

  const owner = await readMetadata(API + 'runs/' + parent.id);
  if (!verifiedParent(owner) || owner.triggering_actor?.id !== WATCHDOG_OWNER_ID
    || owner.id !== parent.id || owner.created_at !== parent.created_at)
    refuse('ACCOUNT_ERASURE_CADENCE_PARENT');
  const jobsFor = async run => inventory(await readMetadata(API + 'runs/' + run.id + '/attempts/1/jobs?per_page=100'), 'jobs');
  const dispatch = namedRunJob(await jobsFor(owner), owner, 'dispatch');
  if (!dispatch) refuse('ACCOUNT_ERASURE_CADENCE_JOB');
  if (dispatch.status === 'completed' && dispatch.conclusion === 'skipped') return false;
  const dispatchStep = namedStep(dispatch, 'Dispatch one ordinary current-weather run');
  if (dispatch.status === 'completed' && dispatch.conclusion === 'success'
    && dispatchStep?.status === 'completed' && dispatchStep.conclusion === 'skipped') return false;
  const dispatchStarted = utcTime(dispatchStep?.started_at);
  const dispatchCompleted = utcTime(dispatchStep?.completed_at);
  if (dispatch.status !== 'completed' || dispatch.conclusion !== 'success'
    || dispatchStep?.status !== 'completed' || dispatchStep.conclusion !== 'success'
    || !(parentCreated <= dispatchStarted && dispatchStarted <= dispatchCompleted && dispatchCompleted <= now))
    refuse('ACCOUNT_ERASURE_CADENCE_STEP');

  const query = new URLSearchParams({branch: 'main', created: '>=' + new Date(day).toISOString(), per_page: '100'});
  const runs = inventory(await readMetadata(API + 'workflows/' + ACCOUNT.id + '/runs?' + query), 'workflow_runs');
  const currentId = Number(env.GITHUB_RUN_ID);
  const current = runs.find(run => run.id === currentId);
  if (!exactRun(current, ACCOUNT) || current.head_sha !== env.GITHUB_SHA || current.event !== 'workflow_run'
    || current.run_attempt !== 1 || utcTime(current.created_at) < dispatchCompleted)
    refuse('ACCOUNT_ERASURE_CADENCE_CURRENT');
  for (const run of runs) {
    if (!exactRun(run, ACCOUNT) || !positiveId(run.run_attempt) || !['schedule', 'workflow_run'].includes(run.event)
      || utcTime(run.created_at) < day || utcTime(run.created_at) > now) refuse('ACCOUNT_ERASURE_CADENCE_INVENTORY');
    if (run.id !== currentId && previousAttemptMayHaveWritten(run, await jobsFor(run), now)) return false;
  }
  return true;
}

async function checkAccountErasureCadence(env) {
  if (!env.GITHUB_OUTPUT || !env.GITHUB_EVENT_PATH || !env.GITHUB_TOKEN?.trim()) refuse('ACCOUNT_ERASURE_CADENCE_CONTEXT');
  const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
  const due = await accountErasureCadenceDue({env, event, async readMetadata(route) {
    const response = await fetch('https://api.github.com' + route, {
      method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: {Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10'},
    });
    if (!response.ok) refuse('ACCOUNT_ERASURE_CADENCE_GITHUB');
    return response.json();
  }});
  await appendFile(env.GITHUB_OUTPUT, `due=${due}\n`);
}

export async function assertAutomaticAccountActivityHook(env, fetchImpl = fetch) {
  requireAutomaticAccountSchedule(env);
  const hook = await readFixedAccountActivityHookProjection({
    accessToken: env.SUPABASE_ACCOUNT_HOOK_READ_TOKEN,
    fetchImpl,
  });
  if (hook.status !== 'HOOK_ENABLED_EXPECTED') refuse('ACCOUNT_ERASURE_ACTIVITY_HOOK_UNVERIFIED');
}

export async function runAutomaticAccountErasureSchedule(env, fetchImpl = fetch, kind = 'schedule-v1') {
  if (!['schedule-v1','notice-v1'].includes(kind)) refuse('ACCOUNT_ERASURE_OPERATION_INVALID');
  requireAutomaticAccountSchedule(env);
  let url;
  try { url = new URL(env.SUPABASE_URL); }
  catch { refuse('ACCOUNT_ERASURE_TARGET_INVALID'); }
  if (url.origin !== FIXED_ACCOUNT_SUPABASE_ORIGIN || url.pathname !== '/'
    || url.username || url.password || url.port || url.search || url.hash) refuse('ACCOUNT_ERASURE_TARGET_INVALID');
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key || key.length < 32) refuse('ACCOUNT_ERASURE_CREDENTIAL_UNAVAILABLE');
  const headers = {...buildSupabaseAdminHeaders(key), 'X-RavRadar-Automatic-Account-Erasure':kind};
  let response;
  try {
    response = await fetchImpl(url.origin + '/functions/v1/trip-log', {
      method:'POST', headers, redirect:'error', signal:AbortSignal.timeout(135_000),
    });
  } catch {
    refuse('ACCOUNT_ERASURE_OUTCOME_UNKNOWN');
  }
  if ([401,403].includes(response.status)) {
    await response.body?.cancel().catch(() => {});
    refuse('ACCOUNT_ERASURE_ACCESS_REJECTED');
  }
  if (!response.body || ![200,503].includes(response.status)) refuse('ACCOUNT_ERASURE_OUTCOME_UNKNOWN');
  const reader = response.body.getReader();
  const buffer = Buffer.alloc(512);
  let length = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      if (length + part.value.length > buffer.length) refuse('ACCOUNT_ERASURE_RESPONSE_INVALID');
      buffer.set(part.value, length);
      length += part.value.length;
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  let result;
  try { result = JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(buffer.subarray(0,length))); }
  catch { refuse('ACCOUNT_ERASURE_RESPONSE_INVALID'); }
  const keys = ['completed','failed','pending','selected'];
  if (!result || typeof result !== 'object' || Object.keys(result).sort().join(',') !== keys.join(',')
    || keys.some(keyName => !Number.isInteger(result[keyName]) || result[keyName] < 0 || result[keyName] > 2)
    || result.completed + result.failed + result.pending !== result.selected
    || (response.status === 200) !== (result.failed === 0)) {
    refuse('ACCOUNT_ERASURE_RESPONSE_INVALID');
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === '--check-cadence') {
      await checkAccountErasureCadence(process.env);
    } else if (args.length === 1 && args[0] === '--check-activity-hook') {
      await assertAutomaticAccountActivityHook(process.env);
      console.log('ACCOUNT_ACTIVITY_HOOK_VERIFIED');
    } else {
      if (args.length > 1 || args.length === 1 && args[0] !== '--notice') refuse('ACCOUNT_ERASURE_OPERATION_INVALID');
      const result = await runAutomaticAccountErasureSchedule(process.env, fetch, args.length ? 'notice-v1' : 'schedule-v1');
      console.log(JSON.stringify(result));
      if (result.failed > 0) process.exitCode = 1;
    }
  } catch (error) {
    const code = /^ACCOUNT_ERASURE_[A-Z_]+$/.test(error?.message) ? error.message : 'ACCOUNT_ERASURE_OUTCOME_UNKNOWN';
    console.error(code);
    process.exitCode = 1;
  }
}
