import {appendFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const REPOSITORY_ID = 1306858343;
const WORKFLOW = 'monitor-trip-storage.yml';
const MEASUREMENTS = new Map([
  ['monitor-trip-storage', {
    jobName: 'Audit D1 capacity without reading trips',
    stepName: 'Check D1 capacity and six-day recovery points',
  }],
  ['monitor-database-backup-confirmation', {
    jobName: 'Check recent database backup confirmation',
    stepName: 'Require a recent positive backup confirmation from GitHub',
  }],
]);
const ACTIONS = '/repos/' + REPOSITORY + '/actions';
const positiveId = value => Number.isSafeInteger(value) && value > 0;

function completeInventory(response, entries) {
  if (!Array.isArray(entries) || entries.length > 100 || response.total_count !== entries.length) {
    throw new Error('DAILY_MONITOR_INVENTORY_INCOMPLETE');
  }
}

export async function dailyMeasurementDue({jobId, fetchMetadata, currentRunId, now = Date.now()}) {
  const measurement = MEASUREMENTS.get(jobId);
  if (!measurement || typeof fetchMetadata !== 'function' || !positiveId(currentRunId) || !Number.isFinite(now)) {
    throw new Error('DAILY_MONITOR_CADENCE_ARGUMENTS');
  }
  const day = new Date(now);
  const slot = day.setUTCHours(6, 37, 0, 0);
  if (now < slot) return false;
  const created = new Date(day.setUTCHours(0, 0, 0, 0)).toISOString();
  const query = new URLSearchParams({branch: 'main', status: 'completed', created: '>=' + created, per_page: '100'});
  const runs = await fetchMetadata(ACTIONS + '/workflows/' + WORKFLOW + '/runs?' + query);
  completeInventory(runs, runs?.workflow_runs);
  const usesLatestOutcome = jobId === 'monitor-trip-storage';
  let latestMeasurement;
  for (const run of runs.workflow_runs) {
    if (run.id === currentRunId) continue;
    if (!positiveId(run.id) || !positiveId(run.run_attempt) || run.path !== '.github/workflows/' + WORKFLOW
      || run.repository?.id !== REPOSITORY_ID || run.head_repository?.id !== REPOSITORY_ID
      || run.head_branch !== 'main' || run.status !== 'completed' || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')) {
      throw new Error('DAILY_MONITOR_RUN_IDENTITY');
    }
    // A successful workflow can have skipped this specific measurement.
    const jobs = await fetchMetadata(ACTIONS + '/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100');
    completeInventory(jobs, jobs?.jobs);
    const auditJobs = jobs.jobs.filter(job => job.name === measurement.jobName);
    if (!auditJobs.length) continue;
    const [job] = auditJobs;
    if (auditJobs.length !== 1 || job.run_id !== run.id || job.run_attempt !== run.run_attempt || job.head_sha !== run.head_sha) {
      throw new Error('DAILY_MONITOR_JOB_IDENTITY');
    }
    if (job.status !== 'completed' || (!usesLatestOutcome && job.conclusion !== 'success')) continue;
    if (!Array.isArray(job.steps)) throw new Error('DAILY_MONITOR_STEP_INVENTORY');
    const auditSteps = job.steps.filter(step => step.name === measurement.stepName);
    if (auditSteps.length > 1) throw new Error('DAILY_MONITOR_STEP_IDENTITY');
    const [audit] = auditSteps;
    if (audit?.status !== 'completed') continue;
    const unsuccessful = ['failure', 'cancelled', 'timed_out'].includes(audit.conclusion);
    if (audit.conclusion !== 'success' && !(usesLatestOutcome && unsuccessful)) continue;
    const start = Date.parse(audit.started_at);
    const end = Date.parse(audit.completed_at);
    const jobEnd = Date.parse(job.completed_at);
    if (![start, end, jobEnd].every(Number.isFinite) || start > end || end > jobEnd || jobEnd > now) {
      throw new Error('DAILY_MONITOR_STEP_TIME');
    }
    if (start < slot) continue;
    if (!usesLatestOutcome) return false;
    const confirmed = job.conclusion === 'success' && audit.conclusion === 'success';
    // The jobs are serialized, but the list is ordered by run creation, not measurement completion.
    if (!latestMeasurement || end > latestMeasurement.end || (end === latestMeasurement.end && !confirmed)) {
      latestMeasurement = {end, confirmed};
    }
  }
  return !latestMeasurement?.confirmed;
}

async function main() {
  const env = process.env;
  if (env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_REF !== 'refs/heads/main'
    || env.GITHUB_EVENT_NAME !== 'workflow_run'
    || !MEASUREMENTS.has(env.GITHUB_JOB) || !env.GITHUB_TOKEN || !env.GITHUB_OUTPUT) {
    throw new Error('DAILY_MONITOR_CADENCE_CONTEXT');
  }
  const fetchMetadata = async route => {
    const response = await fetch('https://api.github.com' + route, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8_000),
      headers: {Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10'},
    });
    if (!response.ok) throw new Error('DAILY_MONITOR_GITHUB_UNAVAILABLE');
    return response.json();
  };
  const due = await dailyMeasurementDue({
    jobId: env.GITHUB_JOB, fetchMetadata, currentRunId: Number(env.GITHUB_RUN_ID),
  });
  await appendFile(env.GITHUB_OUTPUT, `due=${due}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
