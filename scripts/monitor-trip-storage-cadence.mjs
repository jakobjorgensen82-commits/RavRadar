import {appendFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const REPOSITORY_ID = 1306858343;
const WORKFLOW = 'monitor-trip-storage.yml';
const AUDIT_JOB = 'Audit D1 capacity without reading trips';
const AUDIT_STEP = 'Check aggregate and largest-shard headroom';
const ACTIONS = '/repos/' + REPOSITORY + '/actions';
const positiveId = value => Number.isSafeInteger(value) && value > 0;

function completeInventory(response, entries) {
  if (!Array.isArray(entries) || entries.length > 100 || response.total_count !== entries.length) {
    throw new Error('D1_MONITOR_INVENTORY_INCOMPLETE');
  }
}

export async function tripStorageMeasurementDue({fetchMetadata, currentRunId, now = Date.now()}) {
  if (typeof fetchMetadata !== 'function' || !positiveId(currentRunId) || !Number.isFinite(now)) {
    throw new Error('D1_MONITOR_CADENCE_ARGUMENTS');
  }
  const day = new Date(now);
  const slot = day.setUTCHours(6, 37, 0, 0);
  if (now < slot) return false;
  const created = new Date(day.setUTCHours(0, 0, 0, 0)).toISOString();
  const query = new URLSearchParams({branch: 'main', status: 'completed', created: '>=' + created, per_page: '100'});
  const runs = await fetchMetadata(ACTIONS + '/workflows/' + WORKFLOW + '/runs?' + query);
  completeInventory(runs, runs?.workflow_runs);
  for (const run of runs.workflow_runs) {
    if (run.id === currentRunId) continue;
    if (!positiveId(run.id) || !positiveId(run.run_attempt) || run.path !== '.github/workflows/' + WORKFLOW
      || run.repository?.id !== REPOSITORY_ID || run.head_repository?.id !== REPOSITORY_ID
      || run.head_branch !== 'main' || run.status !== 'completed' || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')) {
      throw new Error('D1_MONITOR_RUN_IDENTITY');
    }
    // A monitor can be green when only the separate Supabase job ran.
    const jobs = await fetchMetadata(ACTIONS + '/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100');
    completeInventory(jobs, jobs?.jobs);
    const auditJobs = jobs.jobs.filter(job => job.name === AUDIT_JOB);
    if (!auditJobs.length) continue;
    const [job] = auditJobs;
    if (auditJobs.length !== 1 || job.run_id !== run.id || job.run_attempt !== run.run_attempt || job.head_sha !== run.head_sha) {
      throw new Error('D1_MONITOR_JOB_IDENTITY');
    }
    if (job.status !== 'completed' || job.conclusion !== 'success') continue;
    if (!Array.isArray(job.steps)) throw new Error('D1_MONITOR_STEP_INVENTORY');
    const auditSteps = job.steps.filter(step => step.name === AUDIT_STEP);
    if (auditSteps.length > 1) throw new Error('D1_MONITOR_STEP_IDENTITY');
    const [audit] = auditSteps;
    if (audit?.status !== 'completed' || audit.conclusion !== 'success') continue;
    const start = Date.parse(audit.started_at);
    const end = Date.parse(audit.completed_at);
    const jobEnd = Date.parse(job.completed_at);
    if (![start, end, jobEnd].every(Number.isFinite) || start > end || end > jobEnd || jobEnd > now) {
      throw new Error('D1_MONITOR_STEP_TIME');
    }
    if (start >= slot) return false;
  }
  return true;
}

async function main() {
  const env = process.env;
  if (env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_REF !== 'refs/heads/main'
    || !['schedule', 'workflow_run'].includes(env.GITHUB_EVENT_NAME)
    || env.GITHUB_JOB !== 'monitor-trip-storage' || !env.GITHUB_TOKEN || !env.GITHUB_OUTPUT) {
    throw new Error('D1_MONITOR_CADENCE_CONTEXT');
  }
  const fetchMetadata = async route => {
    const response = await fetch('https://api.github.com' + route, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8_000),
      headers: {Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10'},
    });
    if (!response.ok) throw new Error('D1_MONITOR_GITHUB_UNAVAILABLE');
    return response.json();
  };
  const due = await tripStorageMeasurementDue({fetchMetadata, currentRunId: Number(env.GITHUB_RUN_ID)});
  await appendFile(env.GITHUB_OUTPUT, `due=${due}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
