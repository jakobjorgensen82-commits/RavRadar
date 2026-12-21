import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {isInertLegacyQueue} from '../check-weather-cadence-watchdog.mjs';
import {readCacheIndependentValidationRuns, PR_SOURCE_VALIDATION} from '../read-weather-cadence-github.mjs';
import {isDeepStrictEqual} from 'node:util';
import {WEATHER_STATE_EPOCH_ORIGINAL_DATASET} from '../weather-state-epoch-budget.mjs';
import {isMainRawCache, rawCacheStockRows, readGithubActionsCacheStock} from './github-actions-cache-stock.mjs';
import {authenticateRawRotationHandoff, authenticateSavedRawRotationHandoff,
  isAuthenticatedRawRotationHandoff} from './raw-rotation-handoff.mjs';
import {DMI_PRODUCER_JOB, DMI_PRODUCER_STEP, successfulStep} from './terminal-dmi-cache.mjs';

const SHA256 = /^[0-9a-f]{64}$/;
const EXACT_HOUR = /^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/;

function finiteTime(value) {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

function cacheIdentity({ id, key, ref, version } = {}) {
  return Number.isSafeInteger(id) && id > 0 && typeof key === 'string' && key.length > 0
    && typeof ref === 'string' && ref.length > 0 && typeof version === 'string' && SHA256.test(version)
    ? { id, key, ref, version } : null;
}

function completeCacheInventory(inventory) {
  const rows = inventory?.actions_caches;
  if (!Array.isArray(rows) || inventory.total_count !== rows.length) return null;
  const byId = new Map();
  for (const row of rows) {
    const identity = row && cacheIdentity(row);
    const createdAt = typeof row?.created_at === 'string' ? finiteTime(row.created_at) : null;
    const bytes = row?.size_in_bytes;
    if (!identity || byId.has(identity.id) || createdAt === null || !Number.isSafeInteger(bytes) || bytes < 0) return null;
    // Restores may update last_accessed_at between these reads.
    byId.set(identity.id, { ...identity, createdAt, bytes });
  }
  return [...byId.values()].sort((left, right) => left.id - right.id);
}

function completeProtectedCaches(protection) {
  if (protection?.complete !== true || !Array.isArray(protection.caches)) return null;
  const byIdentity = new Map();
  for (const row of protection.caches) {
    const identity = row && cacheIdentity(row);
    if (!identity || !identity.key.startsWith('dmi-grib-')) return null;
    byIdentity.set(JSON.stringify(identity), identity);
  }
  return [...byIdentity.keys()].sort().map(key => byIdentity.get(key));
}

function matchesCache(row, expected) {
  return row && expected && row.id === expected.id && row.key === expected.key
    && row.ref === expected.ref && row.version === expected.version;
}

function flatDigest(record) {
  return createHash('sha256').update(JSON.stringify(record, Object.keys(record).sort())).digest('hex');
}

function validRawBoundary(boundary) {
  return boundary && Object.keys(boundary).length === 5 && typeof boundary.datasetId === 'string'
    && boundary.datasetId.startsWith('rr-') && typeof boundary.productionReferenceAt === 'string'
    && finiteTime(boundary.productionReferenceAt) !== null
    && ['bundleContentSha256', 'checkpointGenerationSha256', 'conditionsSha256']
      .every(name => typeof boundary[name] === 'string' && SHA256.test(boundary[name]));
}

function matchesRawRestore(observation, current, cache) {
  return observation?.kind === 'DMI_RESTORED_RAW_OBSERVATION_V2'
    && matchesRawCoverageReport(observation, current, cache);
}

function matchesRawCoverageReport(observation, current, cache) {
  const boundary = current?.boundary;
  const captures = current?.requiredCaptures;
  if (!validRawBoundary(boundary) || !Number.isInteger(captures) || captures < 1 || captures > 4096) return false;
  const { id, key, version } = cache;
  return typeof current.runId === 'string' && /^[1-9][0-9]{0,19}$/.test(current.runId)
    && typeof current.runAttempt === 'string' && /^[1-9][0-9]{0,19}$/.test(current.runAttempt)
    && typeof current.sourceHead === 'string' && /^[0-9a-f]{40}$/.test(current.sourceHead)
    && typeof current.targetReferenceAt === 'string' && EXACT_HOUR.test(current.targetReferenceAt)
    && isoHour(current.targetReferenceAt)
    && observation.runId === current.runId && observation.runAttempt === current.runAttempt
    && observation.sourceHead === current.sourceHead && observation.targetReferenceAt === current.targetReferenceAt
    && observation.baselineBoundarySha256 === flatDigest(boundary)
    && observation.cacheIdentitySha256 === flatDigest({ id, key, version })
    && observation.allRequiredVerified === true && observation.requiredCaptures === captures
    && observation.protectedFiles === captures && observation.unavailableCaptures === 0;
}


function requirePublishedRawRotationRetention(plan, {targetReferenceAt, boundary}) {
  const statedTarget = targetReferenceAt?.replace(/\.000Z$/, 'Z');
  const target = EXACT_HOUR.test(statedTarget ?? '') && isoHour(statedTarget) && new Date(statedTarget).toISOString();
  if (!target || plan?.schemaVersion !== 1 || plan.kind !== 'PUBLISHED_RAW_ROTATION_SUCCESSOR_PLAN'
      || plan.targetReferenceAt !== target) throw new Error('RETENTION_SUCCESSOR_TARGET');
  const {retention} = plan;
  if (!validRawBoundary(boundary) || !isDeepStrictEqual(boundary, retention?.boundary)
      || retention.schemaVersion !== 1 || retention.kind !== 'COMMITTED_POST_H0_UNKNOWN_RAW_RETENTION'
      || !Array.isArray(retention.captures) || retention.captures.length > 4096) {
    throw new Error('RETENTION_SUCCESSOR_BOUNDARY');
  }
  const hours = (Date.parse(target) - Date.parse(boundary.productionReferenceAt)) / 3_600_000;
  if (!Number.isInteger(hours) || hours < 1 || hours > 72) throw new Error('RETENTION_SUCCESSOR_TARGET');
  return retention;
}

// Serialize the combined locked demand and retained B/S originals. This is
// measurement input, not permission to admit sources or delete an archive.
export function buildRawSuccessorPlanBytes({demand, targetReferenceAt, boundary}) {
  if (demand?.schemaVersion !== 2 || demand.kind !== 'RAVSCORE_CURRENT_HISTORY_ACQUISITION_DEMAND'
      || !Array.isArray(demand.demands) || demand.demands.length !== 673
      || demand.demands.some(row => typeof row?.partId !== 'string' || !row.partId)
      || new Set(demand.demands.map(row => row.partId)).size !== 673) {
    throw new Error('RAW_ROTATION_NORMAL_DEMAND_UNCONFIRMED');
  }
  const plan = {
    schemaVersion: 1, kind: 'PUBLISHED_RAW_ROTATION_SUCCESSOR_PLAN',
    targetReferenceAt: demand.productionReferenceAt, retention: demand.rawRetention,
  };
  requirePublishedRawRotationRetention(plan, {targetReferenceAt, boundary});
  const bytes = Buffer.from(JSON.stringify(plan) + '\n', 'utf8');
  if (bytes.length > 4 * 1024 * 1024) {
    throw new Error('RAW_ROTATION_NORMAL_DEMAND_UNCONFIRMED', {cause: 'DEMAND_PLAN_SIZE'});
  }
  return bytes;
}

function matchesRestoredSuccessor(restoredSuccessor, current, cache) {
  const receipt = restoredSuccessor?.receipt;
  if (isAuthenticatedRawRotationHandoff(restoredSuccessor)) {
    const {id, key, version} = cache;
    const archiveMatches = receipt.kind === 'DMI_RAW_SAVED_COVERAGE_HANDOFF_V1'
      ? receipt.savedCacheId === id && key.endsWith('-' + current?.runId + '-' + current?.runAttempt)
      : receipt.cacheIdentitySha256 === flatDigest({id, key, version});
    return current?.boundary === restoredSuccessor.boundary
      && receipt.targetReferenceAt === current.targetReferenceAt
      && receipt.runId === current.runId && receipt.runAttempt === current.runAttempt
      && receipt.sourceHead === current.sourceHead && receipt.verifiedCaptureCount === current.requiredCaptures
      && archiveMatches;
  }
  const bytes = restoredSuccessor?.planBytes;
  if (receipt?.schemaVersion !== 1 || receipt.kind !== 'DMI_RESTORED_RAW_SUCCESSOR_COVERAGE_V1'
      || !Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > 4 * 1024 * 1024
      || createHash('sha256').update(bytes).digest('hex') !== receipt.planSha256) return false;
  let retention;
  try {
    const plan = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
    retention = requirePublishedRawRotationRetention(plan, {
      targetReferenceAt: current?.targetReferenceAt, boundary: current?.boundary,
    });
  } catch {
    return false;
  }
  if (retention.captures.length !== current.requiredCaptures) return false;
  return matchesRawCoverageReport(receipt, {
    ...current, targetReferenceAt: current.targetReferenceAt.replace(/\.000Z$/, 'Z'),
  }, cache);
}

function isoHour(value) {
  const time = finiteTime(value);
  return time !== null && new Date(time).toISOString() === value.replace(/Z$/, '.000Z');
}

// A pure decision. The normal caller must authenticate both unfiltered repo
// inventories under the production lock, the current B/S and capture plan, and
// the exact next target's capture demand calculated from the authentic
// published B/S. Retirement requires a finalized SAVE receipt with SHA-bound
// membership covering that demand, or a separately authenticated physical
// check of the restored archive against that same exact successor demand. A
// current-hour restore alone cannot authorize retirement. The caller must
// also independently verify both finalized keep identities in order, and every
// RAW dependency of any still-admissible checkpoint, including exact/parked
// requests. A complete protection snapshot promises that entire scope.
// Reacquire fresh state before any mutation if the lock or evidence may change.
export function planRawDmiCacheRotation({
  before, after, retained, current, observation, restoredSuccessor,
} = {}) {
  const hold = reason => ({ status: 'HOLD', reason, retire: [] });
  const original = completeCacheInventory(before?.inventory);
  const latest = completeCacheInventory(after?.inventory);
  if (!original || !latest) return hold('incomplete-cache-inventory');
  if (JSON.stringify(original) !== JSON.stringify(latest)) return hold('cache-inventory-changed');
  const originalProtection = completeProtectedCaches(before?.protection);
  const latestProtection = completeProtectedCaches(after?.protection);
  if (!originalProtection || !latestProtection) {
    const refusedProtection = !originalProtection ? before?.protection : after?.protection;
    return hold((refusedProtection?.complete === false && refusedProtection.reason)
      || 'incomplete-raw-cache-protection');
  }
  if (JSON.stringify(originalProtection) !== JSON.stringify(latestProtection)) return hold('raw-cache-protection-changed');

  const raw = latest.filter(row => row.key.startsWith('dmi-grib-'));
  if (raw.some(row => !isMainRawCache(row))) {
    return hold('other-raw-cache-conflicts-with-newest-two');
  }
  if (raw.some(row => row.bytes === 0)) return hold('raw-cache-upload-not-finalized');
  if (raw.some(row => row.version !== raw[0].version)) return hold('raw-cache-version-conflict');
  if (new Set(raw.map(row => row.key)).size !== raw.length) return hold('ambiguous-raw-cache-key');
  if (raw.length < 2 || !Array.isArray(retained) || retained.length !== 2) return hold('two-finalized-raw-caches-required');
  raw.sort((left, right) => right.createdAt - left.createdAt || right.id - left.id);
  if (raw[0].createdAt === raw[1].createdAt || raw[1].createdAt === raw[2]?.createdAt
      || !matchesCache(raw[0], retained[0]) || !matchesCache(raw[1], retained[1])) {
    return hold('raw-cache-order-or-identity-mismatch');
  }
  if (restoredSuccessor !== undefined) {
    if (!matchesRestoredSuccessor(restoredSuccessor, current, raw[0])) {
      return hold('restored-successor-coverage-unverified');
    }
  } else if (!matchesRawRestore(observation, current, raw[0])) {
    return hold('current-raw-restore-coverage-unverified');
  }

  for (const pin of latestProtection) {
    const row = raw.find(candidate => matchesCache(candidate, pin));
    if (!row) return hold('protected-raw-cache-unavailable');
    if (!matchesCache(row, retained[0]) && !matchesCache(row, retained[1])) return hold('protected-raw-cache-outside-newest-two');
  }
  if (raw.length > 2 && restoredSuccessor === undefined) {
    return hold('retirement-requires-successor-coverage');
  }
  return {
    status: 'READY',
    reason: raw.length === 2 ? 'already-two-raw-caches' : 'newest-two-raw-caches-verified',
    retain: raw.slice(0, 2).map(cacheIdentity),
    retire: raw.length > 2 ? [cacheIdentity(raw.at(-1))] : [],
  };
}

const ACTIVE_ACTIONS_STATES = ['queued', 'in_progress', 'waiting', 'requested', 'pending'];
const LEGACY_WEATHER = '.github/workflows/update-and-deploy.yml';
const ORDINARY_WEATHER = '.github/workflows/run-current-weather-once.yml';
const ACCOUNT_AUTOMATION = '.github/workflows/process-due-account-erasures.yml';
const ACCOUNT_AUTOMATION_ID = 433625860;
const PRODUCTION_REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const FIXED_RAW_CACHE_WORKFLOWS = [
  'audit-saved-weather-inputs.yml',
  'recover-saved-dmi-originals.yml',
];

function activeOrdinaryOwner(run, repository, sourceHead, ownerRunId) {
  return run?.id === ownerRunId && run.repository?.full_name === repository
    && run.path === ORDINARY_WEATHER && run.head_sha === sourceHead && run.head_branch === 'main'
    && run.status === 'in_progress' && run.conclusion === null && run.run_attempt === 1
    && run.event === 'workflow_dispatch' && run.actor?.login === 'github-actions[bot]'
    && run.triggering_actor?.login === 'github-actions[bot]';
}

function sameQueuedSourceValidation(queued, active) {
  // GitHub builds these status pages separately. All non-lifecycle fields
  // must still describe the same invocation of the exact source workflow.
  const identity = ({status, updated_at, run_started_at, ...run}) => run;
  return queued.status === 'queued' && active.status === 'in_progress'
    && queued.path === PR_SOURCE_VALIDATION && isDeepStrictEqual(identity(queued), identity(active));
}

function waitingAccountRun(run, owner, sourceHead) {
  const repoId = owner?.repository?.id;
  return Number.isSafeInteger(repoId) && repoId > 0
    && run.repository.id === repoId && run.head_repository?.id === repoId
    && run.path === ACCOUNT_AUTOMATION && run.workflow_id === ACCOUNT_AUTOMATION_ID
    && run.status === 'pending' && run.event === 'workflow_run' && run.run_attempt === 1
    && run.head_branch === 'main' && run.head_sha === sourceHead;
}

async function confirmsAccountQueue(runs, repository, sourceHead, getJson) {
  try {
    const repo = '/repos/' + repository;
    const [file, ...jobs] = await Promise.all([
      getJson(repo + '/contents/' + ACCOUNT_AUTOMATION + '?ref=' + sourceHead),
      ...runs.map(run => getJson(repo + '/actions/runs/' + run.id + '/attempts/1/jobs?per_page=1')),
    ]);
    if (file?.path !== ACCOUNT_AUTOMATION || file.type !== 'file' || file.encoding !== 'base64'
        || typeof file.content !== 'string' || file.content.length > 32_768) return false;
    const workflow = Buffer.from(file.content, 'base64').toString('utf8');
    return /^concurrency:\r?\n  group: ravradar-weather-production-v2\r?\n  queue: max\r?\n  cancel-in-progress: false\r?\n\r?\njobs:/m.test(workflow)
      && jobs.every(reply => reply?.total_count === 0 && Array.isArray(reply.jobs) && reply.jobs.length === 0);
  } catch {
    return false;
  }
}

async function readRawCacheReaderCensus({repository, sourceHead, ownerRunId, getJson, reportCensus}) {
  const hold = reason => ({status: 'HOLD', reason});
  const incomplete = category => {
    reportCensus(category);
    return hold('incomplete-reader-inventory');
  };
  const actions = '/repos/' + repository + '/actions';
  const requests = await Promise.all(ACTIVE_ACTIONS_STATES.map(async status => ({
    status, data: await getJson(actions + '/runs?status=' + status + '&per_page=100'),
  })));
  const runs = new Map();
  const completedTransitions = new Set();
  let censusChanged = false;
  let ownerPageIncomplete = false;
  for (const {status, data} of requests) {
    if (!Array.isArray(data?.workflow_runs) || !Number.isSafeInteger(data.total_count)
        || data.total_count < 0 || data.total_count > 100 || data.workflow_runs.length > 100) {
      return incomplete('status-page-shape');
    }
    if (data.total_count !== data.workflow_runs.length) {
      reportCensus('status-page-count-mismatch ' + status + ' total=' + data.total_count + ' rows=' + data.workflow_runs.length);
      censusChanged = true;
    }
    if (status === 'in_progress') ownerPageIncomplete = data.total_count > data.workflow_runs.length;
    for (const run of data.workflow_runs) {
      if (!Number.isSafeInteger(run?.id) || run.id < 1 || run.repository?.full_name !== repository
          || typeof run.path !== 'string' || !/^\.github\/workflows\/[a-zA-Z0-9_.-]+\.ya?ml$/.test(run.path)
          || typeof run.head_branch !== 'string' || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')
          || !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1) {
        return incomplete('status-row-identity');
      }
      if (completedTransitions.has(run.id)) return incomplete('duplicate-status-row');
      if (run.status !== status) {
        if (runs.has(run.id)) return incomplete('duplicate-status-row');
        if (run.id === ownerRunId || run.status !== 'completed'
          || typeof run.conclusion !== 'string' || run.conclusion === '') return incomplete('status-row-state');
        // Only a completed non-owner row may be left out of the first census.
        // A positively active reader or a duplicate can never take this exit.
        completedTransitions.add(run.id);
        reportCensus('status-page-completed-row ' + status);
        censusChanged = true;
        continue;
      }
      if (run.conclusion !== null) return incomplete('status-row-state');
      const existing = runs.get(run.id);
      if (existing) {
        if (!sameQueuedSourceValidation(existing, run)) return incomplete('duplicate-status-row');
        reportCensus('source-validation-status-transition');
        censusChanged = true;
      }
      runs.set(run.id, run);
    }
  }
  const owner = runs.get(ownerRunId);
  if ((!owner && !ownerPageIncomplete)
      || (owner && !activeOrdinaryOwner(owner, repository, sourceHead, ownerRunId))) {
    return hold('rotation-owner-unconfirmed');
  }
  const potentialLegacy = [];
  const waitingAccounts = [];
  const independentRuns = await readCacheIndependentValidationRuns({
    runs: [...runs.values()],
    repository,
    readWorkflowFile: ref => getJson('/repos/' + repository + '/contents/' + PR_SOURCE_VALIDATION + '?ref=' + ref),
  });
  for (const run of runs.values()) {
    if (run.id === ownerRunId) continue;
    if (run.path === LEGACY_WEATHER && run.head_branch === 'main' && isInertLegacyQueue(run)) {
      potentialLegacy.push(run);
      continue;
    }
    if (independentRuns.has(run.id)) continue;
    if (waitingAccountRun(run, owner, sourceHead)) {
      waitingAccounts.push(run);
      continue;
    }
    // Until a caller is positively known to be independent of this stock,
    // new workflows on main are also a reason to keep the existing copies.
    return hold('possible-raw-reader-active-or-queued');
  }
  if (waitingAccounts.length && !await confirmsAccountQueue(waitingAccounts, repository, sourceHead, getJson)) {
    return hold('possible-raw-reader-active-or-queued');
  }
  const legacyJobs = await Promise.all(potentialLegacy.map(run =>
    getJson(actions + '/runs/' + run.id + '/attempts/1/jobs?per_page=1')));
  if (legacyJobs.some(jobs => jobs?.total_count !== 0 || !Array.isArray(jobs.jobs) || jobs.jobs.length !== 0)) {
    return hold('legacy-reader-not-proved-inert');
  }
  if (censusChanged) return {status: 'CENSUS_CHANGED'};
  return {status: 'CLEAR', checkedRuns: runs.size, inertLegacy: potentialLegacy.length};
}

// Under the production lock, only a fully clear new census can resolve a
// transient count or status-page inconsistency with no known reader conflict.
export async function readRawCacheReaderActivity({repository, sourceHead, ownerRunId, getJson, reportCensus = () => {}}) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository ?? '')
      || !/^[a-f0-9]{40}$/.test(sourceHead ?? '')
      || !Number.isSafeInteger(ownerRunId) || ownerRunId < 1 || typeof getJson !== 'function') {
    throw new Error('RAW_CACHE_READER_ACTIVITY_INVALID');
  }
  const scope = {repository, sourceHead, ownerRunId, getJson, reportCensus};
  const first = await readRawCacheReaderCensus(scope);
  if (first.status !== 'CENSUS_CHANGED') return first;
  reportCensus('status-pages-changed');
  await new Promise(resolve => setTimeout(resolve, 750));
  const updated = await readRawCacheReaderCensus(scope);
  if (updated.status !== 'CENSUS_CHANGED') return updated;
  reportCensus('status-pages-still-inconsistent');
  return {status: 'HOLD', reason: 'incomplete-reader-inventory', inconsistentStatusPages: true};
}

// The caller supplies the locked, authenticated protected B/S and the full
// stock on exact main. The shared production lock is required for admission;
// this metadata census does not reserve cache entries or give write authority.
export async function readRawCacheProtection({inventory, boundary, repository, sourceHead, ownerRunId, getJson,
  restoredSuccessor, reportCensus}) {
  const hold = reason => ({complete: false, reason, caches: []});
  const rows = completeCacheInventory(inventory);
  const boundHandoff = isAuthenticatedRawRotationHandoff(restoredSuccessor)
    && boundary === restoredSuccessor.boundary && sourceHead === restoredSuccessor.receipt.sourceHead
    && String(ownerRunId) === restoredSuccessor.receipt.runId;
  if (!rows || (!validRawBoundary(boundary) && !boundHandoff)) return hold('protected-baseline-unconfirmed');
  if (boundary.datasetId === WEATHER_STATE_EPOCH_ORIGINAL_DATASET) {
    return hold('legacy-exact-raw-request-admissible');
  }
  const activity = await readRawCacheReaderActivity({repository, sourceHead, ownerRunId, getJson, reportCensus});
  if (activity.inconsistentStatusPages === true) {
    return {...hold(activity.reason), inconsistentStatusPages: true};
  }
  if (activity.status !== 'CLEAR') return hold(activity.reason);

  // The fixed exact keys are already declared in these checked-out workflows.
  // Retain every literal key that is still present, irrespective of its age.
  const sources = await Promise.all(FIXED_RAW_CACHE_WORKFLOWS.map(file =>
    readFile(new URL('../../.github/workflows/' + file, import.meta.url), 'utf8')));
  const fixedKeys = new Set(sources.flatMap(text => text.match(/dmi-grib-v4-Linux-\d{4}-W\d{2}-\d+-\d+\b/g) ?? []));
  if (fixedKeys.size === 0) return hold('fixed-raw-pin-catalogue-unavailable');
  return {complete: true, caches: rows.filter(row => fixedKeys.has(row.key)).map(cacheIdentity)};
}

// Authenticated source identity initially comes from the normal B/S producer.
// Rechecking the exact numbered documents avoids restoring either payload at
// each cache mutation boundary. Owner head and B source may differ on bootstrap.
export async function verifyRawCacheRotationOwner({sourceHead, ownerRunId, publishedSourceHead,
  boundary, bVersion, sVersion, getJson, readProtectedB, readProtectedSVersion, restoredSuccessor}) {
  const boundHandoff = isAuthenticatedRawRotationHandoff(restoredSuccessor) && boundary === restoredSuccessor.boundary
    && bVersion === restoredSuccessor.published.bVersion && sVersion === restoredSuccessor.published.sVersion
    && publishedSourceHead === restoredSuccessor.published.bSourceHead
    && sourceHead === restoredSuccessor.receipt.sourceHead && String(ownerRunId) === restoredSuccessor.receipt.runId;
  if (![sourceHead, publishedSourceHead].every(sha => /^[a-f0-9]{40}$/.test(sha ?? ''))
      || ![ownerRunId, bVersion, sVersion].every(value => Number.isSafeInteger(value) && value > 0)
      || (!validRawBoundary(boundary) && !boundHandoff)) throw new Error('RAW_ROTATION_OWNER_SCOPE');
  const repo = '/repos/' + PRODUCTION_REPOSITORY;
  const [ref, run, currentB, currentSVersion] = await Promise.all([
    getJson(repo + '/git/ref/heads/main'), getJson(repo + '/actions/runs/' + ownerRunId + '/attempts/1'),
    readProtectedB(), readProtectedSVersion(),
  ]);
  if (!activeOrdinaryOwner(run, PRODUCTION_REPOSITORY, sourceHead, ownerRunId)
      || run.head_repository?.full_name !== PRODUCTION_REPOSITORY
      || ref?.ref !== 'refs/heads/main' || ref.object?.type !== 'commit' || ref.object.sha !== sourceHead) {
    throw new Error('RAW_ROTATION_OWNER_MOVED');
  }
  if (currentB?.centralVersion !== bVersion || currentSVersion !== sVersion
      || currentB.sourceHead !== publishedSourceHead || currentB.datasetId !== boundary.datasetId
      || currentB.productionReferenceAt !== boundary.productionReferenceAt
      || currentB.bundleContentSha256 !== boundary.bundleContentSha256
      || currentB.expectedZoneCount !== 210 || currentB.expectedPartCount !== 673) {
    throw new Error('RAW_ROTATION_PROTECTED_PAIR_MOVED');
  }
}

// Call from the separate production-lock owner with freshly authenticated
// B/S and archive evidence for the actual next hour. readSnapshot must
// recompute stock and pins, and verifyOwner must fail on loss of the lock
// or movement of that versioned B/S. The read-only builder cannot call this.
export async function retireVerifiedRawCache({
  repository, githubToken, readSnapshot, verifyOwner, current, restoredSuccessor, retained, request = fetch,
  afterPublication = false, allowPreDmiUnknownResponse = true, expectedInitialInventory, wait = delay,
}) {
  const hold = reason => ({status: 'HOLD', reason, retire: []});
  if (repository !== PRODUCTION_REPOSITORY || typeof githubToken !== 'string' || !githubToken
      || typeof readSnapshot !== 'function' || typeof verifyOwner !== 'function' || typeof request !== 'function'
      || typeof wait !== 'function' || typeof allowPreDmiUnknownResponse !== 'boolean') {
    throw new Error('RAW_CACHE_RETIREMENT_SCOPE');
  }
  if (!restoredSuccessor) return hold('retirement-requires-successor-coverage');
  await verifyOwner();
  const before = await readSnapshot();
  let after = await readSnapshot();
  if (expectedInitialInventory !== undefined
      && (!isDeepStrictEqual(completeCacheInventory(before.inventory), expectedInitialInventory)
        || !isDeepStrictEqual(completeCacheInventory(after.inventory), expectedInitialInventory))) {
    return hold('cache-stock-changed-after-retirement');
  }
  let plan = planRawDmiCacheRotation({before, after, current, restoredSuccessor, retained});
  if (plan.reason === 'incomplete-reader-inventory' && before.protection?.inconsistentStatusPages === true
      && completeProtectedCaches(after.protection)) {
    // The stock agreed and the status pages recovered on the second read.
    // Use that complete read only with a fresh, matching one before any DELETE.
    console.log('RAW_CACHE_READER_CENSUS resample-before-retirement');
    try {
      const refreshed = await readSnapshot();
      if (expectedInitialInventory !== undefined
          && !isDeepStrictEqual(completeCacheInventory(refreshed.inventory), expectedInitialInventory)) {
        return hold('cache-stock-changed-after-retirement');
      }
      plan = planRawDmiCacheRotation({before: after, after: refreshed, current, restoredSuccessor, retained});
      after = refreshed;
    } catch {
      // Keep the original hold when the optional, read-only recheck is unavailable.
      console.log('RAW_CACHE_READER_CENSUS resample-unavailable-before-retirement');
    }
  }
  if (plan.status !== 'READY' || plan.retire.length !== 1) return plan;

  const [oldest] = plan.retire;
  const priorInventory = completeCacheInventory(after.inventory);
  const expected = priorInventory.filter(row => row.id !== oldest.id);
  const remainingRawCopies = expected.filter(row => isMainRawCache(row)).length;
  const protectedRows = completeProtectedCaches(after.protection);
  await verifyOwner();
  let acknowledged = false;
  let responseUnknown = false;
  try {
    const response = await request('https://api.github.com/repos/' + repository + '/actions/caches/' + oldest.id, {
      method: 'DELETE', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10_000),
      headers: {Authorization: 'Bearer ' + githubToken, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10'},
    });
    acknowledged = response?.status === 204 && response.redirected === false;
  } catch {
    // The mutation is never repeated. The exact stock can still be read.
    responseUnknown = true;
  }
  // An unknown response can only finish the pre-DMI retirement when the
  // exact deletion leaves two protected copies. It cannot authorize another DELETE.
  const mayConfirmBeforePublication = acknowledged
    || (allowPreDmiUnknownResponse && responseUnknown && remainingRawCopies === 2);
  console.log('RAW_CACHE_RETIREMENT_RESPONSE ' + (acknowledged ? 'acknowledged'
    : responseUnknown ? 'unknown' : 'not-acknowledged'));
  const observeRetirement = async () => {
    await verifyOwner();
    let observed;
    try {
      observed = await readSnapshot();
    } catch (error) {
      if ((afterPublication || mayConfirmBeforePublication)
          && error?.message === 'GITHUB_CACHE_INVENTORY_CHANGED') return 'PENDING';
      throw error;
    }
    if (!isDeepStrictEqual(completeProtectedCaches(observed?.protection), protectedRows)) return 'UNCONFIRMED';
    const inventory = completeCacheInventory(observed?.inventory);
    if (isDeepStrictEqual(inventory, expected)) return 'ABSENT';
    return isDeepStrictEqual(inventory, priorInventory) ? 'PENDING' : 'UNCONFIRMED';
  };
  try {
    let observation = await observeRetirement();
    let confirmed = observation === 'ABSENT' && acknowledged;
    if (afterPublication && (observation === 'PENDING' || (observation === 'ABSENT' && !acknowledged))) {
      observation = await observeRetirement();
      confirmed = observation === 'ABSENT';
    } else if (!afterPublication && mayConfirmBeforePublication) {
      // GitHub may briefly return the old list or disagree between pages.
      // Re-read the same stock and owner only; never retry the DELETE.
      for (const milliseconds of [750, 2000]) {
        if (confirmed || observation === 'UNCONFIRMED') break;
        const previous = observation;
        console.log('RAW_CACHE_RETIREMENT_READBACK ' + observation.toLowerCase());
        await wait(milliseconds);
        observation = await observeRetirement();
        confirmed = observation === 'ABSENT'
          && (acknowledged || previous === 'ABSENT');
      }
    }
    if (confirmed) {
      await verifyOwner();
      return {status: acknowledged ? 'RETIRED' : 'ABSENCE_VERIFIED', cacheId: oldest.id, remainingRawCopies};
    }
  } catch {
    // Unproved ownership, pins or stock blocks any further mutation.
  }
  return hold('cache-retirement-not-confirmed');
}

// Resolve the initial four-copy overlap without treating one DELETE as a
// batch. The second decision must rebuild its own inventory and protection.
export async function closeRawCacheOverlap(options) {
  let observedInventory;
  const first = await retireVerifiedRawCache({...options, readSnapshot: async () => {
    const snapshot = await options.readSnapshot();
    observedInventory = completeCacheInventory(snapshot.inventory);
    return snapshot;
  }});
  if (first.status !== 'RETIRED') return {retired: [], lastDecision: first};
  if (first.remainingRawCopies !== 3) return {retired: [first.cacheId], lastDecision: first};
  // A stale list must never select the first retired id again. The second
  // mutation starts only from the inventory verified after the first DELETE.
  const second = await retireVerifiedRawCache({...options, allowPreDmiUnknownResponse: false,
    expectedInitialInventory: observedInventory});
  return {retired: second.status === 'RETIRED' ? [first.cacheId, second.cacheId] : [first.cacheId],
    lastDecision: second};
}

async function readRawRotationState({bytes, scope, getJson, verifyArtifactProducer,
  readProtectedB, readProtectedSVersion, readRecoveredRawCache, savedCoverage = false}) {
  const authenticateHandoff = savedCoverage ? authenticateSavedRawRotationHandoff : authenticateRawRotationHandoff;
  const restoredSuccessor = await authenticateHandoff({bytes, scope, verifyArtifactProducer,
    readProtectedB, readProtectedSVersion});
  const {receipt, boundary, published} = restoredSuccessor;
  const ownerRunId = Number(receipt.runId);
  if (!Number.isSafeInteger(ownerRunId)) throw new Error('RAW_ROTATION_OWNER_SCOPE');
  const repository = PRODUCTION_REPOSITORY;
  const sourceHead = receipt.sourceHead;
  const current = {runId: receipt.runId, runAttempt: receipt.runAttempt, sourceHead,
    targetReferenceAt: receipt.targetReferenceAt, boundary, requiredCaptures: receipt.verifiedCaptureCount};
  const verifyOwner = async () => {
    await verifyArtifactProducer();
    await verifyRawCacheRotationOwner({sourceHead, ownerRunId, publishedSourceHead: published.bSourceHead,
      boundary, bVersion: published.bVersion, sVersion: published.sVersion, restoredSuccessor,
      getJson, readProtectedB, readProtectedSVersion});
  };
  const readStock = () => readGithubActionsCacheStock(repository, getJson);
  const stock = await readStock();
  const raw = rawCacheStockRows(stock);
  const maxRawCopies = savedCoverage ? 3 : 4;
  if (raw.length < 2 || raw.length > maxRawCopies || raw.some(row => !isMainRawCache(row))) {
    return {hold: {status: 'HOLD', reason: 'raw-cache-count-or-identity-unconfirmed', retiredCount: 0}};
  }
  raw.sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at) || right.id - left.id);
  const retained = await Promise.all(raw.slice(0, 2).map(async cache => {
    const finalized = await readFinalizedRawCache({cache, repository, getJson});
    if (finalized || !readRecoveredRawCache) return finalized;
    const localCoverage = !savedCoverage && matchesRestoredSuccessor(restoredSuccessor, current, cache)
      ? receipt : null;
    if (localCoverage) await verifyOwner();
    const recovered = await readRecoveredRawCache(cache, localCoverage);
    return matchesCache(cache, recovered) ? recovered : null;
  }));
  if (retained.some(identity => identity === null)) {
    return {hold: {status: 'HOLD', reason: 'the-newest-two-raw-saves-are-unconfirmed', retiredCount: 0}};
  }
  return {repository, sourceHead, ownerRunId, boundary, restoredSuccessor, current, verifyOwner, readStock,
    maxRawCopies, raw, retained};
}

async function confirmExactlyTwoRawCopies({verifyOwner, readStock, raw, retained, restoredSuccessor, current}) {
  if (raw.length !== 2) {
    return {status: 'HOLD', reason: 'raw-cache-retirement-required', retiredCount: 0};
  }
  await verifyOwner();
  const fresh = rawCacheStockRows(await readStock());
  if (fresh.length !== 2 || raw[0].version !== raw[1].version || raw[0].key === raw[1].key
      || Date.parse(raw[0].created_at) === Date.parse(raw[1].created_at)
      || !retained.every(keep => fresh.some(row => matchesCache(row, keep)))
      || !matchesRestoredSuccessor(restoredSuccessor, current, raw[0])) {
    return {status: 'HOLD', reason: 'the-newest-two-raw-saves-are-unconfirmed', retiredCount: 0};
  }
  return {status: 'READY', reason: 'two-verified-raw-caches', retiredCount: 0};
}

// Two proven copies need no action from the job with cache-write permission.
export async function confirmRestoredRawRotationPair({bytes, scope, getJson, verifyArtifactProducer,
  readProtectedB, readProtectedSVersion, readRecoveredRawCache}) {
  const state = await readRawRotationState({bytes, scope, getJson, verifyArtifactProducer,
    readProtectedB, readProtectedSVersion, readRecoveredRawCache});
  return state.hold ?? confirmExactlyTwoRawCopies(state);
}

// Recheck the waiting reader, main and the exact B/S before deleting anything.
export async function closeRawCacheOverlapFromHandoff({bytes, scope, githubToken, getJson,
  verifyArtifactProducer, readProtectedB, readProtectedSVersion, readRecoveredRawCache, savedCoverage = false, request = fetch}) {
  const state = await readRawRotationState({bytes, scope, getJson, verifyArtifactProducer,
    readProtectedB, readProtectedSVersion, readRecoveredRawCache, savedCoverage});
  if (state.hold) return state.hold;
  const {repository, sourceHead, ownerRunId, boundary, restoredSuccessor, current, verifyOwner,
    readStock, maxRawCopies, raw, retained} = state;
  if (raw.length === 2) return confirmExactlyTwoRawCopies(state);
  const readSnapshot = async () => {
    const snapshot = await readStock();
    if (savedCoverage && rawCacheStockRows(snapshot).length > maxRawCopies) {
      throw new Error('RAW_ROTATION_SAVED_OVERLAP_CHANGED');
    }
    const {inventory} = snapshot;
    return {inventory, protection: await readRawCacheProtection({inventory, boundary, repository,
      sourceHead, ownerRunId, getJson, restoredSuccessor,
      reportCensus: category => console.error('RAW_CACHE_READER_CENSUS ' + category)})};
  };
  const options = {repository, githubToken, readSnapshot, verifyOwner, current, restoredSuccessor, retained, request};
  const {retired, lastDecision} = savedCoverage
    ? await retireVerifiedRawCache({...options, afterPublication: true}).then(result => ({
      retired: result.status === 'RETIRED' ? [result.cacheId] : [],
      lastDecision: result,
    }))
    : await closeRawCacheOverlap(options);
  const observedTwo = lastDecision.status === 'ABSENCE_VERIFIED'
    && lastDecision.remainingRawCopies === 2;
  if (observedTwo || (lastDecision.status === 'RETIRED' && lastDecision.remainingRawCopies === 2)
      || (lastDecision.status === 'READY' && lastDecision.reason === 'already-two-raw-caches')) {
    return {status: 'READY', reason: 'two-verified-raw-caches', retiredCount: retired.length};
  }
  return {status: 'HOLD', reason: lastDecision.reason ?? 'raw-cache-count-unconfirmed', retiredCount: retired.length};
}

// This verifies a completed upload, not the set of originals inside it.
export async function readFinalizedRawCache({cache, repository, getJson}) {
  const identity = cache && cacheIdentity(cache);
  if (!identity || !isMainRawCache(identity)
      || !Number.isSafeInteger(cache.size_in_bytes) || cache.size_in_bytes < 1
      || typeof cache.created_at !== 'string' || finiteTime(cache.created_at) === null
      || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository ?? '') || typeof getJson !== 'function') {
    return null;
  }
  const [runId, runAttempt] = cache.key.split('-').slice(-2).map(Number);
  if (![runId, runAttempt].every(value => Number.isSafeInteger(value) && value >= 1)) return null;
  const attempt = '/repos/' + repository + '/actions/runs/' + runId + '/attempts/' + runAttempt;
  const run = await getJson(attempt);
  if (run?.id !== runId || run.run_attempt !== runAttempt || run.head_branch !== 'main'
      || run.repository?.full_name !== repository || run.path !== ORDINARY_WEATHER
      || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')) return null;

  const reply = await getJson(attempt + '/jobs?per_page=100');
  if (!Array.isArray(reply?.jobs) || reply.total_count !== reply.jobs.length || reply.total_count > 100) return null;
  const workers = reply.jobs.filter(job => job?.name === DMI_PRODUCER_JOB);
  if (workers.length !== 1) return null;
  const [job] = workers;
  if (job.run_id !== runId || job.run_attempt !== runAttempt || job.head_branch !== 'main'
      || job.head_sha !== run.head_sha || !Array.isArray(job.steps)) return null;
  const dmi = successfulStep(job, DMI_PRODUCER_STEP);
  const save = successfulStep(job, 'Save progressed DMI GRIB download cache');
  if (!dmi || !save || dmi.number >= save.number || dmi.completedAt > save.startedAt) return null;

  const created = finiteTime(cache.created_at);
  const matchesSave = step => created >= step.startedAt - 1_000 && created <= step.completedAt + 2_000;
  const retry = successfulStep(job, 'Save the same DMI RAW cache once after capacity recovers');
  if (!retry) return matchesSave(save) ? identity : null;

  const readmission = successfulStep(job, 'Remeasure RAW capacity after a proven local refusal');
  if (runAttempt !== 1 || run.event !== 'workflow_dispatch' || run.actor?.login !== 'github-actions[bot]'
      || run.triggering_actor?.login !== 'github-actions[bot]' || !readmission
      || save.number >= readmission.number || readmission.number >= retry.number
      || save.completedAt > readmission.startedAt || readmission.completedAt > retry.startedAt) return null;
  return !matchesSave(save) && matchesSave(retry) ? identity : null;
}
