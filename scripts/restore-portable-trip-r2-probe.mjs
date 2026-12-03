import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PORTABLE_TRIP_R2_PROBE_BUCKET, portableTripR2ProbeErrorStage, restorePortableTripR2Snapshot,
} from './lib/portable-trip-r2-probe.mjs';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const WORKFLOW_ID = 390462869;
const WORKFLOW_PATH = '.github/workflows/private-trip-weather-study.yml';
const CAPTURE_JOB = 'Separate control0-only statistics schema and existing Worker';
const RESTORE_JOB = 'portable-r2-restore';
const BINDING_STEP_PREFIX = 'Bind portable capture ';
const RUN_ID = /^[1-9][0-9]{0,19}$/;
const HEAD_SHA = /^[a-f0-9]{40}$/;
const ARCHIVE_KEY = /^[a-f0-9]{64}$/;
const MAX_AGE = 7 * 24 * 60 * 60 * 1_000;
const ROOT = path.resolve(fileURLToPath(new URL('../', import.meta.url)));

let stage = 'RUN_SCOPE';

function requireProof(condition) {
  if (!condition) throw new Error('PORTABLE_TRIP_RESTORE_REFUSED');
}

async function getGithubRecord(endpoint, token) {
  const response = await fetch('https://api.github.com/repos/' + REPOSITORY + '/' + endpoint, {
    headers: {
      accept: 'application/vnd.github+json',
      authorization: 'Bearer ' + token,
      'x-github-api-version': '2022-11-28',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
  });
  requireProof(response.ok);
  return response.json();
}

function matchesRun(run, runId, sourceSha) {
  return Number.isSafeInteger(run?.id) && String(run.id) === runId
    && run.workflow_id === WORKFLOW_ID && run.path === WORKFLOW_PATH
    && run.event === 'workflow_dispatch' && run.run_attempt === 1
    && run.head_branch === 'main' && run.head_sha === sourceSha
    && run.repository?.full_name === REPOSITORY && run.head_repository?.full_name === REPOSITORY;
}

async function main(env) {
  const sourceSha = env.GITHUB_SHA ?? '';
  const runId = env.GITHUB_RUN_ID ?? '';
  const captureRunId = env.TRIP_PORTABLE_R2_CAPTURE_RUN ?? '';
  requireProof(process.platform === 'linux' && env.GITHUB_ACTIONS === 'true'
    && env.RUNNER_OS === 'Linux' && env.RUNNER_ENVIRONMENT === 'github-hosted'
    && env.GITHUB_REPOSITORY === REPOSITORY && env.GITHUB_EVENT_NAME === 'workflow_dispatch'
    && env.GITHUB_REF === 'refs/heads/main' && env.GITHUB_RUN_ATTEMPT === '1' && env.GITHUB_JOB === RESTORE_JOB
    && env.GITHUB_WORKFLOW_REF === REPOSITORY + '/' + WORKFLOW_PATH + '@refs/heads/main'
    && env.GITHUB_WORKFLOW_SHA === sourceSha && env.GITHUB_WORKSPACE === ROOT
    && HEAD_SHA.test(sourceSha) && RUN_ID.test(runId) && RUN_ID.test(captureRunId) && captureRunId !== runId
    && env.GITHUB_TOKEN && ARCHIVE_KEY.test(env.TRIP_PORTABLE_R2_ARCHIVE_KEY ?? ''));

  stage = 'CHECKOUT';
  requireProof(execFileSync('git', ['rev-parse', 'HEAD^{commit}'], {
    cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5_000,
  }).trim() === sourceSha);

  stage = 'GITHUB_RUNS';
  const [current, capture] = await Promise.all([
    getGithubRecord('actions/runs/' + runId, env.GITHUB_TOKEN),
    getGithubRecord('actions/runs/' + captureRunId, env.GITHUB_TOKEN),
  ]);
  requireProof(matchesRun(current, runId, sourceSha) && current.status === 'in_progress'
    && matchesRun(capture, captureRunId, sourceSha) && capture.status === 'completed' && capture.conclusion === 'success');
  const capturedAt = Date.parse(capture.created_at);
  requireProof(capturedAt <= Date.parse(current.created_at) && Date.now() - capturedAt <= MAX_AGE
    && capturedAt <= Date.now());

  stage = 'CAPTURE_BINDING';
  const jobs = await getGithubRecord('actions/runs/' + captureRunId + '/attempts/1/jobs?per_page=100', env.GITHUB_TOKEN);
  requireProof(Array.isArray(jobs.jobs) && jobs.total_count === jobs.jobs.length);
  const captureJobs = jobs.jobs.filter(job => job.name === CAPTURE_JOB);
  const [job] = captureJobs;
  requireProof(captureJobs.length === 1 && String(job.run_id) === captureRunId && job.run_attempt === 1
    && job.head_branch === 'main' && job.head_sha === sourceSha
    && job.status === 'completed' && job.conclusion === 'success' && Array.isArray(job.steps));
  const bindings = job.steps.filter(step => step.name?.startsWith(BINDING_STEP_PREFIX));
  const [binding] = bindings;
  requireProof(bindings.length === 1 && binding.status === 'completed' && binding.conclusion === 'success');
  const match = /^Bind portable capture ([a-f0-9]{64}) ([1-9][0-9]{0,7})$/.exec(binding.name);
  requireProof(match);
  const selector = { captureRunId, sourceSha, ciphertextSha256: match[1], ciphertextBytes: Number(match[2]) };

  stage = 'MAIN_REF';
  const head = await getGithubRecord('git/ref/heads/main', env.GITHUB_TOKEN);
  requireProof(head.ref === 'refs/heads/main' && head.object?.type === 'commit' && head.object?.sha === sourceSha);

  stage = 'ISOLATED_RESTORE';
  const { replayPortableTripSnapshot } = await import('./lib/reconcile-held-trip-erasures.mjs');
  const archiveKey = Buffer.from(env.TRIP_PORTABLE_R2_ARCHIVE_KEY, 'hex');
  try {
    const receipt = await restorePortableTripR2Snapshot({
      selector, archiveKey, context: { runId, attempt: 1, sourceSha, bucketId: PORTABLE_TRIP_R2_PROBE_BUCKET },
      credentials: {
        accountId: env.CLOUDFLARE_ACCOUNT_ID,
        accessKeyId: env.TRIP_PORTABLE_R2_ACCESS_KEY_ID,
        secretAccessKey: env.TRIP_PORTABLE_R2_SECRET_ACCESS_KEY,
      },
      async restore(snapshot) {
        const result = await replayPortableTripSnapshot(snapshot, { verifyErasure: true });
        return result.databases === 10 && result.isolatedSyntheticErasureReplayVerified === true;
      },
    });
    console.log(JSON.stringify({
      captureRunId, restoreRunId: runId, sourceSha, databases: 10,
      isolatedSyntheticErasureReplayVerified: true,
      ciphertextBytes: receipt.ciphertextBytes, byteExactReadback: receipt.byteExactReadback,
      anonymousDenied: receipt.anonymousDenied, isolatedRestoreVerified: receipt.isolatedRestoreVerified,
      cleanupVerified: receipt.cleanupVerified,
    }));
  } finally {
    archiveKey.fill(0);
  }
}

try {
  await main(process.env);
} catch (error) {
  console.error('PORTABLE_TRIP_RESTORE_REFUSED ' + (portableTripR2ProbeErrorStage(error) ?? stage));
  process.exitCode = 1;
}
