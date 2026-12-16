import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import childProcess from 'node:child_process';
import { EventEmitter } from 'node:events';
import { syncBuiltinESMExports } from 'node:module';
import { fileURLToPath } from 'node:url';
import { copernicusOfflineEnvironment } from './lib/copernicus-offline-environment.mjs';
import { prepareWeatherComponentRuntime, persistWeatherComponentSelections } from './lib/weather-component-runtime.mjs';
import { safeWeatherComponentSummary } from './lib/weather-component-safe-summary.mjs';
import { recordSelectedWeatherComponents, snapshotWeatherComponentSelectionHistory }
  from './lib/weather-component-selection-history.mjs';
import { loadCopernicusComponentAuthority } from './lib/copernicus-component-index.mjs';
import { copernicusKollundTemperatureGapTrace, runCopernicusComponentRuntime } from './lib/copernicus-component-runtime.mjs';
import { runOpenMeteoPartRuntime } from './lib/open-meteo-part-runtime.mjs';

const reference = '2026-09-19T00:00:00.000Z';
const at = offset => new Date(Date.parse(reference) + offset * 3_600_000).toISOString();
const parts = [{ partId: 'P1', zoneId: 'Z1', waterPoint: [10, 56] }];
const sha = char => char.repeat(64);
const cp = (char, index = {}) => ({ index, bankSha256: `sha256:${sha(char)}`, summary: { source: 'cp' } });
const om = (char, index = {}) => ({ index, bank: { bankSha256: sha(char) }, summary: { source: 'om' } });
const rows = () => Array.from({ length: 121 }, (_, i) => ({ time: at(i),
  windSpeedMps: 5, windDirectionDeg: 90, waveHeightM: 1, wavePeriodS: 6, waveDirectionDeg: 180,
  waterLevelCm: 10, waterLevelTrendCm3h: 0, waterTemperatureC: 15,
  ...Object.fromEntries(['wind', 'wave', 'waterLevel', 'waterTemperature'].map(component => [
    `${component}Provenance`, { status: 'verified', provider: 'dmi', modelRun: at(-6) },
  ])),
}));
async function fixture(t, overrides = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-component-runtime-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return { privateCacheRoot: root, parts, productionReferenceAt: reference,
    retentionStartAt: at(-48), retentionEndAt: at(120),
    readVerifiedHourly: rows, copernicusBudgetMs: 1000, openMeteoBudgetMs: 1000,
    loadOpenMeteo: async () => om('a'), runOpenMeteo: async () => om('b'),
    runCopernicus: async () => cp('c'), ...overrides };
}

test('CP runs first; OM receives only recomputed real holes, not aged-DMI challenges', async t => {
  const calls = [];
  const planStages = [];
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    loadOpenMeteo: async () => { calls.push(['load-om', 0]); return om('a'); },
    readVerifiedHourly: (_part, inputs) => {
      planStages.push([Boolean(inputs.copernicusComponentIndex?.wave),
        Boolean(inputs.openMeteoComponentIndex?.temperature)]);
      const values = rows();
      if (!inputs.copernicusComponentIndex?.wave) values[0].wavePeriodS = null;
      if (!inputs.openMeteoComponentIndex?.temperature) values[1].waterTemperatureC = null;
      values[2].waveProvenance.modelRun = at(-96);
      return values;
    },
    runCopernicus: async options => {
      calls.push(['cp', options.budgetMs]);
      if (options.budgetMs > 0) {
        assert.deepEqual(options.needs.map(row => row.purpose), ['GAP', 'GAP', 'AGED_DMI_CHALLENGE']);
        return cp('d', { wave: true });
      }
      assert.deepEqual(options.needs, []);
      return cp('c');
    },
    runOpenMeteo: async options => {
      calls.push(['om', options.budgetMs]);
      assert.deepEqual(options.requiredPairs, [{ partId: 'P1', component: 'waterTemperature', validTime: at(1) }]);
      return om('b', { temperature: true });
    },
  }));
  assert.deepEqual(calls, [['load-om', 0], ['cp', 0], ['cp', 1000], ['om', 1000]]);
  assert.deepEqual(planStages, [[false, false], [true, false], [true, true]]);
  assert.equal(result.remainingNeeds.length, 1);
  assert.equal(result.remainingNeeds[0].purpose, 'AGED_DMI_CHALLENGE');
  assert.deepEqual(result.summary.failures, []);
  assert.deepEqual(Object.keys(result.buildTimingMs), ['retainedOpenMeteo', 'retainedCopernicus',
    'needsPlanning', 'copernicusCritical', 'copernicusUpgrade', 'openMeteoRefresh']);
  assert.equal(result.buildTimingMs.copernicusUpgrade, null, 'an unexecuted pass has no measured duration');
  for (const [key, value] of Object.entries(result.buildTimingMs)) {
    if (key !== 'copernicusUpgrade') assert.ok(Number.isFinite(value) && value >= 0, key);
  }
  assert.deepEqual(result.sourceMarker, { schemaVersion: 1, kind: 'PRIVATE_WEATHER_COMPONENT_INPUTS',
    sourceSelectionApplied: true, openMeteoBankSha256: sha('b'), copernicusBankSha256: `sha256:${sha('d')}` });
  for (const value of [result.inputs, result.summary, result.sourceMarker]) {
    assert.equal(Object.hasOwn(value, 'buildTimingMs'), false, 'timing is separate from weather and authority');
  }
});

test('bounded Copernicus upgrade pass overtakes admitted Open-Meteo wave and temperature', async t => {
  const calls = [];
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: (_part, inputs) => {
      const values = rows();
      for (const [offset, component] of [[0, 'wave'], [1, 'waterTemperature']]) {
        values[offset][`${component}Provenance`].provider =
          inputs.copernicusComponentIndex?.replacement ? 'copernicus' : 'open-meteo';
      }
      values[2].windProvenance.provider = 'open-meteo';
      return values;
    },
    runCopernicus: async options => {
      calls.push(['cp', options.budgetMs]);
      if (options.budgetMs > 0) {
        assert.deepEqual(options.needs.map(row => [row.component, row.purpose]), [
          ['wave', 'OPEN_METEO_UPGRADE'], ['waterTemperature', 'OPEN_METEO_UPGRADE'],
        ]);
        return cp('d', { replacement: true });
      }
      return cp('c');
    },
    runOpenMeteo: async options => {
      calls.push(['om', options.budgetMs]);
      assert.deepEqual(options.requiredPairs, []);
      return om('b');
    },
  }));
  assert.deepEqual(calls, [['cp', 0], ['cp', 1000], ['om', 1000]]);
  assert.equal(result.summary.pendingCopernicusUpgrades, 0);
  assert.deepEqual(result.copernicusUpgradeNeeds, []);
  assert.deepEqual(result.summary.failures, []);
});

test('provider-free build does not enter a positive-budget acquisition; saved marker binds exact ledger bytes', async t => {
  const calls = [];
  let planReads = 0;
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    copernicusBudgetMs: 0, openMeteoBudgetMs: 0,
    readVerifiedHourly: () => { planReads += 1; return rows(); },
    runCopernicus: async options => { calls.push(options.budgetMs); return cp('c'); },
    runOpenMeteo: async options => { calls.push(options.budgetMs); return om('b'); },
  }));
  assert.deepEqual(calls, [0, 0]);
  assert.equal(planReads, 2, 'a real offline OM checkpoint still requires a new plan');
  const marker = await persistWeatherComponentSelections(result);
  assert.equal(marker.openMeteoBankSha256, sha('b'), 'not the read-only in-memory generation');
  assert.equal(marker.selectedComponentsSha256, createHash('sha256')
    .update(await fs.readFile(result.historyPath)).digest('hex'));
});

test('failed initial OM load reuses the settled plan when both CP passes are skipped', async t => {
  let planReads = 0;
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    copernicusBudgetMs: 0,
    loadOpenMeteo: async () => { throw new Error('no retained snapshot'); },
    runOpenMeteo: async () => { assert.fail('there was no verified OM starting bank'); },
    readVerifiedHourly: () => {
      planReads += 1;
      const values = rows();
      values[0].windSpeedMps = null;
      values[1].waterLevelTrendCm3h = null;
      return values;
    },
    runCopernicus: async options => {
      assert.equal(options.budgetMs, 0);
      assert.deepEqual(options.needs, []);
      return { ...cp('c'), summary: { status: 'CANDIDATES_READY', remainingNeeds: 0 } };
    },
  }));
  assert.equal(planReads, 1);
  assert.deepEqual(result.summary.failures, ['OPEN_METEO_COMPONENT_CACHE_UNAVAILABLE']);
  assert.deepEqual(result.summary.after, result.summary.before);
  assert.equal(result.summary.copernicus.status, 'IN_PROGRESS');
  assert.equal(result.summary.copernicus.remainingNeeds, 1);
  assert.deepEqual(result.dmiOnlyNeeds.map(need => [need.component, need.gapReason]), [['waterLevel', 'TREND_GAP']]);
});

test('failed provider refresh rereads partial durable work offline and preserves sibling source', async t => {
  let cpCalls = 0, omCalls = 0;
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: () => { const values = rows(); values[0].windSpeedMps = null; return values; },
    runCopernicus: async options => {
      cpCalls += 1;
      if (options.budgetMs > 0) throw new Error('transport interrupted after checkpoint');
      assert.equal(options.budgetMs, 0);
      return cp(cpCalls === 1 ? 'c' : 'd', { durablePartial: cpCalls > 1 });
    },
    runOpenMeteo: async options => {
      omCalls += 1;
      if (options.budgetMs > 0) throw new Error('cursor write failed after bank checkpoint');
      assert.deepEqual(options.requiredPairs, []);
      return om('e', { durablePartial: true });
    },
  }));
  assert.equal(cpCalls, 3);
  assert.equal(omCalls, 2);
  assert.equal(result.sourceMarker.copernicusBankSha256, `sha256:${sha('d')}`);
  assert.equal(result.sourceMarker.openMeteoBankSha256, sha('e'));
  assert.equal(result.inputs.copernicusComponentIndex.durablePartial, true);
  assert.equal(result.inputs.openMeteoComponentIndex.durablePartial, true);
});

test('unreadable persistence cannot masquerade as saved in-memory OM bank; CP survives', async t => {
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    runOpenMeteo: async () => { throw new Error('storage unavailable'); },
  }));
  assert.equal(result.sourceMarker.openMeteoBankSha256, null);
  assert.equal(result.inputs.openMeteoComponentIndex, null);
  assert.equal(result.sourceMarker.copernicusBankSha256, `sha256:${sha('c')}`);
  assert.ok(result.summary.failures.includes('OPEN_METEO_COMPONENT_DURABLE_SNAPSHOT_UNAVAILABLE'));
});

test('DMI-only level cannot consume reserve budget or disappear from missing totals', async t => {
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: () => { const values = rows(); values[0].waterLevelCm = null; return values; },
    runCopernicus: async options => { assert.equal(options.budgetMs, 0); assert.deepEqual(options.needs, []); return cp('c'); },
    runOpenMeteo: async options => { assert.deepEqual(options.requiredPairs, []); return om('b'); },
  }));
  assert.deepEqual(result.summary.pendingAdmissionComponents, []);
  assert.deepEqual(result.summary.dmiOnlyComponents, ['waterLevel']);
  assert.equal(result.dmiOnlyNeeds.length, 1);
  assert.equal(result.summary.after.waterLevel.missing, 1);
  assert.equal(result.remainingNeeds[0].component, 'waterLevel');
});

test('Copernicus reports critical and upgrade attempts separately and totals both passes', async t => {
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: (_part, inputs) => {
      const values = rows();
      if (!inputs.copernicusComponentIndex?.criticalDone) values[0].wavePeriodS = null;
      values[1].waterTemperatureProvenance.provider = inputs.copernicusComponentIndex?.upgradeDone
        ? 'copernicus' : 'open-meteo';
      return values;
    },
    runCopernicus: async options => {
      if (options.budgetMs === 0) return cp('c');
      const upgrade = options.needs[0].purpose === 'OPEN_METEO_UPGRADE';
      return { ...cp(upgrade ? 'e' : 'd', { criticalDone: true, upgradeDone: upgrade }), summary: {
        status: 'CANDIDATES_READY', admittedCandidates: upgrade ? 17 : 15,
        remainingNeeds: 0, attempts: upgrade ? 3 : 2, retryableAttempts: upgrade ? 2 : 1,
        retryableReasons: { CP_COMPONENT_REQUEST_TIMEOUT: upgrade ? 2 : 1 },
        transportFailure: null, attemptCountsComplete: true,
      } };
    },
  }));
  const summary = result.summary.copernicus;
  assert.equal(summary.attempts, 5);
  assert.equal(summary.retryableAttempts, 3);
  assert.deepEqual(summary.retryableReasons, { CP_COMPONENT_REQUEST_TIMEOUT: 3 });
  assert.equal(summary.admittedCandidates, 17, 'final bank inventory, not two summed snapshots');
  assert.equal(summary.attemptCountsComplete, true);
  assert.equal(summary.passes.critical.attempts, 2);
  assert.equal(summary.passes.upgrade.attempts, 3);
  assert.equal(summary.passes.critical.requestedNeeds, 1);
  assert.equal(summary.passes.upgrade.requestedNeeds, 1);
  assert.equal(summary.remainingNeeds, 0);
  assert.equal(summary.remainingUpgradeNeeds, 0);
  assert.equal(result.sourceMarker.copernicusBankSha256, `sha256:${sha('e')}`);
  const logged = safeWeatherComponentSummary(result.summary).copernicus;
  for (const [scope, unaccounted] of [[logged, 3], [logged.passes.critical, 1], [logged.passes.upgrade, 2]]) {
    assert.deepEqual(scope.retryableReasonAccounting, { knownReasonReportedAttempts: 0,
      unaccountedReasonReportedAttempts: unaccounted, reportedCountsConsistent: true });
    assert.equal(scope.attemptCountsComplete, true);
  }
  assert.ok(!JSON.stringify(logged).includes('CP_COMPONENT_REQUEST_TIMEOUT'),
    'real combined/pass output exposes only the reported remainder, not an unlisted reason');
});

test('an interrupted critical pass cannot be hidden by a later successful upgrade or offline reread', async t => {
  let interrupted = false;
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: (_part, inputs) => {
      const values = rows();
      values[0].wavePeriodS = null;
      values[1].waterTemperatureProvenance.provider = inputs.copernicusComponentIndex?.upgradeDone
        ? 'copernicus' : 'open-meteo';
      return values;
    },
    runCopernicus: async options => {
      if (options.budgetMs === 0) return cp(interrupted ? 'd' : 'c');
      if (options.needs[0].purpose !== 'OPEN_METEO_UPGRADE') {
        interrupted = true;
        throw new Error('private provider detail must not appear in the safe report');
      }
      return { ...cp('e', { upgradeDone: true }), summary: {
        status: 'CANDIDATES_READY', attempts: 3, retryableAttempts: 0,
        retryableReasons: {}, remainingNeeds: 0, transportFailure: null, attemptCountsComplete: true,
      } };
    },
  }));
  const summary = result.summary.copernicus;
  assert.equal(summary.attempts, 3, 'known attempts only, not an assertion of total work');
  assert.equal(summary.attemptCountsComplete, false);
  assert.equal(summary.transportFailure, 'CP_COMPONENT_REFRESH_FAILED');
  assert.equal(summary.passes.critical.outcome, 'FAILED');
  assert.equal(summary.passes.critical.attempts, null);
  assert.equal(summary.passes.upgrade.outcome, 'COMPLETED');
  assert.equal(summary.remainingNeeds, 1, 'current critical gap, not last upgrade stage remainingNeeds=0');
  assert.equal(summary.remainingUpgradeNeeds, 0);
  assert.ok(!JSON.stringify(summary).includes('private provider detail'));
  const logged = safeWeatherComponentSummary(result.summary).copernicus;
  assert.deepEqual(logged.retryableReasonAccounting, { knownReasonReportedAttempts: 0,
    unaccountedReasonReportedAttempts: 0, reportedCountsConsistent: true });
  assert.equal(logged.attemptCountsComplete, false, 'reconciled reported totals are not full history');
  assert.deepEqual(logged.passes.critical.retryableReasonAccounting, { knownReasonReportedAttempts: 0,
    unaccountedReasonReportedAttempts: null, reportedCountsConsistent: null });
});

test('offline recovery preserves explicit unknown attempt counts for its interrupted invocation', async t => {
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: () => { const values = rows(); values[0].wavePeriodS = null; return values; },
    runCopernicus: async options => ({ ...cp('d'), summary: {
      status: 'IN_PROGRESS', attempts: 0, retryableAttempts: 0, retryableReasons: {}, remainingNeeds: 1,
      transportFailure: options.budgetMs > 0 ? 'CP_COMPONENT_PRODUCER_FAILED_OR_TIMED_OUT' : null,
      attemptCountsComplete: options.budgetMs === 0,
    } }),
  }));
  assert.equal(result.summary.copernicus.attemptCountsComplete, false);
  assert.equal(result.summary.copernicus.passes.critical.outcome, 'RECOVERED_AFTER_TRANSPORT_FAILURE');
  assert.equal(result.summary.copernicus.passes.upgrade, null);
  assert.equal(result.summary.copernicus.transportFailure, 'CP_COMPONENT_PRODUCER_FAILED_OR_TIMED_OUT');
  const logged = safeWeatherComponentSummary(result.summary).copernicus;
  for (const scope of [logged, logged.passes.critical]) {
    assert.deepEqual(scope.retryableReasonAccounting, { knownReasonReportedAttempts: 0,
      unaccountedReasonReportedAttempts: 0, reportedCountsConsistent: true });
    assert.equal(scope.attemptCountsComplete, false, 'recovered zero is not evidence of zero actual work');
  }
});

test('later Open-Meteo gains must not be attributed to the Copernicus boundary', async t => {
  const result = await prepareWeatherComponentRuntime(await fixture(t, {
    readVerifiedHourly: (_part, inputs) => {
      const values = rows();
      if (!inputs.openMeteoComponentIndex?.filled) values[0].wavePeriodS = null;
      return values;
    },
    runOpenMeteo: async () => om('d', { filled: true }),
  }));
  assert.equal(result.summary.afterCopernicus.wave.missing, 1);
  assert.equal(result.summary.copernicus.remainingNeeds, 1);
  assert.equal(result.summary.after.wave.missing, 0);
  assert.equal(result.remainingNeeds.length, 0);
});

test('selection persistence preserves primary write/sync/rename error through own close and cleanup failures', async t => {
  for (const stage of ['writeFile', 'sync', 'rename']) {
    await t.test(stage, async st => {
      const prepared = await prepareWeatherComponentRuntime(await fixture(st, {
        copernicusBudgetMs: 0, openMeteoBudgetMs: 0,
      }));
      await persistWeatherComponentSelections(prepared);
      const baseline = await fs.readFile(prepared.historyPath);
      recordSelectedWeatherComponents(prepared.inputs.componentSelectionHistory, parts[0], [{ time: at(0),
        windProvenance: { status: 'verified', provider: 'open-meteo', componentRecordId: sha('f'),
          sourceClass: 'response-bound-official-component', entityId: 'PART::P1', parentZoneId: 'Z1',
          samplingPoint: parts[0].waterPoint } }]);
      const originalOpen = fs.open.bind(fs), originalRename = fs.rename.bind(fs);
      const originalRm = fs.rm.bind(fs);
      const primary = new Error(`SYNTHETIC_SELECTION_${stage.toUpperCase()}`);
      const closeFailure = new Error('SYNTHETIC_SELECTION_CLOSE');
      const cleanupFailure = new Error('SYNTHETIC_SELECTION_CLEANUP');
      let temporary, closes = 0, cleanups = 0;
      st.mock.method(fs, 'open', async (file, ...args) => {
        const handle = await originalOpen(file, ...args);
        if (!String(file).startsWith(`${prepared.historyPath}.`)) return handle;
        temporary = file;
        return {
          writeFile: async (...values) => {
            await handle.writeFile(...values);
            if (stage === 'writeFile') throw primary;
          },
          sync: async () => {
            await handle.sync();
            if (stage === 'sync') throw primary;
          },
          close: async () => {
            closes += 1;
            await handle.close();
            if (stage !== 'rename') throw closeFailure;
          },
        };
      });
      st.mock.method(fs, 'rename', async (from, to) => {
        if (from === temporary && stage === 'rename') throw primary;
        return originalRename(from, to);
      });
      st.mock.method(fs, 'rm', async (file, ...args) => {
        if (file === temporary) { cleanups += 1; throw cleanupFailure; }
        return originalRm(file, ...args);
      });
      await assert.rejects(persistWeatherComponentSelections(prepared), error => error === primary);
      assert.equal(closes, 1, 'attempt only the owned handle close');
      assert.equal(cleanups, 1, 'attempt only this write temporary cleanup');
      assert.deepEqual(await fs.readFile(prepared.historyPath), baseline,
        'the previous committed selection history is not replaced after failure');
      assert.ok((await fs.stat(temporary)).isFile(), 'failed cleanup is not repaired persistence');
    });
  }
});

test('selection persistence keeps close-only and cleanup-only failures hard', async t => {
  for (const stage of ['close', 'cleanup']) {
    await t.test(stage, async st => {
      const prepared = await prepareWeatherComponentRuntime(await fixture(st, {
        copernicusBudgetMs: 0, openMeteoBudgetMs: 0,
      }));
      await persistWeatherComponentSelections(prepared);
      const baseline = await fs.readFile(prepared.historyPath);
      recordSelectedWeatherComponents(prepared.inputs.componentSelectionHistory, parts[0], [{ time: at(0),
        windProvenance: { status: 'verified', provider: 'open-meteo', componentRecordId: sha('f'),
          sourceClass: 'response-bound-official-component', entityId: 'PART::P1', parentZoneId: 'Z1',
          samplingPoint: parts[0].waterPoint } }]);
      const originalOpen = fs.open.bind(fs), originalRm = fs.rm.bind(fs);
      const failure = new Error(`SYNTHETIC_SELECTION_${stage.toUpperCase()}`);
      let temporary, closes = 0, cleanups = 0;
      st.mock.method(fs, 'open', async (file, ...args) => {
        const handle = await originalOpen(file, ...args);
        if (!String(file).startsWith(`${prepared.historyPath}.`)) return handle;
        temporary = file;
        return {
          writeFile: (...values) => handle.writeFile(...values),
          sync: () => handle.sync(),
          close: async () => {
            closes += 1;
            await handle.close();
            if (stage === 'close') throw failure;
          },
        };
      });
      st.mock.method(fs, 'rm', async (file, ...args) => {
        if (file === temporary) {
          cleanups += 1;
          if (stage === 'cleanup') throw failure;
        }
        return originalRm(file, ...args);
      });
      await assert.rejects(persistWeatherComponentSelections(prepared), error => error === failure);
      assert.equal(closes, 1);
      assert.equal(cleanups, 1);
      const committed = await fs.readFile(prepared.historyPath);
      if (stage === 'close') assert.deepEqual(committed, baseline);
      else {
        assert.notDeepEqual(committed, baseline, 'the complete new ledger was atomically installed');
        assert.deepEqual(JSON.parse(committed), snapshotWeatherComponentSelectionHistory(
          prepared.inputs.componentSelectionHistory));
      }
      // Cleanup-only follows a successful atomic rename; it must not claim
      // a successful return or roll back/remove the valid committed history.
      await assert.rejects(fs.stat(temporary), { code: 'ENOENT' });
    });
  }
});

test('actual offline CP authority retains its child output failure through owned cleanup', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-cp-output-failure-test-'));
  const remove = fs.rm.bind(fs), makeTemporary = fs.mkdtemp.bind(fs);
  const actualSpawn = childProcess.spawn.bind(childProcess);
  const python = process.env.PYTHON ?? 'python';
  const runner = fileURLToPath(new URL('./run-copernicus-weather-components.py', import.meta.url));
  try {
    childProcess.execFileSync(python, [fileURLToPath(new URL(
      './test-copernicus-component-production.py', import.meta.url)), '--prepare-fixture', root],
    { windowsHide: true, stdio: 'ignore', env: copernicusOfflineEnvironment() });
    const options = { planPath: path.join(root, 'plan.json'), bankPath: path.join(root, 'bank.json'),
      cacheDirectory: path.join(root, 'cache'), pythonExecutable: python };
    const originalBank = await fs.readFile(options.bankPath);
    const runtimeInput = JSON.parse(await fs.readFile(path.join(root, 'input.json'), 'utf8'));
    for (const stage of ['valid-output-control', 'output-failure-only', 'output-and-cleanup-failure',
      'cleanup-failure-only', 'post-spawn-error-and-cleanup-failure',
      'cp-runtime-valid-output-control', 'cp-runtime-output-failure-only',
      'cp-runtime-output-and-plan-cleanup-failure', 'cp-runtime-plan-cleanup-failure-only']) {
      await t.test(stage, async st => {
        let temporary, planTemporary, output, closeResult, closePromise, launches = 0, cleanups = 0, planCleanups = 0;
        const runtimeCaller = stage.startsWith('cp-runtime-');
        const collision = stage.startsWith('output-') || stage.startsWith('cp-runtime-output-');
        const postSpawnError = stage === 'post-spawn-error-and-cleanup-failure';
        const cleanupFailure = new Error('SYNTHETIC_CP_OWN_AUTHORITY_CLEANUP_FAILED');
        const planCleanupFailure = new Error('SYNTHETIC_CP_OWN_PLAN_CLEANUP_FAILED');
        st.mock.method(fs, 'mkdtemp', async prefix => {
          const created = await makeTemporary(prefix);
          if (path.basename(String(prefix)) === 'rr-cp-component-plan-') {
            assert.equal(path.dirname(created), os.tmpdir());
            planTemporary = created;
          }
          if (path.basename(String(prefix)) !== 'rr-cp-component-authority-') return created;
          assert.equal(path.dirname(created), os.tmpdir());
          temporary = created;
          output = path.join(created, 'authority.json');
          // A directory at the actual owned output file prevents its real
          // atomic commit. No argv, executable, verifier or factory is replaced.
          if (collision) await fs.mkdir(output);
          return created;
        });
        st.mock.method(childProcess, 'spawn', (executable, args, spawnOptions) => {
          assert.equal(executable, python);
          assert.deepEqual(args, [runner, runtimeCaller ? '--plan-input' : '--plan',
            runtimeCaller ? path.join(planTemporary, 'input.json') : options.planPath, '--bank', options.bankPath,
            '--cache-directory', options.cacheDirectory, '--output', output, '--verify-only']);
          assert.equal(spawnOptions.windowsHide, true);
          assert.equal(spawnOptions.stdio, 'ignore');
          assert.equal(spawnOptions.detached, process.platform !== 'win32');
          const child = actualSpawn(executable, args, spawnOptions);
          launches++;
          assert.ok(Number.isInteger(child.pid) && child.pid > 0);
          closePromise = new Promise(resolve => child.once('close', (code, signal) => {
            closeResult = { code, signal };
            resolve();
          }));
          if (postSpawnError) child.once('spawn', () => {
            assert.equal(closeResult, undefined);
            assert.equal(cleanups, 0);
            // Observe a genuine running OS child through the same event seam.
            // The actual CLI, argv, bytes, PID and eventual close are untouched.
            child.emit('error', new Error('SYNTHETIC_CP_POST_SPAWN_ERROR'));
            child.emit('error', new Error('SYNTHETIC_CP_SECOND_POST_SPAWN_ERROR'));
          });
          return child;
        });
        st.mock.method(fs, 'rm', async (file, ...args) => {
          if (file === temporary) {
            cleanups++;
            assert.deepEqual(closeResult, { code: collision ? 1 : 0, signal: null },
              'the real Python child must close before owned authority cleanup');
            if (stage === 'output-and-cleanup-failure' || stage === 'cleanup-failure-only' || postSpawnError) throw cleanupFailure;
          }
          if (file === planTemporary) {
            planCleanups++;
            assert.deepEqual(closeResult, { code: collision ? 1 : 0, signal: null },
              'the real Python child must close before the actual caller plan cleanup');
            if (stage === 'cp-runtime-output-and-plan-cleanup-failure'
              || stage === 'cp-runtime-plan-cleanup-failure-only') throw planCleanupFailure;
          }
          return remove(file, ...args);
        });
        syncBuiltinESMExports();
        try {
          let result, failure;
          try {
            result = runtimeCaller ? await runCopernicusComponentRuntime({ ...runtimeInput,
              ...options, privateCacheRoot: root,
              parts: runtimeInput.parts.map(part => ({ ...part, zoneId: part.parentZoneId })),
              needs: [], budgetMs: 0 }) : await loadCopernicusComponentAuthority(options);
          }
          catch (error) { failure = error; }
          assert.equal(launches, 1);
          assert.equal(cleanups, 1);
          assert.equal(planCleanups, runtimeCaller ? 1 : 0);
          assert.deepEqual(await fs.readFile(options.bankPath), originalBank);
          if (stage === 'cleanup-failure-only' || stage === 'cp-runtime-plan-cleanup-failure-only') {
            assert.equal(result, undefined);
            assert.equal(failure, runtimeCaller ? planCleanupFailure : cleanupFailure,
              'cleanup-only failure must remain a hard rejection');
          } else if (!collision && !postSpawnError) {
            assert.equal(failure, undefined);
            if (runtimeCaller) assert.equal(result.summary.admittedCandidates + result.summary.privateSupportCandidates, 2);
            else assert.equal(result.candidates.length, 2);
          } else {
            assert.equal(result, undefined);
            assert.equal(failure?.message, postSpawnError
              ? 'CP_COMPONENT_BYTE_VERIFIER_UNAVAILABLE' : 'CP_COMPONENT_BYTE_VERIFICATION_FAILED',
              'owned cleanup must not mask the safe real-child output failure');
            assert.equal(failure.cause, undefined);
            assert.notEqual(failure, cleanupFailure);
            assert.notEqual(failure, planCleanupFailure);
          }
        } finally {
          if (closePromise) await closePromise;
          st.mock.restoreAll();
          syncBuiltinESMExports();
          if (temporary) {
            assert.equal(path.dirname(temporary), os.tmpdir());
            assert.ok(path.basename(temporary).startsWith('rr-cp-component-authority-'));
            await remove(temporary, { recursive: true, force: true });
          }
          if (planTemporary) {
            assert.equal(path.dirname(planTemporary), os.tmpdir());
            assert.ok(path.basename(planTemporary).startsWith('rr-cp-component-plan-'));
            await remove(planTemporary, { recursive: true, force: true });
          }
        }
      });
    }
  } finally {
    await remove(root, { recursive: true, force: true });
  }
});

test('actual CP callers retain the owned child before fallback or outer cleanup after post-spawn error', async t => {
  for (const caller of ['authority', 'cp-runtime', 'normal-prepare']) await t.test(caller, async st => {
    const options = await fixture(st, { copernicusBudgetMs: 0, openMeteoBudgetMs: 0 });
    const input = path.join(options.privateCacheRoot, 'synthetic-plan-input.json');
    await fs.writeFile(input, '{}', 'utf8');
    const children = [], remove = fs.rm.bind(fs), timer = globalThis.setTimeout;
    let settled = false, cleanupCalls = 0, omAfterCp = 0, operation, stop, terminalError;
    let stopAttempts = 0;
    let asynchronousStopFailure = false;
    const stopFailure = new Error('SYNTHETIC_CP_STOP_EXECUTION_FAILED');
    st.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
      if (delay >= 120_000) stop = callback;
      return timer(callback, delay, ...args);
    });
    st.mock.method(process, 'kill', () => { stopAttempts++; throw stopFailure; });
    st.mock.method(childProcess, 'spawn', (executable, args) => {
      // No fake PID is ever sent to an OS stop command.
      if (executable === 'taskkill.exe') {
        stopAttempts++;
        if (!asynchronousStopFailure) throw stopFailure;
        const killer = new EventEmitter();
        queueMicrotask(() => killer.emit('error', stopFailure));
        return killer;
      }
      assert.ok(args.includes('--plan-input'));
      assert.ok(children.every(child => child.testClosed), 'a fallback may only launch after earlier owned children close');
      // Existing subprocess seam, never an authority/factory replacement.
      // No OS process/provider is launched and these placeholder plan bytes
      // are never admitted. A known-owned child has not yet emitted close.
      const child = new EventEmitter();
      child.pid = 12345; // Retained synthetic object only; never an OS target.
      child.kill = () => { stopAttempts++; throw stopFailure; };
      children.push(child);
      queueMicrotask(() => {
        child.emit('spawn');
        child.emit('error', new Error('SYNTHETIC_CP_POST_SPAWN_ERROR'));
      });
      return child;
    });
    st.mock.method(fs, 'rm', async (file, ...args) => {
      if (path.basename(String(file)).startsWith('rr-cp-component-')) {
        assert.ok(children.every(child => child.testClosed), 'outer cleanup must await every launched child close');
        cleanupCalls++;
      }
      return remove(file, ...args);
    });
    syncBuiltinESMExports();
    try {
      const cpOptions = { privateCacheRoot: options.privateCacheRoot, parts,
        productionReferenceAt: reference, retentionStartAt: at(-48), retentionEndAt: at(120),
        planInputPath: input, bankPath: path.join(options.privateCacheRoot, 'synthetic-bank.json'),
        cacheDirectory: path.join(options.privateCacheRoot, 'synthetic-cache') };
      operation = caller === 'authority' ? loadCopernicusComponentAuthority(cpOptions)
        : caller === 'cp-runtime' ? runCopernicusComponentRuntime({ ...cpOptions,
          needs: [{ component: 'wave' }], budgetMs: 1000, requestTimeoutMs: 500,
          maximumRequests: 1, maximumDownloadBytes: 1 })
          : prepareWeatherComponentRuntime({ ...options, runCopernicus: undefined,
            runOpenMeteo: async () => { omAfterCp++; return om('b'); } });
      operation.then(() => { settled = true; }, error => { terminalError = error; settled = true; });
      for (let i = 0; i < 500 && !children.length && !settled; i++) {
        await new Promise(resolve => timer(resolve, 2));
      }
      assert.ok(children.length, 'the actual CP launcher must be reached');
      await new Promise(resolve => timer(resolve, 50));
      assert.deepEqual({ settled, cleanupCalls, launched: children.length, omAfterCp },
        { settled: false, cleanupCalls: 0, launched: 1, omAfterCp: 0 },
        'unclosed owned CP child must retain authority/plan files and block fallback/OM');
      assert.equal(typeof stop, 'function', 'post-spawn error must retain the existing stop timer');
      assert.doesNotThrow(stop, 'failed owned stop must keep awaiting close, not crash or release callers');
      assert.ok(stopAttempts > 0);
      asynchronousStopFailure = true;
      assert.doesNotThrow(stop, 'the existing fallback kill may also fail without proving closure');
      children[0].emit('error', new Error('SYNTHETIC_CP_SECOND_POST_SPAWN_ERROR'));
      await new Promise(resolve => timer(resolve, 20));
      assert.deepEqual({ settled, cleanupCalls, launched: children.length, omAfterCp },
        { settled: false, cleanupCalls: 0, launched: 1, omAfterCp: 0 },
        'failed stop and repeated error are still not closure evidence');
    } finally {
      // Test teardown closes every retained artificial child before any
      // fixture cleanup. No actual process or production data exists here.
      for (let i = 0; i < 500; i++) {
        for (const child of children) if (!child.testClosed) {
          child.testClosed = true;
          child.emit('close', 1, null);
        }
        if (settled) break;
        await new Promise(resolve => timer(resolve, 2));
      }
      if (operation) await operation.catch(() => {});
      st.mock.restoreAll();
      syncBuiltinESMExports();
    }
    if (caller === 'authority') {
      assert.equal(terminalError?.message, 'CP_COMPONENT_BYTE_VERIFIER_UNAVAILABLE');
      assert.equal(terminalError.cause, undefined);
    }
  });
});

test('PART settlement: actual prepare waits for runtime body teardown before fallback or scoring', async t => {
  let finishCancellation, observedAbort, bodyController, settled = false, operation, plans = 0;
  const cancellation = new Promise(resolve => { finishCancellation = resolve; });
  const aborted = new Promise(resolve => { observedAbort = resolve; });
  const calls = [];
  const options = await fixture(t, {
    copernicusBudgetMs: 0, openMeteoBudgetMs: 1000, openMeteoRequestTimeoutMs: 20, openMeteoMaximumRetries: 0,
    loadOpenMeteo: undefined,
    openMeteoSpatialPolicies: Object.fromEntries(['wind', 'wave', 'waterTemperature'].map(component => [component,
      { policyId: 'synthetic-exact-cell-only', maximumDistanceKm: 0,
        ...(component === 'waterTemperature' ? { cellSelection: 'nearest' } : {}) }])),
    readVerifiedHourly: () => { plans++; const values = rows(); values[0].windSpeedMps = null; return values; },
    runOpenMeteo: options => {
      calls.push(options.budgetMs);
      return runOpenMeteoPartRuntime({ ...options, fetchImpl: async (_url, { signal }) => {
        signal.addEventListener('abort', observedAbort, { once: true });
        return new Response(new ReadableStream({ start(value) { bodyController = value; }, cancel() { return cancellation; } }));
      } });
    },
  });
  try {
    operation = prepareWeatherComponentRuntime(options);
    operation.then(() => { settled = true; }, () => { settled = true; });
    await aborted;
    const plansBeforeCleanup = plans;
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(settled, false);
    assert.equal(plans, plansBeforeCleanup, 'no post-acquisition planning while body cleanup is pending');
    assert.deepEqual(calls, [1000], 'no offline acquisition may overtake the pending body');
    await assert.rejects(fs.access(path.join(options.privateCacheRoot, 'weather-component-fallback-cursor.json')), /ENOENT/);
    finishCancellation();
    const result = await operation;
    assert.equal(result.summary.openMeteo.transport.timeouts, 1);
    assert.equal(result.summary.openMeteo.failures.length, 1);
    assert.deepEqual(calls, [1000]);
  } finally {
    finishCancellation(); try { bodyController?.close(); } catch { /* The real runtime cancelled it. */ }
    if (operation) await operation.catch(() => {});
  }
});

test('PART settlement: actual prepare propagates rejected cancellation without offline recovery', async t => {
  const options = await fixture(t);
  const script = `
    import assert from 'node:assert/strict';
    import fs from 'node:fs/promises';
    import { prepareWeatherComponentRuntime } from './scripts/lib/weather-component-runtime.mjs';
    import { runOpenMeteoPartRuntime } from './scripts/lib/open-meteo-part-runtime.mjs';
    import { assertWeatherTransportSettlement, isWeatherTransportStopUnproved } from './scripts/lib/weather-transport-settlement.mjs';
    const values = ${JSON.stringify(rows())}; values[0].windSpeedMps = null;
    const calls = []; let requests = 0, cancellations = 0, caught;
    const options = ${JSON.stringify(options)};
    try {
      await prepareWeatherComponentRuntime({ ...options, copernicusBudgetMs: 0, openMeteoBudgetMs: 1000,
        openMeteoSpatialPolicies: Object.fromEntries(['wind', 'wave', 'waterTemperature'].map(component => [component,
          { policyId: 'synthetic-exact-cell-only', maximumDistanceKm: 0,
            ...(component === 'waterTemperature' ? { cellSelection: 'nearest' } : {}) }])),
        readVerifiedHourly: () => values,
        runCopernicus: async () => ({ index: {}, bankSha256: 'sha256:' + 'c'.repeat(64), summary: {} }),
        runOpenMeteo: options => {
          calls.push(options.budgetMs);
          return runOpenMeteoPartRuntime({ ...options, fetchImpl: async () => {
            requests++;
            return new Response(new ReadableStream({ cancel() { cancellations++; return Promise.reject(null); } }), { status: 503 });
          } });
        },
      });
    } catch (error) { caught = error; }
    assert.equal(isWeatherTransportStopUnproved(caught), true);
    assert.equal(caught.code, 'OPEN_METEO_PART_HTTP_UNAVAILABLE', 'first HTTP failure survives falsy cleanup failure');
    assert.deepEqual(calls, [1000]); assert.equal(requests, 1); assert.equal(cancellations, 1);
    assert.throws(assertWeatherTransportSettlement, error => error === caught);
    await assert.rejects(fs.access(options.privateCacheRoot + '/weather-component-fallback-cursor.json'), /ENOENT/);
  `;
  const child = childProcess.spawnSync(process.execPath, ['--input-type=module', '-'], {
    cwd: new URL('..', import.meta.url), input: script, encoding: 'utf8', timeout: 5000, maxBuffer: 64 * 1024,
  });
  assert.equal(child.error, undefined);
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout, '');
});

test('Kollund trace separates a real Copernicus stop from unobserved work and excludes the outer four hours', () => {
  const partId = 'dk-b12-05-national-part-03';
  const need = (offset, purpose = 'GAP') => ({ partId, component: 'waterTemperature', validTime: at(offset), purpose });
  const result = {
    attempts: [
      { partId, contractKey: 'nws-temperature', status: 'RETRYABLE_ERROR', reason: 'CP_COMPONENT_STATIC_CELL_INELIGIBLE' },
      { partId, contractKey: 'baltic-temperature-202611', status: 'PARSED', positiveCount: 2, missingCount: 1,
        requestSha256: sha('f') },
      { partId, contractKey: 'baltic-temperature', status: 'RETRYABLE_ERROR', reason: 'do not emit provider text' },
      { partId: 'OTHER', contractKey: 'nws-temperature', status: 'RETRYABLE_ERROR' },
    ],
    candidates: [
      { partId, component: 'waterTemperature', time: at(93) },
      { partId, component: 'waterTemperature', time: at(114) },
    ],
  };
  const options = { needs: [need(93), need(94), need(94), need(114), need(103, 'AGED_DMI_CHALLENGE')],
    productionReferenceAt: reference, result };
  assert.deepEqual(copernicusKollundTemperatureGapTrace(options), {
    partId, productionReferenceAt: reference, plannedGapHours: 2, admittedGapHours: 1,
    attempts: [
      { contract: 'nws-temperature', state: 'RETRYABLE_ERROR', reason: 'CP_COMPONENT_STATIC_CELL_INELIGIBLE',
        requestParsedHours: null, requestMissingHours: null },
      { contract: 'baltic-temperature-202611', state: 'PARSED', reason: null, requestParsedHours: 2, requestMissingHours: 1 },
      { contract: 'baltic-temperature', state: 'RETRYABLE_ERROR', reason: 'OTHER', requestParsedHours: null, requestMissingHours: null },
    ],
  });
  assert.equal(copernicusKollundTemperatureGapTrace({ ...options, needs: [need(114)] }), null);
  const offline = copernicusKollundTemperatureGapTrace({ ...options, transportFailure: 'TIMED_OUT' });
  assert.equal(offline.attempts, null);
  assert.equal(offline.admittedGapHours, 1);
  assert.deepEqual(copernicusKollundTemperatureGapTrace({ ...options, result: { ...result, attempts: [] } }).attempts, []);
});
