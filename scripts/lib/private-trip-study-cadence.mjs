import {appendFile, readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const repository = 'jakobjorgensen82-commits/RavRadar';
const repositoryId = 1306858343;
const studyWorkflow = '.github/workflows/private-trip-weather-study.yml';
const cadenceWorkflow = '.github/workflows/watch-missed-weather-schedule.yml';
const cadenceWorkflowId = 368678463;
const exportJob = 'Produce only private monthly blob in existing protected admin storage';
const exportStep = 'Fixed source and access checks then insert-only protected aggregate blob';
const prewriteStep = 'Confirm the automatic private report write never started';
const actions = '/repos/' + repository + '/actions/';
const positiveId = value => Number.isSafeInteger(value) && value > 0;
const exactSha = value => /^[a-f0-9]{40}$/.test(value ?? '');
const utcTime = value => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value ?? '') ? Date.parse(value) : NaN;
const need = (condition, code) => { if (!condition) throw new Error(code); };

export const privateStudyCron = '47 6 1-2 * *';

function monthlyWindow(now) {
  const date = new Date(now);
  const dayOne = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const firstSlot = dayOne + (6 * 60 + 47) * 60000;
  if (!Number.isFinite(now) || now < firstSlot || now >= dayOne + 2 * 86400000) return null;
  return {dayOne, period: date.toISOString().slice(0, 7)};
}

export function isPrivateStudyMonthlyExport(env, now = Date.now()) {
  const window = monthlyWindow(now);
  return Boolean(window && env.GITHUB_JOB === 'private-study-export'
    && env.PRIVATE_STUDY_MONTHLY_PERIOD === window.period
    && ((env.GITHUB_EVENT_NAME === 'schedule' && env.PRIVATE_STUDY_EVENT_SCHEDULE === privateStudyCron)
      || (env.GITHUB_EVENT_NAME === 'workflow_run' && !env.PRIVATE_STUDY_EVENT_SCHEDULE)));
}

function exactRun(run, workflow) {
  return positiveId(run?.id) && run.path === workflow && run.repository?.id === repositoryId
    && run.head_repository?.id === repositoryId && run.head_branch === 'main'
    && exactSha(run.head_sha) && Number.isFinite(utcTime(run.created_at));
}

function inventory(reply, key) {
  const rows = reply?.[key];
  need(Array.isArray(rows) && rows.length <= 100 && reply.total_count === rows.length
    && new Set(rows.map(row => row?.id)).size === rows.length, 'PRIVATE_STUDY_MONTHLY_INVENTORY');
  return rows;
}

function verifiedPrewriteFailure({run, job, step, head, now}) {
  if (run.head_sha !== head || !['schedule', 'workflow_run'].includes(run.event)
    || run.run_attempt !== 1 || run.status !== 'completed' || run.conclusion !== 'failure'
    || job.status !== 'completed' || job.conclusion !== 'failure'
    || step.status !== 'completed' || step.conclusion !== 'failure') return false;
  const proofs = job.steps.filter(row => row.name === prewriteStep);
  const [proof] = proofs;
  if (proofs.length !== 1 || !positiveId(step.number) || proof.number !== step.number + 1
    || proof.status !== 'completed' || proof.conclusion !== 'success') return false;
  const began = utcTime(step.started_at);
  const stopped = utcTime(step.completed_at);
  const proved = utcTime(proof.started_at);
  const completed = utcTime(proof.completed_at);
  return began <= stopped && stopped <= proved && proved <= completed && completed <= now;
}

export async function privateStudyMonthlyAdmission({env, event, readMetadata, now = Date.now()}) {
  const currentId = Number(env.GITHUB_RUN_ID);
  const window = monthlyWindow(now);
  need(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === 'refs/heads/main'
    && env.GITHUB_RUN_ATTEMPT === '1' && env.GITHUB_JOB === 'private-study-export'
    && exactSha(env.GITHUB_SHA) && positiveId(currentId)
    && typeof readMetadata === 'function', 'PRIVATE_STUDY_MONTHLY_CONTEXT');
  if (!window) return {due: false};
  if (env.GITHUB_EVENT_NAME === 'schedule') {
    need(event?.schedule === privateStudyCron, 'PRIVATE_STUDY_MONTHLY_CONTEXT');
  } else {
    const parent = event?.workflow_run;
    need(env.GITHUB_EVENT_NAME === 'workflow_run' && event?.action === 'completed'
      && event?.repository?.id === repositoryId && exactRun(parent, cadenceWorkflow)
      && parent.workflow_id === cadenceWorkflowId && parent.event === 'workflow_dispatch'
      && parent.run_attempt === 1 && parent.status === 'completed' && parent.conclusion === 'success'
      && parent.head_sha === env.GITHUB_SHA, 'PRIVATE_STUDY_MONTHLY_PARENT');
    const created = new Date(utcTime(parent.created_at));
    const updated = utcTime(parent.updated_at);
    if (created.getUTCHours() !== 8 || created.getTime() < window.dayOne
      || created.getTime() > updated || !Number.isFinite(updated) || updated > now) return {due: false};
  }

  const current = await readMetadata(actions + 'runs/' + currentId);
  need(exactRun(current, studyWorkflow) && current.run_attempt === 1
    && current.id === currentId && current.head_sha === env.GITHUB_SHA
    && current.event === env.GITHUB_EVENT_NAME, 'PRIVATE_STUDY_MONTHLY_RUN');
  if (utcTime(current.created_at) < window.dayOne || utcTime(current.created_at) > now) return {due: false};

  const query = new URLSearchParams({branch: 'main', created: '>=' + new Date(window.dayOne).toISOString(),
    per_page: '100'});
  const runs = inventory(await readMetadata(actions + 'workflows/private-trip-weather-study.yml/runs?' + query), 'workflow_runs');
  const indexedCurrent = runs.find(run => run?.id === currentId);
  need(exactRun(indexedCurrent, studyWorkflow) && indexedCurrent.event === current.event
    && indexedCurrent.run_attempt === 1 && indexedCurrent.head_sha === current.head_sha
    && indexedCurrent.created_at === current.created_at, 'PRIVATE_STUDY_MONTHLY_INVENTORY');
  for (const run of runs) {
    if (run?.id === currentId) continue;
    need(exactRun(run, studyWorkflow) && utcTime(run.created_at) >= window.dayOne
      && utcTime(run.created_at) <= now && positiveId(run.run_attempt), 'PRIVATE_STUDY_MONTHLY_RUN');
    const jobs = inventory(await readMetadata(actions + 'runs/' + run.id + '/attempts/1/jobs?per_page=100'), 'jobs');
    need(jobs.length || ['queued', 'pending', 'waiting', 'requested'].includes(run.status), 'PRIVATE_STUDY_MONTHLY_JOB');
    const candidates = jobs.filter(job => job.name === exportJob);
    need(candidates.length <= 1, 'PRIVATE_STUDY_MONTHLY_JOB');
    const job = candidates[0];
    if (!job) {
      // A completed validation failure cannot have reached a job that needs it.
      const stoppedValidation = jobs.some(row => row.name === 'validate-operation'
        && row.run_id === run.id && row.run_attempt === 1 && row.head_sha === run.head_sha
        && row.status === 'completed' && ['failure', 'skipped', 'cancelled'].includes(row.conclusion));
      need(stoppedValidation || ['queued', 'pending', 'waiting', 'requested'].includes(run.status),
        'PRIVATE_STUDY_MONTHLY_JOB');
      continue;
    }
    need(job.run_id === run.id && job.run_attempt === 1 && job.head_sha === run.head_sha
      && Array.isArray(job.steps), 'PRIVATE_STUDY_MONTHLY_JOB');
    if (job.conclusion === 'skipped') continue;
    const steps = job.steps.filter(step => step.name === exportStep);
    need(steps.length <= 1, 'PRIVATE_STUDY_MONTHLY_STEP');
    const step = steps[0];
    if (step?.started_at && step.conclusion !== 'skipped') {
      need(Number.isFinite(utcTime(step.started_at)) && utcTime(step.started_at) <= now, 'PRIVATE_STUDY_MONTHLY_STEP');
      if (verifiedPrewriteFailure({run, job, step, head:current.head_sha, now})) continue;
      return {due: false};
    }
    if (job.status === 'completed') {
      need(step?.conclusion === 'skipped' || (!step && job.steps.some(row => row.status === 'completed'
        && ['failure', 'cancelled'].includes(row.conclusion))), 'PRIVATE_STUDY_MONTHLY_STEP');
    } else {
      need(['queued', 'pending', 'waiting', 'requested'].includes(job.status)
        && job.steps.every(row => !row.started_at), 'PRIVATE_STUDY_MONTHLY_STEP');
    }
  }
  return {due: true, period: window.period};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const env = process.env;
  const readMetadata = async route => {
    const response = await fetch('https://api.github.com' + route, {
      method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: {Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10'},
    });
    need(response.ok, 'PRIVATE_STUDY_MONTHLY_GITHUB');
    return response.json();
  };
  try {
    need(process.argv.length === 2 && env.GITHUB_OUTPUT && env.GITHUB_EVENT_PATH && env.GITHUB_TOKEN,
      'PRIVATE_STUDY_MONTHLY_CONTEXT');
    const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
    const result = await privateStudyMonthlyAdmission({env, event, readMetadata});
    await appendFile(env.GITHUB_OUTPUT, 'due=' + result.due + '\nperiod=' + (result.period ?? '') + '\n');
    if (!result.due) console.log('Private study automatic export is not due.');
  } catch {
    console.error('PRIVATE_STUDY_MONTHLY_ADMISSION_UNVERIFIED');
    process.exitCode = 1;
  }
}
