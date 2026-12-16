import {execFileSync} from 'node:child_process';
import {appendFile, lstat, readFile, realpath, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readRawRotationArtifactOnce} from './find-raw-rotation-artifact.mjs';
import {createInterruptedRawSaveReader} from './recover-interrupted-dmi-raw-save.mjs';
import {authenticateSavedRawRotationHandoff, projectPublicRawRotationProof, projectRawRotationDecision,
  requireRawRotationDecision} from './lib/raw-rotation-handoff.mjs';
import {closeRawCacheOverlapFromHandoff, confirmRestoredRawRotationPair,
  verifyRawCacheRotationOwner} from './lib/verified-raw-cache-rotation.mjs';
import {hasExplicitCompactProgressPin, retireVerifiedCompactProgress} from './lib/verified-compact-progress-rotation.mjs';
import {createProtectedPrivateRuntimeClients, describeCurrentProtectedPrivateProductionRuntime, describeTargetProtectedPrivateProductionRuntime}
  from './protected-private-production-runtime.mjs';
import {createProtectedRavScoreCheckpointVersionRequester, PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY}
  from './protected-ravscore-continuation-checkpoint.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const WORKFLOW = REPOSITORY + '/.github/workflows/run-current-weather-once.yml@refs/heads/main';
const REPORTABLE_EVIDENCE_ERRORS = new Set([
  'GITHUB_CACHE_INVENTORY_CHANGED',
  'GITHUB_CACHE_INVENTORY_INCOMPLETE',
  'GITHUB_CACHE_INVENTORY_ROW_UNPROVED',
  'GITHUB_CACHE_INVENTORY_SIZE_UNPROVED',
  'GITHUB_CACHE_USAGE_UNPROVED',
  'RAW_ROTATION_HANDOFF_EVIDENCE_INVALID',
  'RAW_ROTATION_OWNER_MOVED',
]);

function requireScope(ok) {
  if (!ok) throw new Error('RAW_CACHE_ROTATION_SAME_RUN_REFUSED');
}

const KEY = PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY;
const VERSION_QUERY = '?document_key=eq.' + encodeURIComponent(KEY) + '&select=document_key,version&limit=2';

function createRawRotationProtectedMetadataReaders() {
  const {documentRequest} = createProtectedPrivateRuntimeClients({storageBackend: 'supabase'});
  const requestVersion = createProtectedRavScoreCheckpointVersionRequester();
  const readProtectedB = async () => {
    let centralVersion;
    const identity = await describeCurrentProtectedPrivateProductionRuntime({request: async (...args) => {
      const rows = await documentRequest(...args);
      centralVersion = Number(rows?.[0]?.version);
      return rows;
    }});
    requireScope(Number.isSafeInteger(centralVersion) && centralVersion > 0);
    return {...identity, centralVersion};
  };
  const readProtectedSVersion = async () => {
    const rows = await requestVersion(VERSION_QUERY);
    requireScope(rows.length === 1 && rows[0].document_key === KEY
      && Number.isSafeInteger(rows[0].version) && rows[0].version > 0);
    return rows[0].version;
  };
  const verifyProtectedPrevious = async (previous, centralVersion) => {
    await describeTargetProtectedPrivateProductionRuntime({
      datasetId: previous.datasetId,
      targetReferenceAt: previous.productionReferenceAt,
      bundleContentSha256: previous.bundleContentSha256,
      request: async (...args) => {
        const rows = await documentRequest(...args);
        requireScope(rows.length === 1 && Number(rows[0].version) === centralVersion);
        return rows;
      },
    });
  };
  return {readProtectedB, readProtectedSVersion, verifyProtectedPrevious};
}

async function readRunnerFile(parent, name, {local = false, maximum = 1024} = {}) {
  const directory = path.join(parent, local ? 'ravradar-raw-rotation' : 'ravradar-raw-rotation-received');
  requireScope(await realpath(directory) === directory);
  const file = path.join(directory, name);
  const before = await lstat(file, {bigint: true});
  requireScope(before.isFile() && before.nlink === 1n && before.size > 0n && before.size <= BigInt(maximum));
  const bytes = await readFile(file);
  const after = await lstat(file, {bigint: true});
  requireScope(BigInt(bytes.length) === before.size
    && ['dev', 'ino', 'mode', 'size', 'mtimeNs', 'ctimeNs'].every(key => before[key] === after[key]));
  return bytes;
}

function metadataResource(endpoint) {
  if (endpoint === 'actions/caches') return 'cache-inventory';
  if (endpoint === 'actions/cache/usage') return 'cache-usage';
  if (endpoint.endsWith('/artifacts')) return 'artifact-list';
  if (endpoint.endsWith('/jobs')) return 'workflow-jobs';
  if (endpoint.startsWith('actions/runs/')) return 'workflow-run';
  if (endpoint === 'actions/runs') return 'workflow-run-list';
  if (endpoint === 'git/ref/heads/main') return 'main-ref';
  return 'other-metadata';
}

export async function readRawRotationGithubMetadata(route, token, {request = fetch, reportFailure = console.error} = {}) {
  const prefix = '/repos/' + REPOSITORY + '/';
  requireScope(route.startsWith(prefix) && !route.includes('..'));
  // The job's log is public. Describe fixed resources and failure categories only.
  const resource = metadataResource(route.slice(prefix.length).split('?', 1)[0]);
  const report = category => reportFailure('RAW_CACHE_ROTATION_GITHUB_READ ' + resource + ' ' + category);

  async function readOnce(retryAvailable) {
    const signal = AbortSignal.timeout(8_000);
    let response;
    try {
      response = await request('https://api.github.com' + route, {
        method: 'GET', redirect: 'error', cache: 'no-store', signal,
        headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2026-03-10'},
      });
    } catch (error) {
      const timedOut = signal.aborted || error?.name === 'TimeoutError';
      report(timedOut ? 'request-timeout' : 'transport-unavailable');
      if (timedOut && resource === 'workflow-jobs' && retryAvailable) return readOnce(false);
      throw error;
    }
    if (!response.ok) {
      const status = response.status;
      report(Number.isInteger(status) && status >= 100 && status <= 599 ? 'http-' + status : 'http-unknown');
      if (resource === 'cache-usage' && retryAvailable && [502, 503, 504].includes(status)) {
        void response.body?.cancel().catch(() => {});
        await new Promise(resolve => setTimeout(resolve, 250));
        return readOnce(false);
      }
      requireScope(false);
    }
    try {
      return await response.json();
    } catch (error) {
      const timedOut = signal.aborted || error?.name === 'TimeoutError';
      report(timedOut ? 'body-timeout' : 'unreadable-body');
      if (timedOut && resource === 'workflow-jobs' && retryAvailable) return readOnce(false);
      throw error;
    }
  }

  return readOnce(true);
}

export function canRequestFreshWeatherAfterRawHold(decision) {
  return decision?.status === 'HOLD' && decision.retiredCount === 0
    && (decision.reason === 'possible-raw-reader-active-or-queued' || decision.reason === 'incomplete-reader-inventory');
}

export async function closeWeatherCacheCopies({ closeCompact, closeRaw }) {
  if (!closeCompact) return closeRaw();
  const settleCompact = async () => {
    try {
      const result = await closeCompact();
      if (result?.status === 'RETIRED' || result?.status === 'ABSENCE_VERIFIED'
        || (result?.status === 'HOLD' && result.writeOutcome === 'not-sent')) return result;
    } catch {
      // An uncertain deletion is never retried.
    }
    return null;
  };
  const held = { status: 'HOLD', reason: 'compact-progress-delete-outcome-unconfirmed', retiredCount: 0 };
  const compact = await settleCompact();
  if (!compact) return held;
  const raw = await closeRaw();
  if (compact.status === 'HOLD' && compact.reason === 'possible-progress-reader-active-or-queued'
    && raw?.status === 'READY' && !await settleCompact()) {
    return { ...held, retiredCount: raw.retiredCount };
  }
  return raw;
}

async function main(mode, env) {
  const savedCoverage = mode === '--close-saved-overlap';
  const writeDecision = mode === '--write-decision';
  const requireDecision = mode === '--require-decision';
  const confirmLocalPair = mode === '--confirm-local-pair';
  const job = savedCoverage ? 'close-dmi-raw-overlap' : writeDecision ? 'retire-dmi-raw-archives' : 'build-and-prepare';
  const scope = {runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT, sourceHead: env.GITHUB_SHA,
    targetReferenceAt: env.RAVRADAR_PRODUCTION_TARGET_HOUR};
  const number = value => /^[1-9][0-9]*$/.test(value ?? '') && Number.isSafeInteger(Number(value));
  const target = Date.parse(scope.targetReferenceAt);
  requireScope((savedCoverage || writeDecision || requireDecision || confirmLocalPair) && process.platform === 'linux'
    && env.GITHUB_ACTIONS === 'true' && env.RUNNER_ENVIRONMENT === 'github-hosted'
    && env.GITHUB_REPOSITORY === REPOSITORY && env.GITHUB_WORKFLOW_REF === WORKFLOW
    && env.GITHUB_REF === 'refs/heads/main' && env.GITHUB_EVENT_NAME === 'workflow_dispatch'
    && env.GITHUB_ACTOR === 'github-actions[bot]' && env.GITHUB_TRIGGERING_ACTOR === 'github-actions[bot]'
    && env.GITHUB_JOB === job
    && env.RAVRADAR_RAW_BOOTSTRAP_PROOF === 'enforce' && scope.runAttempt === '1'
    && number(scope.runId) && number(env.GITHUB_REPOSITORY_ID)
    && /^[a-f0-9]{40}$/.test(scope.sourceHead ?? '')
    && /^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/.test(scope.targetReferenceAt ?? '')
    && Number.isFinite(target) && new Date(target).toISOString() === scope.targetReferenceAt.replace(/Z$/, '.000Z')
    && env.GITHUB_WORKSPACE === ROOT && path.isAbsolute(env.RUNNER_TEMP ?? '')
    && await realpath(env.RUNNER_TEMP) === env.RUNNER_TEMP
    && execFileSync('git', ['rev-parse', 'HEAD^{commit}'], {cwd: ROOT, encoding: 'utf8'}).trim() === scope.sourceHead);
  if (requireDecision) {
    const local = env.RAW_ROTATION_LOCAL_PAIR === 'true';
    requireScope(!local || env.RAW_LOCAL_RECOVERY_RECEIPT_REQUIRED !== 'true'
      || env.RAW_LOCAL_RECOVERY_RECEIPT_PUBLISHED === 'true');
    const bytes = await readRunnerFile(env.RUNNER_TEMP, 'decision.json', {local});
    const decision = requireRawRotationDecision(bytes, scope, env.RAW_BOOTSTRAP_PRIVATE_PROOF_SHA256);
    requireScope(!local || decision.retiredCount === 0);
    console.log('RAW_CACHE_ROTATION_TWO_COPIES_CONFIRMED');
    return;
  }

  const githubToken = env.GITHUB_TOKEN;
  requireScope(githubToken && env.GITHUB_API_URL === 'https://api.github.com');
  const getJson = route => readRawRotationGithubMetadata(route, githubToken);
  const recoveredReadback = {repositoryId: Number(env.GITHUB_REPOSITORY_ID), getJson, token: githubToken};
  if (confirmLocalPair) {
    const proofDigest = env.RAW_BOOTSTRAP_PRIVATE_PROOF_SHA256;
    const readLocalProof = async () => {
      const proof = await readRunnerFile(env.RUNNER_TEMP, 'proof.json', {local: true, maximum: 4096});
      return Buffer.from(JSON.stringify(projectPublicRawRotationProof(proof, proofDigest)));
    };
    const bytes = await readLocalProof();
    let recoveredCacheId;
    const readRecoveredRawCache = createInterruptedRawSaveReader({...recoveredReadback, local: {
      matchedKey: env.RAW_MATCHED_CACHE_KEY,
      cachePath: path.join(ROOT, '.cache', 'dmi-grib'),
      temp: env.RUNNER_TEMP,
      scope,
      onNewReadback: id => { recoveredCacheId = id; },
    }});
    const decision = await confirmRestoredRawRotationPair({bytes, scope, getJson,
      verifyArtifactProducer: async () => requireScope(bytes.equals(await readLocalProof())),
      readRecoveredRawCache,
      ...createRawRotationProtectedMetadataReaders()});
    if (recoveredCacheId) await appendFile(env.GITHUB_OUTPUT, `raw_recovery_cache_id=${recoveredCacheId}\n`);
    if (decision.status !== 'READY') {
      console.log('RAW_CACHE_LOCAL_PAIR_HELD ' + decision.reason);
      return;
    }
    requireScope(decision.retiredCount === 0);
    const receipt = projectRawRotationDecision(scope, proofDigest, decision);
    await writeFile(path.join(env.RUNNER_TEMP, 'ravradar-raw-rotation', 'decision.json'),
      JSON.stringify(receipt), {mode: 0o600, flag: 'wx'});
    await appendFile(env.GITHUB_OUTPUT, 'local_pair=true\n');
    return;
  }

  requireScope(number(env.RAW_ROTATION_ARTIFACT_ID) && /^sha256:[a-f0-9]{64}$/.test(env.RAW_ROTATION_ARTIFACT_DIGEST ?? ''));
  const bytes = await readRunnerFile(env.RUNNER_TEMP, savedCoverage ? 'coverage.json' : 'handoff.json');
  const verifyArtifactProducer = async () => {
    const result = await readRawRotationArtifactOnce({kind: savedCoverage ? 'saved-coverage' : 'proof',
      repositoryId: Number(env.GITHUB_REPOSITORY_ID),
      runId: Number(scope.runId), attempt: 1, head: scope.sourceHead, getJson,
      expectedArtifactId: Number(env.RAW_ROTATION_ARTIFACT_ID), expectedDigest: env.RAW_ROTATION_ARTIFACT_DIGEST});
    if (result.status !== 'FOUND') {
      console.error('RAW_CACHE_ROTATION_RECEIPT_REFUSED ' + (result.reason ?? 'artifact-not-ready'));
    }
    requireScope(result.status === 'FOUND');
  };
  const {verifyProtectedPrevious, ...protectedReaders} = createRawRotationProtectedMetadataReaders();
  const closeCompact = savedCoverage && env.RAVRADAR_COMPACT_RETIRE_PROOF ? async () => {
    let receipt, successor;
    try {
      requireScope(Buffer.byteLength(env.RAVRADAR_COMPACT_RETIRE_PROOF) <= 2048);
      receipt = JSON.parse(env.RAVRADAR_COMPACT_RETIRE_PROOF);
      successor = await authenticateSavedRawRotationHandoff({ bytes, scope, verifyArtifactProducer, ...protectedReaders });
    } catch {
      console.log('COMPACT_PROGRESS_ROTATION_EVIDENCE_UNAVAILABLE');
      return { status: 'HOLD', writeOutcome: 'not-sent' };
    }
    const { boundary, published } = successor;
    const verifyOwner = async () => {
      await verifyArtifactProducer();
      await verifyRawCacheRotationOwner({ sourceHead: scope.sourceHead, ownerRunId: Number(scope.runId),
        publishedSourceHead: published.bSourceHead, boundary, bVersion: published.bVersion, sVersion: published.sVersion,
        restoredSuccessor: successor, getJson, ...protectedReaders });
    };
    const compact = await retireVerifiedCompactProgress({ receipt, scope,
      pairSha256: successor.receipt.protectedPairSha256, githubToken, getJson, verifyOwner,
      currentBundleContentSha256: boundary.bundleContentSha256,
      verifyObsoleteBaseline: async (copy, previous) => {
        requireScope(!hasExplicitCompactProgressPin(copy, scope.sourceHead));
        await verifyProtectedPrevious(previous, published.bVersion);
      } });
    console.log('COMPACT_PROGRESS_ROTATION_' + compact.status + (compact.reason ? ' ' + compact.reason : ''));
    return compact;
  } : null;
  const decision = await closeWeatherCacheCopies({
    closeCompact,
    closeRaw: () => closeRawCacheOverlapFromHandoff({ bytes, scope, githubToken, getJson,
      verifyArtifactProducer, savedCoverage, readRecoveredRawCache: createInterruptedRawSaveReader(recoveredReadback),
      ...protectedReaders }),
  });
  if (writeDecision) {
    const untrusted = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
    const receipt = projectRawRotationDecision(scope, untrusted.privateProofSha256, decision);
    await writeFile(path.join(env.RUNNER_TEMP, 'ravradar-raw-rotation-received', 'decision.json'),
      JSON.stringify(receipt), {mode: 0o600, flag: 'wx'});
    if (canRequestFreshWeatherAfterRawHold(decision)) {
      await appendFile(env.GITHUB_OUTPUT, 'raw_reader_hold=true\n');
    }
  }
  console.log(decision.status === 'READY'
    ? 'RAW_CACHE_ROTATION_TWO_COPIES_CONFIRMED'
    : 'RAW_CACHE_ROTATION_HELD ' + decision.reason);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    requireScope(process.argv.length === 3);
    await main(process.argv[2], process.env);
  } catch (error) {
    if (error?.message === 'RAW_ROTATION_DECISION_HELD') {
      console.error('RAW_CACHE_ROTATION_HELD_VERIFIED_SAME_RUN');
    } else {
      console.error('RAW_CACHE_ROTATION_SAME_RUN_REFUSED');
      if (REPORTABLE_EVIDENCE_ERRORS.has(error?.message)) {
        console.error('RAW_CACHE_ROTATION_EVIDENCE_REFUSED ' + error.message);
      }
    }
    process.exitCode = 2;
  }
}
