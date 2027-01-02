import { verifiedPartScalarPlanningHourly } from './lib/weather-component-runtime.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import * as normalDmiRecord from './lib/private-dmi-recovery-record.mjs';
import { currentFamilyColdStartScalarRecord } from './current-family-cold-start.mjs';
import { buildProtectedDmiNativeCurrentProofs } from './lib/protected-dmi-native-current-proofs.mjs';
import { OPEN_METEO_NATIVE_NEAREST_POLICIES } from './lib/open-meteo-part-bank.mjs';
import { applyVerifiedWaterSourceRoutingToPartHourly } from './lib/water-source-forecast-routing.mjs';
import { assertDmiPartHourlyGridSamplingApplicable, verifiedIntegratedPartHourly,
  verifiedBulkCurrent, dmiExpectedIdentityForPart } from './lib/ravscore-production-adapters.mjs';
import crypto from 'node:crypto';
import { mergeActiveNativeLiveCurrentPilotIntoRecord } from './lib/protected-live-current-assembly.mjs';
import { copernicusLiveRecordProjectionSha256 } from './lib/live-current-pilot.mjs';
import { buildWeatherComponentNeeds } from './lib/weather-component-needs.mjs';
import {
  observeLf7ReplayCurrentCollections, safeCurrentHistoryComparison, safeLf7CurrentHistoryPart, safeWeatherComponentSummary,
  safeWaterTemperatureEligibility, safeWeatherSourceAgeComparison, summarizeLf7CurrentHistory,
  createBalticCurrentSeriesObservation, observeBalticCurrentSeries,
} from './lib/weather-component-safe-summary.mjs';
import { buildPublicWeatherSourceAge } from '../js/core/ravscore-public-weather-source-age.js';
import { PRIVATE_RUNTIME_PRODUCER_SOURCE_FILES } from './private-production-runtime-workflow.mjs';
import { createDmiForecastRecord, DMI_FORECAST_HOURS, normalizeForecastHourly }
  from './lib/dmi-forecast-store.mjs';
import { verifiedDmiNativeComponentSource, verifiedDmiForecastComponentSource }
  from './lib/ravscore-production-adapters.mjs';
import { buildDmiMarineComponentwiseHourly, recoverDmiMarineRunSeamHours }
  from './lib/dmi-marine-run-seam-recovery.mjs';
import { preferQualifiedDmiComponentSource } from './lib/weather-component-selection.mjs';
import { dmiWaveDirectionMatchesSource } from './lib/dmi-wave-tuple-proof.mjs';
import { repairWaterLevelContinuity } from './lib/water-level-continuity.mjs';
import { localPartRuntimeProperties } from './lib/local-part-runtime.mjs';
import { FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID, FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS,
  FEGGESUND_WAVE_DISPOSITIONS, buildFeggesundWaveProxy, bindVerifiedFeggesundWaveSource,
  buildFeggesundWaveInputProofEntry, buildFeggesundWaveCoverageProof }
  from './lib/feggesund-wave-proxy.mjs';

// Execute the actual normal producer's integration block without calling its
// network/storage entry point. Provider byte admission has separate real-file
// tests; this boundary ensures their prepared inputs reach normal scoring.
const source = fs.readFileSync(new URL('./update-weather.mjs', import.meta.url), 'utf8');
const start = source.indexOf('let weatherComponents = null;');
const end = source.indexOf('\nif (RAVSCORE_CURRENT_TRACE_PATH)', start);
assert.ok(start >= 0 && end > start);
const reference = '2026-09-19T12:00:00.000Z';
const part = { partId: 'P1', waterPoint: [10, 56], sourceZoneId: 'OLD' };
const verifiedInputs = Object.freeze({ fromPrivateAuthority: true });
// The actual producer reads its default-OFF diagnostic flag. Keep these
// ordinary VM callers credential-free and independent of the host environment.
const ordinaryProcess = Object.freeze({ env: Object.freeze({}) });

test('temperature trace counts missing inputs separately and omits the four outer hours and provider data', () => {
  const referenceAt = '2026-12-01T00:00:00.000Z';
  const hour = (offset, waterTemperatureC, waterTemperatureProvenance) => ({
    time: new Date(Date.parse(referenceAt) + offset * 3_600_000).toISOString(),
    waterTemperatureC, waterTemperatureProvenance,
  });
  const watchedPart = { partId: 'public-part', zoneId: 'synthetic-zone', waterPoint: [12, 55] };
  const identity = dmiExpectedIdentityForPart(watchedPart);
  const native = offset => {
    const { time } = hour(offset);
    const proof = { ...identity, provider: 'dmi', fallback: false, collection: 'dkss_idw',
      collectionFamily: 'marine', component: 'waterTemperature', componentKind: 'marine-water-temperature-scalar',
      fieldSet: ['water-temperature'], optionalFieldSet: [], modelRun: referenceAt, nativeValidTime: time,
      leadTimeHours: offset, itemId: 'synthetic-sst-' + offset, acquiredAt: referenceAt,
      assetIdentitySha256: 'a'.repeat(64), gridDefinitionSha256: 'b'.repeat(64), gridPoint: [12, 55], distanceKm: 0,
      spatialSelection: 'nearest-valid-grid-cell-no-spatial-interpolation', spatialSemanticsVersion: 1,
      verticalLayer: 'surface:0', verticalLayerRankM: 0 };
    return { time, 'water-temperature': 7.123, sources: { waterTemperature: proof } };
  };
  const endpoints = [native(3), native(5)];
  const { hourly: materialized } = buildDmiMarineComponentwiseHourly({
    ocean: endpoints.map(row => ({ step: row.time, 'water-temperature': row['water-temperature'], provenance: row.sources })),
    generatedAt: referenceAt, startAt: referenceAt, hours: 6, expectedIdentity: identity,
  });
  assert.equal(materialized[4].sources.waterTemperature.nativeSteps.length, 2);
  const wrongPart = native(4);
  wrongPart.sources.waterTemperature.entityId = 'PART::different-part';
  const input = {
    part: watchedPart, referenceAt, expectedDmiIdentity: identity,
    componentInputs: { copernicusComponentIndex: null, openMeteoComponentIndex: null },
    sourceRows: [{ ...hour(0, 7.123), sources: { waterTemperature: { provider: 'unverified-provider' } } },
      hour(1, null), ...materialized.slice(3, 5)],
    nativeRowsByScope: { active: { first: endpoints[0], second: endpoints[1], wrongPart,
      before: native(-1), outer: native(114), nonNumeric: { ...native(6), 'water-temperature': '7.123' } }, protected: {} },
    finalRows: [hour(0, null), hour(1, null), hour(2, null), hour(3, 7.123, { provider: 'dmi', status: 'verified' }),
      hour(4, 7.123, { provider: 'not-for-output', status: 'verified' }),
      hour(5, 7.123, { provider: 'copernicus', status: 'verified' }),
      hour(6, 7.123, { provider: 'open-meteo', status: 'verified' }),
      hour(114, null)],
  };
  const result = safeWaterTemperatureEligibility(input);
  assert.deepEqual(result, {
    partId: 'public-part', forecastHours: 114,
    selected: { dmi: 1, copernicus: 1, 'open-meteo': 1, unknownSource: 1, missing: 3, unobserved: 107 },
    missingInputEvidence: {
      dmi: { eligible: 0, notEligible: 1, noSavedValue: 1, unobserved: 1 },
      copernicus: { eligible: 0, noEligibleCandidate: 0, indexUnavailable: 3 },
      'open-meteo': { eligible: 0, noEligibleCandidate: 0, indexUnavailable: 3 },
    },
    dmiNativeEndpoints: { active: { stored: 3, verified: 2 }, protected: { stored: 0, verified: 0 }, historical: null },
    dmiMaterialization: { materializedHours: 3, eligibleBracketHours: 2, unobservedHours: 110 },
  });

  const traceStart = source.indexOf('if (RAVSCORE_CURRENT_TRACE_PATH && WATER_TEMPERATURE_TRACE_PARTS.has(part.partId))');
  const traceEnd = source.indexOf('const sourceAgeHour', traceStart);
  assert.ok(traceStart > 0 && traceEnd > traceStart);
  const runTrace = (partId, selection) => {
    const reports = [];
    const bulkId = identity.entityId;
    vm.runInNewContext(source.slice(traceStart, traceEnd), {
      part: { ...watchedPart, partId }, zoneId: watchedPart.zoneId, bulkId, partDmiIdentity: identity,
      partForecastStartAt: referenceAt, RAVSCORE_CURRENT_TRACE_PATH: 'fixture',
      WATER_TEMPERATURE_TRACE_PARTS: new Set([watchedPart.partId]), initialSelection: { source: selection },
      bulkCache: { zones: { [bulkId]: { hourly: input.nativeRowsByScope.active } } },
      deployedBulkCache: { zones: {} }, historicalDmiBulkCache: null, safeWaterTemperatureEligibility,
      componentInputs: input.componentInputs, waterTemperatureEligibility: reports,
      record: { hourly: input.sourceRows }, hourly: input.finalRows,
    });
    return reports;
  };
  assert.deepEqual(runTrace(watchedPart.partId, 'ORDINARY'), [result]);
  assert.deepEqual(runTrace(watchedPart.partId, 'POINT_ACTIVATION')[0].dmiNativeEndpoints,
    { ...result.dmiNativeEndpoints, protected: null });
  assert.deepEqual(runTrace('unwatched-part', 'ORDINARY'), []);
});

test('normal PART production plans on current central identity and passes the prepared indexes into scoring', async () => {
  let planned = false, scored = false, originRead = false, companionsRead = false, historyRead = false;
  const retainedInput = { history: new Map(), previousCalibration: null, previousReferenceAt: reference };
  const previousConditionsProof = { sha256: 'synthetic-only' };
  const emptyCompanions = [];
  const safeLogs = [];
  const stages = [];
  const output = { weatherEngine: {} };
  const waterSourceRoutingContext = { sources: [], index: new Map(), routing: {}, haversineKm: () => 0 };
  const context = vm.createContext({ path, process: ordinaryProcess, output, generatedAt: reference,
    safeWeatherComponentSummary, console: { log: line => safeLogs.push(JSON.parse(line)) },
    coastalPartsContract: { enabled: true, zones: { CURRENT: [part] } },
    features: [{ properties: { id: 'CURRENT' } }], nextDmiForecastStore: {}, dmiBulkCache: {},
    persistedDmiPartRows: new Map(), historicalDmiBulkCache: {}, activeParts: [part],
    deployedDmiBulkCache: {}, liveCurrentPilot: {}, previous: {}, previousPrivateCandidateGRuntime: null,
    coastalPointStateInjections: {}, ravScoreCheckpoint: { loaded: false },
    historicalWaveInputTransition: null, stateEpochView: null,
    currentFamilyColdStart: null, coldInputs: null, archivedWeatherRestartView: null,
    readEstablishedNativeCurrentOrigin: async contract => {
      assert.equal(planned, true, 'fixed origin read follows prepared normal inputs');
      assert.equal(contract, context.coastalPartsContract);
      originRead = true;
      return null; // This legacy orchestration fixture claims no origin/native authority.
    },
    previousConditionsProof,
    readRetainedOpenMeteoCurrentHistory: async input => {
      assert.equal(originRead, true); assert.equal(companionsRead, false);
      assert.equal(input.targetReferenceAt, reference);
      assert.equal(input.registry, context.coastalPartsContract);
      assert.equal(input.previousConditionsProof, previousConditionsProof);
      historyRead = true;
      return retainedInput;
    },
    readCurrentPrivateRuntimeCompanions: async at => {
      assert.equal(originRead, true, 'companion read follows the existing origin boundary');
      assert.equal(historyRead, true, 'optional history is read before native companions');
      assert.equal(at, reference); assert.equal(companionsRead, false);
      companionsRead = true;
      return emptyCompanions; // No fabricated original B or native proof in this orchestration fixture.
    },
    waterSourceRoutingContext, applyVerifiedWaterSourceRoutingToPartHourly,
    assertDmiPartHourlyGridSamplingApplicable,
    RESEARCH_HISTORY_HOURS: 72, OPEN_METEO_FUTURE_HOURS: 121, OPEN_METEO_NATIVE_NEAREST_POLICIES,
    COMPONENT_COPERNICUS_BUDGET_MS: 0, COMPONENT_OPEN_METEO_BUDGET_MS: 0,
    reportWeatherBuildStage: (stage, details = {}) => stages.push({ stage, details }),
    feggesundNeighborSourcesByTime: () => new Map(),
    dmiExpectedIdentityForPart: target => {
      assert.equal(target.zoneId, 'CURRENT');
      return { entityId: `PART::${target.partId}` };
    },
    localPartRuntimeProperties: (_parent, _part, id) => ({ id }),
    buildPartDmiForecastWithProtectedRetention: (_feature, _bulk, protectedBulk, at, options) => {
      assert.equal(at, reference);
      assert.equal(protectedBulk, context.deployedDmiBulkCache);
      assert.equal(options.startAt, reference);
      return { hourly: [{ time: reference }], localMaterialization: true };
    },
    applyFeggesundOperationalWaveProxy: record => record,
    verifiedIntegratedPartHourly: (record, _bulk, id, target, inputs) => {
      assert.equal(record.localMaterialization, true); assert.equal(id, 'PART::P1');
      assert.equal(target.zoneId, 'CURRENT');
      assert.notEqual(inputs, verifiedInputs, 'planning owns only its explicit applicability wrapper');
      assert.deepEqual(Object.keys(inputs).sort(),
        [...Object.keys(verifiedInputs), 'requireNativeGridSampling', 'liveCurrentPilot'].sort());
      for (const [key, value] of Object.entries(verifiedInputs)) assert.equal(inputs[key], value);
      assert.equal(inputs.requireNativeGridSampling, false);
      assert.equal(inputs.liveCurrentPilot, context.liveCurrentPilot);
      return record.hourly;
    },
    prepareWeatherComponentRuntime: async options => {
      planned = true;
      assert.equal(options.productionReferenceAt, reference);
      assert.equal(options.retentionStartAt, '2026-09-16T12:00:00.000Z');
      assert.equal(options.retentionEndAt, '2026-09-24T12:00:00.000Z');
      assert.equal(options.openMeteoSpatialPolicies, OPEN_METEO_NATIVE_NEAREST_POLICIES);
      assert.equal(options.copernicusBudgetMs, 0); assert.equal(options.openMeteoBudgetMs, 0);
      assert.equal(options.readVerifiedHourly(options.parts[0], verifiedInputs)[0].time, reference);
      return { inputs: verifiedInputs, summary: { prepared: true },
        buildTimingMs: { retainedOpenMeteo: 125, retainedCopernicus: 250,
          needsPlanning: 375, copernicusCritical: null, copernicusUpgrade: null, openMeteoRefresh: 0 } };
    },
    scoreCoastalPartsRuntime: (...args) => {
      assert.equal(safeLogs.length, 1, 'supplier evidence is emitted before replay can fail');
      assert.equal(safeLogs[0].kind, 'weather-component-coverage');
      assert.equal(planned, true); assert.equal(args[12], verifiedInputs);
      assert.equal(originRead, true, 'fixed origin read must finish before scoring');
      assert.equal(args[19], null, 'unqualified fixture retains the full old pipeline path');
      assert.equal(args[14], waterSourceRoutingContext);
      assert.equal(args[15], context.persistedDmiPartRows);
      assert.equal(args[18], null, 'ordinary weather does not request a new epoch');
      assert.equal(args[21], null, 'ordinary weather does not request an archive-isolated restart');
      assert.equal(args[16], context.historicalDmiBulkCache);
      assert.equal(companionsRead, true);
      assert.equal(args[22], emptyCompanions, 'only the reader result reaches normal scoring');
      assert.equal(args[23], retainedInput.history);
      assert.equal(args[24], retainedInput.previousCalibration);
      assert.equal(args[25], retainedInput.previousReferenceAt);
      scored = true; return { completeLocalBuild: true,
        buildTimingMs: { nativePartRecord: 125, nativePartProof: 250, partHourlyRouting: 375 } };
    },
    packDmiPartContinuity: async (_selected, selectedParts, at) => {
      assert.equal(selectedParts, context.activeParts);
      assert.equal(at, reference);
      return { synthetic: true };
    },
  });
  context.verifiedPartScalarPlanningHourly = vm.runInContext(`(${verifiedPartScalarPlanningHourly.toString()})`, context);
  await vm.runInContext(`(async () => { ${source.slice(start, end)} })()`, context);
  assert.equal(scored, true);
  assert.equal(output.weatherEngine.componentFallback.prepared, true);
  assert.deepEqual(stages.map(value => value.stage), ['part-planning-records-ready',
    'component-runtime-ready', 'native-current-contexts-ready', 'coastal-score-computed', 'coastal-score-runtime-ready']);
  assert.ok(Number.isFinite(stages[0].details.workSeconds.partPlanningRecords)
    && stages[0].details.workSeconds.partPlanningRecords >= 0);
  assert.deepEqual(JSON.parse(JSON.stringify(stages[1].details.workSeconds)), {
    retainedOpenMeteo: 0.125, retainedCopernicus: 0.25, needsPlanning: 0.375,
    copernicusCritical: null, copernicusUpgrade: null, openMeteoRefresh: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(stages[3].details.workSeconds)), {
    nativePartRecord: 0.125, nativePartProof: 0.25, partHourlyRouting: 0.375 });
  assert.equal(JSON.stringify(stages).includes('fromPrivateAuthority'), false);
  assert.equal(JSON.stringify(stages).includes('PART::P1'), false);
  assert.deepEqual(JSON.parse(JSON.stringify(output)), { weatherEngine: { componentFallback: { prepared: true } } });
  assert.equal(safeLogs[0].prepared, undefined, 'raw summary fields do not reach logs');
});

test('durable selected-input marker precedes provenance, public shards and compact private output', () => {
  const score = source.indexOf('coastalPartScoreBuild = coastalPartsContract.enabled');
  const save = source.indexOf('output.weatherComponentInputs = await persistWeatherComponentSelections(weatherComponents);');
  const provenance = source.indexOf('enrichCurrentProvenanceDocuments({', save);
  const publicRuntime = source.indexOf('writePublicRuntimeFromFull(output)', provenance);
  const compact = source.indexOf('compactPrivateConditionsForPersistence(output, publicHourPack.marker)', publicRuntime);
  const conditions = source.indexOf('writeBoundedJsonAtomic(stagedConditionsPath, privateOutput)', compact);
  assert.ok(score > 0 && save > score && provenance > save && publicRuntime > provenance
    && compact > publicRuntime && conditions > compact);
  assert.match(source, /recordSelectedWeatherComponents\(componentInputs\.componentSelectionHistory, \{ \.\.\.part, zoneId \}, hourly\)/);
  assert.match(source, /COMPONENT_COPERNICUS_BUDGET_MS = WEATHER_CACHE_ONLY \? 0/);
  assert.match(source, /COMPONENT_OPEN_METEO_BUDGET_MS = WEATHER_CACHE_ONLY \? 0/);
  const routing = source.indexOf('const routedWater = waterSourceRoutingContext');
  const trace = source.indexOf('furWaterRoutingTrace = routedWater.diagnostic', routing);
  const wrap = source.indexOf('const furWaterRoutingDiagnostic = buildFurWaterRoutingDiagnostic(');
  const persist = source.indexOf('output.furWaterRoutingDiagnostic = furWaterRoutingDiagnostic', wrap);
  assert.ok(routing > 0 && trace > routing && wrap > score && persist > wrap && persist < publicRuntime);
  assert.match(source,/previousRoutingDiagnostic: previous\?\.furWaterRoutingDiagnostic \?\? null/);
  assert.match(source,/diagnosticReferenceAt: generatedAt/);
  assert.ok(PRIVATE_RUNTIME_PRODUCER_SOURCE_FILES.includes('scripts/lib/fur-water-routing-diagnostic.mjs'));
});

test('scalar planning and public current scoring use their own exact applicability horizons', async () => {
  // Existing complete synthetic originals/closure; no new provenance labels.
  const fixtureSlice = (file, from, until) => {
    const text = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
    const first = text.indexOf(from), last = text.indexOf(until, first);
    assert.ok(first >= 0 && last > first, `existing fixture boundary ${file}`);
    return text.slice(first, last);
  };
  const closure = Function('crypto', 'copernicusLiveRecordProjectionSha256',
    fixtureSlice('./test-current-operational-live-adapter.mjs',
      'const canonicalJson =', 'const regionalReferenceSeed =')
      + '; return { live, part: copPart, reference: REFERENCE };')(
    crypto, copernicusLiveRecordProjectionSha256);
  const selectedPart = { ...closure.part, onshoreDirectionDeg: 90 };
  const at = new Date(closure.reference).toISOString();
  const time = offset => new Date(Date.parse(at) + offset * 3600000).toISOString();
  const identity = dmiExpectedIdentityForPart(selectedPart);
  const original = Function('part', 'identity', 'time',
    fixtureSlice('./test-dmi-protected-tuple-continuity.mjs',
      'const vectorSelection =', 'const options =') + '; return { row, bulk };')(
    selectedPart, identity, time);
  const record = { point: selectedPart.waterPoint,
    hourly: Array.from({ length: 121 }, (_, i) => original.row(i)) };
  const sanitize = value => verifiedIntegratedPartHourly(value, original.bulk,
    identity.entityId, selectedPart, { requireNativeGridSampling: false });
  const originalBytes = JSON.stringify({ record, bulk: original.bulk, live: closure.live });
  const scalarFields = ['windSpeedMps', 'windDirectionDeg', 'waveHeightM', 'wavePeriodS',
    'waveDirectionDeg', 'waterLevelCm', 'waterLevelTrendCm3h', 'waterTemperatureC'];
  const scalarView = rows => rows.map(row => Object.fromEntries(
    ['time', ...scalarFields].map(key => [key, row[key]])));
  const routing = { sources: [], index: new Map(), routing: {}, haversineKm: () => 0 };
  const planningEnd = source.indexOf('\nlet coastalPartScoreBuild;', start);
  const scoreStart = source.indexOf('      const operationalDmiRecord = applyFeggesundOperationalWaveProxy(');
  const scoreEnd = source.indexOf('\n      if (routedWater.diagnostic)', scoreStart);
  assert.ok(planningEnd > start && scoreStart >= 0 && scoreEnd > scoreStart);
  const common = { path, process: ordinaryProcess, generatedAt: at, liveCurrentPilot: null,
    currentFamilyColdStart: null, coldInputs: null, archivedWeatherRestartView: null,
    applyVerifiedWaterSourceRoutingToPartHourly, assertDmiPartHourlyGridSamplingApplicable,
    verifiedIntegratedPartHourly, verifiedBulkCurrent, dmiExpectedIdentityForPart,
    mergeActiveNativeLiveCurrentPilotIntoRecord,
    applyFeggesundOperationalWaveProxy: value => value,
    waterSourceRoutingContext: routing };
  const runScore = (input, live = null) => vm.runInNewContext(
    `(() => { ${source.slice(scoreStart, scoreEnd)}; return hourly; })()`, {
      ...common, liveCurrentPilot: live, dmiRecord: input, part: selectedPart,
      zoneId: selectedPart.zoneId, bulkCache: original.bulk, bulkId: identity.entityId,
      partDmiIdentity: identity, feggesundSourcesByTime: new Map(), componentInputs: {},
      parent: { properties: { id: selectedPart.zoneId } }, partForecastStartAt: at,
      RAVSCORE_PUBLIC_FORECAST_HOURS: 118,
    });
  const runPlan = async input => {
    let planned, originRead = false, companionsRead = false;
    const historyWarnings = [];
    const context = vm.createContext({ ...common,
      output: { weatherEngine: {} }, console: { log() {}, warn: message => historyWarnings.push(message) }, safeWeatherComponentSummary,
      previousConditionsProof: null,
      readRetainedOpenMeteoCurrentHistory: async input => {
        assert.equal(originRead, true); assert.equal(companionsRead, false);
        assert.equal(input.targetReferenceAt, at);
        throw new Error('SYNTHETIC_OPTIONAL_HISTORY_UNAVAILABLE');
      },
      coastalPartsContract: { enabled: true, zones: { [selectedPart.zoneId]: [selectedPart] } },
      readEstablishedNativeCurrentOrigin: async contract => {
        assert.ok(planned, 'fixed origin read follows actual scalar planning');
        assert.equal(contract, context.coastalPartsContract);
        assert.equal(originRead, false, 'one fixed origin read per normal planning pass');
        originRead = true;
        return null; // Legacy scalar fixture has no authenticated origin handle.
      },
      readCurrentPrivateRuntimeCompanions: async target => {
        assert.equal(originRead, true); assert.equal(target, at);
        assert.equal(companionsRead, false); companionsRead = true;
        return []; // No authenticated original companion is claimed by this scalar-plan seam.
      },
      features: [{ properties: { id: selectedPart.zoneId } }], nextDmiForecastStore: {},
      dmiBulkCache: original.bulk, deployedDmiBulkCache: null, historicalDmiBulkCache: null,
      persistedDmiPartRows: new Map(), coastalPointStateInjections: {}, stateEpochView: null,
      RESEARCH_HISTORY_HOURS: 72, OPEN_METEO_FUTURE_HOURS: 121,
      OPEN_METEO_NATIVE_NEAREST_POLICIES, COMPONENT_COPERNICUS_BUDGET_MS: 0,
      COMPONENT_OPEN_METEO_BUDGET_MS: 0, reportWeatherBuildStage() {},
      feggesundNeighborSourcesByTime: () => new Map(),
      localPartRuntimeProperties: (_parent, _part, id) => ({ id }),
      buildPartDmiForecastWithProtectedRetention: () => input,
      prepareWeatherComponentRuntime: async options => {
        const hourly = options.readVerifiedHourly(options.parts[0], {});
        const needs = buildWeatherComponentNeeds({ parts: options.parts,
          productionReferenceAt: at, readVerifiedHourly: () => hourly });
        planned = { hourly, needs };
        return { inputs: {}, summary: {} };
      },
    });
    context.verifiedPartScalarPlanningHourly = vm.runInContext(`(${verifiedPartScalarPlanningHourly.toString()})`, context);
    await vm.runInContext(`(async () => { ${source.slice(start, planningEnd)} })()`, context);
    assert.equal(originRead, true, 'normal planning excerpt completed its fixed origin read');
    assert.equal(companionsRead, true, 'the normal companion boundary is included in the planning excerpt');
    assert.deepEqual(historyWarnings, ['RAVSCORE_RETAINED_OPEN_METEO_HISTORY_UNAVAILABLE']);
    return planned;
  };
  const plan = await runPlan(record);
  assert.equal(plan.hourly.length, 121);
  assert.deepEqual(scalarView(plan.hourly), scalarView(sanitize(record)));
  for (const [component, coverage] of Object.entries(plan.needs.summary)) {
    assert.notEqual(component, 'current');
    assert.equal(coverage.valid, 118);
    assert.equal(coverage.missing, 0);
  }
  assert.equal(plan.needs.summary.waterLevel.trendMissing, 0,
    'all last public T+3 trends retain their actual private support');
  assert.equal(plan.needs.needs.length, 0);
  const waterOnly = structuredClone(record);
  for (const row of waterOnly.hourly) {
    for (const key of ['currentUMps', 'currentVMps', 'windSpeedMps', 'windDirectionDeg',
      'waveHeightM', 'wavePeriodS', 'waveDirectionDeg', 'waterTemperatureC']) delete row[key];
    for (const component of ['current', 'wind', 'wave', 'waterTemperature']) delete row.sources[component];
  }
  const waterPlan = await runPlan(waterOnly);
  assert.equal(waterPlan.needs.summary.waterLevel.valid, 118);
  assert.equal(waterPlan.needs.summary.waterLevel.trendMissing, 0);
  assert.equal(waterPlan.needs.summary.wind.missing, 118);
  const unknown = error => error.code === 'DMI_GRID_SAMPLING_APPLICABILITY_REQUIRED'
    && error.samplingStatus === 'unknown';
  assert.throws(() => runScore(record), unknown, 'unknown public current still stops scoring');
  const first = { ...record, hourly: record.hourly.slice(0, 1) };
  assert.equal(runScore(first, closure.live)[0].currentProvenance.provider, 'copernicus',
    'actual scoring assembles an independently qualified closure before its strict gate');
  for (const live of [{ ...closure.live, operationalClosure: null },
    { ...closure.live, entries: closure.live.entries.map(entry => entry.partId === selectedPart.partId
      ? { ...entry, recordProjectionSha256: `sha256:${'0'.repeat(64)}` } : entry) }]) {
    assert.throws(() => runScore(first, live), unknown);
  }
  const corrected = structuredClone(record);
  for (const row of corrected.hourly.slice(0, 118)) {
    const current = row.sources.current;
    const sampling = { contractId: 'dmi-native-grid-sampling-v1', elementIndex: 0,
      gridIndexIdentitySha256: 'c'.repeat(64), coordinateInterpretation: 'dmi-dkss-grib1-header-endpoints-v1',
      gridDefinitionSha256: current.gridDefinitionSha256, gridPoint: [...current.gridPoint],
      fieldSet: [...current.fieldSet], optionalFieldSet: [...current.optionalFieldSet] };
    current.nativeGridSampling = sampling;
    current.nativeSteps[0].nativeGridSampling = structuredClone(sampling);
  }
  const scored = runScore(corrected);
  assert.equal(scored.length, 121, 'scope the gate, never truncate scalar/continuity output');
  assert.deepEqual(scalarView(scored), scalarView(plan.hourly));
  for (let index = 0; index < 121; index++) {
    assert.deepEqual(scored[index].sources, corrected.hourly[index].sources);
  }
  for (const index of [0, 117]) {
    const missing = structuredClone(corrected);
    delete missing.hourly[index].sources.current.nativeGridSampling;
    delete missing.hourly[index].sources.current.nativeSteps[0].nativeGridSampling;
    assert.throws(() => runScore(missing), unknown, `public H${index} remains fail-closed`);
  }
  const contradictory = structuredClone(corrected);
  contradictory.hourly[117].sources.current.nativeGridSampling.elementIndex += 1;
  assert.throws(() => runScore(contradictory), error =>
    error.code === 'DMI_GRID_SAMPLING_APPLICABILITY_REQUIRED' && error.samplingStatus === 'contradictory');
  assert.equal(JSON.stringify({ record, bulk: original.bulk, live: closure.live }), originalBytes,
    'original payloads, historical source fields and closure are never repaired or mutated');
});

test('Feggesund wave-only preflight retains original 3x118 wave choices without authorizing unknown current', () => {
  const extract = (first, next) => {
    const from = source.indexOf(first), until = source.indexOf(next, from);
    assert.ok(from >= 0 && until > from, `normal producer boundary ${first}`);
    return source.slice(from, until);
  };
  const originalFixture = fs.readFileSync(
    new URL('./test-dmi-protected-tuple-continuity.mjs', import.meta.url), 'utf8');
  const fixtureSlice = (first, next) => {
    const from = originalFixture.indexOf(first), until = originalFixture.indexOf(next, from);
    assert.ok(from >= 0 && until > from, `existing original fixture ${first}`);
    return originalFixture.slice(from, until);
  };
  const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
  const dependencyScope = {
    ...normalDmiRecord,
    createDmiForecastRecord, DMI_FORECAST_HOURS, normalizeForecastHourly,
    verifiedDmiNativeComponentSource, verifiedDmiForecastComponentSource,
    verifiedBulkCurrent, verifiedIntegratedPartHourly, dmiExpectedIdentityForPart,
    buildDmiMarineComponentwiseHourly, recoverDmiMarineRunSeamHours,
    preferQualifiedDmiComponentSource, dmiWaveDirectionMatchesSource,
    repairWaterLevelContinuity, localPartRuntimeProperties,
    FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID, FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS,
    FEGGESUND_WAVE_DISPOSITIONS, buildFeggesundWaveProxy,
    bindVerifiedFeggesundWaveSource, buildFeggesundWaveInputProofEntry,
    buildFeggesundWaveCoverageProof,
    ravScoreNumber: number, num: number,
    CURRENT_VECTOR_SEMANTICS_VERSION: 3, RAVSCORE_PUBLIC_FORECAST_HOURS: 118,
    ACCEPTED_FORECAST_HOURS: 118, SHORT_DMI_WATER_GAP_HOURS: 6,
    WATER_LEVEL_JUMP_WARN_CM: 35,
  };
  const normal = Function(...Object.keys(dependencyScope),
    `${extract('function feggesundNeighborSourcesByTime(', 'function mergeBulkCacheIntoForecastStore(')}
     return { buildPartDmiForecastWithProtectedRetention, applyFeggesundOperationalWaveProxy,
       preflightFeggesundOperationalWaveReadiness, verifiedFeggesundNeighborSource };`)(
    ...Object.values(dependencyScope));
  const at = '2026-09-01T00:00:00.000Z';
  const time = offset => new Date(Date.parse(at) + offset * 3_600_000).toISOString();
  const zoneId = FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID;
  const parts = ['DIRECT', 'HISTORICAL', 'PROXY'].map(name => ({
    partId: `SYNTHETIC-FEGGESUND-${name}`, name, parentZoneId: zoneId, zoneId,
    waterPoint: [8, 55], landPoint: [8, 55.01], onshoreDirectionDeg: 90,
  }));
  const makeOriginal = (part, identity = dmiExpectedIdentityForPart(part)) => Function(
    'part', 'identity', 'time',
    `${fixtureSlice('const vectorSelection =', 'const options =')}
     ${fixtureSlice('const asNative = rows =>', 'const nativeHistorical =')}
     return { row, bulk, asNative };`)(part, identity, time);
  const originals = parts.map(part => makeOriginal(part));
  const active = { ...originals[0].bulk, generatedAt: at, zones: {} };
  const deployed = { ...active, zones: {} }, historical = { ...active, zones: {} };
  const removeWave = row => {
    for (const key of ['waveHeightM', 'wavePeriodS', 'waveDirectionDeg']) delete row[key];
    delete row.sources.wave;
    return row;
  };
  for (const [index, part] of parts.entries()) {
    const fixture = originals[index], id = dmiExpectedIdentityForPart(part).entityId;
    const rows = (run, revision, delta, waveAt) => Array.from({ length: 121 }, (_, offset) => {
      const row = fixture.row(offset, run, revision, delta);
      return waveAt(offset) ? row : removeWave(row);
    });
    active.zones[id] = fixture.asNative(rows(-6, -5, 1,
      offset => index === 0 && offset < 59)).zones[id];
    deployed.zones[id] = fixture.asNative(rows(-12, -11, 0,
      () => index === 0)).zones[id];
    historical.zones[id] = fixture.asNative(rows(-18, -17, 0,
      offset => index === 1 && offset < 59)).zones[id];
  }
  const sourcesByTime = new Map();
  for (let offset = 0; offset < 59; offset += 1) {
    const sources = FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS.map(parentZoneId => {
      const identity = { entityId: parentZoneId, parentZoneId, entityType: 'parent-zone',
        samplingContext: 'parent-zone-water-point', samplingPoint: [8, 55] };
      const fixture = makeOriginal({ waterPoint: [8, 55] }, identity);
      const bound = normal.verifiedFeggesundNeighborSource(fixture.row(offset), identity);
      assert.ok(bound, 'neighbor tuple must pass the actual DMI source verifier');
      return bound;
    });
    sourcesByTime.set(time(offset), sources);
  }
  const parent = { properties: { id: zoneId, coastType: 'east' } };
  const inputs = { contract: { zones: { [zoneId]: parts } },
    parentById: new Map([[zoneId, parent]]), bulkCache: active, deployedBulkCache: deployed,
    historicalBulkCache: historical, persistedDmiPartRows: new Map(),
    pointStateInjections: {}, generatedAt: at, forecastStartAt: at, sourcesByTime,
    componentInputs: { requireNativeGridSampling: true } };
  const originalBytes = JSON.stringify({ active, deployed, historical, sources: [...sourcesByTime] });
  const selected = parts.map(part => {
    const identity = dmiExpectedIdentityForPart(part);
    const feature = { type: 'Feature', geometry: { type: 'Point', coordinates: part.waterPoint },
      properties: localPartRuntimeProperties(parent.properties, part, identity.entityId) };
    const record = normal.buildPartDmiForecastWithProtectedRetention(feature, active, deployed, at,
      { startAt: at, expectedIdentity: identity, historicalBulkCache: historical });
    assert.equal(record.hourly.length, 121, 'all private T+3 support hours are retained');
    const operational = normal.applyFeggesundOperationalWaveProxy(record, part, sourcesByTime);
    const sanitized = verifiedIntegratedPartHourly(operational, active, identity.entityId, part,
      { requireNativeGridSampling: false });
    assert.equal(sanitized.length, 121);
    assert.equal(typeof sanitized[117].waterLevelTrendCm3h, 'number',
      'the last public water trend uses the original T+3 endpoint');
    assert.throws(() => verifiedIntegratedPartHourly(operational, active, identity.entityId, part,
      { requireNativeGridSampling: true }), error =>
      error.code === 'DMI_GRID_SAMPLING_APPLICABILITY_REQUIRED' && error.samplingStatus === 'unknown',
    'actual selected-current use stays fail-closed; wave readiness is not current authority');
    return { record, sanitized };
  });
  assert.equal(selected[0].record.hourly[0].sources.wave.modelRun, time(-6),
    'genuinely newer active wave keeps normal priority');
  assert.equal(selected[0].record.hourly[117].sources.wave.modelRun, time(-12),
    'the original protected wave fills the exact active hole');
  assert.equal(selected[1].record.hourly[0].sources.wave.modelRun, time(-18),
    'the original historical wave fills the exact active/protected hole');
  const proof = normal.preflightFeggesundOperationalWaveReadiness(inputs);
  assert.equal(proof.entries.length, 354);
  for (const disposition of Object.values(FEGGESUND_WAVE_DISPOSITIONS)) {
    assert.ok(proof.counts[disposition] > 0, 'direct, proxy and honest MISSING are all exercised');
  }
  const expected = buildFeggesundWaveCoverageProof({ forecastStartAt: at, forecastHours: 118,
    partIds: parts.map(part => part.partId), entries: selected.flatMap(({ sanitized }, index) =>
      sanitized.slice(0, 118).map(hour => buildFeggesundWaveInputProofEntry({
        partId: parts[index].partId, time: hour.time, hour, part: parts[index],
        componentInputs: inputs.componentInputs }))) });
  assert.deepEqual(proof, expected, 'readiness exactly matches normal wave selection, not a count waiver');
  assert.equal(inputs.componentInputs.requireNativeGridSampling, true,
    'the wave-only wrapper must not mutate shared scoring inputs');
  assert.equal(JSON.stringify({ active, deployed, historical, sources: [...sourcesByTime] }), originalBytes,
    'all original cache bytes and neighbor proofs remain unchanged');
});

test('epoch scalar bridge reaches actual score/preflight/proxy and packed121 rows without OLD current', async () => {
  const fixtureText = fs.readFileSync(new URL('./test-dmi-protected-tuple-continuity.mjs', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const fixture = fixtureText.slice(fixtureText.indexOf('const vectorSelection ='), fixtureText.indexOf('const options ='));
  assert.equal(crypto.createHash('sha256').update(fixture).digest('hex'), '599011b47d8f8f4fea8fc41293e0306a3c6b1209ab217ace9f16e89126105c31');
  const at = '2026-09-01T00:00:00.000Z', time = h => new Date(Date.parse(at) + h * 3_600_000).toISOString();
  const selectedPart = { partId: 'EPOCH-SCALAR-PART', zoneId: 'EPOCH-SCALAR-ZONE', parentZoneId: 'EPOCH-SCALAR-ZONE', waterPoint: [8, 55] };
  const identity = dmiExpectedIdentityForPart(selectedPart);
  const factory = Function('part', 'identity', 'time', fixture + '; return {row, bulk};')(selectedPart, identity, time);
  const oldRecord = {zoneId: identity.entityId, point: selectedPart.waterPoint,
    hourly: Array.from({length: DMI_FORECAST_HOURS}, (_, h) => ({...factory.row(h),
      currentUMps: 999, currentVMps: 998, currentStateOnlyHold: {OLD: true}, currentCoastNormalSpeedMps: 997}))};
  // Independent synthetic native inputs precede normal projection. Never derive
  // an original bank from the selected forecast or return a fabricated PASS.
  const nativeSeeds = Array.from({length: DMI_FORECAST_HOURS}, (_, h) => {
    const current = structuredClone(factory.row(h, -6, -5).sources.current);
    for (const key of ['nativeValidTimes', 'nativeSteps', 'temporalResolution']) delete current[key];
    return {time: time(h), 'current-u': 0.4, 'current-v': 0.3, sources: {current}};
  });
  const nativeContextFor = target => {
    const targetIdentity = dmiExpectedIdentityForPart(target);
    const hourly = Object.fromEntries(nativeSeeds.map(seed => {
      const native = structuredClone(seed);
      Object.assign(native.sources.current, targetIdentity);
      return [native.time, native];
    }));
    return {...factory.bulk, generatedAt: at,
      zones: {[targetIdentity.entityId]: {...targetIdentity, hourly}}};
  };
  const nativeOriginal = nativeContextFor(selectedPart);
  const fresh = normalDmiRecord.bulkZoneToForecastRecord({type: 'Feature',
    geometry: {type: 'Point', coordinates: selectedPart.waterPoint},
    properties: {id: identity.entityId, dataPoint: selectedPart.waterPoint}}, nativeOriginal, at, null,
    {startAt: at, expectedIdentity: identity, materializeMissingHorizon: true});
  const originals = JSON.stringify({oldRecord, fresh});
  const clearAt = source.indexOf('  planningRecords.clear();', start);
  const setup = source.slice(source.lastIndexOf('\n  });', clearAt) + '\n  });'.length, clearAt + '  planningRecords.clear();'.length);
  assert.ok(clearAt > start && setup.includes('planningRecords.clear();'));
  const makeInputs = (record = oldRecord, epoch = true) => {
    const planningRecords = new Map([[selectedPart.partId, record]]), weatherComponents = {inputs: {}};
    // This source-boundary seam starts AFTER genuine archive/view admission.
    // A sentinel here exercises only route selection, not a fake epoch brand.
    Function('stateEpochView', 'planningRecords', 'weatherComponents', 'withoutCurrent',
      'currentFamilyColdStart', 'currentFamilyColdStartScalarRecord', 'archivedWeatherRestartView', setup)(
      epoch ? {} : null, planningRecords, weatherComponents, normalDmiRecord.withoutCurrent,
      null, currentFamilyColdStartScalarRecord, null);
    assert.equal(planningRecords.size, 0, 'the ordinary bounded planning map is still released');
    return weatherComponents.inputs;
  };
  const helperStart = source.indexOf('function weatherStateEpochScalarHourly(');
  const helper = helperStart < 0 ? '' : source.slice(helperStart, source.indexOf('\nfunction preflightFeggesundOperationalWaveReadiness(', helperStart));
  const proxyStart = source.indexOf('function applyFeggesundOperationalWaveProxy(');
  const proxy = source.slice(proxyStart, source.indexOf('function missingFeggesundWaveHour(', proxyStart));
  const scorer = source.indexOf('function scoreCoastalPartsRuntime(');
  const scoreStart = source.indexOf('      if (!dmiRecord)', scorer);
  const scoreBody = source.slice(scoreStart, source.indexOf('      const record = mergeActiveNativeLiveCurrentPilotIntoRecord(', scoreStart));
  const preflight = source.indexOf('function preflightFeggesundOperationalWaveReadiness(');
  const preStart = source.indexOf('    if (!dmiRecord)', preflight);
  const preBody = source.slice(preStart, source.indexOf('    // This readiness ledger consumes waves only.', preStart));
  const nativeHelperStart = source.indexOf('function assertDmiPartNativeProofBankDomain(');
  const nativeHelpers = source.slice(nativeHelperStart, source.indexOf('function assertSelectedDmiNativeOriginalsBeforeScore(', nativeHelperStart));
  assert.ok(nativeHelperStart >= 0 && nativeHelpers.includes('function buildSelectedDmiPartNativeProofBank('));
  const run = (body, result, record, inputs, part = selectedPart, neighbors = new Map()) => Function(
    'mergeHourlyPreferDmi', 'withoutCurrent', 'buildFeggesundWaveProxy', 'FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID',
    'ravScoreNumber', 'dmiRecord', 'componentInputs', 'part', 'generatedAt', 'sourcesByTime',
    'feggesundSourcesByTime', 'partForecastStartAt', 'forecastStartAt', 'expectedIdentity', 'partDmiIdentity',
    'partWithZone', 'zoneId', 'selectedDmiPartRecords', 'selectedDmiPartNativeProofs',
    'buildProtectedDmiNativeCurrentProofs', 'DMI_FORECAST_HOURS', 'nativeOriginalContexts', 'persistedNativeOriginals',
    nativeHelpers + helper + proxy + body + '\nreturn ' + result + ';')(
      normalDmiRecord.mergeHourlyPreferDmi, normalDmiRecord.withoutCurrent, buildFeggesundWaveProxy,
      FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID, value => typeof value === 'number' && Number.isFinite(value) ? value : null,
      structuredClone(record), inputs, part, at, neighbors, neighbors, at, at, dmiExpectedIdentityForPart(part),
      dmiExpectedIdentityForPart(part), part, part.zoneId, new Map(), new Map(),
      buildProtectedDmiNativeCurrentProofs, DMI_FORECAST_HOURS, [nativeContextFor(part)], null);
  const score = (record, inputs, part = selectedPart, neighbors = new Map()) => run(scoreBody,
    '({record: operationalDmiRecord, selected: selectedDmiPartRecords, nativeProofs: selectedDmiPartNativeProofs})', record, inputs, part, neighbors);
  const pre = (record, inputs, part = selectedPart, neighbors = new Map()) => run(preBody,
    'operationalRecord', record, inputs, part, neighbors);
  const inputs = makeInputs(), projected = score(fresh, inputs);
  const scalarValues = row => [row.windSpeedMps, row.waveHeightM, row.waterLevelCm, row.waterTemperatureC];
  assert.deepEqual(scalarValues(projected.record.hourly[0]), [5, 1, 12, 14],
    'all four genuine retained scalar tuples must survive the actual scorer input boundary');
  assert.equal(inputs.weatherStateEpochScalarPartRecords instanceof Map, true);
  const scalar = inputs.weatherStateEpochScalarPartRecords.get(selectedPart.partId);
  for (const row of scalar.hourly) {
    for (const key of ['currentUMps', 'currentVMps', 'currentSpeedMps', 'currentDirectionDeg',
      'currentProvenance', 'currentStateOnlyHold', 'currentCoastNormalSpeedMps']) assert.equal(Object.hasOwn(row, key), false, key);
    assert.equal(Object.hasOwn(row.sources, 'current'), false);
  }
  const selected = projected.selected.get(selectedPart.partId);
  assert.deepEqual(selected.hourly, projected.record.hourly, 'the bridged RAW selection reaches actual selectedMap before the normal proxy');
  assert.deepEqual(pre(fresh, inputs).hourly, projected.record.hourly, 'preflight and scoring consume the same scalar selection');
  for (const row of selected.hourly) {
    assert.equal(row.currentUMps, 0.4); assert.equal(row.currentVMps, 0.3);
    assert.equal(row.currentStateOnlyHold, undefined); assert.equal(row.currentCoastNormalSpeedMps, undefined);
  }
  for (const field of ['wind', 'wave', 'waterLevel', 'waterTemperature'])
    assert.deepEqual(selected.hourly[0].sources[field], oldRecord.hourly[0].sources[field], 'verbatim scalar provenance ' + field);
  const noCurrent = structuredClone(fresh);
  for (const row of noCurrent.hourly) { delete row.currentUMps; delete row.currentVMps; delete row.sources.current; }
  const noCurrentResult = score(noCurrent, inputs).record;
  assert.equal(noCurrentResult.hourly[0].currentUMps, null); assert.equal(noCurrentResult.hourly[0].currentVMps, null);
  assert.equal(noCurrentResult.hourly[0].sources.current.provider, 'missing', 'OLD current never fills an absent NEW vector');
  assert.deepEqual(scalarValues(noCurrentResult.hourly[0]), [5, 1, 12, 14]);
  const ordinary = makeInputs(oldRecord, false);
  assert.equal(ordinary.weatherStateEpochScalarPartRecords, undefined);
  assert.deepEqual(score(fresh, ordinary).record.hourly, fresh.hourly, 'non-epoch behavior remains byte-equivalent');
  for (const mutation of ['identity', 'provenance']) {
    const invalid = structuredClone(oldRecord);
    for (const row of invalid.hourly) for (const field of ['wind', 'wave', 'waterLevel', 'waterTemperature']) {
      if (mutation === 'identity') row.sources[field].entityId = 'PART::OTHER';
      else row.sources[field].assetIdentitySha256 = 'not-a-hash';
    }
    assert.deepEqual(scalarValues(score(fresh, makeInputs(invalid)).record.hourly[0]), [null, null, null, null], mutation);
  }
  const newest = structuredClone(fresh);
  for (let h = 0; h < newest.hourly.length; h++) {
    const row = factory.row(h, -6, -5, 1);
    Object.assign(newest.hourly[h], {windSpeedMps: row.windSpeedMps, windDirectionDeg: row.windDirectionDeg});
    newest.hourly[h].sources.wind = row.sources.wind;
  }
  assert.equal(score(newest, inputs).record.hourly[0].windSpeedMps, 6, 'normal genuinely newer qualified primary still wins');
  const continuity = await import('./lib/dmi-part-continuity.mjs');
  assert.equal(projected.nativeProofs.get(selectedPart.partId).selections.length, 121, 'the actual normal bank proves all selected NEW native originals');
  const pack = await continuity.packDmiPartContinuity(projected.selected, [selectedPart], at,
    {nativeCurrentProofsByPart: projected.nativeProofs});
  const restored = await continuity.unpackDmiPartContinuity(pack, [selectedPart], time(1));
  assert.equal(restored.get(selectedPart.partId).hourly.length, 121);
  assert.deepEqual(restored.get(selectedPart.partId).hourly, selected.hourly, 'actual normal pack/restore retains the bridged RAW record');
  assert.deepEqual(scalarValues(restored.get(selectedPart.partId).hourly[120]), [5, 1, 12, 14], 'the private final T+3 support is preserved');
  const clean = verifiedIntegratedPartHourly(projected.record, factory.bulk, identity.entityId, selectedPart,
    {requireNativeGridSampling: false});
  assert.deepEqual(scalarValues(clean[0]), [5, 1, 12, 14]);
  assert.equal(clean[117].waterLevelTrendCm3h, 0, 'the normal final-public T+3 sanitizer still sees its scalar support');
  const proxyPart = {...selectedPart, zoneId: FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID, parentZoneId: FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID};
  const proxyFresh = structuredClone(fresh);
  for (const row of proxyFresh.hourly) {
    for (const src of Object.values(row.sources)) src.parentZoneId = proxyPart.zoneId;
  }
  const waveMissing = structuredClone(oldRecord);
  for (const row of waveMissing.hourly) {
    delete row.waveHeightM; delete row.wavePeriodS; delete row.waveDirectionDeg; delete row.sources.wave;
    for (const src of Object.values(row.sources)) src.parentZoneId = proxyPart.zoneId;
  }
  const neighbors = new Map([[at, FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS.map((parentZoneId, i) => ({
    parentZoneId, validTime: at, provider: 'dmi', collection: 'wam_dw', component: 'wave', fallback: false,
    modelRun: time(-12), waveHeightM: 1.2, wavePeriodS: 7, waveDirectionDeg: 265, evidenceSha256: String(i + 1).repeat(64),
  }))]]);
  const proxied = score(proxyFresh, makeInputs(waveMissing), proxyPart, neighbors);
  const preProxy = pre(proxyFresh, makeInputs(waveMissing), proxyPart, neighbors);
  assert.deepEqual(preProxy.hourly, proxied.record.hourly, 'actual normal Feggesund proxy has identical scalar preflight/scoring inputs');
  assert.equal(proxied.record.hourly[0].waveInputSource, undefined, 'normal proxy proof remains in sources.wave until normal sanitizer');
  assert.equal(proxied.record.hourly[0].sources.wave.sourceClass, 'owner-approved-neighbor-wave-proxy');
  const proxyClean = verifiedIntegratedPartHourly(proxied.record, null, identity.entityId, proxyPart,
    {requireNativeGridSampling: false});
  assert.equal(proxyClean[0].waveInputSource, 'FEGGESUND_TWO_NEIGHBOR_WAVE_INTERPOLATION');
  assert.equal(proxyClean[0].waveHeightM, 1.2, 'the unchanged normal compact proxy proof passes the actual sanitizer');
  assert.equal(proxied.selected.get(selectedPart.partId).hourly[0].waveHeightM, null, 'persistence retains RAW selected input, not derived proxy');
  assert.equal(JSON.stringify({oldRecord, fresh}), originals, 'archive/NEW input records stay unchanged');
});


// This normal CI case deliberately requires the existing Copernicus Python
// runtime. A Node-only/stdlib profile must not claim this physical boundary.
test('retained scalar physical CLI preserves original files through offline CP and exact DMI planning', async () => {
  const io = fs.promises;
  const {tmpdir} = await import('node:os');
  const {fileURLToPath} = await import('node:url');
  const {spawnSync} = await import('node:child_process');
  const {packDmiPartContinuity} = await import('./lib/dmi-part-continuity.mjs');
  const {writeDmiForecastFileAtomic} = await import('./lib/dmi-forecast-file.mjs');
  const {writeDmiBulkDocument} = await import('./lib/dmi-bulk-storage.mjs');
  const {dmiWaterSourceFixture} = await import('./test-helpers/dmi-water-source-fixture.mjs');
  const {loadRetainedPartScalarPlanning, loadRetainedWeatherComponentPlanningInputs}
    = await import('./lib/weather-component-runtime.mjs');
  const repository = fileURLToPath(new URL('../', import.meta.url));
  const parent = await io.realpath(tmpdir());
  const root = await io.mkdtemp(path.join(parent, 'rr-retained-scalar-physical-'));
  const rootIdentity = await io.lstat(root, {bigint:true});
  let cleanupSafe = true;
  try {
    assert.equal(await io.realpath(root), root);
    assert.equal(path.dirname(root), parent);
    assert(rootIdentity.isDirectory() && !rootIdentity.isSymbolicLink());
    await io.mkdir(path.join(root, '.cache/copernicus-components'), {recursive:true});
    await io.mkdir(path.join(root, 'data/live'), {recursive:true});
    const H0 = '2026-01-01T00:00:00.000Z';
    const at = offset => new Date(Date.parse(H0)+offset*3600000).toISOString();
    const part = {partId:'TEST',zoneId:'ZONE-TEST',parentZoneId:'ZONE-TEST',
      name:'Syntetisk kystdel',landPoint:[2.001,1],waterPoint:[2,1],onshoreDirectionDeg:90};
    const identity = dmiExpectedIdentityForPart(part);
    const fixtureText = await io.readFile(new URL('./test-dmi-protected-tuple-continuity.mjs', import.meta.url), 'utf8');
    const from = fixtureText.indexOf('const vectorSelection =');
    const until = fixtureText.indexOf('const options =', from);
    assert(from >= 0 && until > from, 'Existing normal native fixture boundary');
    const fixture = Function('part','identity','time',fixtureText.slice(from,until)
      +';return {row,bulk};')(part,identity,at);
    const hourly = Array.from({length:121}, (_,i) => fixture.row(i));
    for (const row of hourly) {
      delete row.waterLevelCm; delete row.sources.waterLevel;
      delete row.currentUMps; delete row.currentVMps; delete row.sources.current;
    }
    const records = new Map([[part.partId,{point:part.waterPoint,zoneId:identity.entityId,
      generatedAt:H0,hourly}]]);
    assert.match(source, /packDmiPartContinuity\([\s\S]*?nativeCurrentProofsByPart: coastalPartScoreBuild\.selectedDmiPartNativeProofs/,
      'The actual normal producer uses the schema2 native-originals option');
    const partContinuity = await packDmiPartContinuity(records,[part],H0,
      {nativeCurrentProofsByPart:new Map([[part.partId,null]])});
    assert.equal(partContinuity.schemaVersion,2,'The normal packer actually produced schema2');
    const workflow = fs.readFileSync(new URL('../.github/workflows/reusable-weather-build.yml',import.meta.url),'utf8')
      .replaceAll('\r\n','\n');
    const selector = workflow.match(/^ {10}RAVRADAR_RETAINED_SCALAR_CONTEXT: >-\n {12}\$\{\{([\s\S]*?)^ {12}\}\}$/m)?.[1];
    assert.ok(selector,'Use the actual before-DMI work selector');
    const evaluateScalarContext = (schema, {
      action = 'integrated', bindingCurrent = 'true', predecessorRequired = 'false',
      predecessorPrepared = 'skipped', rawBaselineProved = '', privateRuntime = 'success',
      coldStart = false,
    } = {}) => vm.runInNewContext(selector.replace(/steps\.([a-z][a-z0-9-]*)/g,
      (_,name) => 'steps['+JSON.stringify(name)+']'), {
      steps: {
        'dmi-part-continuity-donor': {outputs:{continuity_schema:schema}},
        'private-runtime-install': {outcome:privateRuntime,outputs:{raw_baseline_proved:rawBaselineProved}},
        'operational-model': {outputs:{model:'integrated',binding_current:bindingCurrent}},
        'operational-action': {outputs:{action}},
        'assistant-later-h0-source': {outputs:{required:predecessorRequired}},
        'assistant-later-h0-prepare': {outcome:predecessorPrepared},
        'legacy-bootstrap': {outputs:{stateless_integrated_recovery:'false'}},
      },
      inputs: {
        completed_private_runtime:false,completed_private_runtime_pin:'',completed_stage_source:'',
        checkpoint_only:false,quick_confirmation:false,quick_progress_source:'',
        current_family_cold_start:coldStart,weather_state_epoch_bootstrap:false,weather_state_epoch_checkpoint_reentry:false,
        weather_state_epoch_raw_cache_key:'',weather_state_epoch_archive_key:'',weather_state_epoch_archive_catalog_sha256:'',
        native_sampling_identity_original_recovery:false,ravscore_integrated_weather_handoff_run_id:'',produce_weather_handoff:false,
        ravscore_integrated_first_cutover:false,ravscore_integrated_return:false,ravscore_candidate_g_rollback_mode:'',
      },
    });
    const schema = String(partContinuity.schemaVersion);
    assert.equal(evaluateScalarContext('1'),'ordinary-restored','Keep the existing known schema1 route');
    assert.equal(evaluateScalarContext(schema),'ordinary-restored','Normal schema2 reaches the existing planner');
    for (const unknown of ['', '0', '3', '2.0', 'unexpected', null, undefined]) {
      assert.equal(evaluateScalarContext(unknown),'','Unknown continuity schemas remain conservative');
    }
    const transition = {
      action:'integrated-historical-maintenance',bindingCurrent:'false',predecessorRequired:'true',
      predecessorPrepared:'success',rawBaselineProved:'true',
    };
    const selectedScalarContext = evaluateScalarContext(schema,transition);
    assert.equal(selectedScalarContext,'ordinary-restored','An authenticated schema2 predecessor reaches the same planner');
    assert.equal(evaluateScalarContext('1',transition),'','A transition needs a schema2 predecessor');
    for (const missing of [
      {action:'integrated'}, {bindingCurrent:'true'}, {predecessorRequired:'false'},
      {predecessorPrepared:'failure'}, {rawBaselineProved:''}, {privateRuntime:'failure'}, {coldStart:true},
    ]) {
      assert.equal(evaluateScalarContext(schema,{...transition,...missing}),'','Unqualified transitions retain native planning');
    }
    await writeDmiForecastFileAtomic(path.join(root,'data/live/dmi-forecast-cache.json'),
      {schemaVersion:1,zones:{},partContinuity});
    const station = {sourceKey:'tidewater:SYNTHETIC',stationId:'SYNTHETIC',name:'Syntetisk kilde',
      sourceType:'forecast-point',point:[2,1],registryStatus:'active-forecast-point',properties:{status:'Active'}};
    const sourceRows = Object.fromEntries(Array.from({length:49},(_,i) =>
      [at(i),dmiWaterSourceFixture(station,at(i),20+i,H0)]));
    const bulk = {...fixture.bulk,schemaVersion:2,generatedAt:H0,timeStrideHours:1,
      zones:{...fixture.bulk.zones,['SOURCE::'+station.sourceKey]:{hourly:sourceRows}}};
    const dmiPath = path.join(root,'.cache/recovery-candidate.json');
    await writeDmiBulkDocument(dmiPath,bulk);
    await writeDmiBulkDocument(path.join(root,'.cache/deployed-dmi-bulk-cache.json'),bulk);
    const writeJson = (file,value) => io.writeFile(path.join(root,file),JSON.stringify(value)+'\n',{flag:'wx'});
    await writeJson('data/live/coastal-parts-v2.json',{schemaVersion:2,enabled:true,zoneCount:1,
      partCount:1,zones:{[part.zoneId]:[part]}});
    await writeJson('data/zones.geojson',{type:'FeatureCollection',features:[{type:'Feature',
      geometry:{type:'Point',coordinates:part.waterPoint},properties:{id:part.zoneId,name:'Syntetisk zone',
        dataPoint:part.waterPoint,coastLine:[[1.9,1],[2.1,1]],onshoreDirectionDeg:90}}]});
    await writeJson('data/live/dmi-water-stations.json',{stations:[station]});
    await writeJson('data/water-level-station-routing.json',{schemaVersion:1,zones:{[part.zoneId]:{
      enabled:true,method:'manual-weights',requireAll:true,stations:[{sourceKey:station.sourceKey,weight:1}]}}});
    await writeJson('.cache/invalid-candidate.json',{schemaVersion:2,zones:[]});
    const originals = ['.cache/recovery-candidate.json','.cache/deployed-dmi-bulk-cache.json',
      '.cache/invalid-candidate.json','data/live/dmi-forecast-cache.json','data/live/coastal-parts-v2.json',
      'data/zones.geojson','data/live/dmi-water-stations.json','data/water-level-station-routing.json'];
    const snapshot = async () => Promise.all(originals.map(async file => {
      const filename = path.join(root,file), before = await io.lstat(filename,{bigint:true});
      assert(before.isFile() && !before.isSymbolicLink());
      const bytes = await io.readFile(filename), after = await io.lstat(filename,{bigint:true});
      for (const key of ['dev','ino','size','mtimeNs','birthtimeNs']) assert.equal(after[key],before[key]);
      return {file,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
        identity:['dev','ino','size','mtimeNs','birthtimeNs'].map(key => String(before[key]))};
    }));
    const before = await snapshot();
    const allowed = new Set(['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','HOME','USERPROFILE',
      'LOCALAPPDATA','APPDATA','PROGRAMFILES','PROGRAMFILES(X86)','PYTHON',
      'LD_LIBRARY_PATH','DYLD_LIBRARY_PATH']);
    const childEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.has(key.toUpperCase())));
    Object.assign(childEnv,{PYTHONDONTWRITEBYTECODE:'1',PYTHONUTF8:'1'});
    const run = (executable,args,extra={}) => {
      cleanupSafe = false;
      const child = spawnSync(executable,args,{cwd:root,env:{...childEnv,...extra},
        windowsHide:true,encoding:'utf8',timeout:150000,maxBuffer:2*1024*1024});
      // An outer timeout or an unproved nested stop never authorizes deletion.
      cleanupSafe = !child.error && child.signal === null && child.status !== null && child.status !== 2;
      assert.equal(child.error,undefined,'Physical normal child must actually close');
      assert.equal(child.signal,null,'Physical normal child must not be force-stopped');
      assert.equal(child.status,0,child.stderr);
      return child.stdout;
    };
    // Exercise the actual CLI catch after failures in its normal loader. The
    // injected child failures mint no provider data, authority or coverage.
    const cliUrl = new URL('./plan-weather-scalar-acquisition.mjs',import.meta.url).href;
    const settlementUrl = new URL('./lib/weather-transport-settlement.mjs',import.meta.url).href;
    const diagnosticProbe = String.raw`
import fs from 'node:fs/promises';
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {EventEmitter} from 'node:events';
import {fileURLToPath} from 'node:url';
const [cliUrl,settlementUrl,mode,cache,at]=process.argv.slice(1);
const readFile=fs.readFile,open=fs.open,now=Date.now;
let offset=0,triggered=false;
Date.now=()=>now()+offset;
fs.readFile=async function(file,...args){
  if(String(file).replaceAll('\\','/').endsWith('/data/live/coastal-parts-v2.json')){
    if(mode==='timeout'){const result=await readFile.call(this,file,...args);offset=300001;triggered=true;return result;}
    if(mode==='unknown'){triggered=true;throw Error('PRIVATE_FIXTURE_MESSAGE /private/fixture/source.json secret=NEVER_REPORT');}
    if(mode==='stop'){
      triggered=true;
      const {throwWeatherTransportStopUnproved}=await import(settlementUrl);
      throwWeatherTransportStopUnproved({fixtureOnly:true},Error('PRIVATE_FIXTURE_MESSAGE /private/fixture/source.json secret=NEVER_REPORT'));
    }
  }
  return readFile.call(this,file,...args);
};
// Keep the actual optional-bank read and its checked empty index. Only the
// controlled clock advances while the existing offline reader completes.
fs.open=async function(file,...args){
  try{return await open.call(this,file,...args);}
  finally{
    if(String(file).replaceAll('\\','/').endsWith('/.cache/open-meteo-part-component-bank.json')
      &&['headroom','retained-timeout'].includes(mode)){
      offset=mode==='headroom'?230001:300001;triggered=true;
    }
  }
};
if(mode==='cp-failed')childProcess.spawn=(executable,args,options)=>{
  if(!args.includes('--verify-only')||options.stdio!=='ignore')throw Error('PRIVATE_WRONG_CHILD');
  triggered=true;
  const child=new EventEmitter();child.pid=undefined;
  queueMicrotask(()=>child.emit('close',1,null));return child;
};
syncBuiltinESMExports();
process.argv=[process.execPath,fileURLToPath(cliUrl),'--cache',cache,'--at',at];
await import(cliUrl);
if(!triggered)throw Error('PRIVATE_DIAGNOSTIC_INJECTION_NOT_REACHED');
`;
    for (const [mode,expectedPhase,errorCategory,status] of [
      ['timeout','REGISTRY','TIMEOUT',1],
      ['retained-timeout','OPEN_METEO_RETAINED','TIMEOUT',1],
      ['cp-failed','COPERNICUS_VERIFY','CP_VERIFICATION_FAILED',1],
      ['unknown','REGISTRY','UNKNOWN_FAILURE',1],
      ['stop','REGISTRY','TRANSPORT_STOP_UNPROVED',2],
    ]) {
      cleanupSafe = false;
      const child = spawnSync(process.execPath,['--input-type=module','-e',diagnosticProbe,
        cliUrl,settlementUrl,mode,dmiPath,H0],{cwd:root,
        env:{...childEnv,RAVRADAR_RETAINED_SCALAR_CONTEXT:selectedScalarContext,
          RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE:'true'},windowsHide:true,
        encoding:'utf8',timeout:150000,maxBuffer:2*1024*1024});
      // These injected processes have no actual transport child; each must close.
      cleanupSafe = !child.error && child.signal === null && child.status !== null;
      assert.equal(child.error,undefined);assert.equal(child.signal,null);
      assert.equal(child.status,status);assert.equal(child.stdout,'');
      const lines=child.stderr.trim().split(/\r?\n/);
      assert.equal(lines[0],status===2?'RETAINED_SCALAR_PLAN_STOP_UNPROVED':'RETAINED_SCALAR_PLAN_UNAVAILABLE');
      assert.equal(lines.length,2,'Only the old fixed marker and closed diagnostic JSON are exposed');
      const diagnostic=JSON.parse(lines[1]);
      assert.deepEqual(Object.keys(diagnostic),['phase','errorCategory','elapsedMillis']);
      assert.equal(diagnostic.phase,expectedPhase);assert.equal(diagnostic.errorCategory,errorCategory);
      assert(Number.isSafeInteger(diagnostic.elapsedMillis)&&diagnostic.elapsedMillis>=0);
      for(const privateText of ['PRIVATE_FIXTURE_MESSAGE','/private/fixture','NEVER_REPORT','stack','stderr'])
        assert(!child.stderr.includes(privateText),'No raw private error, path or child stderr');
      await assert.rejects(io.lstat(path.join(root,'.cache/weather-scalar-needs.json')),{code:'ENOENT'});
      assert.deepEqual(await snapshot(),before,'A failed plan changes no original file or identity');
    }
    // The same normal CLI must finish after the former 180s boundary while
    // keeping a single absolute deadline and every offline reader.
    run(process.execPath,['--input-type=module','-e',diagnosticProbe,
      cliUrl,settlementUrl,'headroom',dmiPath,H0],{
        RAVRADAR_RETAINED_SCALAR_CONTEXT:selectedScalarContext,
        RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE:'true'});
    const headroomPlan = await io.readFile(path.join(root,'.cache/weather-scalar-needs.json'));
    assert.deepEqual(await snapshot(),before,'Headroom must not change any original input');
    run(process.execPath,[fileURLToPath(new URL('./plan-weather-scalar-acquisition.mjs',import.meta.url)),
      '--cache',dmiPath,'--at',H0],{RAVRADAR_RETAINED_SCALAR_CONTEXT:selectedScalarContext,
        RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE:'true'});
    assert.deepEqual(await io.readFile(path.join(root,'.cache/weather-scalar-needs.json')),headroomPlan,
      'Allowed time after 180s must produce the same complete scalar plan as the normal clock');
    const python = process.env.PYTHON ?? 'python';
    run(python,['-B','-X','utf8',fileURLToPath(new URL('./build-weather-acquisition-plan.py',import.meta.url)),
      '--at',H0,'--scalar-snapshot',dmiPath]);
    const report = JSON.parse(await io.readFile(path.join(root,'data/diagnostics/weather-acquisition-plan.json'),'utf8'));
    assert.deepEqual(report.scalarPlanning,{status:'qualified-retained-advisory',sourceAdmission:false});
    const probe = String.raw`
import sys, os, time
from pathlib import Path
from datetime import datetime
repository=Path(sys.argv[1]);sys.path.insert(0,str(repository/'scripts'))
fixture=repository/'scripts/test-dmi-dkss-primary-mode.py'
source=fixture.read_text(encoding='utf-8');namespace={'__file__':str(fixture),'__name__':'normal_physical_dmi_reader'}
exec(compile(source[:source.index('\ndef classify(')],str(fixture),'exec'),namespace)
producer=namespace['producer']
from lib.copernicus_current import load_targets
from lib.weather_acquisition_plan import read_current_acquisition_plan, scalar_gap_components_at
reference=datetime.fromisoformat('2026-01-01T00:00:00+00:00')
targets=load_targets(Path('data/live/coastal-parts-v2.json'))
os.environ.update(DMI_BULK_QUALIFIED_ACQUISITION_PLAN_PATH='.cache/weather-qualified-acquisition-plan.json',DMI_BULK_SCALAR_SNAPSHOT_PATH=str(Path('.cache/recovery-candidate.json').resolve()),DMI_BULK_CURRENT_ACQUISITION_PLAN_PATH='.cache/weather-current-acquisition-plan.json')
current=read_current_acquisition_plan('.cache/weather-current-acquisition-plan.json',production_reference_at=reference,targets=targets)
compiled,diagnostic=producer.load_qualified_scalar_acquisition_planning(targets,reference,current)
assert diagnostic['valid'] is True and diagnostic['sourceAdmission'] is False
assert scalar_gap_components_at(compiled,'2026-01-01T04:00:00Z')==set()
assert scalar_gap_components_at(compiled,'2026-01-05T00:00:00Z')=={'waterLevel'}
assert scalar_gap_components_at(compiled,'2026-01-06T00:00:00Z')=={'waterLevel'}
value,diagnostic=producer.load_qualified_scalar_acquisition_planning(targets,reference,{('TEST','2026-01-01T00:00:00Z')})
assert value is None and diagnostic['valid'] is False
producer.WORK_DEADLINE=time.monotonic()-1
value,diagnostic=producer.load_qualified_scalar_acquisition_planning(targets,reference,current)
assert value is None and diagnostic['valid'] is False
print('NORMAL_PHYSICAL_DMI_READER_PASS')
`;
    const probeLines=run(python,['-B','-X','utf8','-c',probe,repository]).trim().split(/\r?\n/);
    assert.equal(probeLines.at(-1),'NORMAL_PHYSICAL_DMI_READER_PASS');
    assert.equal(probeLines.filter(line=>line==='NORMAL_PHYSICAL_DMI_READER_PASS').length,1);
    await assert.rejects(loadRetainedPartScalarPlanning({root,dmiCachePath:path.join(root,'.cache/invalid-candidate.json'),
      productionReferenceAt:H0}));
    await assert.rejects(loadRetainedWeatherComponentPlanningInputs({privateCacheRoot:path.join(root,'.cache'),
      parts:[part],productionReferenceAt:H0,retentionStartAt:at(-72),retentionEndAt:at(120),
      readVerifiedHourly:() => { throw Error('EXPIRED_PLANNING_MUST_NOT_READ'); },
      planningDeadlineAt:Date.now()-1}),/RETAINED_SCALAR_PLANNING_DEADLINE/);
    assert.deepEqual(await snapshot(),before,'All eight original fixture files and identities remain unchanged');
  } finally {
    if (cleanupSafe) {
      const current = await io.lstat(root,{bigint:true});
      assert.equal(await io.realpath(root),root);assert.equal(path.dirname(root),parent);
      assert(current.isDirectory() && !current.isSymbolicLink());
      assert.equal(current.dev,rootIdentity.dev);assert.equal(current.ino,rootIdentity.ino);
      await io.rm(root,{recursive:true,force:false});
    }
  }
});


test('normal current history comparison uses the same UTC hour and reports only bounded evidence', () => {
  const step = 3600000;
  const time = offset => new Date(Date.parse(reference) + offset * step).toISOString();
  const state = (offset, missingOffset, coverageHours) => ({
    time: time(offset),
    historyScoreView: { available: true, coverageHours },
    continuationState: {
      currentReferenceAt: time(offset),
      currentNativeHoldAuthorization: null,
      currentNativeHoldIntervalEnds: [],
      currentEvidence: Array.from({ length: 49 }, (_, index) => ({
        time: time(offset - 48 + index),
        strength: index === missingOffset ? null : 0.123456789,
      })),
    },
  });
  const rows = [state(0, 9, 47), state(4, -1, 48)];
  const previousEvidence = [{ time: time(-39), strength: 0.123456789, coordinate: 'private-point' }];
  const recoveryHourly = [time(-39), time(-38)].map(time => ({ time, currentProvenance: { status: 'verified' } }));
  const recoverySources = [
    { record: { hourly: [
      { time: time(-39), currentProvenance: { status: 'verified', provider: 'dmi', nativeCell: 'private-point' } },
      { time: time(-38), currentProvenance: { status: 'verified', provider: 'private-provider-name' } },
      { time: time(-37), currentProvenance: { status: 'verified', provider: 'copernicus' } },
    ] } },
    { record: { hourly: [
      { time: time(-38), currentProvenance: { status: 'verified', provider: 'copernicus' } },
    ] } },
  ];
  const selectedHourly = [{ time: time(0), currentProvenance: { status: 'verified', provider: 'copernicus' } }];
  const data = { referenceAt: reference, stateRows: rows, previousEvidence, recoverySources, recoveryHourly, selectedHourly };
  const [first, nextSlot] = safeCurrentHistoryComparison(data);
  assert.deepEqual(first, {
    validAt: time(0), status: 'OBSERVED', windowStartAt: time(-48), coverageHours: 47,
    evidence: 'V'.repeat(8) + 'U' + 'V'.repeat(39),
    previous: '-'.repeat(8) + 'V' + '-'.repeat(39),
    recovery: '-'.repeat(8) + 'VV' + '-'.repeat(38),
    recoveryInputs: '-'.repeat(8) + 'DM' + '-'.repeat(38),
    selected: '-'.repeat(47) + 'C',
  });
  assert.equal(nextSlot.validAt, time(4));
  assert.equal(nextSlot.windowStartAt, time(-44));
  assert.equal(nextSlot.coverageHours, 48);
  assert.equal(nextSlot.evidence, 'V'.repeat(48));
  assert.deepEqual(safeCurrentHistoryComparison({ ...data, referenceAt: time(4) })[0], nextSlot);

  const series = { ravScoreState: { rows }, recovery: { hourly: [
    ...recoveryHourly,
    { time: time(-37), currentProvenance: { status: 'verified', collection: 'dkss_idw' } },
    { time: time(-36), currentStateOnlyHold: { status: 'verified-derived-state-only', collection: 'dkss_lf' } },
    { time: time(0), currentProvenance: { status: 'verified', collection: 'dkss_lf' } },
  ], coldStartHistoryLineage: { synthetic: true } } };
  const common = { referenceAt: reference, productionSeries: series, hasOrigin: true };
  const established = safeLf7CurrentHistoryPart({ ...common, priorSelection: 'EXISTING_INTEGRATED' });
  const cold = safeLf7CurrentHistoryPart({ ...common, priorSelection: 'COLD_START' });
  const expectedParts = new Set(['synthetic-part-one', 'synthetic-part-two']);
  const observedParts = new Map([['synthetic-part-one', established], ['synthetic-part-two', cold]]);
  const lf7 = summarizeLf7CurrentHistory(expectedParts, observedParts);
  assert.equal(lf7.requiredHistoryHours, 96);
  assert.equal(lf7.verifiedHistoryHours, 94);
  assert.equal(lf7.unknownHistoryHours, 2);
  assert.equal(lf7.replayCountsOnlyForObservedHistory, true);
  assert.equal(lf7.establishedPairAccepted, 1);
  assert.equal(lf7.coldReplayRecorded, 1);
  assert.equal(lf7.replayedForbiddenCollectionReferences, 2);
  assert.equal(lf7.replayedNamedOtherCollectionReferences, 2);
  assert.equal(lf7.replayedUnresolvedCollectionReferences, 4);
  assert.equal(lf7.replayedHoldRows, 2);
  assert.doesNotMatch(JSON.stringify(lf7), /synthetic-part|dkss_idw|dkss_lf/);
  observedParts.delete('synthetic-part-one');
  assert.equal(summarizeLf7CurrentHistory(expectedParts, observedParts), null);
  assert.doesNotMatch(JSON.stringify([first, nextSlot]), /0\.123456789|private-point|private-provider-name|strength|coordinate/);
  const held = state(-3, -1, 48);
  held.time = time(0);
  held.continuationState.currentNativeHoldAuthorization = {};
  const heldSeries = { ravScoreState: { rows: [held] }, recovery: { hourly: [
    { time: time(-51), currentProvenance: { status: 'verified', collection: 'dkss_lf' } },
    { time: time(-3), currentProvenance: { status: 'verified', collection: 'dkss_idw' } },
    { time: time(-2), currentProvenance: { status: 'verified', collection: 'dkss_lf' } },
  ] } };
  const heldHistory = safeLf7CurrentHistoryPart({ ...common, productionSeries: heldSeries, priorSelection: 'EXISTING_INTEGRATED' });
  assert.equal(heldHistory.verifiedHistoryHours, 48);
  assert.equal(heldHistory.replayedVerifiedRows, 1, 'Only the observed interval may contribute replay rows');
  assert.equal(heldHistory.replayedNamedOtherCollectionReferences, 1);
  assert.equal(heldHistory.replayedForbiddenCollectionReferences, undefined);

  const vector = (offset, collection) => ({ time: time(offset), currentSpeedMps: 0.123456789,
    currentDirectionDeg: 90, currentUMps: 0.123456789, currentVMps: 0,
    currentProvenance: { status: 'verified', collection, nativeCell: 'private-point' } });
  const fallbackTuple = vector(-26, 'dkss_idw');
  fallbackTuple.sources = { current: fallbackTuple.currentProvenance };
  fallbackTuple.currentProvenance = { status: 'unverified' };
  const priorityProjected = [{ record: { hourly: [fallbackTuple, vector(-25, 'dkss_lf'),
    vector(-24, 'dkss_idw'), vector(-23, undefined), vector(-22, 'dkss_lf'), vector(0, 'dkss_lf')] } },
  { record: { hourly: [vector(-24, 'dkss_lf'), { time: time(-26),
    currentProvenance: { status: 'verified', collection: 'dkss_lf' } }] } }];
  const compacted = { ravScoreState: { rows }, recovery: { hourly: [
    ...[-26, -25, -24, -23, 0].map(offset => ({ time: time(offset), currentProvenance: { status: 'verified' } })),
    { time: time(-21), currentProvenance: { status: 'unverified' } },
  ] } };
  const inputAt = source.indexOf('observeLf7ReplayCurrentCollections(recoverySources, partForecastStartAt)');
  const scoreAt = source.indexOf('productionSeries = buildRavScoreProductionPartSeries(', inputAt);
  const traceAt = source.lastIndexOf('if (traceLf7History) {');
  const traceEnd = source.indexOf('const sanitizedTraceHour', traceAt);
  assert.ok(inputAt > 0 && scoreAt > inputAt && traceAt > scoreAt && traceEnd > traceAt);
  const lf7ObservedHistoryParts = new Map();
  vm.runInNewContext(source.slice(traceAt, traceEnd), {
    traceLf7History: true, safeLf7CurrentHistoryPart, lf7ObservedHistoryParts, part,
    partForecastStartAt: reference, productionSeries: compacted, initialSelection: { source: 'EXISTING_INTEGRATED' },
    establishedNativeCurrentOrigin: {}, lf7ReplayCollections: observeLf7ReplayCurrentCollections(priorityProjected, reference),
  });
  const compactReport = summarizeLf7CurrentHistory(new Set([part.partId]), lf7ObservedHistoryParts);
  assert.equal(compactReport.replayedVerifiedRows, 4);
  assert.equal(compactReport.replayedUnverifiedRows, 1);
  assert.equal(compactReport.replayedNamedOtherCollectionReferences, 1);
  assert.equal(compactReport.replayedForbiddenCollectionReferences, 1);
  assert.equal(compactReport.replayedUnresolvedCollectionReferences, 2);
  assert.doesNotMatch(JSON.stringify(compactReport), /private-point|0\.123456789|dkss_idw|dkss_lf|2026-/);

  const corrupt = state(0, 9, 48);
  assert.deepEqual(safeCurrentHistoryComparison({ ...data, stateRows: [corrupt] }), [
    { validAt: time(0), status: 'UNOBSERVED' },
    { validAt: time(4), status: 'UNOBSERVED' },
  ]);
});


test('source age distinguishes unknown supplier issuance from verified weather and attributes the oldest group', () => {
  const productionReferenceAt = '2026-11-29T08:00:00.000Z';
  const rows = Array.from({ length: 673 }, (_, index) => ({
    partId: `synthetic-${index}`, selectedReferenceAt: productionReferenceAt,
    waveProvenance: { status: 'verified', provider: 'dmi', modelRun: productionReferenceAt },
  }));
  rows[0].waveProvenance.modelRun = '2026-11-24T06:00:00.000Z';
  rows[0].currentProvenance = { status: 'verified', provider: 'open-meteo', internal: 'never-copy' };
  rows[1].currentProvenance = { status: 'verified', provider: 'unknown-provider-do-not-copy' };
  const age = buildPublicWeatherSourceAge({ productionReferenceAt, partSourceRows: rows });
  const groups = safeWeatherSourceAgeComparison({ weatherSourceAge: age, partSourceRows: rows });
  assert.deepEqual(groups.find(group => group.provider === 'open-meteo'), {
    component: 'current', provider: 'open-meteo', knownCount: 0, unknownComparableAgeCount: 1,
    includesOldestKnown: false, oldestKnownAgeHours: null,
  });
  assert.deepEqual(groups.filter(group => group.includesOldestKnown), [{
    component: 'wave', provider: 'dmi', knownCount: 673, unknownComparableAgeCount: 0,
    includesOldestKnown: true, oldestKnownAgeHours: 122,
  }]);
  assert.equal(groups.find(group => group.provider === 'other').unknownComparableAgeCount, 1);
  assert.doesNotMatch(JSON.stringify(groups), /synthetic-|never-copy|unknown-provider|2026-11-24/);
  assert.equal(safeWeatherSourceAgeComparison({
    weatherSourceAge: { ...age, knownCount: age.knownCount - 1 }, partSourceRows: rows,
  }), null);
});

test('Baltic current counts require the score reference and unambiguous replay inside verified H0 history', () => {
  const referenceAt = '2026-12-07T16:00:00.000Z';
  const hour = offset => new Date(Date.parse(referenceAt) + offset * 3_600_000).toISOString();
  const baltic = datasetVersion => ({ status: 'verified', provider: 'copernicus',
    source: 'copernicus-baltic-nemo', datasetId: 'cmems_mod_bal_phy_anfc_PT1H-i', datasetVersion });
  const old = baltic('202411');
  const current = baltic('202611');
  const other = { status: 'verified', provider: 'dmi', source: 'fixture-dmi' };
  const inputs = (offset, source) => ({ time: hour(offset), currentUMps: 0.125, currentVMps: 0.5, currentProvenance: source });
  const score = (offset, source, reference = offset) => ({ time: hour(offset), ravScoreModel: { publicContext: {
    currentVerified: true, currentReferenceAt: hour(reference), currentReferenceProvenance: source,
  } } });
  const summary = createBalticCurrentSeriesObservation();
  observeBalticCurrentSeries(summary, { referenceAt,
    hourly: [inputs(0, current), inputs(1, old), { ...inputs(2, current), currentStateOnlyHold: {} },
      inputs(3, current), inputs(4, current), inputs(118, current),
      ...[-1, -2, -3, -5].map(offset => ({ time: hour(offset), currentProvenance: { status: 'verified' } }))],
    scores: [score(0, current), score(1, old), score(2, current), score(3, current, 2),
      score(4, other), score(118, current)],
    stateRows: [{ time: referenceAt, continuationState: { currentEvidence: [
      ...[-1, -2, -3, -4].map(offset => ({ time: hour(offset), strength: 0.8 })),
      { time: hour(-5), strength: null },
    ] } }],
    recoverySources: [{ record: { hourly: [inputs(-1, old), inputs(-2, old), inputs(-3, other), inputs(-5, old)] } },
      { record: { hourly: [inputs(-2, current)] } }],
  });
  assert.deepEqual(summary, { parts: 1, partsWithH0Continuation: 1,
    forecast: { series202611: 1, series202411: 1, other: 0, unattributed: 0 },
    replayInH0History: { series202611: 0, series202411: 1, other: 1, unattributed: 1 },
    carriedH0HoursWithoutOriginalAttribution: 1 });
});
