import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import {calculateRawCacheUploadBudget, planRawCacheUpload, planRawCacheReadmission, planCompactProgressUpload, planCompactProgressReadback, readGithubActionsCacheStock} from './lib/github-actions-cache-stock.mjs';

import {projectRawCacheStock} from './observe-github-raw-cache-stock.mjs';
import {hasExplicitCompactProgressPin, projectCompactProgressPreservation, proveCompactProgressProducer, retireVerifiedCompactProgress} from './lib/verified-compact-progress-rotation.mjs';
import {closeWeatherCacheCopies} from './retire-verified-raw-caches.mjs';
import {LEGACY_COMPACT_PROGRESS_CACHE_ID, LEGACY_COMPACT_PROGRESS_CIPHER_BYTES, LEGACY_COMPACT_PROGRESS_KEY}
  from './lib/legacy-compact-weather-progress.mjs';

const repo = 'example/RavRadar';
const cache = (id, size, ref = 'refs/heads/main') => ({
  id, key: `family-cache-${id}`, ref, size_in_bytes: size, version: 'a'.repeat(64),
  created_at: '2026-11-19T01:35:35.900598Z',
  last_accessed_at: '2026-11-19T01:35:35.900598Z',
});
function reader(snapshots, reportedBytes, reportedCount = snapshots[0].length) {
  let snapshot = 0;
  return async path => {
    if (path === `/repos/${repo}/actions/cache/usage`) {
      snapshot += 1;
      return {active_caches_size_in_bytes: reportedBytes, active_caches_count: reportedCount};
    }
    const uri = new URL(path, 'https://example.invalid');
    assert.equal(uri.pathname, `/repos/${repo}/actions/caches`);
    assert.equal(uri.searchParams.has('ref'), false);
    const begin = (Number(uri.searchParams.get('page')) - 1) * 100;
    const all = snapshots[snapshot];
    return {total_count: all.length, actions_caches: all.slice(begin, begin + 100)};
  };
}

test('all refs and pages count even when the usage meter is delayed by an upload', async () => {
  const rows = Array.from({length: 101}, (_, index) => cache(index + 1, 1, 'refs/pull/961/merge'));
  rows.push(cache(102, 11_476_126_497));
  const after = rows.map(row => ({...row, last_accessed_at: '2026-11-19T01:49:59Z'}));
  const stock = await readGithubActionsCacheStock(repo, reader([rows, after], 8_493_005_728));
  assert.equal(stock.inventory.total_count, 102);
  assert.equal(stock.inventoryBytes, 11_476_126_598);
  assert.equal(calculateRawCacheUploadBudget(stock, 500_000_000).rawUploadBudgetBytes, 0);
});

test('two measured snapshots leave room for the last measured RAW size and a reserved overlap', async () => {
  const rows = [cache(1, 2_599_638_595), cache(2, 2_983_120_870), cache(3, 336_800_176, 'refs/heads/testing')];
  const id = reader([rows, rows], 5_919_559_641);
  const stock = await readGithubActionsCacheStock(repo, id);
  const budget = calculateRawCacheUploadBudget(stock, 500_000_000);
  assert.deepEqual(budget, {accountedBytes: 5_919_559_641, concurrentSaveReserveBytes: 500_000_000, rawUploadBudgetBytes: 3_580_440_359});
  const delayedDeletion = await readGithubActionsCacheStock(repo, reader([rows, rows], 11_476_126_598));
  assert.equal(calculateRawCacheUploadBudget(delayedDeletion, 500_000_000).rawUploadBudgetBytes, 0);
});

test('creation, removal, or recompression between reads stops admission even when the count is unchanged', async () => {
  const rows = [cache(1, 100), cache(2, 200)];
  for (const next of [[cache(1, 100), cache(3, 200)], [cache(1, 99), cache(2, 201)], [cache(1, 100)]]) {
    await assert.rejects(() => readGithubActionsCacheStock(repo, reader([rows, next], 300)), /INVENTORY_CHANGED/);
  }
});

test('partial lists, duplicate IDs and zero-byte in-flight entries give no budget', async () => {
  for (const [value, error] of [
    [{total_count: 2, actions_caches: [cache(1, 1)]}, /INVENTORY_INCOMPLETE/],
    [{total_count: 2, actions_caches: [cache(1, 1), cache(1, 1)]}, /INVENTORY_ROW_UNPROVED/],
    [{total_count: 1, actions_caches: [cache(1, 0)]}, /INVENTORY_ROW_UNPROVED/],
  ]) {
    await assert.rejects(() => readGithubActionsCacheStock(repo, async () => value), error);
  }
});

test('the job reports a size only after its exact normal archive is present', async () => {
  const expectedKey = 'dmi-grib-v4-Linux-2026-W47-44428287050-1';
  const before = cache(11, 3_000_000_000, 'refs/heads/main');
  const rows = [{ ...before, key: 'dmi-grib-v3-Linux-old' },
    { ...cache(12, 3_000_000_000), key: expectedKey },
    cache(13, 500_000_000, 'refs/pull/961/merge')];
  const stock = await readGithubActionsCacheStock(repo, reader([rows, rows], 3_500_000_000));
  assert.deepEqual(projectRawCacheStock(stock, expectedKey), {
    schemaVersion: 1, kind: 'RAW_CACHE_STOCK_OBSERVATION',
    rawCopies: 2, canonicalMainRawCopies: 1, totalCacheEntries: 3,
    listedBytes: 6_500_000_000, usageMeterBytes: 3_500_000_000,
    accountedBytes: 6_500_000_000, unreservedFreeBytes: 3_500_000_000, savedBytes: 3_000_000_000,
  });
  assert.throws(() => projectRawCacheStock(stock, expectedKey.replace(/-1$/, '-2')), /SAVE_UNAVAILABLE/);
  const duplicate = [...rows, { ...rows[1], id: 14, version: 'c'.repeat(64) }];
  const unavailable = await readGithubActionsCacheStock(repo, reader([duplicate, duplicate], 3_500_000_000));
  assert.throws(() => projectRawCacheStock(unavailable, expectedKey), /SAVE_UNAVAILABLE/);
});

const rawKey = run => 'dmi-grib-v4-Linux-2026-W47-' + run + '-1';
const rawCache = (id, size) => ({...cache(id, size), key: rawKey(id)});
const stockForPlan = async (rows, reportedBytes = rows.reduce((sum, row) => sum + row.size_in_bytes, 0),
    reportedCount = rows.length) => readGithubActionsCacheStock(repo, reader([rows, rows], reportedBytes, reportedCount));

test('a new copy gets only the budget remaining after two RAW copies, all other refs, and the reserve', async () => {
  const rows = [rawCache(1, 2_599_638_595), rawCache(2, 2_983_120_870), cache(3, 336_806_586, 'refs/heads/testing')];
  // The live repository had a stale lower entry count with equal bytes.
  const stock = await stockForPlan(rows, 5_919_566_051, 2);
  assert.deepEqual(planRawCacheUpload(stock, rawKey(4), 500_000_000), {
    status: 'ADMIT', rawCopies: 2, accountedBytes: 5_919_566_051,
    concurrentSaveReserveBytes: 500_000_000, rawUploadBudgetBytes: 3_580_433_949,
  });
});

test('a fourth RAW cache is refused despite measured storage headroom', async () => {
  const stock = await stockForPlan([rawCache(1, 1_000), rawCache(2, 2_000), rawCache(3, 3_000)]);
  const plan = planRawCacheUpload(stock, rawKey(4), 500_000_000);
  assert.equal(plan.status, 'HOLD');
  assert.equal(plan.reason, 'previous-raw-rotation-incomplete');
  assert.equal(Object.hasOwn(plan, 'rawUploadBudgetBytes'), false);
});

test('a late RAW allowance requires both original copies and recovered room under the same reserve', async () => {
  const rows = [rawCache(1, 2_500_000_000), rawCache(2, 2_600_000_000), cache(3, 889_727_081)];
  const initial = await stockForPlan(rows, 8_457_378_981);
  const previous = planRawCacheUpload(initial, rawKey(4), 1_000_000_000);
  assert.equal(previous.rawUploadBudgetBytes, 542_621_019);
  const retry = stock => planRawCacheReadmission(stock, rawKey(4), 1_000_000_000, previous.rawUploadBudgetBytes, '1,2');
  assert.equal(retry(initial).reason, 'capacity-not-recovered');
  const fresh = retry(await stockForPlan(rows));
  assert.equal(fresh.status, 'ADMIT');
  assert.equal(fresh.rawUploadBudgetBytes, 3_010_272_919);
  assert.equal(retry(await stockForPlan([rows[0], rawCache(5, 2_600_000_000), rows[2]])).reason, 'raw-pair-changed');
  assert.equal(retry(await stockForPlan([...rows, rawCache(4, 1000)])).reason, 'requested-raw-copy-already-present');
});

test('no allowance is emitted with mixed RAW, unknown counts, reused identity or inadequate byte room', async () => {
  const first = rawCache(1, 1_000);
  const cases = [
    [[first, {...rawCache(2, 2_000), ref: 'refs/heads/testing'}], 3_000, 2, rawKey(4), 'raw-identity-unconfirmed'],
    [[first, {...rawCache(2, 2_000), version: 'b'.repeat(64)}], 3_000, 2, rawKey(4), 'raw-identity-unconfirmed'],
    [[first, {...rawCache(2, 2_000), key: first.key}], 3_000, 2, rawKey(4), 'raw-identity-unconfirmed'],
    [[first], 1_000, 2, rawKey(4), 'stock-count-unconfirmed'],
    [[first], 1_000, 1, first.key, 'requested-raw-copy-already-present'],
    [[first], 9_499_999_000, 1, rawKey(4), 'insufficient-cache-capacity'],
  ];
  for (const [rows, reportedBytes, reportedCount, key, reason] of cases) {
    const plan = planRawCacheUpload(await stockForPlan(rows, reportedBytes, reportedCount), key, 500_000_000);
    assert.equal(plan.status, 'HOLD');
    assert.equal(plan.reason, reason);
    assert.equal(Object.hasOwn(plan, 'rawUploadBudgetBytes'), false);
  }
});

test('compact progress admission uses fresh repository stock and keeps at most two copies', async () => {
  const prefix = 'weather-private-progress-encrypted-v3-Linux-main-';
  const first = {...cache(1, 200_000_000), key: prefix + '140-1'};
  const second = {...cache(2, 300_000_000), key: prefix + '141-1'};
  const reserve = 1_000_000_000;
  const key = prefix + '142-1';
  assert.equal(planCompactProgressUpload(await stockForPlan([first], 8_900_000_000), key, reserve).status, 'ADMIT');
  assert.equal(planCompactProgressUpload(await stockForPlan([first], 9_010_000_000), key, reserve).reason, 'insufficient-cache-capacity');
  assert.equal(planCompactProgressUpload(await stockForPlan([first, second]), key, reserve).reason, 'previous-progress-rotation-incomplete');
  assert.equal(planCompactProgressUpload(await stockForPlan([first]), first.key, reserve).reason, 'requested-progress-copy-already-present');
  const ambiguous = await stockForPlan([first, second]);
  assert.equal(planCompactProgressReadback(ambiguous).reason, 'progress-order-unproved');
  const newer = {...second, created_at: '2026-11-20T01:00:00.000Z'};
  const legacy = {...cache(22, 100), key: 'weather-private-progress-encrypted-v2-Linux-main-121-1'};
  const actual = await stockForPlan([newer, rawCache(11, 30), legacy, first]);
  const read = planCompactProgressReadback(actual);
  assert.equal(read.status, 'READ_EXACT');
  assert.deepEqual([read.older.id, read.older.key, read.older.archiveBytes], [first.id, first.key, first.size_in_bytes]);
  assert.deepEqual([read.keeper.id, read.keeper.key, read.keeper.version], [second.id, second.key, second.version]);
  assert.equal(planCompactProgressReadback(await stockForPlan([first, newer], 500_000_000, 3)).reason, 'stock-count-unconfirmed');
  const foreign = {...first, ref: 'refs/heads/other'};
  assert.equal(planCompactProgressUpload(await stockForPlan([foreign]), key, reserve).reason, 'progress-identity-unconfirmed');
});

test('RAW retirement follows a settled compact deletion or an explicit pre-write hold', async () => {
  for (const example of [
    { compact: { status: 'RETIRED' }, rawAllowed: true },
    { compact: { status: 'ABSENCE_VERIFIED' }, rawAllowed: true },
    { compact: { status: 'HOLD', writeOutcome: 'not-sent' }, rawAllowed: true },
    { compact: { status: 'HOLD', writeOutcome: 'unknown' }, rawAllowed: false },
    { compact: { status: 'HOLD' }, rawAllowed: false },
    { compact: new Error('synthetic ambiguous operation'), rawAllowed: false },
  ]) {
    const calls = [];
    const result = await closeWeatherCacheCopies({
      closeCompact: async () => {
        calls.push('compact');
        if (example.compact instanceof Error) throw example.compact;
        return example.compact;
      },
      closeRaw: async () => {
        calls.push('raw');
        return { status: 'READY' };
      },
    });
    assert.deepEqual(calls, example.rawAllowed ? ['compact', 'raw'] : ['compact']);
    assert.equal(result.status, example.rawAllowed ? 'READY' : 'HOLD');
    if (!example.rawAllowed) assert.equal(result.reason, 'compact-progress-delete-outcome-unconfirmed');
  }
});

test('compact retirement rechecks a reader hold once after the verified raw pair is ready', async () => {
  const pending = { status: 'HOLD', reason: 'possible-progress-reader-active-or-queued', writeOutcome: 'not-sent' };
  const ready = { status: 'READY', retiredCount: 1 };
  for (const { raw, finalCompact, expected } of [
    { raw: ready, finalCompact: { status: 'RETIRED' }, expected: ready },
    { raw: ready, finalCompact: pending, expected: ready },
    { raw: ready, finalCompact: { status: 'HOLD', writeOutcome: 'unknown' },
      expected: { status: 'HOLD', reason: 'compact-progress-delete-outcome-unconfirmed', retiredCount: 1 } },
    { raw: pending, expected: pending },
  ]) {
    const calls = [];
    const result = await closeWeatherCacheCopies({
      closeCompact: async () => { calls.push('compact'); return calls.length === 1 ? pending : finalCompact; },
      closeRaw: async () => { calls.push('raw'); return raw; },
    });
    assert.deepEqual(result, expected);
    assert.deepEqual(calls, raw === ready ? ['compact', 'raw', 'compact'] : ['compact', 'raw']);
  }
});

test('compact retirement needs preserved bytes and one verified deletion while RAW overlap remains', async () => {
  const prefix = 'weather-private-progress-encrypted-v3-Linux-main-';
  const older = {...cache(1, 40_000), key: prefix + '140-1'};
  const keeper = {...cache(2, 99_000), key: prefix + '141-2', created_at: '2026-11-20T01:00:00.000Z'};
  const legacy = {...cache(3, 100), key: 'weather-private-progress-encrypted-v2-Linux-main-121-1'};
  const rawOverlap = [rawCache(11, 25), rawCache(12, 26), rawCache(13, 27)];
  const initial = await stockForPlan([older, keeper, legacy, ...rawOverlap]);
  const final = await stockForPlan([keeper, legacy, ...rawOverlap]);
  const plan = planCompactProgressReadback(initial);
  const scope = {runId: '142', runAttempt: '1', sourceHead: 'a'.repeat(40), targetReferenceAt: '2026-11-27T18:00:00Z'};
  const pairSha256 = 'b'.repeat(64);
  const comparison = {snapshotKey: older.key, originalBaselineBundle: 'c'.repeat(64), cipherBytes: 39_000,
    cipherSha256: 'd'.repeat(64), members: 3, identical: 3, different: 0, absent: 0};
  const project = details => projectCompactProgressPreservation({scope, plan, pairSha256, comparison: details});
  assert.equal(project({...comparison, identical: 2, absent: 1}), null);
  assert.equal(project({...comparison, snapshotKey: keeper.key}), null);
  const receipt = project(comparison);
  const cases = [
    {result: 'RETIRED', acknowledged: true, disappears: true, writes: 1},
    {result: 'ABSENCE_VERIFIED', acknowledged: false, disappears: true, writes: 1},
    {result: 'HOLD', acknowledged: false, disappears: false, writes: 1},
    {result: 'HOLD', activeReader: true, writes: 0},
    {result: 'HOLD', movedStock: true, writes: 0},
    {result: 'HOLD', wrongPair: true, writes: 0},
    {result: 'HOLD', unavailableStock: true, writes: 0},
  ];
  for (const example of cases) {
    let writes = 0, owners = 0;
    const result = await retireVerifiedCompactProgress({ receipt, scope,
      pairSha256: example.wrongPair ? 'e'.repeat(64) : pairSha256, githubToken: 'synthetic',
      readStock: async () => {
        if (example.unavailableStock) throw new Error('synthetic unavailable stock');
        return (example.movedStock || (writes && example.disappears)) ? final : initial;
      },
      verifyOwner: async () => { owners += 1; },
      readActivity: async () => ({status: example.activeReader ? 'HOLD' : 'CLEAR'}),
      request: async (uri, options) => {
        assert.equal(owners, 1);
        assert.equal(uri, 'https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/caches/1');
        assert.equal(options.method, 'DELETE');
        writes += 1;
        if (!example.acknowledged) throw Error('synthetic lost reply');
        return {status: 204, redirected: false};
      },
    });
    assert.equal(result.status, example.result);
    if (result.status === 'HOLD') assert.equal(result.writeOutcome, example.writes ? 'unknown' : 'not-sent');
    assert.equal(writes, example.writes);
    if (writes) assert.equal(owners, 2);
  }
});

test('a proved newer duplicate leaves the older unproved copy and restores one upload slot', async () => {
  const prefix = 'weather-private-progress-encrypted-v3-Linux-main-';
  const older = {...cache(1, 200_000_000), key: prefix + '140-1'};
  const newer = {...cache(2, 190_000_000), key: prefix + '141-1', created_at: '2026-11-20T01:00:10Z'};
  const initial = await stockForPlan([older, newer]);
  const final = await stockForPlan([older]);
  const plan = planCompactProgressReadback(initial);
  const scope = {runId: '142', runAttempt: '1', sourceHead: 'a'.repeat(40), targetReferenceAt: '2026-11-27T18:00:00Z'};
  const pairSha256 = 'b'.repeat(64);
  const comparison = {snapshotKey: newer.key, originalBaselineBundle: 'c'.repeat(64), cipherBytes: 189_000_000,
    cipherSha256: 'd'.repeat(64), members: 7877, identical: 7877, different: 0, absent: 0};
  const project = details => projectCompactProgressPreservation({scope, plan, pairSha256, comparison: details, retireNewer: true});
  assert.equal(project({...comparison, identical: 7876, different: 1}), null);
  assert.equal(project({...comparison, snapshotKey: older.key}), null);
  const receipt = project(comparison);
  assert.equal(receipt.newerSnapshotKey, newer.key);
  assert.equal(planCompactProgressUpload(initial, prefix + '142-1', 1_000_000_000).status, 'HOLD');
  const repository = {full_name: 'jakobjorgensen82-commits/RavRadar'};
  const run = {path: '.github/workflows/run-current-weather-once.yml', id: 141, run_attempt: 1,
    event: 'workflow_dispatch', head_branch: 'main', head_sha: scope.sourceHead, repository, head_repository: repository};
  const wrongKey = await retireVerifiedCompactProgress({receipt: {...receipt, newerSnapshotKey: older.key}, scope,
    pairSha256, githubToken: 'synthetic', getJson: async () => assert.fail(), request: async () => assert.fail()});
  assert.equal(wrongKey.reason, 'newer-progress-producer-unproved');
  for (const terminal of [true, false]) {
    const step = {name: terminal ? 'Upload the physically closed terminal encrypted weather stage'
      : 'Save only the authenticated encrypted private weather snapshot', status: 'completed', conclusion: 'success',
    number: 167, started_at: '2026-11-20T01:00:00Z', completed_at: '2026-11-20T01:00:12Z'};
    const job = {name: 'Build and prepare weather production through reusable workflow / build-and-prepare',
      run_id: 141, run_attempt: 1, head_sha: scope.sourceHead, head_branch: 'main', steps: [step]};
    const writes = [];
    const result = await retireVerifiedCompactProgress({receipt, scope, pairSha256, githubToken: 'synthetic',
      getJson: async route => route.endsWith('/jobs?per_page=100') ? {total_count: 1, jobs: [job]} : run,
      readStock: async () => writes.length ? final : initial,
      verifyOwner: async () => {}, readActivity: async () => ({status: 'CLEAR'}),
      request: async uri => {
        writes.push(uri);
        return {status: 204, redirected: false};
      },
    });
    if (terminal) {
      assert.equal(result.reason, 'newer-progress-producer-unproved');
      assert.deepEqual(writes, []);
    } else {
      assert.deepEqual(result, {status: 'RETIRED', cacheId: newer.id});
      assert.deepEqual(writes, ['https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/caches/2']);
      assert.equal(planCompactProgressUpload(final, prefix + '142-1', 1_000_000_000).status, 'ADMIT');
    }
  }
});

test('a superseded ordinary checkpoint can retire only after both protected baselines and recovery pins are checked', async () => {
  const prefix = 'weather-private-progress-encrypted-v3-Linux-main-';
  const older = {...cache(1, 200_000_000), key: prefix + '140-1'};
  const newer = {...cache(2, 190_000_000), key: prefix + '141-1', created_at: '2026-11-25T01:00:00Z'};
  const initial = await stockForPlan([older, newer]);
  const final = await stockForPlan([newer]);
  const plan = planCompactProgressReadback(initial);
  const scope = {runId: '142', runAttempt: '1', sourceHead: 'a'.repeat(40), targetReferenceAt: '2026-11-27T18:00:00Z'};
  const pairSha256 = 'b'.repeat(64), currentBundleContentSha256 = 'c'.repeat(64);
  const protectedPrevious = {datasetId: 'previous-test', productionReferenceAt: '2026-11-25T00:00:00Z',
    bundleContentSha256: 'd'.repeat(64)};
  const comparison = {snapshotKey: older.key, originalBaselineBundle: 'e'.repeat(64), cipherBytes: 195_000_000,
    cipherSha256: 'f'.repeat(64), members: 3, identical: 2, different: 0, absent: 1};
  const input = {scope, plan, pairSha256, comparison, currentBundleContentSha256, protectedPrevious};
  const receipt = projectCompactProgressPreservation(input);
  assert.equal(receipt.kind, 'COMPACT_WEATHER_PROGRESS_SUPERSEDED');
  assert.equal(receipt.newerSnapshotKey, undefined);
  assert.equal(receipt.obsoleteBaseline.originalBundleContentSha256, comparison.originalBaselineBundle);
  assert.deepEqual(receipt.obsoleteBaseline.protectedPrevious, protectedPrevious);
  assert.equal(projectCompactProgressPreservation({...input, protectedPrevious: undefined}), null);
  assert.equal(projectCompactProgressPreservation({...input, protectedPrevious: {
    ...protectedPrevious, productionReferenceAt: older.created_at,
  }}), null);
  for (const workingBaseline of [currentBundleContentSha256, protectedPrevious.bundleContentSha256]) {
    assert.equal(projectCompactProgressPreservation({...input, comparison: {
      ...comparison, originalBaselineBundle: workingBaseline,
    }}), null);
  }

  const repository = {full_name: 'jakobjorgensen82-commits/RavRadar'};
  const actor = {login: 'github-actions[bot]'};
  const run = {path: '.github/workflows/run-current-weather-once.yml', id: 140, run_attempt: 1,
    event: 'workflow_dispatch', head_branch: 'main', head_sha: scope.sourceHead, repository, head_repository: repository,
    status: 'completed', conclusion: 'failure', actor, triggering_actor: actor};
  const upload = {name: 'Upload the physically closed terminal encrypted weather stage', status: 'completed',
    conclusion: 'success', number: 167, started_at: '2026-11-19T01:35:35Z', completed_at: '2026-11-19T01:35:37Z'};
  const job = {name: 'Build and prepare weather production through reusable workflow / build-and-prepare',
    run_id: 140, run_attempt: 1, head_sha: scope.sourceHead, head_branch: 'main', steps: [upload]};
  for (const scenario of ['allowed', 'other-current', 'changed-previous', 'explicit-pin', 'reader', 'moved-stock', 'manual', 'unfinished']) {
    let checkedPrevious = false;
    const writes = [];
    const result = await retireVerifiedCompactProgress({receipt, scope, pairSha256, githubToken: 'synthetic',
      currentBundleContentSha256: scenario === 'other-current' ? '1'.repeat(64) : currentBundleContentSha256,
      getJson: async route => route.endsWith('/jobs?per_page=100') ? {total_count: 1, jobs: [job]}
        : scenario === 'manual' ? {...run, triggering_actor: {login: 'explicit-operator'}}
        : scenario === 'unfinished' ? {...run, status: 'in_progress'} : run,
      readStock: async () => writes.length || scenario === 'moved-stock' ? final : initial,
      readActivity: async () => ({status: scenario === 'reader' ? 'HOLD' : 'CLEAR'}),
      verifyOwner: async () => {},
      verifyObsoleteBaseline: async (copy, previous) => {
        assert.equal(copy.key, older.key);
        assert.deepEqual(previous, protectedPrevious);
        if (scenario === 'changed-previous' || scenario === 'explicit-pin') throw Error('synthetic hold');
        checkedPrevious = true;
      },
      request: async uri => {
        assert.equal(checkedPrevious, true);
        writes.push(uri);
        return {status: 204, redirected: false};
      },
    });
    if (scenario === 'allowed') {
      assert.deepEqual(result, {status: 'RETIRED', cacheId: older.id});
      assert.deepEqual(writes, ['https://api.github.com/repos/jakobjorgensen82-commits/RavRadar/actions/caches/1']);
      assert.equal(planCompactProgressUpload(final, prefix + '142-1', 1_000_000_000).status, 'ADMIT');
    } else {
      assert.equal(result.status, 'HOLD', scenario);
      assert.equal(result.writeOutcome, 'not-sent', scenario);
      assert.deepEqual(writes, [], scenario);
    }
  }
});

test('fixed compact progress pins are checked on the actual committed source', () => {
  const head = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
  const absentRun = '987654321' + '123456789';
  assert.equal(hasExplicitCompactProgressPin({key: LEGACY_COMPACT_PROGRESS_KEY}, head), true);
  assert.equal(hasExplicitCompactProgressPin({key: 'weather-private-progress-encrypted-v3-Linux-main-' + absentRun + '-1'}, head), false);
  assert.equal(hasExplicitCompactProgressPin({key: LEGACY_COMPACT_PROGRESS_KEY}, '0'.repeat(40)), true);
});

test('an existing historical archive cannot substitute for matching protected copies', () => {
  const older = { id: LEGACY_COMPACT_PROGRESS_CACHE_ID, key: LEGACY_COMPACT_PROGRESS_KEY, ref: 'refs/heads/main' };
  const archived = { snapshotKey: older.key, cipherBytes: LEGACY_COMPACT_PROGRESS_CIPHER_BYTES,
    cipherSha256: 'c'.repeat(64), originalBaselineBundle: 'd'.repeat(64), members: 7111 };
  const input = {
    scope: { runId: '4', runAttempt: '1', sourceHead: 'b'.repeat(40), targetReferenceAt: '2026-12-05T04:00:00Z' },
    plan: { status: 'READ_EXACT', older, keeper: { id: 2 } },
    comparison: { ...archived, identical: 7050, different: 27, absent: 34 },
    pairSha256: 'e'.repeat(64), archived, compactArchiveRetentionClear: true,
  };
  assert.equal(projectCompactProgressPreservation(input), null);
  const comparison = { ...input.comparison, identical: 7111, different: 0, absent: 0 };
  assert.equal(projectCompactProgressPreservation({ ...input, comparison }).older.id, older.id);
});

test('older compact readback only admits a bounded cache made by an exact successful upload step', async () => {
  const repo = 'jakobjorgensen82-commits/RavRadar', sha = 'a'.repeat(40);
  const row = {archiveBytes: 200_000_000, key: 'weather-private-progress-encrypted-v3-Linux-main-140-2',
    ref: 'refs/heads/main', createdAt: '2026-11-20T02:00:10Z'};
  const step = {name: 'Upload the physically closed terminal encrypted weather stage', status: 'completed',
    conclusion: 'success', number: 161, started_at: '2026-11-20T02:00:00Z', completed_at: '2026-11-20T02:00:12Z'};
  const run = {path: '.github/workflows/update-and-deploy.yml', id: 140, run_attempt: 2, event: 'workflow_dispatch',
    head_branch: 'main', head_sha: sha, repository: {full_name: repo}, head_repository: {full_name: repo},
    status: 'completed', conclusion: 'failure'};
  const job = {name: 'Build and prepare weather production through reusable workflow / build-and-prepare',
    run_id: 140, run_attempt: 2, head_sha: sha, head_branch: 'main', steps: [step]};
  const reads = fixture => async route => route.endsWith('/jobs?per_page=100')
    ? {total_count: 1, jobs: [fixture]} : run;
  assert.equal(await proveCompactProgressProducer(row, reads(job)), true);
  assert.equal(await proveCompactProgressProducer({...row, archiveBytes: 500_000_000}, async () => assert.fail()), false);
  assert.equal(await proveCompactProgressProducer({...row, createdAt: '2026-11-20T02:05:00Z'}, reads(job)), false);
  assert.equal(await proveCompactProgressProducer(row, reads({...job, steps: [{...step, conclusion: 'failure'}]})), false);
});
