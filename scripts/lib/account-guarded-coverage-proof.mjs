import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const REPOSITORY_ID = 1306858343;
const WORKFLOW = '.github/workflows/deploy-trip-storage.yml';
const JOB = 'Configure only the fixed account activity token hook';
const FINAL_STEP = 'Owner login window is open with the session guard on';
const PROOF_STEP = 'Save the guarded account coverage proof';
const KIND = 'RAVRADAR_GUARDED_COVERAGE_PROOF';
const MARKER = KIND + ' ';
const MAX_METADATA = 128 * 1024;
const MAX_LOG = 1024 * 1024;

function need(condition, reason) {
  if (!condition) throw Object.assign(new Error(reason), { code: reason });
}

function positiveId(value) {
  return typeof value === 'string' && /^[1-9][0-9]{0,15}$/.test(value)
    && Number.isSafeInteger(Number(value));
}

function ownedRepository(value) {
  return value?.id === REPOSITORY_ID && value.full_name === REPOSITORY;
}

function coverageTime(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/.test(value)) return false;
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString() === value.slice(0, 23) + 'Z';
}

async function readMetadata(route, githubToken, fetchImpl) {
  try {
    const response = await fetchImpl('https://api.github.com/repos/' + REPOSITORY + '/actions/' + route, {
      method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: { authorization: 'Bearer ' + githubToken, accept: 'application/vnd.github+json' },
    });
    need(response.status === 200 && !response.redirected && response.body, 'ACCOUNT_GUARDED_PROOF_GITHUB_READ');
    let size = 0;
    const chunks = [];
    for await (const chunk of response.body) {
      size += chunk.byteLength;
      need(size <= MAX_METADATA, 'ACCOUNT_GUARDED_PROOF_GITHUB_READ');
      chunks.push(chunk);
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size)));
  } catch {
    throw new Error('ACCOUNT_GUARDED_PROOF_GITHUB_READ');
  }
}

async function readGitHubJobLog({ jobId, githubToken }) {
  const environment = Object.fromEntries(['PATH', 'Path', 'HOME', 'USERPROFILE', 'SystemRoot', 'WINDIR', 'TEMP', 'TMP']
    .filter(key => typeof process.env[key] === 'string').map(key => [key, process.env[key]]));
  const { stdout } = await execute('gh', ['run', 'view', '--repo', 'github.com/' + REPOSITORY,
    '--job', jobId, '--attempt', '1', '--log'], {
    env: { ...environment, GH_TOKEN: githubToken, GH_PROMPT_DISABLED: '1' },
    encoding: 'utf8', windowsHide: true, timeout: 20_000, maxBuffer: MAX_LOG,
  });
  return stdout;
}

function successfulStep(steps, name) {
  const matches = steps.filter(step => step?.name === name);
  const [step] = matches;
  need(matches.length === 1 && step.status === 'completed' && step.conclusion === 'success'
    && Number.isSafeInteger(step.number) && step.number > 0, 'ACCOUNT_GUARDED_PROOF_STEP');
  return step.number;
}

function readProofMarker(log, runId, sourceHead) {
  need(typeof log === 'string' && Buffer.byteLength(log) <= MAX_LOG, 'ACCOUNT_GUARDED_PROOF_LOG');
  const markers = [];
  for (const line of log.split(/\r?\n/)) {
    const row = /^([^\t]+)\t([^\t]+)\t\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z (.*)$/.exec(line);
    if (!row?.[3].startsWith(MARKER)) continue;
    need(row[1] === JOB && row[2] === PROOF_STEP, 'ACCOUNT_GUARDED_PROOF_MARKER');
    markers.push(row[3].slice(MARKER.length));
  }
  need(markers.length === 1 && markers[0].length <= 512, 'ACCOUNT_GUARDED_PROOF_MARKER');
  let proof;
  try {
    proof = JSON.parse(markers[0]);
  } catch {
    throw new Error('ACCOUNT_GUARDED_PROOF_MARKER');
  }
  const keys = ['kind', 'runId', 'attempt', 'sourceHead', 'coverageStartedAt', 'epochSha256', 'armEpochSha256', 'nativeCapturedAt'];
  need(proof && typeof proof === 'object' && !Array.isArray(proof)
    && Object.keys(proof).length === keys.length && keys.every(key => Object.hasOwn(proof, key))
    && JSON.stringify(proof) === markers[0] && proof.kind === KIND && proof.runId === Number(runId)
    && proof.attempt === 1 && proof.sourceHead === sourceHead
    && coverageTime(proof.coverageStartedAt) && coverageTime(proof.nativeCapturedAt)
    && proof.nativeCapturedAt < proof.coverageStartedAt
    && [proof.epochSha256, proof.armEpochSha256]
      .every(digest => typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)), 'ACCOUNT_GUARDED_PROOF_MARKER');
  return Object.freeze(Object.fromEntries(keys.map(key => [key, proof[key]])));
}

export async function readVerifiedGuardedCoverageProof({
  runId: requestedRunId, githubToken, fetchImpl = globalThis.fetch, readJobLog = readGitHubJobLog,
} = {}) {
  const runId = typeof requestedRunId === 'number' && Number.isSafeInteger(requestedRunId)
    ? String(requestedRunId) : requestedRunId;
  need(positiveId(runId) && typeof githubToken === 'string' && githubToken.trim(), 'ACCOUNT_GUARDED_PROOF_SELECTOR');
  const run = await readMetadata('runs/' + runId, githubToken, fetchImpl);
  need(String(run?.id) === runId && run.run_attempt === 1 && run.event === 'workflow_dispatch'
    && run.path === WORKFLOW && run.head_branch === 'main' && ownedRepository(run.repository)
    && ownedRepository(run.head_repository) && run.status === 'completed'
    && typeof run.head_sha === 'string' && /^[a-f0-9]{40}$/.test(run.head_sha), 'ACCOUNT_GUARDED_PROOF_RUN');

  const inventory = await readMetadata('runs/' + runId + '/attempts/1/jobs?per_page=100', githubToken, fetchImpl);
  need(Array.isArray(inventory?.jobs) && inventory.jobs.length === inventory.total_count
    && inventory.jobs.length > 0 && inventory.jobs.length <= 100, 'ACCOUNT_GUARDED_PROOF_JOBS');
  const matches = inventory.jobs.filter(job => job?.name === JOB);
  const [job] = matches;
  need(matches.length === 1 && String(job.run_id) === runId && job.run_attempt === 1 && job.head_sha === run.head_sha
    && Number.isSafeInteger(job.id) && positiveId(String(job.id)) && job.status === 'completed'
    && Array.isArray(job.steps), 'ACCOUNT_GUARDED_PROOF_JOB');
  need(successfulStep(job.steps, FINAL_STEP) < successfulStep(job.steps, PROOF_STEP), 'ACCOUNT_GUARDED_PROOF_STEP');

  let log;
  try {
    log = await readJobLog({ runId, jobId: String(job.id), githubToken });
  } catch {
    // The transport can include runner output or secret-bearing diagnostics.
    throw new Error('ACCOUNT_GUARDED_PROOF_LOG');
  }
  return readProofMarker(log, runId, run.head_sha);
}
