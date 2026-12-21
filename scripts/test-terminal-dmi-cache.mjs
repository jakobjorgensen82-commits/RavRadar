import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import { authenticateRawRotationHandoff, authenticateSavedRawRotationHandoff, isAuthenticatedRawRotationHandoff,
  projectPublicRawRotationProof, projectRawRotationDecision, rawRotationPairDigest, requireRawRotationDecision } from './lib/raw-rotation-handoff.mjs';
import { preparePreDmiRawSuccessorProof } from './prove-pre-dmi-restored-raw-successor.mjs';
import { canRequestFreshWeatherAfterRawHold, readRawRotationGithubMetadata } from './retire-verified-raw-caches.mjs';
import {PR_SOURCE_VALIDATION} from './read-weather-cadence-github.mjs';
import {
  DMI_CACHE_SAVE_STEP,
  DMI_PRODUCER_JOB,
  DMI_PRODUCER_STEP,
  DMI_TERMINAL_STEP,
  parseLegacyDmiCache,
  selectTerminalDmiCache,
  TERMINAL_DMI_CACHE_CONTRACT,
} from './lib/terminal-dmi-cache.mjs';
import {
  buildRawSuccessorPlanBytes, closeRawCacheOverlap, closeRawCacheOverlapFromHandoff, confirmRestoredRawRotationPair,
  planRawDmiCacheRotation, readFinalizedRawCache,
  readRawCacheProtection, readRawCacheReaderActivity, retireVerifiedRawCache, verifyRawCacheRotationOwner,
} from './lib/verified-raw-cache-rotation.mjs';

{
  const project = '/repos/jakobjorgensen82-commits/RavRadar';
  const privateFixture = 'fixture-value-that-must-not-be-in-the-log';
  const report = [];
  let requests = 0;
  const read = (route, response) => readRawRotationGithubMetadata(project + route, privateFixture, {
    request: async (target, options) => {
      requests += 1;
      assert.equal(target, 'https://api.github.com' + project + route);
      assert.equal(options.method, 'GET');
      assert.equal(options.redirect, 'error');
      return response();
    },
    reportFailure: line => report.push(line),
  });
  assert.deepEqual(await read('/actions/cache/usage', () => Response.json({active_caches_count: 2})), {active_caches_count: 2});
  assert.deepEqual(report, []);
  let cacheUsageReads = 0;
  assert.deepEqual(await read('/actions/cache/usage', () => {
    cacheUsageReads += 1;
    return cacheUsageReads === 1
      ? new Response(privateFixture, {status: 502})
      : Response.json({active_caches_count: 3});
  }), {active_caches_count: 3});
  assert.equal(cacheUsageReads, 2);
  await assert.rejects(read('/actions/cache/usage', () => new Response(privateFixture, {status: 502})),
    {message: 'RAW_CACHE_ROTATION_SAME_RUN_REFUSED'});
  await assert.rejects(read('/actions/caches?page=2', () => new Response(privateFixture, {status: 503})),
    {message: 'RAW_CACHE_ROTATION_SAME_RUN_REFUSED'});
  const jobsRoute = '/actions/runs/123/attempts/1/jobs';
  let jobReads = 0;
  assert.deepEqual(await read(jobsRoute, () => {
    jobReads += 1;
    if (jobReads === 1) throw new DOMException(privateFixture, 'TimeoutError');
    return Response.json({total_count: 0, jobs: []});
  }), {total_count: 0, jobs: []});
  assert.equal(jobReads, 2);

  await assert.rejects(read(jobsRoute, () => {
    throw new DOMException(privateFixture, 'TimeoutError');
  }), {name: 'TimeoutError'});
  await assert.rejects(read(jobsRoute, () => new Response(privateFixture, {status: 403})),
    {message: 'RAW_CACHE_ROTATION_SAME_RUN_REFUSED'});
  await assert.rejects(read('/actions/runs/123/artifacts?name=' + privateFixture,
    () => new Response(privateFixture, {status: 200})), SyntaxError);
  await assert.rejects(read('/actions/cache/usage', () => ({ok: true, json: async () => {
    throw new DOMException(privateFixture, 'TimeoutError');
  }})), {name: 'TimeoutError'});
  assert.equal(requests, 13);
  assert.deepEqual(report, [
    'RAW_CACHE_ROTATION_GITHUB_READ cache-usage http-502',
    'RAW_CACHE_ROTATION_GITHUB_READ cache-usage http-502',
    'RAW_CACHE_ROTATION_GITHUB_READ cache-usage http-502',
    'RAW_CACHE_ROTATION_GITHUB_READ cache-inventory http-503',
    'RAW_CACHE_ROTATION_GITHUB_READ workflow-jobs request-timeout',
    'RAW_CACHE_ROTATION_GITHUB_READ workflow-jobs request-timeout',
    'RAW_CACHE_ROTATION_GITHUB_READ workflow-jobs request-timeout',
    'RAW_CACHE_ROTATION_GITHUB_READ workflow-jobs http-403',
    'RAW_CACHE_ROTATION_GITHUB_READ artifact-list unreadable-body',
    'RAW_CACHE_ROTATION_GITHUB_READ cache-usage body-timeout',
  ]);
}

{
  const blocked = {status: 'HOLD', reason: 'incomplete-reader-inventory', retiredCount: 0};
  assert.equal(canRequestFreshWeatherAfterRawHold(blocked), true);
  assert.equal(canRequestFreshWeatherAfterRawHold({...blocked, reason: 'possible-raw-reader-active-or-queued'}), true);
  assert.equal(canRequestFreshWeatherAfterRawHold({...blocked, retiredCount: 1}), false);
  assert.equal(canRequestFreshWeatherAfterRawHold({...blocked, retiredCount: undefined}), false);
  assert.equal(canRequestFreshWeatherAfterRawHold({...blocked, status: 'READY'}), false);
  for (const reason of ['rotation-owner-unconfirmed', 'cache-retirement-not-confirmed',
    'legacy-reader-not-proved-inert', 'raw-cache-count-or-identity-unconfirmed']) {
    assert.equal(canRequestFreshWeatherAfterRawHold({...blocked, reason}), false);
  }
}

const repository = 'owner/repository';
const runId = 33990516150;
const runAttempt = 1;
const headSha = 'a'.repeat(40);
const cache = {
  id: 7369179233,
  ref: 'refs/heads/main',
  key: `dmi-zone-cache-v1-Linux-2026-W36-${runId}-${runAttempt}`,
  version: 'b'.repeat(64),
  created_at: '2026-09-05T20:45:22Z',
  size_in_bytes: 48_847_855,
};
const run = {
  id: runId,
  run_attempt: runAttempt,
  head_branch: 'main',
  head_sha: headSha,
  path: '.github/workflows/update-and-deploy.yml',
  repository: { full_name: repository },
};
const step = (name, started_at, completed_at, conclusion = 'success', number = 1) => ({
  name, number, status: 'completed', conclusion, started_at, completed_at,
});
const job = {
  name: DMI_PRODUCER_JOB,
  run_id: runId,
  run_attempt: runAttempt,
  head_branch: 'main',
  head_sha: headSha,
  steps: [
    step(DMI_PRODUCER_STEP, '2026-09-05T20:37:07Z', '2026-09-05T20:45:01Z', 'success', 50),
    step(DMI_CACHE_SAVE_STEP, '2026-09-05T20:45:17Z', '2026-09-05T20:45:22Z', 'success', 54),
    step(DMI_TERMINAL_STEP, '2026-09-05T20:45:22Z', '2026-09-05T20:45:22Z', 'success', 56),
  ],
};
const route = suffix => `/repos/${repository}/actions/runs/${runId}/attempts/${runAttempt}${suffix}`;
const evidence = { total_count: 1, jobs: [job] };
const getJson = async value => {
  if (value === route('')) return run;
  if (value === route('/jobs?per_page=100')) return evidence;
  throw new Error(`Unexpected route: ${value}`);
};

assert.equal(parseLegacyDmiCache(cache)?.runId, runId);
for (const invalid of [
  { ...cache, ref: 'refs/heads/feature' },
  { ...cache, key: 'dmi-zone-cache-v1-Linux-latest' },
  { ...cache, id: 0 },
  { ...cache, size_in_bytes: 0 },
  { ...cache, version: 'invalid' },
  { ...cache, created_at: 'invalid' },
]) assert.equal(parseLegacyDmiCache(invalid), null);

const selected = await selectTerminalDmiCache([cache], repository, getJson);
assert.equal(selected.contractId, TERMINAL_DMI_CACHE_CONTRACT);
assert.equal(selected.key, cache.key);
assert.equal(selected.cacheId, cache.id);
assert.equal(selected.cacheVersion, cache.version);
assert.equal(selected.headSha, headSha);

const failingEvidence = conclusion => ({
  total_count: 1,
  jobs: [{ ...job, steps: job.steps.map(item => (
    item.name === DMI_TERMINAL_STEP ? { ...item, conclusion } : item
  )) }],
});
assert.equal(
  await selectTerminalDmiCache([cache], repository, async value => (
    value === route('') ? run : failingEvidence('failure')
  )),
  null,
);
assert.equal(
  await selectTerminalDmiCache(
    [{ ...cache, created_at: '2026-09-05T20:45:25Z' }],
    repository,
    getJson,
  ),
  null,
);
assert.equal(
  await selectTerminalDmiCache(
    [{ ...cache, created_at: '2026-09-05T20:30:00Z' }],
    repository,
    getJson,
  ),
  null,
);
assert.equal(
  await selectTerminalDmiCache([cache], repository, async value => (
    value === route('') ? { ...run, run_attempt: 2 } : evidence
  )),
  null,
);
for (const invalidRun of [
  { ...run, path: '.github/workflows/other.yml' },
  { ...run, repository: { full_name: 'other/repository' } },
  { ...run, head_sha: 'invalid' },
]) {
  assert.equal(
    await selectTerminalDmiCache([cache], repository, async value => (
      value === route('') ? invalidRun : evidence
    )),
    null,
  );
}
for (const invalidJobs of [
  [{ ...job, name: 'Other job' }],
  [job, { ...job }],
  [{ ...job, steps: job.steps.map(item => (
    item.name === DMI_PRODUCER_STEP ? { ...item, conclusion: 'failure' } : item
  )) }],
  [{ ...job, steps: job.steps.map(item => (
    item.name === DMI_CACHE_SAVE_STEP ? { ...item, conclusion: 'failure' } : item
  )) }],
  [{ ...job, steps: [
    job.steps[0],
    { ...job.steps[1], completed_at: '2026-09-05T20:45:23Z' },
    job.steps[2],
  ] }],
  [{ ...job, steps: [
    job.steps[0],
    { ...job.steps[1], number: 57 },
    job.steps[2],
  ] }],
]) {
  assert.equal(
    await selectTerminalDmiCache([cache], repository, async value => (
      value === route('') ? run : { total_count: invalidJobs.length, jobs: invalidJobs }
    )),
    null,
  );
}

assert.equal(
  await selectTerminalDmiCache(
    [cache, { ...cache, id: cache.id + 1, version: 'c'.repeat(64) }],
    repository,
    async () => { throw new Error('Ambiguous cache key must not reach run evidence'); },
  ),
  null,
);

const olderRunId = runId - 1;
const olderCache = {
  ...cache,
  id: cache.id - 1,
  key: `dmi-zone-cache-v1-Linux-2026-W36-${olderRunId}-1`,
  created_at: '2026-09-05T20:45:21Z',
};
const olderRun = { ...run, id: olderRunId };
const olderJob = { ...job, run_id: olderRunId };
const olderBase = `/repos/${repository}/actions/runs/${olderRunId}/attempts/1`;
const fallbackReader = async value => {
  if (value === route('')) return run;
  if (value === route('/jobs?per_page=100')) return failingEvidence('failure');
  if (value === olderBase) return olderRun;
  if (value === `${olderBase}/jobs?per_page=100`) {
    return { total_count: 1, jobs: [olderJob] };
  }
  throw new Error(`Unexpected fallback route: ${value}`);
};
assert.equal(
  (await selectTerminalDmiCache([olderCache, cache], repository, fallbackReader))?.key,
  olderCache.key,
);

const notFound = new Error('not found');
notFound.status = 404;
assert.equal(
  (await selectTerminalDmiCache([olderCache, cache], repository, async value => {
    if (value === route('')) throw notFound;
    if (value === olderBase) return olderRun;
    if (value === `${olderBase}/jobs?per_page=100`) {
      return { total_count: 1, jobs: [olderJob] };
    }
    throw new Error(`Unexpected 404 fallback route: ${value}`);
  }))?.key,
  olderCache.key,
);
await assert.rejects(
  selectTerminalDmiCache([cache], repository, async () => { throw new Error('offline'); }),
  /offline/,
);

console.log('OK: only the newest exact-main legacy cache with producer, save and terminal evidence is selectable.');

const rawCaches = [1, 2, 3, 4].map(day => ({
  ...cache,
  id: cache.id + day,
  key: `dmi-grib-v4-Linux-2026-W36-${runId + day}-1`,
  created_at: `2026-09-0${day}T20:45:22Z`,
}));
const rawIdentity = ({ id, key, ref, version }) => ({ id, key, ref, version });
const retained = rawCaches.slice(-2).reverse().map(rawIdentity);
const boundary = {
  datasetId: 'rr-20260904190000-210',
  productionReferenceAt: '2026-09-04T19:00:00.000Z',
  bundleContentSha256: 'c'.repeat(64),
  checkpointGenerationSha256: 'd'.repeat(64),
  conditionsSha256: 'e'.repeat(64),
};
const current = {
  runId: String(runId + 5), runAttempt: '1', sourceHead: headSha,
  targetReferenceAt: '2026-09-05T00:00:00Z', boundary, requiredCaptures: 52,
};
const hashJson = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const observation = {
  kind: 'DMI_RESTORED_RAW_OBSERVATION_V2',
  runId: current.runId, runAttempt: current.runAttempt, sourceHead: current.sourceHead,
  targetReferenceAt: current.targetReferenceAt,
  // The Python producer serializes these before hashing with sorted keys.
  baselineBoundarySha256: hashJson({
    bundleContentSha256: boundary.bundleContentSha256,
    checkpointGenerationSha256: boundary.checkpointGenerationSha256,
    conditionsSha256: boundary.conditionsSha256,
    datasetId: boundary.datasetId,
    productionReferenceAt: boundary.productionReferenceAt,
  }),
  cacheIdentitySha256: hashJson({ id: retained[0].id, key: retained[0].key, version: retained[0].version }),
  allRequiredVerified: true, requiredCaptures: 52, protectedFiles: 52, unavailableCaptures: 0,
};
const otherRefCache = { ...cache, ref: 'refs/pull/99/merge', size_in_bytes: 0 };
const snapshot = (caches = [...rawCaches, otherRefCache], protectedCaches = [retained[1]]) => ({
  inventory: { total_count: caches.length, actions_caches: caches },
  protection: { complete: true, caches: protectedCaches },
});
const plan = { before: snapshot(), after: snapshot(), retained, current, observation };
assert.deepEqual(planRawDmiCacheRotation({
  ...plan, after: snapshot([...plan.before.inventory.actions_caches].reverse()
    .map(row => ({ ...row, last_accessed_at: '2026-09-05T00:00:00Z' }))),
}), {
  status: 'HOLD', reason: 'retirement-requires-successor-coverage', retire: [],
});
const checkHold = (replacement, reason) => {
  assert.deepEqual(planRawDmiCacheRotation({ ...plan, ...replacement }), { status: 'HOLD', reason, retire: [] });
};
const sameSnapshots = (caches, protectedCaches) => ({
  before: snapshot(caches, protectedCaches), after: snapshot(caches, protectedCaches),
});

checkHold({ after: { ...plan.after, inventory: { ...plan.after.inventory, total_count: 6 } } }, 'incomplete-cache-inventory');
checkHold(sameSnapshots([...rawCaches, rawCaches[0]]), 'incomplete-cache-inventory');
checkHold({ after: snapshot([...rawCaches, { ...otherRefCache, size_in_bytes: 1 }]) }, 'cache-inventory-changed');
checkHold({ after: { ...plan.after, protection: { caches: [] } } }, 'incomplete-raw-cache-protection');
checkHold({ after: { ...plan.after, protection: {
  complete: false, reason: 'possible-raw-reader-active-or-queued', caches: [],
} } }, 'possible-raw-reader-active-or-queued');
checkHold({ after: snapshot(undefined, []) }, 'raw-cache-protection-changed');

checkHold(sameSnapshots(rawCaches, [rawIdentity(rawCaches[0])]), 'protected-raw-cache-outside-newest-two');
checkHold(sameSnapshots(rawCaches, [{ ...retained[1], version: 'f'.repeat(64) }]), 'protected-raw-cache-unavailable');
checkHold(sameSnapshots(rawCaches, [{ ...retained[1], id: 1 }]), 'protected-raw-cache-unavailable');
checkHold(sameSnapshots([...rawCaches, { ...rawCaches[0], id: 1 }]), 'ambiguous-raw-cache-key');
for (const [otherRaw, reason] of [
  [{ ...rawCaches[0], ref: 'refs/pull/99/merge' }, 'other-raw-cache-conflicts-with-newest-two'],
  [{ ...rawCaches[0], key: rawCaches[0].key.replace('-v4-', '-v3-') }, 'other-raw-cache-conflicts-with-newest-two'],
  [{ ...rawCaches[0], size_in_bytes: 0 }, 'raw-cache-upload-not-finalized'],
  [{ ...rawCaches[0], version: 'f'.repeat(64) }, 'raw-cache-version-conflict'],
]) checkHold(sameSnapshots([otherRaw, ...rawCaches.slice(1)]), reason);
checkHold({ retained: [...retained].reverse() }, 'raw-cache-order-or-identity-mismatch');
checkHold(sameSnapshots([...rawCaches.slice(0, 3), { ...rawCaches[3], created_at: rawCaches[2].created_at }]),
  'raw-cache-order-or-identity-mismatch');
checkHold(sameSnapshots(rawCaches.slice(-1)), 'two-finalized-raw-caches-required');

for (const incorrectObservation of [
  { ...observation, runAttempt: '2' },
  { ...observation, unavailableCaptures: 1 },
  { ...observation, baselineBoundarySha256: 'f'.repeat(64) },
  { ...observation, cacheIdentitySha256: hashJson({ id: retained[1].id, key: retained[1].key, version: retained[1].version }) },
]) checkHold({ observation: incorrectObservation }, 'current-raw-restore-coverage-unverified');
checkHold({ current: { ...current, boundary: { ...boundary, datasetId: 'rr-superseding-dataset' } } },
  'current-raw-restore-coverage-unverified');
checkHold({ current: { ...current, requiredCaptures: 53 } }, 'current-raw-restore-coverage-unverified');
assert.deepEqual(planRawDmiCacheRotation({ ...plan, ...sameSnapshots(rawCaches.slice(-2)) }), {
  status: 'READY', reason: 'already-two-raw-caches', retain: retained, retire: [],
});
console.log('OK: exact RAW cache rotation holds on changed, unverified or pinned evidence.');

const capture = {
  collection: 'dkss_idw', modelRun: '2026-09-04T12:00:00Z', validTime: '2026-09-04T19:00:00Z',
  itemId: 'Synthetic \u00f8 \ud83c\udf0a', assetIdentitySha256: '1'.repeat(64), assetSizeBytes: 51,
  acquiredAt: '2026-09-05T00:14:58Z', contentLengthBytes: 51, contentSha256: '2'.repeat(64),
  itemCreatedAt: null, itemUpdatedAt: null,
};
// From Python json.dumps with ensure_ascii=False over the capture without acquiredAt.
const successorBoundary = {
  datasetId: 'rr-20260905000000-210', productionReferenceAt: '2026-09-05T00:00:00.000Z',
  bundleContentSha256: '6'.repeat(64), checkpointGenerationSha256: '7'.repeat(64), conditionsSha256: '8'.repeat(64),
};
const successor = {
  runId: String(runId + 4), runAttempt: '1', sourceHead: headSha,
  targetReferenceAt: '2026-09-05T04:00:00Z', boundary: successorBoundary, requiredCaptures: 1,
  successorPlan: {
    schemaVersion: 1, kind: 'PUBLISHED_RAW_ROTATION_SUCCESSOR_PLAN', targetReferenceAt: '2026-09-05T04:00:00.000Z',
    retention: {
      schemaVersion: 1, kind: 'COMMITTED_POST_H0_UNKNOWN_RAW_RETENTION', boundary: successorBoundary, captures: [capture],
    },
  },
};
const ordinaryOwner = {
  id: 111, path: '.github/workflows/run-current-weather-once.yml', status: 'in_progress',
  conclusion: null, head_branch: 'main', head_sha: headSha, run_attempt: 1, event: 'workflow_dispatch',
  actor: {login: 'github-actions[bot]'}, triggering_actor: {login: 'github-actions[bot]'},
  repository: {full_name: repository},
};
const productionRepository = 'jakobjorgensen82-commits/RavRadar';
const productionOwner = {
  ...ordinaryOwner, repository: {full_name: productionRepository}, head_repository: {full_name: productionRepository},
};
const main = {ref: 'refs/heads/main', object: {type: 'commit', sha: headSha}};
const actualB = {
  ...successorBoundary, sourceHead: '0'.repeat(40), centralVersion: 32, expectedZoneCount: 210, expectedPartCount: 673,
};
const ownerProof = {
  sourceHead: headSha, ownerRunId: productionOwner.id, publishedSourceHead: actualB.sourceHead,
  boundary: successorBoundary, bVersion: 32, sVersion: 47,
  getJson: async path => {
    if (path === `/repos/${productionRepository}/git/ref/heads/main`) return main;
    assert.equal(path, `/repos/${productionRepository}/actions/runs/${productionOwner.id}/attempts/1`);
    return productionOwner;
  },
  readProtectedB: async () => actualB,
  readProtectedSVersion: async () => 47,
};
await verifyRawCacheRotationOwner(ownerProof);
await assert.rejects(verifyRawCacheRotationOwner({...ownerProof, getJson: async path => path.includes('/git/')
  ? {...main, object: {...main.object, sha: actualB.sourceHead}} : productionOwner}), /OWNER_MOVED/);
await assert.rejects(verifyRawCacheRotationOwner({...ownerProof, getJson: async path => path.includes('/git/')
  ? main : {...productionOwner, status: 'completed', conclusion: 'success'}}), /OWNER_MOVED/);
for (const change of [{readProtectedSVersion: async () => 48},
  {readProtectedB: async () => ({...actualB, centralVersion: 33})},
  {readProtectedB: async () => ({...actualB, bundleContentSha256: '0'.repeat(64)})}]) {
  await assert.rejects(verifyRawCacheRotationOwner({...ownerProof, ...change}), /PROTECTED_PAIR_MOVED/);
}
console.log('OK: rotation must retain the exact active current main and numbered authenticated B/S.');

const inertLegacy = {
  ...ordinaryOwner, id: 34613079069, path: '.github/workflows/update-and-deploy.yml', status: 'queued',
  head_sha: '5587001b45ffea056addaf6cd20084719540336a',
  created_at: '2026-09-11T14:55:55Z', updated_at: '2026-09-11T14:55:55Z',
};
const queuedAudit = {
  ...ordinaryOwner, id: 112, status: 'queued', path: '.github/workflows/audit-saved-weather-inputs.yml',
};
const readActivity = async (rows, respond, reportCensus) => readRawCacheReaderActivity({
  repository, sourceHead: headSha, ownerRunId: ordinaryOwner.id, reportCensus,
  getJson: async route => {
    const status = new URL(route, 'https://example.invalid').searchParams.get('status');
    if (status) {
      const matches = rows.filter(row => row.status === status);
      return respond?.(route) ?? {total_count: matches.length, workflow_runs: matches};
    }
    if (route.includes('/contents/')) return respond?.(route);
    assert.ok([34613079069, 48973569991].some(id =>
      route === '/repos/' + repository + '/actions/runs/' + id + '/attempts/1/jobs?per_page=1'));
    return respond?.(route) ?? {total_count: 0, jobs: []};
  },
});
assert.deepEqual(await readActivity([ordinaryOwner, inertLegacy]), {status: 'CLEAR', checkedRuns: 2, inertLegacy: 1});
assert.deepEqual(await readActivity([ordinaryOwner, queuedAudit, inertLegacy]), {
  status: 'HOLD', reason: 'possible-raw-reader-active-or-queued',
});
const reviewRepository = {id: 2750, full_name: repository};
const lockedWeather = {...ordinaryOwner, repository: reviewRepository};
const accountWorkflow = '.github/workflows/process-due-account-erasures.yml';
const waitingAccount = {
  ...lockedWeather, id: 48973569991, workflow_id: 433625860, path: accountWorkflow,
  status: 'pending', event: 'workflow_run', head_repository: reviewRepository,
};
const accountWorkflowBytes = await readFile(new URL('../' + accountWorkflow, import.meta.url));
const accountLock = route => {
  if (!route.includes('/contents/')) return;
  assert.equal(route, '/repos/' + repository + '/contents/' + accountWorkflow + '?ref=' + headSha);
  return {type: 'file', path: accountWorkflow, encoding: 'base64', content: accountWorkflowBytes.toString('base64')};
};
assert.deepEqual(await readActivity([lockedWeather, waitingAccount], accountLock),
  {status: 'CLEAR', checkedRuns: 2, inertLegacy: 0});
const holdsForCacheReader = {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'};
for (const changed of [{status: 'in_progress'}, {head_sha: '0'.repeat(40)}, {workflow_id: 433625861}]) {
  assert.deepEqual(await readActivity([lockedWeather, {...waitingAccount, ...changed}], accountLock), holdsForCacheReader);
}
assert.deepEqual(await readActivity([lockedWeather, waitingAccount], route => route.includes('/jobs?')
  ? {total_count: 1, jobs: [{}]} : accountLock(route)), holdsForCacheReader);
assert.deepEqual(await readActivity([lockedWeather, waitingAccount], route => {
  const file = accountLock(route);
  if (file) return {...file, content: Buffer.from(accountWorkflowBytes.toString().replace(
    'group: ravradar-weather-production-v2', 'group: a-different-production-lock')).toString('base64')};
}), holdsForCacheReader);
const isolatedReview = {
  ...ordinaryOwner, id: 113, status: 'queued', event: 'pull_request',
  head_branch: 'fix/cache', head_sha: 'b'.repeat(40), path: PR_SOURCE_VALIDATION,
  repository: reviewRepository, head_repository: reviewRepository, referenced_workflows: [],
  pull_requests: [{
    head: {ref: 'fix/cache', sha: 'b'.repeat(40), repo: reviewRepository},
    base: {ref: 'main', sha: headSha, repo: reviewRepository},
  }],
};
const reviewedWorkflow = await readFile(new URL('../' + PR_SOURCE_VALIDATION, import.meta.url));
const reviewedWorkflowFile = {
  type: 'file', path: PR_SOURCE_VALIDATION,
  sha: createHash('sha1').update('blob ' + reviewedWorkflow.length + '\0').update(reviewedWorkflow).digest('hex'),
};
const workflowReads = [];
const reviewedFile = route => {
  if (!route.includes('/contents/')) return;
  workflowReads.push(route);
  return reviewedWorkflowFile;
};
assert.deepEqual(await readActivity([ordinaryOwner, isolatedReview], reviewedFile),
  {status: 'CLEAR', checkedRuns: 2, inertLegacy: 0});
assert.deepEqual(workflowReads, [headSha, isolatedReview.head_sha].map(ref =>
  '/repos/' + repository + '/contents/' + PR_SOURCE_VALIDATION + '?ref=' + ref));
const activeReview = {
  ...isolatedReview, status: 'in_progress',
  run_started_at: '2026-09-11T14:56:01Z', updated_at: '2026-09-11T14:56:02Z',
};
function readReviewDuringQueueTransition({
  active = activeReview, nextQueued = [], nextActive = [ordinaryOwner, activeReview], readWorkflow = reviewedFile,
} = {}) {
  let censusReads = 0;
  let changed = false;
  return readActivity([], route => {
    if (route.includes('/contents/')) return readWorkflow(route);
    const status = new URL(route, 'https://example.invalid').searchParams.get('status');
    if (status === 'queued') changed = censusReads++ > 0;
    const matches = status === 'queued' ? (changed ? nextQueued : [isolatedReview])
      : status === 'in_progress' ? (changed ? nextActive : [ordinaryOwner, active]) : [];
    return {total_count: matches.length, workflow_runs: matches};
  }).then(activity => ({activity, censusReads}));
}
assert.deepEqual(await readReviewDuringQueueTransition(), {
  activity: {status: 'CLEAR', checkedRuns: 2, inertLegacy: 0}, censusReads: 2,
});
assert.deepEqual(await readReviewDuringQueueTransition({active: {...activeReview, head_sha: '7'.repeat(40)}}), {
  activity: {status: 'HOLD', reason: 'incomplete-reader-inventory'}, censusReads: 1,
});
assert.deepEqual(await readReviewDuringQueueTransition({readWorkflow: () => undefined}), {
  activity: {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'}, censusReads: 1,
});
assert.deepEqual(await readReviewDuringQueueTransition({nextQueued: [queuedAudit]}), {
  activity: {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'}, censusReads: 2,
});
assert.deepEqual(await readReviewDuringQueueTransition({nextQueued: [isolatedReview]}), {
  activity: {status: 'HOLD', reason: 'incomplete-reader-inventory', inconsistentStatusPages: true}, censusReads: 2,
});
assert.deepEqual(await readActivity([ordinaryOwner, isolatedReview, queuedAudit], reviewedFile),
  {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'});
for (const review of [
  {...isolatedReview, event: 'workflow_dispatch'},
  {...isolatedReview, head_repository: {...reviewRepository, id: 2751}},
  {...isolatedReview, referenced_workflows: [{path: '.github/workflows/reusable.yml'}]},
]) assert.deepEqual(await readActivity([ordinaryOwner, review], reviewedFile),
  {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'});
assert.deepEqual(await readActivity([ordinaryOwner, isolatedReview], route =>
  route.endsWith(isolatedReview.head_sha) ? {...reviewedWorkflowFile, sha: '0'.repeat(40)} : reviewedFile(route)),
  {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'});
assert.deepEqual(await readActivity([ordinaryOwner, {...inertLegacy, run_attempt: 2}]), {
  status: 'HOLD', reason: 'possible-raw-reader-active-or-queued',
});
assert.deepEqual(await readActivity([ordinaryOwner, inertLegacy], route =>
  route.includes('/jobs') ? {total_count: 1, jobs: [{id: 251}]} : undefined), {
  status: 'HOLD', reason: 'legacy-reader-not-proved-inert',
});
assert.deepEqual(await readActivity([ordinaryOwner], route =>
  route.includes('status=pending') ? {total_count: 1, workflow_runs: []} : undefined), {
  status: 'HOLD', reason: 'incomplete-reader-inventory', inconsistentStatusPages: true,
});
let incompleteCensus = true;
const checkedStates = new Map();
assert.deepEqual(await readActivity([ordinaryOwner], route => {
  const status = new URL(route, 'https://example.invalid').searchParams.get('status');
  checkedStates.set(status, (checkedStates.get(status) ?? 0) + 1);
  if (status === 'in_progress' && incompleteCensus) {
    incompleteCensus = false;
    return {total_count: 1, workflow_runs: []};
  }
}), {status: 'CLEAR', checkedRuns: 1, inertLegacy: 0});
assert.deepEqual([...checkedStates.values()], [2, 2, 2, 2, 2]);

for (const readerOnSecondSample of [false, true]) {
  let samples = 0;
  const categories = [];
  const result = await readActivity([ordinaryOwner], route => {
    const status = new URL(route, 'https://example.invalid').searchParams.get('status');
    if (status === 'queued') samples += 1;
    if (status === 'in_progress' && samples === 1) {
      return {total_count: 2, workflow_runs: [ordinaryOwner,
        {...queuedAudit, status: 'completed', conclusion: 'success'}]};
    }
    if (status === 'queued' && samples > 1 && readerOnSecondSample) {
      return {total_count: 1, workflow_runs: [queuedAudit]};
    }
  }, category => categories.push(category));
  assert.equal(samples, 2);
  assert.deepEqual(categories, ['status-page-completed-row in_progress', 'status-pages-changed']);
  assert.deepEqual(result, readerOnSecondSample
    ? {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'}
    : {status: 'CLEAR', checkedRuns: 1, inertLegacy: 0});
}
for (const mismatch of ['active-reader', 'duplicate', 'owner']) {
  const categories = [];
  let samples = 0;
  const completedReader = {...queuedAudit, status: 'completed', conclusion: 'success'};
  const result = await readActivity([ordinaryOwner], route => {
    const status = new URL(route, 'https://example.invalid').searchParams.get('status');
    if (status === 'queued') {
      samples += 1;
      if (mismatch === 'active-reader') {
        return {total_count: 1, workflow_runs: [{...queuedAudit, status: 'waiting'}]};
      }
      if (mismatch === 'duplicate') return {total_count: 1, workflow_runs: [completedReader]};
    }
    if (status === 'in_progress' && mismatch === 'owner') {
      return {total_count: 1, workflow_runs: [{...ordinaryOwner, status: 'completed', conclusion: 'success'}]};
    }
    if (status === 'waiting' && mismatch === 'duplicate') {
      return {total_count: 1, workflow_runs: [{...queuedAudit, status: 'waiting'}]};
    }
  }, category => categories.push(category));
  assert.deepEqual(result, {status: 'HOLD', reason: 'incomplete-reader-inventory'});
  assert.deepEqual(categories, mismatch === 'duplicate'
    ? ['status-page-completed-row queued', 'duplicate-status-row'] : ['status-row-state']);
  assert.equal(samples, 1);
}
incompleteCensus = true;
assert.deepEqual(await readActivity([ordinaryOwner], route => {
  if (route.includes('status=queued') && !incompleteCensus) {
    return {total_count: 1, workflow_runs: [queuedAudit]};
  }
  if (route.includes('status=in_progress') && incompleteCensus) {
    incompleteCensus = false;
    return {total_count: 1, workflow_runs: []};
  }
}), {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'});
let activeReads = 0;
assert.deepEqual(await readActivity([ordinaryOwner, queuedAudit], route => {
  if (!route.includes('status=in_progress')) return;
  activeReads += 1;
  if (activeReads === 1) return {total_count: 1, workflow_runs: []};
}), {status: 'HOLD', reason: 'possible-raw-reader-active-or-queued'});
assert.equal(activeReads, 1);
activeReads = 0;
assert.deepEqual(await readActivity([ordinaryOwner, {...queuedAudit, id: ordinaryOwner.id}], route => {
  if (!route.includes('status=in_progress')) return;
  activeReads += 1;
  return {total_count: 2, workflow_runs: [ordinaryOwner]};
}), {status: 'HOLD', reason: 'incomplete-reader-inventory'});
assert.equal(activeReads, 1);
assert.deepEqual(await readActivity([], route =>
  route.includes('status=pending') ? {total_count: 1, workflow_runs: []} : undefined), {
  status: 'HOLD', reason: 'rotation-owner-unconfirmed',
});
assert.deepEqual(await readActivity([{...ordinaryOwner, run_attempt: 2}]), {
  status: 'HOLD', reason: 'rotation-owner-unconfirmed',
});
assert.deepEqual(await readActivity([ordinaryOwner, {...queuedAudit, path: '.github/workflows/new-reader.yml',
  head_branch: 'other', head_sha: 'b'.repeat(40)}]), {
  status: 'HOLD', reason: 'possible-raw-reader-active-or-queued',
});
console.log('OK: queued RAW readers hold retirement; exact jobless legacy identities alone can be excluded.');

const fixedHistoricalRaw = {
  ...rawCaches[0], key: 'dmi-grib-v4-Linux-2026-W43-39520623069-1',
};
const options = {
  inventory: snapshot([fixedHistoricalRaw, ...rawCaches.slice(1)]).inventory,
  boundary: successorBoundary,
  repository, sourceHead: headSha, ownerRunId: ordinaryOwner.id,
  getJson: async route => {
    const run = route.includes('status=in_progress') ? [ordinaryOwner] : [];
    return {total_count: run.length, workflow_runs: run};
  },
};
assert.deepEqual(await readRawCacheProtection(options), {
  complete: true, caches: [rawIdentity(fixedHistoricalRaw)],
});
assert.deepEqual(await readRawCacheProtection({
  ...options, boundary: {...successorBoundary, datasetId: 'rr-20261013181135-210'},
}), {complete: false, reason: 'legacy-exact-raw-request-admissible', caches: []});
assert.deepEqual(await readRawCacheProtection({
  ...options, boundary: {...successorBoundary, conditionsSha256: null},
}), {complete: false, reason: 'protected-baseline-unconfirmed', caches: []});
assert.deepEqual(await readActivity([ordinaryOwner, {...queuedAudit, path: '.github/workflows/new-reader.yml'}]), {
  status: 'HOLD', reason: 'possible-raw-reader-active-or-queued',
});
console.log('OK: fixed historical RAW dependencies are retained and legacy B/S never permits rotation.');

const normalDemand = {
  schemaVersion: 2, kind: 'RAVSCORE_CURRENT_HISTORY_ACQUISITION_DEMAND',
  productionReferenceAt: successor.successorPlan.targetReferenceAt,
  demands: Array.from({length: 673}, (_, index) => ({partId: 'synthetic-' + index})),
  rawRetention: successor.successorPlan.retention,
};
const planBytes = buildRawSuccessorPlanBytes({
  demand: normalDemand, targetReferenceAt: successor.targetReferenceAt, boundary: successorBoundary,
});
assert.deepEqual(JSON.parse(planBytes.toString()), successor.successorPlan);
assert.throws(() => buildRawSuccessorPlanBytes({
  demand: normalDemand, targetReferenceAt: '2026-09-05T07:00:00Z', boundary: successorBoundary,
}), /RETENTION_SUCCESSOR_TARGET/);
assert.throws(() => buildRawSuccessorPlanBytes({
  demand: normalDemand, targetReferenceAt: successor.targetReferenceAt, boundary,
}), /RETENTION_SUCCESSOR_BOUNDARY/);
assert.throws(() => buildRawSuccessorPlanBytes({
  demand: {...normalDemand, demands: Array(673).fill({partId: 'duplicate'})},
  targetReferenceAt: successor.targetReferenceAt, boundary: successorBoundary,
}), /RAW_ROTATION_NORMAL_DEMAND_UNCONFIRMED/);
const bootProof = {
  schemaVersion: 1, kind: 'DMI_RESTORED_RAW_SUCCESSOR_COVERAGE_V1',
  runId: successor.runId, runAttempt: successor.runAttempt, sourceHead: successor.sourceHead,
  targetReferenceAt: successor.targetReferenceAt,
  cacheIdentitySha256: observation.cacheIdentitySha256,
  baselineBoundarySha256: hashJson(Object.fromEntries(Object.entries(successorBoundary)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0))),
  planSha256: createHash('sha256').update(planBytes).digest('hex'),
  allRequiredVerified: true, requiredCaptures: 1, protectedFiles: 1, unavailableCaptures: 0,
};
const pairedBaseline = {
  schemaVersion: 1, kind: 'DMI_PAIRED_RAW_BASELINE_V1', bVersion: 31, sVersion: 47,
  bSourceHead: headSha, boundarySha256: bootProof.baselineBoundarySha256,
};
const {id, key, version} = rawCaches.at(-1);
const retainedGeneration = {
  schemaVersion: 1, kind: 'PUBLISHED_ORDINARY_RAW_CAPTURE_UNION', boundary: successorBoundary, captures: [capture],
};
const bridgeInputs = {
  demand: normalDemand, retainedGeneration, pairedBaseline, identity: {id, key, version}, matchedKey: key,
  run: {runId: bootProof.runId, runAttempt: '1', sourceHead: bootProof.sourceHead,
    targetReferenceAt: bootProof.targetReferenceAt},
};
assert.deepEqual(preparePreDmiRawSuccessorProof(bridgeInputs),
  {planBytes, expected: bootProof, boundary: successorBoundary});
assert.throws(() => preparePreDmiRawSuccessorProof({...bridgeInputs,
  pairedBaseline: {...pairedBaseline, boundarySha256: '3'.repeat(64)}}),
  {message: 'RAW_BOOTSTRAP_PRE_DMI_PROOF_REFUSED', cause: 'BASELINE_BINDING'});
const emptyDemand = {...normalDemand, rawRetention: {...normalDemand.rawRetention, captures: []}};
assert.deepEqual(preparePreDmiRawSuccessorProof({...bridgeInputs, demand: emptyDemand}),
  {planBytes, expected: bootProof, boundary: successorBoundary});
const emptyUnion = preparePreDmiRawSuccessorProof({
  ...bridgeInputs, demand: emptyDemand, retainedGeneration: {...retainedGeneration, captures: []},
});
assert.deepEqual(JSON.parse(emptyUnion.planBytes.toString()).retention.captures, []);
assert.equal(emptyUnion.expected.requiredCaptures, 0);
assert.throws(() => preparePreDmiRawSuccessorProof({...bridgeInputs, retainedGeneration: undefined}),
  {message: 'RAW_BOOTSTRAP_PRE_DMI_PROOF_REFUSED', cause: 'RETAINED_GENERATION_BINDING'});
assert.throws(() => preparePreDmiRawSuccessorProof({...bridgeInputs,
  retainedGeneration: {...retainedGeneration, boundary: {...successorBoundary, checkpointGenerationSha256: 'f'.repeat(64)}}}),
  {message: 'RAW_BOOTSTRAP_PRE_DMI_PROOF_REFUSED', cause: 'RETAINED_GENERATION_BINDING'});
const laterCapture = {...capture, validTime: '2026-09-05T10:00:00Z', itemId: 'future-recovery'};
const combined = preparePreDmiRawSuccessorProof({...bridgeInputs,
  retainedGeneration: {...retainedGeneration, captures: [laterCapture]}});
assert.equal(combined.expected.requiredCaptures, 2);
const reacquired = {...capture, acquiredAt: '2026-09-05T01:14:58Z'};
assert.equal(preparePreDmiRawSuccessorProof({...bridgeInputs,
  retainedGeneration: {...retainedGeneration, captures: [reacquired]},
}).expected.requiredCaptures, 1);
assert.deepEqual(JSON.parse(combined.planBytes.toString()).retention.captures, [capture, laterCapture]);
assert.throws(() => preparePreDmiRawSuccessorProof({...bridgeInputs,
  pairedBaseline: {...pairedBaseline, sVersion: 0}}), /RAW_BOOTSTRAP_PRE_DMI_PROOF_REFUSED/);
assert.throws(() => preparePreDmiRawSuccessorProof({...bridgeInputs,
  matchedKey: rawCaches[0].key}), /RAW_BOOTSTRAP_PRE_DMI_PROOF_REFUSED/);
assert.throws(() => preparePreDmiRawSuccessorProof({...bridgeInputs,
  run: {...bridgeInputs.run, targetReferenceAt: '2026-09-05T05:00:00Z'}}), /RETENTION_SUCCESSOR_TARGET/);
const restoredSuccessor = {receipt: bootProof, planBytes};
const bootPlan = {...plan, current: successor, observation: undefined, restoredSuccessor};

const productionRepo = 'jakobjorgensen82-commits/RavRadar';
const retirementUrl = 'https://api.github.com/repos/' + productionRepo + '/actions/caches/' + rawCaches[0].id;
const verifyRetirement = async (testCase) => {
  let reads = 0, locks = 0;
  const deletes = [];
  const result = await retireVerifiedRawCache({
    repository: productionRepo, githubToken: 'synthetic-token',
    current: successor, restoredSuccessor, retained,
    verifyOwner: async () => {
      locks += 1;
      if (locks === testCase.loseOwnershipAt) throw new Error('synthetic owner lost');
    },
    readSnapshot: async () => {
      const current = testCase.snapshots[reads++];
      if (current instanceof Error) throw current;
      return current;
    },
    request: async (url, init) => {
      assert.equal(url, retirementUrl);
      assert.equal(init.method, 'DELETE');
      assert.equal(init.redirect, 'error');
      deletes.push(url);
      return testCase.response();
    },
    wait: async () => {},
    ...testCase.inputs,
  });
  return {result, reads, locks, deletes};
};
const withoutOldest = snapshot([...rawCaches.slice(1), otherRefCache]);
const acknowledged = () => ({status: 204, redirected: false});
assert.deepEqual(await verifyRetirement({
  snapshots: [snapshot(), snapshot(), withoutOldest], response: acknowledged,
}), {result: {status: 'RETIRED', cacheId: rawCaches[0].id, remainingRawCopies: 3}, reads: 3, locks: 4, deletes: [retirementUrl]});
assert.deepEqual(await verifyRetirement({
  snapshots: [snapshot(), snapshot(), withoutOldest], response: acknowledged, loseOwnershipAt: 4,
}), {result: {status: 'HOLD', reason: 'cache-retirement-not-confirmed', retire: []},
  reads: 3, locks: 4, deletes: [retirementUrl]});
for (const [response, last] of [
  [() => { throw new Error('synthetic network interruption'); }, withoutOldest],
  [acknowledged, snapshot([...rawCaches.slice(1, -1), otherRefCache])],
  [() => ({status: 404, redirected: false}), withoutOldest],
]) {
  assert.deepEqual(await verifyRetirement({
    snapshots: [snapshot(), snapshot(), last], response,
  }), {result: {status: 'HOLD', reason: 'cache-retirement-not-confirmed', retire: []},
    reads: 3, locks: 3, deletes: [retirementUrl]});
}
assert.deepEqual(await verifyRetirement({
  snapshots: [snapshot(), snapshot()], response: acknowledged, inputs: {restoredSuccessor: undefined},
}), {result: {status: 'HOLD', reason: 'retirement-requires-successor-coverage', retire: []},
  reads: 0, locks: 0, deletes: []});
assert.deepEqual(await verifyRetirement({
  snapshots: [snapshot(), snapshot(undefined, [retained[1], rawIdentity(rawCaches[0])])],
  response: acknowledged,
}), {result: {status: 'HOLD', reason: 'raw-cache-protection-changed', retire: []},
  reads: 2, locks: 1, deletes: []});
const mismatchedReaderPages = {
  ...snapshot(),
  protection: {complete: false, reason: 'incomplete-reader-inventory', inconsistentStatusPages: true},
};
assert.deepEqual(await verifyRetirement({
  snapshots: [mismatchedReaderPages, snapshot(), snapshot(), withoutOldest], response: acknowledged,
}), {result: {status: 'RETIRED', cacheId: rawCaches[0].id, remainingRawCopies: 3},
  reads: 4, locks: 4, deletes: [retirementUrl]});
for (const refreshed of [mismatchedReaderPages, new Error('synthetic status read unavailable')]) {
  assert.deepEqual(await verifyRetirement({
    snapshots: [mismatchedReaderPages, snapshot(), refreshed], response: acknowledged,
  }), {result: {status: 'HOLD', reason: 'incomplete-reader-inventory', retire: []}, reads: 3, locks: 1, deletes: []});
}
assert.deepEqual(await verifyRetirement({
  snapshots: [{...snapshot(), protection: {complete: false, reason: 'incomplete-reader-inventory'}}, snapshot()],
  response: acknowledged,
}), {result: {status: 'HOLD', reason: 'incomplete-reader-inventory', retire: []}, reads: 2, locks: 1, deletes: []});
console.log('OK: one exact DELETE at most; confirmed only when expected retained inventory agrees.');

const publishedBefore = snapshot([rawCaches[0], ...rawCaches.slice(2), otherRefCache]);
const publishedAfter = snapshot([...rawCaches.slice(2), otherRefCache]);
const lostAcknowledgement = () => { throw new Error('synthetic unknown response'); };
// Before DMI, one acknowledged DELETE may need an inventory refresh.
for (const first of [publishedBefore, new Error('GITHUB_CACHE_INVENTORY_CHANGED')]) {
  const waits = [];
  assert.deepEqual(await verifyRetirement({
    snapshots: [publishedBefore, publishedBefore, first, publishedAfter],
    response: acknowledged, inputs: {wait: async milliseconds => waits.push(milliseconds)},
  }), {result: {status: 'RETIRED', cacheId: rawCaches[0].id, remainingRawCopies: 2},
    reads: 4, locks: 5, deletes: [retirementUrl]});
  assert.deepEqual(waits, [750]);
}
assert.deepEqual(await verifyRetirement({
  snapshots: [publishedBefore, publishedBefore, publishedBefore, publishedAfter, publishedAfter],
  response: lostAcknowledgement,
}), {result: {status: 'ABSENCE_VERIFIED', cacheId: rawCaches[0].id, remainingRawCopies: 2},
  reads: 5, locks: 6, deletes: [retirementUrl]});
for (const {response, observations, reads, locks, loseOwnershipAt} of [
  {response: lostAcknowledgement, observations: [publishedAfter, publishedBefore, publishedAfter], reads: 5, locks: 5},
  {response: acknowledged, observations: [publishedBefore, {...publishedAfter, protection: {complete: false}}], reads: 4, locks: 4},
  {response: () => ({status: 404, redirected: false}), observations: [publishedAfter], reads: 3, locks: 3},
  {response: lostAcknowledgement, observations: [publishedAfter, publishedAfter], loseOwnershipAt: 4, reads: 3, locks: 4},
]) {
  assert.deepEqual(await verifyRetirement({
    snapshots: [publishedBefore, publishedBefore, ...observations], response, loseOwnershipAt,
  }), {result: {status: 'HOLD', reason: 'cache-retirement-not-confirmed', retire: []},
    reads, locks, deletes: [retirementUrl]});
}
for (const {response, first, status} of [
  {response: acknowledged, first: publishedBefore, status: 'RETIRED'},
  {response: acknowledged, first: new Error('GITHUB_CACHE_INVENTORY_CHANGED'), status: 'RETIRED'},
  {response: lostAcknowledgement, first: publishedAfter, status: 'ABSENCE_VERIFIED'},
]) {
  assert.deepEqual(await verifyRetirement({
    snapshots: [publishedBefore, publishedBefore, first, publishedAfter],
    response, inputs: {afterPublication: true},
  }), {result: {status, cacheId: rawCaches[0].id, remainingRawCopies: 2},
    reads: 4, locks: 5, deletes: [retirementUrl]});
}
for (const {first, second, loseOwnershipAt, reads, locks} of [
  {first: publishedBefore, second: publishedBefore, reads: 4, locks: 4},
  {first: publishedAfter, second: publishedBefore, reads: 4, locks: 4},
  {first: {...publishedAfter, protection: {complete: false}}, reads: 3, locks: 3},
  {first: publishedAfter, second: publishedAfter, loseOwnershipAt: 4, reads: 3, locks: 4},
]) {
  assert.deepEqual(await verifyRetirement({
    snapshots: [publishedBefore, publishedBefore, first, second],
    response: lostAcknowledgement, inputs: {afterPublication: true}, loseOwnershipAt,
  }), {result: {status: 'HOLD', reason: 'cache-retirement-not-confirmed', retire: []},
    reads, locks, deletes: [retirementUrl]});
}

const firstTwoRaw = rawCaches.slice(0, 2).map(row => row.id);
for (const uncertainWrite of [null, ...firstTwoRaw]) {
  let rows = [...rawCaches, otherRefCache];
  const requested = [];
  const checkedRawCounts = [];
  const result = await closeRawCacheOverlap({
    repository: productionRepo, githubToken: 'synthetic-token', current: successor, restoredSuccessor, retained,
    verifyOwner: async () => {},
    readSnapshot: async () => {
      checkedRawCounts.push(rows.length - 1);
      return snapshot(rows);
    },
    request: async url => {
      const id = Number(url.split('/').at(-1));
      requested.push(id);
      rows = rows.filter(row => row.id !== id);
      if (id === uncertainWrite) throw new Error('synthetic unknown write outcome');
      return acknowledged();
    },
  });
  if (uncertainWrite === firstTwoRaw[0]) {
    assert.deepEqual(requested, firstTwoRaw.slice(0, 1));
    assert.deepEqual(result.retired, []);
    assert.deepEqual(checkedRawCounts, [4, 4, 3]);
  } else {
    assert.deepEqual(requested, firstTwoRaw);
    assert.deepEqual(result.retired, uncertainWrite === null ? firstTwoRaw : firstTwoRaw.slice(0, 1));
    assert.deepEqual(checkedRawCounts, [4, 4, 3, 3, 3, 2]);
  }
  assert.equal(result.lastDecision.status, uncertainWrite === null ? 'RETIRED' : 'HOLD');
}
console.log('OK: an initial fourth RAW copy requires two independently confirmed retirements.');

for (const staleStock of [snapshot(), snapshot([rawCaches[0], ...rawCaches.slice(2), otherRefCache])]) {
  const snapshots = [snapshot(), snapshot(), snapshot(), withoutOldest, staleStock, staleStock];
  const requested = [];
  const result = await closeRawCacheOverlap({
    repository: productionRepo, githubToken: 'synthetic-token', current: successor, restoredSuccessor, retained,
    verifyOwner: async () => {}, wait: async () => {},
    readSnapshot: async () => snapshots.shift(),
    request: async url => {
      requested.push(Number(url.split('/').at(-1)));
      return acknowledged();
    },
  });
  assert.deepEqual(requested, firstTwoRaw.slice(0, 1));
  assert.deepEqual(result, {retired: firstTwoRaw.slice(0, 1),
    lastDecision: {status: 'HOLD', reason: 'cache-stock-changed-after-retirement', retire: []}});
}

const rawCandidate = rawCaches.at(-1);
const sourceRunId = Number(rawCandidate.key.split('-').at(-2));
const sourceRun = {...ordinaryOwner, id: sourceRunId, status: 'completed', conclusion: 'failure'};
const sourceJob = {
  id: 119, name: DMI_PRODUCER_JOB, run_id: sourceRunId, run_attempt: 1,
  head_branch: 'main', head_sha: headSha, status: 'completed', conclusion: 'failure',
  steps: [
    {name: DMI_PRODUCER_STEP, number: 113, status: 'completed', conclusion: 'success',
      started_at: '2026-09-04T20:44:00Z', completed_at: rawCandidate.created_at},
    {name: 'Save progressed DMI GRIB download cache', number: 117, status: 'completed', conclusion: 'success',
      started_at: rawCandidate.created_at, completed_at: rawCandidate.created_at},
  ],
};
const finalized = ({row=rawCandidate, result=sourceRun, jobs=[sourceJob]}={}) => readFinalizedRawCache({
  cache: row, repository,
  getJson: async route => route.endsWith('/jobs?per_page=100') ? {jobs, total_count: jobs.length} : result,
});
assert.deepEqual(await finalized(), rawIdentity(rawCandidate));
assert.equal(await finalized({row:{...rawCandidate, created_at:'2026-09-05T23:59:00Z'}}), null);
assert.equal(await finalized({result:{...sourceRun, run_attempt:2}}), null);
assert.equal(await finalized({jobs:[{...sourceJob, steps:[...sourceJob.steps, sourceJob.steps[1]]}]}), null);
assert.equal(await finalized({jobs:[{...sourceJob, steps:[sourceJob.steps[0],
  {...sourceJob.steps[1], conclusion:'skipped'}]}]}), null);
console.log('OK: RAW archive finalization matches an exact successful save step, even if a later stage failed.');

const retryRun = {...sourceRun, event:'workflow_dispatch', actor:{login:'github-actions[bot]'},
  triggering_actor:{login:'github-actions[bot]'}};
const firstFinished = Date.parse(rawCandidate.created_at);
const retryAt = seconds => new Date(firstFinished + seconds * 1000).toISOString();
const lateAdmission = {name:'Remeasure RAW capacity after a proven local refusal', number:118,
  status:'completed', conclusion:'success', started_at:retryAt(1), completed_at:retryAt(122)};
const lateSave = {name:'Save the same DMI RAW cache once after capacity recovers', number:119,
  status:'completed', conclusion:'success', started_at:retryAt(123), completed_at:retryAt(130)};
const lateRow = {...rawCandidate, created_at:retryAt(125)};
const finalizedRetry = ({row=lateRow, result=retryRun, extra=[lateAdmission, lateSave]}={}) =>
  finalized({row, result, jobs:[{...sourceJob, steps:[...sourceJob.steps, ...extra]}]});
assert.deepEqual(await finalizedRetry(), rawIdentity(lateRow));
assert.equal(await finalizedRetry({row:rawCandidate}), null);
assert.equal(await finalizedRetry({extra:[lateSave]}), null);
assert.equal(await finalizedRetry({extra:[lateAdmission, {...lateSave, started_at:retryAt(120)}]}), null);
assert.equal(await finalizedRetry({extra:[lateAdmission, lateSave, lateSave]}), null);
assert.equal(await finalizedRetry({result:{...retryRun, triggering_actor:{login:'someone-else'}}}), null);
console.log('OK: the successor verifies a later RAW save only through the ordered ordinary readmission.');

const privateHandoff = {
  schemaVersion: 2, kind: 'DMI_RAW_BOOTSTRAP_PRE_DMI_HANDOFF_V2', pairedBaseline,
  boundary: successorBoundary, coverage: bootProof,
};
const privateBytes = Buffer.from(JSON.stringify(privateHandoff));
const privateSha256 = createHash('sha256').update(privateBytes).digest('hex');
const publicHandoff = projectPublicRawRotationProof(privateBytes, privateSha256);
assert.deepEqual(publicHandoff, {
  schemaVersion: 2, kind: 'DMI_RAW_RESTORED_BASELINE_COVERAGE_HANDOFF_V2',
  ...bridgeInputs.run, cacheIdentitySha256: bootProof.cacheIdentitySha256,
  protectedPairSha256: rawRotationPairDigest({...successorBoundary, ...pairedBaseline}),
  privateProofSha256: privateSha256, verifiedCaptureCount: 1,
});
const publicBytes = JSON.stringify(publicHandoff);
for (const privateValue of [successorBoundary.datasetId, successorBoundary.bundleContentSha256,
  successorBoundary.conditionsSha256, successorBoundary.checkpointGenerationSha256,
  bootProof.planSha256, capture.itemId]) assert.ok(!publicBytes.includes(privateValue));
assert.throws(() => projectPublicRawRotationProof(privateBytes, '2'.repeat(64)), /HANDOFF_EVIDENCE_INVALID/);
const invalidPrivateBytes = Buffer.from(JSON.stringify({...privateHandoff,
  coverage: {...bootProof, protectedFiles: 0, unavailableCaptures: 1},
}));
assert.throws(() => projectPublicRawRotationProof(invalidPrivateBytes,
  createHash('sha256').update(invalidPrivateBytes).digest('hex')), /HANDOFF_EVIDENCE_INVALID/);
assert.notEqual(rawRotationPairDigest({...successorBoundary, ...pairedBaseline, sVersion: 48}),
  publicHandoff.protectedPairSha256);
console.log('OK: cross-job RAW evidence contains only the exact run, count and commitments.');

assert.deepEqual(planRawDmiCacheRotation(bootPlan).retire, [rawIdentity(rawCaches[0])]);
assert.deepEqual(planRawDmiCacheRotation({...bootPlan,
  current: {...successor, targetReferenceAt: '2026-09-05T04:00:00.000Z'},
}).retire, [rawIdentity(rawCaches[0])]);
for (const proof of [
  {...bootProof, protectedFiles: 0},
  {...bootProof, unavailableCaptures: 1},
  {...bootProof, cacheIdentitySha256: '3'.repeat(64)},
  {...bootProof, planSha256: '3'.repeat(64)},
  {...bootProof, targetReferenceAt: '2026-09-05T05:00:00Z'},
  {...bootProof, runAttempt: '2'},
  {...bootProof, kind: 'DMI_RESTORED_RAW_OBSERVATION_V2'},
]) {
  assert.deepEqual(planRawDmiCacheRotation({...bootPlan, restoredSuccessor: {receipt:proof, planBytes}}), {
    status: 'HOLD', reason: 'restored-successor-coverage-unverified', retire: [],
  });
}
console.log('OK: an exact restored archive covering the verified successor plan can bootstrap retirement.');

// The receiver binds the wire form to an independently observed next owner;
// neither the JSON nor an object-shaped substitute carries that authority.
const nextScope = {...bridgeInputs.run, runId: String(runId + 5)};
const wire = Buffer.from(JSON.stringify({...publicHandoff, runId: nextScope.runId}));
const guardedB = {...successorBoundary, sourceHead: pairedBaseline.bSourceHead, centralVersion: 31,
  expectedZoneCount: 210, expectedPartCount: 673};
const verifyProducer = async () => {};
const protectedReaders = {
  readProtectedB: async () => guardedB,
  readProtectedSVersion: async () => pairedBaseline.sVersion,
};
const authenticateArgs = {bytes: wire, scope: nextScope, verifyArtifactProducer: verifyProducer, ...protectedReaders};
const authenticated = await authenticateRawRotationHandoff(authenticateArgs);
const legacyWire = Buffer.from(JSON.stringify({
  ...publicHandoff, runId: nextScope.runId, schemaVersion: 1, kind: 'DMI_RAW_RESTORED_COVERAGE_HANDOFF_V1',
}));
await assert.rejects(authenticateRawRotationHandoff({...authenticateArgs, bytes: legacyWire}), /HANDOFF_EVIDENCE_INVALID/);
assert.ok(isAuthenticatedRawRotationHandoff(authenticated));
assert.equal(isAuthenticatedRawRotationHandoff({...authenticated}), false);
await assert.rejects(authenticateRawRotationHandoff({...authenticateArgs,
  readProtectedSVersion: async () => pairedBaseline.sVersion + 1}), /HANDOFF_EVIDENCE_INVALID/);
await assert.rejects(authenticateRawRotationHandoff({...authenticateArgs,
  scope: {...nextScope, targetReferenceAt: '2026-09-05T05:00:00Z'}}), /HANDOFF_EVIDENCE_INVALID/);
await assert.rejects(authenticateRawRotationHandoff({...authenticateArgs,
  verifyArtifactProducer: async () => {throw new Error('handoff producer unproved');}}), /producer unproved/);
const attestedPlan = {...bootPlan, current: {...successor, runId: nextScope.runId, boundary: authenticated.boundary},
  restoredSuccessor: authenticated};
assert.deepEqual(planRawDmiCacheRotation(attestedPlan).retire, [rawIdentity(rawCaches[0])]);
assert.equal(planRawDmiCacheRotation({...attestedPlan, restoredSuccessor: {...authenticated}}).status, 'HOLD');
const liveOwner = {...productionOwner, id: Number(nextScope.runId)};
const sourceRuns = Object.fromEntries(rawCaches.map(row => {
  const sourceId = Number(row.key.split('-').at(-2));
  return [sourceId, {row, run: {...liveOwner, id: sourceId, status: 'completed', conclusion: 'success'}}];
}));
const apiRoot = '/repos/' + productionRepo;
function rotationApi(owner, readRows, otherRuns = []) {
  return async route => {
    const rows = readRows();
    if (route === apiRoot + '/git/ref/heads/main') return main;
    if (route.includes('/actions/caches?')) return {total_count: rows.length, actions_caches: rows};
    if (route.endsWith('/actions/cache/usage')) return {active_caches_count: rows.length, active_caches_size_in_bytes: 0};
    if (route.includes('/actions/runs?status=')) {
      const status = new URL('https://api.github.com' + route).searchParams.get('status');
      const workflow_runs = [owner, ...otherRuns].filter(run => run.status === status);
      return {total_count: workflow_runs.length, workflow_runs};
    }
    const match = route.match(/\/actions\/runs\/(\d+)\/attempts\/1(\/jobs\?per_page=100)?$/);
    assert.ok(match, route);
    if (!match[2] && Number(match[1]) === owner.id) return owner;
    const source = sourceRuns[match[1]];
    assert.ok(source);
    if (!match[2]) return source.run;
    return {total_count: 1, jobs: [{...sourceJob, run_id: source.run.id,
      steps: [
        step(DMI_PRODUCER_STEP, source.row.created_at, source.row.created_at, 'success', 113),
        step('Save progressed DMI GRIB download cache', source.row.created_at, source.row.created_at, 'success', 117),
      ],
    }]};
  };
}
for (const uncertainSecond of [false, true]) {
  let rows = [...rawCaches, {...otherRefCache, size_in_bytes: 1024}];
  const removed = [];
  const choice = await closeRawCacheOverlapFromHandoff({
    ...authenticateArgs, githubToken: 'synthetic-token',
    getJson: rotationApi(liveOwner, () => rows),
    request: async url => {
      const cacheId = Number(url.split('/').at(-1));
      removed.push(cacheId);
      rows = rows.filter(row => row.id !== cacheId);
      if (uncertainSecond && removed.length === 2) throw new Error('synthetic uncertain transport');
      return acknowledged();
    },
  });
  assert.deepEqual(removed, rawCaches.slice(0, 2).map(row => row.id));
  assert.equal(choice.status, uncertainSecond ? 'HOLD' : 'READY');
  assert.equal(choice.retiredCount, uncertainSecond ? 1 : 2);
}
console.log('OK: the exact handoff and live paired versions govern both initial RAW retirements.');

{
  // The actual pre-DMI entry has three copies. Losing the response after one
  // DELETE is safe only when both full readbacks confirm the expected two.
  let rows = rawCaches.slice(-3);
  const removed = [];
  const choice = await closeRawCacheOverlapFromHandoff({
    ...authenticateArgs, githubToken: 'synthetic-token',
    getJson: rotationApi(liveOwner, () => rows),
    request: async url => {
      const cacheId = Number(url.split('/').at(-1));
      removed.push(cacheId);
      rows = rows.filter(row => row.id !== cacheId);
      throw new Error('synthetic uncertain transport');
    },
  });
  assert.deepEqual(removed, [rawCaches.at(-3).id]);
  assert.deepEqual(choice, {status: 'READY', reason: 'two-verified-raw-caches', retiredCount: 0});
  assert.deepEqual(rows, rawCaches.slice(-2));
}

const existingPair = rawCaches.slice(-2);
for (const observed of [existingPair,rawCaches.slice(-3),[existingPair[1]]]) {
  let stock=existingPair;
  let producerChecks=0;
  const decision=await confirmRestoredRawRotationPair({
    ...authenticateArgs,
    getJson:rotationApi(liveOwner,()=>stock),
    verifyArtifactProducer:async()=>{
      if(++producerChecks===2)stock=observed;
    },
  });
  assert.equal(decision.status,observed===existingPair?'READY':'HOLD');
  assert.equal(decision.retiredCount,0);
}
const stillNeedsRetirement=await confirmRestoredRawRotationPair({
  ...authenticateArgs, getJson:rotationApi(liveOwner,()=>rawCaches),
});
assert.equal(stillNeedsRetirement.reason,'raw-cache-retirement-required');
assert.equal(stillNeedsRetirement.retiredCount,0);

// On the normal route an interrupted save is considered only for its exact
// cache. New readback is offered only for the already authenticated local
// coverage proof; the other keeper can use only its existing receipt.
for (const missing of existingPair) {
  const normalApi = rotationApi(liveOwner, () => existingPair);
  const interruptedSource = missing.key.split('-').at(-2);
  const getJson = async route => route.endsWith(`/runs/${interruptedSource}/attempts/1/jobs?per_page=100`)
    ? {total_count: 0, jobs: []} : normalApi(route);
  const confirmation = await confirmRestoredRawRotationPair({...authenticateArgs, getJson});
  assert.equal(confirmation.reason, 'the-newest-two-raw-saves-are-unconfirmed');

  const keepExact = async (cache, localCoverage) => {
    assert.equal(cache.id, missing.id);
    assert.equal(localCoverage?.runId, cache === existingPair[1] || cache.id === existingPair[1].id
      ? nextScope.runId : undefined);
    return rawIdentity(cache);
  };
  const recovered = await confirmRestoredRawRotationPair({
    ...authenticateArgs, getJson, readRecoveredRawCache: keepExact,
  });
  assert.equal(recovered.status, 'READY');
  assert.equal(recovered.retiredCount, 0);

  const wrongVersion = await confirmRestoredRawRotationPair({
    ...authenticateArgs, getJson,
    readRecoveredRawCache: async cache => ({...rawIdentity(cache), version: 'e'.repeat(64)}),
  });
  assert.equal(wrongVersion.reason, 'the-newest-two-raw-saves-are-unconfirmed');
}

const savedScope = {...nextScope, runId: String(sourceRunId)};
const savedB = {...guardedB, sourceHead: savedScope.sourceHead, productionReferenceAt: savedScope.targetReferenceAt};
const savedReceipt = {
  schemaVersion: 1, kind: 'DMI_RAW_SAVED_COVERAGE_HANDOFF_V1', ...savedScope,
  savedCacheId: rawCandidate.id, inventorySha256: 'a'.repeat(64), capturePlanSha256: 'b'.repeat(64),
  protectedPairSha256: rawRotationPairDigest({...savedB, bSourceHead: savedB.sourceHead,
    bVersion: savedB.centralVersion, sVersion: pairedBaseline.sVersion}),
  verifiedCaptureCount: 0,
};
const authenticateSaved = (changes = {}, evidence = {}) => authenticateSavedRawRotationHandoff({
  ...authenticateArgs, scope: savedScope, bytes: Buffer.from(JSON.stringify({...savedReceipt, ...changes})),
  readProtectedB: async () => savedB, ...evidence,
});
await assert.rejects(authenticateSaved({}, {readProtectedB: async () => guardedB}), /HANDOFF_EVIDENCE_INVALID/);
await assert.rejects(authenticateSaved({}, {readProtectedSVersion: async () => pairedBaseline.sVersion + 1}),
  /HANDOFF_EVIDENCE_INVALID/);
await assert.rejects(authenticateSaved({inventorySha256: ''}), /HANDOFF_EVIDENCE_INVALID/);
const savedRows = rawCaches.slice(1);
const savedStock = snapshot(savedRows);
const evaluateSaved = async (receipt, protection = savedStock.protection) => {
  const restoredSuccessor = await authenticateSaved(receipt);
  return planRawDmiCacheRotation({
    ...bootPlan, before: {...savedStock, protection}, after: {...savedStock, protection},
    current: {...savedScope, boundary: restoredSuccessor.boundary, requiredCaptures: 0},
    restoredSuccessor,
  });
};
assert.deepEqual((await evaluateSaved()).retire, [rawIdentity(savedRows[0])]);
assert.equal((await evaluateSaved({savedCacheId: savedRows[0].id})).status, 'HOLD');
assert.equal((await evaluateSaved({}, {complete: true, caches: [rawIdentity(savedRows[0])]})).status, 'HOLD');
console.log('OK: same-run retirement requires the exact newly saved archive and preserves any pinned third copy.');

const savingOwner = {...productionOwner, id: sourceRunId};
const queuedReader = {...savingOwner, id: savingOwner.id + 81, status: 'queued'};
for (const {count, otherRuns, status, retire, lostAck = false} of [
  {count: 2, otherRuns: [queuedReader], status: 'READY', retire: false},
  {count: 3, otherRuns: [], status: 'READY', retire: true},
  {count: 3, otherRuns: [], status: 'READY', retire: true, lostAck: true},
  {count: 3, otherRuns: [queuedReader], status: 'HOLD', retire: false},
  {count: 4, otherRuns: [], status: 'HOLD', retire: false},
]) {
  let rows = rawCaches.slice(-count);
  const removed = [];
  const outcome = await closeRawCacheOverlapFromHandoff({
    ...authenticateArgs, scope: savedScope, bytes: Buffer.from(JSON.stringify(savedReceipt)),
    readProtectedB: async () => savedB, githubToken: 'synthetic-token', savedCoverage: true,
    getJson: rotationApi(savingOwner, () => rows, otherRuns),
    request: async url => {
      const cacheId = Number(url.split('/').at(-1));
      removed.push(cacheId);
      rows = rows.filter(row => row.id !== cacheId);
      if (lostAck) return lostAcknowledgement();
      return acknowledged();
    },
  });
  assert.equal(outcome.status, status);
  assert.equal(outcome.retiredCount, retire && !lostAck ? 1 : 0);
  assert.deepEqual(removed, retire ? [savedRows[0].id] : []);
  assert.equal(rows.length, retire ? 2 : count);
}
console.log('OK: verified two-copy stock needs no write, while a possible reader holds actual retirement.');

const confirmed = projectRawRotationDecision(nextScope, privateSha256, {status: 'READY', retiredCount: 2});
assert.deepEqual(requireRawRotationDecision(Buffer.from(JSON.stringify(confirmed)), nextScope, privateSha256), confirmed);
const authenticatedHold = projectRawRotationDecision(nextScope, privateSha256, {status: 'HOLD', retiredCount: 0});
assert.throws(() => requireRawRotationDecision(
  Buffer.from(JSON.stringify(authenticatedHold)), nextScope, privateSha256), /RAW_ROTATION_DECISION_HELD/);
for (const change of [{sourceHead: '2'.repeat(40)}, {runAttempt: '2'}, {retiredCount: 3},
  {privateProofSha256: '3'.repeat(64)}, {datasetId: successorBoundary.datasetId}]) {
  assert.throws(() => requireRawRotationDecision(
    Buffer.from(JSON.stringify({...confirmed, ...change})), nextScope, privateSha256), /HANDOFF_EVIDENCE_INVALID/);
}
console.log('OK: only the same-run positive confirmation releases the waiting acquisition.');

// The actual hosted Linux source run also exercises the native physical reader.
if (process.platform === 'linux') {
  const proof = spawnSync('python3', ['-B', 'scripts/test-prove-restored-raw-successor.py'], {
    encoding: 'utf8', timeout: 20_000, maxBuffer: 16 * 1024,
  });
  assert.equal(proof.error, undefined);
  assert.equal(proof.status, 0, proof.stderr);
  assert.match(proof.stderr, /^Ran [1-9]\d* tests? in /m);
}
