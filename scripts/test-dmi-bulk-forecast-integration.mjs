import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildDmiForecastHourly, DMI_FORECAST_HOURS } from './lib/dmi-forecast-store.mjs';
import { preferQualifiedDmiComponentSource } from './lib/weather-component-selection.mjs';
import { dmiWaveDirectionMatchesSource } from './lib/dmi-wave-tuple-proof.mjs';

const source = fs.readFileSync('scripts/update-weather.mjs', 'utf8');
const sharedRecordSource = fs.readFileSync('scripts/lib/private-dmi-recovery-record.mjs', 'utf8');
const forecastRead = source.slice(source.indexOf('async function readDmiForecastStore('),
  source.indexOf('async function readDmiForecastStore(') + 500);
assert.match(forecastRead, /await readDmiForecastFile\(DMI_FORECAST_STORE_PATH\)/,
  'the actual producer must use the same bounded recordwise forecast reader as restore');
assert.doesNotMatch(forecastRead, /JSON\.parse|fs\.readFile/,
  'forecast startup must not rebuild the national file as one JSON string');
const forecastCheckpoint = source.slice(source.indexOf('async function writeDmiForecastStoreCheckpoint('),
  source.indexOf('const output = {', source.indexOf('async function writeDmiForecastStoreCheckpoint(')));
assert.match(forecastCheckpoint,
  /writeDmiForecastFileAtomic\(DMI_FORECAST_STORE_PATH, nextDmiForecastStore\)/,
  'the actual checkpoint must use the atomic recordwise writer');
assert.doesNotMatch(forecastCheckpoint, /JSON\.stringify|fs\.writeFile/,
  'checkpoint must not serialize a national JSON string before its write chain');
assert.ok([...source.matchAll(/(?<!function )writeDmiForecastStoreCheckpoint\(\)/g)]
  .every(match => source.slice(Math.max(0, match.index - 6), match.index) === 'await '),
  'every store checkpoint call awaits completion before later store mutation');
const readySummary = source.indexOf('safeWeatherComponentSummary(weatherComponents.summary)');
assert.ok(readySummary > source.indexOf('output.weatherEngine.componentFallback = weatherComponents.summary')
  && readySummary < source.indexOf("reportWeatherBuildStage('component-runtime-ready'"),
  'the safe acquisition summary is emitted before any later score/replay failure');
const productionAdapter = fs.readFileSync('scripts/lib/ravscore-production-adapters.mjs', 'utf8');
const openMeteoPartBank = fs.readFileSync('scripts/lib/open-meteo-part-bank.mjs', 'utf8');
const bulkConverter = sharedRecordSource.slice(
  sharedRecordSource.indexOf('function bulkZoneToForecastRecord('),
  sharedRecordSource.indexOf('// END normal-record records'),
);
const protectedRetentionSource = sharedRecordSource.slice(
  sharedRecordSource.indexOf('function buildPartDmiForecastWithProtectedRetention('),
  sharedRecordSource.indexOf('function verifiedFeggesundNeighborSource('),
);
const protectedRetentionCalls = [];
const buildWithProtectedRetention = Function('bulkZoneToForecastRecord',
  'mergeHourlyPreferDmi', 'createDmiForecastRecord',
  `${protectedRetentionSource}; return buildPartDmiForecastWithProtectedRetention;`)(
  (feature, cache, generatedAt, previous, options) => {
    protectedRetentionCalls.push({ cache, previous, options });
    return { point: feature.geometry.coordinates, hourly: [], cache };
  },
  (primary, fallback) => [...primary, ...fallback],
  value => value,
);
const protectedFeature = { geometry: { coordinates: [10, 56] } };
const protectedCache = { generation: 'protected' };
const activeCache = { generation: 'active' };
buildWithProtectedRetention(protectedFeature, activeCache, protectedCache,
  '2026-09-08T12:00:00.000Z', {
    startAt: '2026-09-08T12:00:00.000Z', expectedIdentity: { entityId: 'PART::TEST' },
  });
assert.deepEqual(protectedRetentionCalls.map(call => call.cache),
  [protectedCache, activeCache],
  'the old protected DMI source must be independently rebuilt before the active forecast');
assert.equal(protectedRetentionCalls[1].previous.cache, protectedCache,
  'the active forecast must receive the old source as a verified component donor');
assert.ok(protectedRetentionCalls.every(call => call.options.materializeMissingHorizon === true),
  'a missing native hour must not silently remove the public PART/time position');
assert.match(bulkConverter, /recoverDmiMarineRunSeamHours\(\{[\s\S]*?hourly: built\.hourly, ocean, generatedAt, startAt,[\s\S]*?expectedIdentity: dmiIdentity/,
  'normal and one-off bulk conversion must run the same bounded marine seam repair');
const integratedRuntime = source.slice(
  source.indexOf('function scoreCoastalPartsRuntime('),
  source.indexOf('// Shared recovery record: collections'),
);
const hourlyMerge = sharedRecordSource.slice(
  sharedRecordSource.indexOf('const ATOMIC_COMPONENT_TUPLE_KEYS'),
  sharedRecordSource.indexOf('// END normal-record selection'),
);
const fallbackMerge = source.slice(
  source.indexOf('function mergeDmiWithFallback('),
  source.indexOf('function componentForecastHorizonHours('),
);
const tupleSelectorSource = sharedRecordSource.slice(
  sharedRecordSource.indexOf('const ATOMIC_COMPONENT_TUPLE_KEYS'),
  sharedRecordSource.indexOf('function mergeHourlyPreferDmi('),
);
const { selectAtomicComponentTuple } = Function(
  'ravScoreNumber',
  'preferQualifiedDmiComponentSource',
  `${tupleSelectorSource}; return { selectAtomicComponentTuple };`,
)(value => typeof value === 'number' && Number.isFinite(value) ? value : null,
  preferQualifiedDmiComponentSource);
const atomicMergeSource = hourlyMerge + source.slice(
  source.indexOf('function componentSource('),
  source.indexOf('function componentForecastHorizonHours('),
);
const {
  mergeHourlyPreferDmi: mergeHourlyPreferDmiForTest,
  mergeDmiWithFallback: mergeDmiWithFallbackForTest,
  materializeExactPublicWeatherHorizon: materializeExactPublicWeatherHorizonForTest,
} = Function(
  'ravScoreNumber',
  'normalizeForecastHourly',
  'verifiedDmiForecastComponentSource',
  'dmiWaveDirectionMatchesSource',
  'repairWaterLevelContinuity',
  'SHORT_DMI_WATER_GAP_HOURS',
  'WATER_LEVEL_JUMP_WARN_CM',
  'ACCEPTED_FORECAST_HOURS',
  'DMI_FORECAST_HOURS',
  'preferQualifiedDmiComponentSource',
  `${atomicMergeSource}; return {
    mergeHourlyPreferDmi,
    mergeDmiWithFallback,
    materializeExactPublicWeatherHorizon,
  };`,
)(
  value => typeof value === 'number' && Number.isFinite(value) ? value : null,
  (rows, { limit = Number.MAX_SAFE_INTEGER } = {}) => (Array.isArray(rows) ? rows : [])
    .filter(row => row && typeof row.time === 'string')
    .sort((left, right) => Date.parse(left.time) - Date.parse(right.time))
    .slice(0, limit),
  sourceValue => sourceValue ?? null,
  dmiWaveDirectionMatchesSource,
  () => ({ status: 'not-relevant-to-atomic-tuple-test' }),
  2,
  25,
  118,
  DMI_FORECAST_HOURS,
  preferQualifiedDmiComponentSource,
);

assert.deepEqual(selectAtomicComponentTuple(
  { waveHeightM: 1, wavePeriodS: 6, waveDirectionDeg: null },
  { waveHeightM: 2, wavePeriodS: 8, waveDirectionDeg: 270 },
  'wave',
).values, { waveHeightM: 2, wavePeriodS: 8, waveDirectionDeg: 270 },
'a directionless active primary wave may not borrow direction; the complete retained tuple wins');
assert.deepEqual(selectAtomicComponentTuple(
  { windSpeedMps: 5, windDirectionDeg: null },
  { windSpeedMps: 9, windDirectionDeg: 180 },
  'wind',
).values, { windSpeedMps: 9, windDirectionDeg: 180 },
'an incomplete primary wind may not mix with the retained tuple');
assert.equal(selectAtomicComponentTuple(
  { currentSpeedMps: 0.2, currentDirectionDeg: 90 },
  { currentSpeedMps: 0.3, currentDirectionDeg: 180 },
  'current',
).retained, false,
'the legacy display contract may still use an atomic speed+direction current tuple without U/V');

const atomicTestTime = '2026-09-08T12:00:00.000Z';
const retainedSource = (component, modelRun) => ({
  provider: 'dmi', component, modelRun, entityId: 'PART::TEST',
  optionalFieldSet: component === 'wave' ? ['mean-wave-dir'] : [],
  parentZoneId: 'ZONE-TEST', entityType: 'coastal-part',
  samplingContext: 'coastal-part-water-point', samplingPoint: [10, 56],
});
const fiveWeatherFields = {
  time: atomicTestTime,
  windSpeedMps: 5, windDirectionDeg: 180,
  waveHeightM: 1, wavePeriodS: 6, waveDirectionDeg: 270,
  currentUMps: 0.1, currentVMps: 0.2,
  currentSpeedMps: 0.22, currentDirectionDeg: 27,
  waterLevelCm: 12, waterTemperatureC: 14,
  sources: Object.fromEntries(['wind', 'wave', 'current', 'waterLevel', 'waterTemperature']
    .map(component => [component, retainedSource(component, '2026-09-08T06:00:00.000Z')])),
};
let tenGenerationHold = [fiveWeatherFields];
for (let generation = 0; generation < 10; generation += 1) {
  tenGenerationHold = mergeHourlyPreferDmiForTest([], tenGenerationHold, {
    generatedAt: atomicTestTime, startAt: atomicTestTime,
    expectedIdentity: { entityId: 'PART::TEST' },
  });
  assert.deepEqual(
    [tenGenerationHold[0].windSpeedMps, tenGenerationHold[0].waveHeightM,
      tenGenerationHold[0].currentUMps, tenGenerationHold[0].waterLevelCm,
      tenGenerationHold[0].waterTemperatureC],
    [5, 1, 0.1, 12, 14],
    `a sparse DMI generation ${generation + 1} must not erase any of the five weather types`,
  );
}
const freshTemperatureOnly = mergeHourlyPreferDmiForTest([{
  time: atomicTestTime, waterTemperatureC: 15,
  sources: { waterTemperature: retainedSource('waterTemperature', atomicTestTime) },
}], tenGenerationHold, {
  generatedAt: atomicTestTime, startAt: atomicTestTime,
  expectedIdentity: { entityId: 'PART::TEST' },
})[0];
assert.equal(freshTemperatureOnly.waterTemperatureC, 15,
  'newer qualified DMI temperature must replace the retained DMI temperature');
assert.equal(freshTemperatureOnly.waterLevelCm, 12,
  'one newer weather component must not clear the other four components');

// A selected exact-hour tuple is not the same thing as a newly reconstructed
// native candidate. Same-run spatial alternatives must not win by array order;
// a genuinely newer qualified DMI run must still replace all five components.
const protectedComponents = ['wind', 'wave', 'current', 'waterLevel', 'waterTemperature'];
const sourceOnGrid = (component, modelRun, gridPoint) => ({
  ...retainedSource(component, modelRun),
  collection: component === 'wind' ? 'harmonie_dini_sf' : 'dkss_idw',
  gridDefinitionSha256: 'a'.repeat(64), gridPoint,
  verticalLayer: component === 'current' ? 'depth:10' : 'surface:0',
  verticalLayerRankM: component === 'current' ? 10 : 0,
  distanceKm: gridPoint[0] === 10.01 ? 1 : 2,
});
const previousRun = '2026-09-08T06:00:00.000Z';
const protectedHour = {
  ...fiveWeatherFields,
  sources: Object.fromEntries(protectedComponents.map(component =>
    [component, sourceOnGrid(component, previousRun, [10.02, 56])])),
};
const alternateHour = {
  ...fiveWeatherFields,
  windSpeedMps: 7, windDirectionDeg: 90,
  waveHeightM: 2, wavePeriodS: 7, waveDirectionDeg: 240,
  currentUMps: 0.2, currentVMps: 0.3,
  waterLevelCm: 20, waterTemperatureC: 16,
  sources: Object.fromEntries(protectedComponents.map(component =>
    [component, sourceOnGrid(component, previousRun, [10.01, 56])])),
};
const protectedMergeOptions = {
  generatedAt: atomicTestTime, startAt: atomicTestTime,
  expectedIdentity: { entityId: 'PART::TEST' }, protectPreviousDmi: true,
};
const physicalValues = row => [row.windSpeedMps, row.windDirectionDeg,
  row.waveHeightM, row.wavePeriodS, row.waveDirectionDeg, row.currentUMps,
  row.currentVMps, row.waterLevelCm, row.waterTemperatureC];
const originalProtected = structuredClone(protectedHour);
let repeatedProtected = [protectedHour];
for (let generation = 0; generation < 10; generation += 1) {
  repeatedProtected = mergeHourlyPreferDmiForTest(
    generation % 2 ? [] : [alternateHour], repeatedProtected, protectedMergeOptions,
  );
  assert.deepEqual(physicalValues(repeatedProtected[0]), physicalValues(protectedHour),
    `same-run alternative or empty run ${generation + 1} retains every old complete tuple`);
}
assert.deepEqual(protectedHour, originalProtected, 'retention does not mutate its donor');
const genuinelyNewer = structuredClone(alternateHour);
for (const component of protectedComponents) genuinelyNewer.sources[component].modelRun = atomicTestTime;
const replacedProtected = mergeHourlyPreferDmiForTest(
  [genuinelyNewer], repeatedProtected, protectedMergeOptions,
)[0];
assert.deepEqual(physicalValues(replacedProtected), physicalValues(genuinelyNewer),
  'a newer valid model run replaces the protected old tuple across independent grids');

const protectedAssembly = Function('bulkZoneToForecastRecord',
  'mergeHourlyPreferDmi', 'createDmiForecastRecord',
  `${protectedRetentionSource}; return buildPartDmiForecastWithProtectedRetention;`)(
  (_feature, cache, _generatedAt, _previous, options) => ({
    zoneId: 'PART::TEST', point: [10, 56],
    hourly: cache?.hourly ?? [], model: {},
    requestedStart: options.startAt,
  }), mergeHourlyPreferDmiForTest, value => value,
);
const replayFromSavedHourly = protectedAssembly(protectedFeature,
  { hourly: [] }, null, atomicTestTime, {
    startAt: atomicTestTime, expectedIdentity: { entityId: 'PART::TEST' },
    persistedHourly: [protectedHour], historicalBulkCache: { hourly: [alternateHour] },
    protectPreviousDmi: true,
  });
assert.deepEqual(physicalValues(replayFromSavedHourly.hourly[0]), physicalValues(protectedHour),
  'history reconstruction preserves actual saved hourly tuples absent from the native baseline');
assert.match(integratedRuntime,
  /const deployedDmiRecord = buildPrivateDmiRecoveryRecord\([\s\S]*?persistedHourly: persistedDmiPartRows\.get\(part\.partId\)\?\.hourly \?\? \[\],\s*historicalBulkCache: historicalDmiBulkCache,\s*protectPreviousDmi: true,/,
  'replay and forecast must use the same protected persisted continuity chain');
assert.match(protectedRetentionSource,
  /const record = protectPreviousDmi\s*\? buildPartDmiForecastWithProtectedRetention\(feature, bulkCache, null, generatedAt, \{\s*startAt: windowStart, expectedIdentity, persistedHourly, historicalBulkCache,\s*protectPreviousDmi: true,\s*nativeCurrentOriginals, protectedCompanionContexts,\s*\}\)/,
  'the private recovery wrapper must delegate every protected window to the actual protected mapper with saved hourly and historical continuity');
assert.match(integratedRuntime, /protectedPreviousSource: deployedRecoverySource/,
  'only the authenticated protected assembly explicitly owns previous-winner precedence');
const hourlyDomainValidated = mergeHourlyPreferDmiForTest([
  {
    time: atomicTestTime,
    windSpeedMps: -0.1,
    windDirectionDeg: 90,
    currentSpeedMps: 0.2,
    currentDirectionDeg: 360,
    sources: {
      wind: { provider: 'dmi', fallback: false },
      current: { provider: 'dmi', fallback: false },
    },
  },
], [
  {
    time: atomicTestTime,
    windSpeedMps: 5,
    windDirectionDeg: 180,
    currentSpeedMps: 0.3,
    currentDirectionDeg: 45,
    sources: {
      wind: { provider: 'retained', fallback: true },
      current: { provider: 'retained', fallback: true },
    },
  },
], { generatedAt: atomicTestTime })[0];
assert.deepEqual(
  [hourlyDomainValidated.windSpeedMps, hourlyDomainValidated.windDirectionDeg],
  [5, 180],
  'hourly retention must reject a negative primary wind speed and retain one complete valid tuple',
);
assert.deepEqual(
  [hourlyDomainValidated.currentSpeedMps, hourlyDomainValidated.currentDirectionDeg],
  [0.2, 0],
  'hourly retention canonicalises north at 360 without discarding the complete DMI tuple',
);

const exactHorizonReference = '2026-09-08T14:00:00.000Z';
const hoursFrom = (startAt, length, source) => Array.from({ length }, (_, index) => ({
  time: new Date(Date.parse(startAt) + index * 3_600_000).toISOString(),
  windSpeedMps: source === 'dmi' ? 5 : 7,
  windDirectionDeg: source === 'dmi' ? 180 : 270,
  waveHeightM: source === 'dmi' ? 0.7 : 0.9,
  wavePeriodS: source === 'dmi' ? 6 : 7,
  waveDirectionDeg: source === 'dmi' ? 250 : 260,
  airTemperatureC: source === 'dmi' ? null : 12,
  waterTemperatureC: source === 'dmi' ? null : 11,
  source,
}));
const exactHorizonMerged = mergeHourlyPreferDmiForTest(
  hoursFrom('2026-09-08T13:00:00.000Z', 120, 'dmi'),
  hoursFrom(exactHorizonReference, 120, 'open-meteo'),
  { generatedAt: exactHorizonReference },
);
assert.equal(exactHorizonMerged.length, 118,
  'a stale DMI start hour plus fresh fallback must still produce exactly 118 public hours');
assert.equal(exactHorizonMerged[0].time, exactHorizonReference,
  'the public weather horizon must start at the run-bound production hour, not the DMI cache generation hour');
assert.equal(exactHorizonMerged.at(-1).time, '2026-09-13T11:00:00.000Z',
  'the exact public weather horizon must retain its final +117 hour');
assert.ok(!exactHorizonMerged.some(row => row.time === '2026-09-08T13:00:00.000Z'),
  'an older still-valid DMI row outside the public horizon may not shift the public time axis');
assert.equal(exactHorizonMerged[0].airTemperatureC, 12,
  'a missing primary scalar must retain the valid exact-time fallback scalar');

const recoveryStartAt = '2026-09-06T14:00:00.000Z';
const recoveryAxisMerged = mergeHourlyPreferDmiForTest(
  hoursFrom(recoveryStartAt, 120, 'dmi'),
  [],
  { generatedAt: exactHorizonReference, startAt: recoveryStartAt },
);
assert.equal(recoveryAxisMerged.length, 118,
  'private recovery retains its exact bounded 118-hour source domain');
assert.equal(recoveryAxisMerged[0].time, recoveryStartAt,
  'private recovery must not be silently truncated to the public production hour');
assert.equal(recoveryAxisMerged.filter(row => row.time < exactHorizonReference).length, 48,
  'a cold recovery keeps all 48 measured hours before the target');
assert.equal(exactHorizonMerged.some(row => row.time < exactHorizonReference), false,
  'the distinct public build remains locked to production +0..+117');

const materializedGap = materializeExactPublicWeatherHorizonForTest([
  exactHorizonMerged[0],
  exactHorizonMerged[2],
], exactHorizonReference);
assert.equal(materializedGap.length, 118,
  'an honest local provider gap must remain represented in the exact public horizon');
assert.equal(materializedGap[1].time, '2026-09-08T15:00:00.000Z');
assert.equal(materializedGap[1].windSpeedMps, null);
assert.equal(materializedGap[1].sources.wind.provider, 'missing',
  'an absent exact-time value must be explicit MISSING, never a shifted neighboring hour');
assert.throws(
  () => materializeExactPublicWeatherHorizonForTest([], '2026-09-08T14:30:00.000Z'),
  /exact UTC production hour/,
  'a partial-hour reference must fail instead of being silently rounded onto another public axis',
);

const zoneDomainValidated = mergeDmiWithFallbackForTest({
  generatedAt: atomicTestTime,
  current: {
    windSpeedMps: 4,
    windDirectionDeg: -1,
    currentSpeedMps: -0.2,
    currentDirectionDeg: 90,
    waterLevelCm: 12,
    waterLevelTrendCm3h: -3,
  },
}, {
  provider: 'open-meteo',
  generatedAt: atomicTestTime,
  current: {
    windSpeedMps: 7,
    windDirectionDeg: 270,
    currentSpeedMps: 0.4,
    currentDirectionDeg: 135,
    waterLevelCm: 20,
    waterLevelTrendCm3h: 7,
  },
});
assert.deepEqual(
  [zoneDomainValidated.current.windSpeedMps, zoneDomainValidated.current.windDirectionDeg],
  [7, 270],
  'zone fallback must reject a negative wind direction and take the fallback tuple atomically',
);
assert.deepEqual(
  [zoneDomainValidated.current.currentSpeedMps, zoneDomainValidated.current.currentDirectionDeg],
  [0.4, 135],
  'zone fallback must reject a negative current speed and take the fallback tuple atomically',
);
assert.equal(zoneDomainValidated.current.waterLevelTrendCm3h, -3,
  'legacy display must retain the existing trend from its selected level row, never borrow another source trend');

const emptyHorizon = buildDmiForecastHourly({
  generatedAt: '2026-09-08T10:12:00.000Z',
  startAt: '2026-09-08T11:00:00.000Z',
  hours: 118,
}).hourly;
assert.equal(emptyHorizon.length, 118,
  'an empty primary input must still have an exact 118-hour domain');
assert.equal(emptyHorizon[0].time, '2026-09-08T11:00:00.000Z');
assert.equal(emptyHorizon.at(-1).time, '2026-09-13T08:00:00.000Z');
assert.ok(emptyHorizon.every(hour => hour.waveHeightM === null
  && hour.wavePeriodS === null && hour.waveDirectionDeg === null
  && hour.sources?.wave?.provider === 'missing'),
'the empty horizon must contain honest MISSING wave rows, never synthetic values');

assert.match(source, /mergeBulkCacheIntoForecastStore\(features, dmiBulkCache, nextDmiForecastStore, generatedAt\)/,
  'bulkcache skal flettes ind i nextDmiForecastStore før zoneopløsning');
assert.match(source, /resolveZone\(feature, generatedAt, previous, nextDmiForecastStore, nextDmiForecastStore/,
  'zoneopløsning skal læse den nyflettede store og må ikke falde tilbage til den gamle store');
assert.doesNotMatch(source, /resolveZone\(feature, generatedAt, previous, dmiForecastStore, nextDmiForecastStore, \{ allowLiveDmi: false \}\)/,
  'regression: gammel forecaststore må ikke overskrive frisk bulkcache');
assert.match(source, /conversionLossZones/);
assert.match(source, /bulkMarineCandidateZones/);
assert.match(sharedRecordSource, /bulkCacheGeneratedAt/);

const bulk = fs.readFileSync('scripts/update-dmi-bulk.py', 'utf8');
const nativeProvenance = fs.readFileSync('scripts/lib/dmi_native_provenance.py', 'utf8');
assert.match(bulk, /zone_registry_unchanged/);
assert.match(bulk, /and zone_registry_unchanged/,
  'fresh bulkcache må kun genbruges når zonepunkterne er uændrede');
assert.match(bulk, /"zoneRegistrySignature": current_zone_registry_signature/);
assert.match(bulk, /def native_component_source[\s\S]*?"fallback": False/,
  'new native DMI cache rows must state the non-fallback provenance explicitly');
assert.match(bulk, /33: "wind-tail-u-10m"/,
  'DKSS GRIB parameter 33 skal materialiseres som en separat vindhale');
assert.match(bulk, /34: "wind-tail-v-10m"/,
  'DKSS GRIB parameter 34 skal materialiseres som en separat vindhale');
assert.match(sharedRecordSource, /buildDmiMarineComponentwiseHourly\(\{\s*wind, windTail, waves, ocean, generatedAt, startAt,[\s\S]*?expectedIdentity: dmiIdentity,/,
  'bulk-konverteringen skal sende HARMONIE og DKSS som adskilte vindserier med eksakt DMI-identitet');
assert.match(bulkConverter, /const waveHeight = ravScoreNumber\(row\['significant-wave-height'\]\);[\s\S]*?const wavePeriod = ravScoreNumber\(row\['dominant-wave-period'\]\);[\s\S]*?if \(!waveSource \|\| waveHeight === null \|\| wavePeriod === null\) return null;/,
  'bulk-konverteringen skal bevare den verificerede Hs+periode-mobiliseringstuple uden at kræve retning');
assert.match(bulkConverter, /const waveDirectionAttested = waveSource\.optionalFieldSet\.length === 1[\s\S]*?waveSource\.optionalFieldSet\[0\] === 'mean-wave-dir';[\s\S]*?const waveDirection = waveDirectionAttested[\s\S]*?ravScoreNumber\(row\['mean-wave-dir'\]\)[\s\S]*?: null;/,
  'bølgeretningen må kun følge med, når samme verificerede bølgekilde attesterer det valgfrie felt');
assert.doesNotMatch(bulkConverter, /\['significant-wave-height','mean-wave-dir','dominant-wave-period'\][\s\S]{0,120}?\.every/,
  'manglende valgfri bølgeretning må ikke længere slette Hs+periode');
assert.match(bulkConverter, /const waveAvailable = waves\.some\(item => ravScoreNumber\(item\['significant-wave-height'\]\) !== null[\s\S]*?ravScoreNumber\(item\['dominant-wave-period'\]\) !== null\);/,
  'wave completeness skal måle den obligatoriske mobiliseringstuple, ikke det valgfrie retningsfelt');
assert.match(bulkConverter, /const currentSemanticsValid = bulkCache\?\.currentVectorSemanticsVersion === CURRENT_VECTOR_SEMANTICS_VERSION[\s\S]*?const rowCurrentValid = needsCurrentForTimeAxis[\s\S]*?verifiedBulkCurrent\(/,
  'normal current must still pass the existing vector and bulk-native verification');
assert.match(bulkConverter, /const needsCurrentForTimeAxis = !scalarPlanningOnly \|\| \(sea === null && temperature === null\);[\s\S]*?provenance:\s*\{[\s\S]*?current:\s*!scalarPlanningOnly && rowCurrentValid \? rowCurrent : null,[\s\S]*?waterLevel:\s*waterLevelSource/,
  'bulk-konverteringen skal føre komponentproveniens videre til interpolation');
assert.match(productionAdapter, /export function verifiedBulkCurrent/,
  'bulk-konverteringen skal afvise strøm uden semantik v3, aktuelt samplingpunkt, fælles lag og højst 5 km');
assert.match(productionAdapter, /haversineKm\(expectedSamplingPoint, gridPoint\) > maximum \+ 0\.01/,
  'den faktiske koordinatafstand skal efterkontrolleres uafhængigt af cachemetadata');
assert.match(source, /const qualifiedRecord = newerDmiRecord\(record, null,[\s\S]*?const safeRecord = withOnlyVerifiedCurrent\(qualifiedRecord, point\)/,
  'en gammel forecastcache skal kontrollere alle komponenter og bevare det særskilte vandkolonne-/lagbevis');
const directDmi = source.slice(source.indexOf('async function fromDmi('), source.indexOf('// Shared recovery record: selection'));
assert.doesNotMatch(directDmi, /\['sea-mean-deviation', 'current-u'/,
  'ForecastEDR-positionstjenesten må ikke levere strøm uden fælles vandkolonne- og lagbevis');
assert.match(directDmi, /withoutCurrent\(createDmiForecastRecord\(/,
  'ForecastEDR-resultatet skal lukkes fail-closed for strøm før scoring');
assert.match(hourlyMerge, /row\?\.sources\?\.\[component\][\s\S]*?wave: selectedWave\?\.attestation/,
  'den endelige merge skal føre den valgte bølgetuples egen verificerede proveniens videre');
assert.equal((sharedRecordSource.match(/materializeMissingHorizon: true/g) ?? []).length, 3,
  'the shared protected-record builder materializes the active, deployed and historical DMI horizons');
assert.match(integratedRuntime, /preflightFeggesundOperationalWaveReadiness\([\s\S]*?const nearestIndex/,
  'Feggesund readiness must be checked before the main scoring loop');
assert.match(source, /direct \+ proxy \+ missing !== expected/,
  'Feggesund preflight must account for every hour while allowing honest local MISSING');
assert.doesNotMatch(source, /FEGGESUND_WAVE_READINESS_INCOMPLETE/,
  'an honest local Feggesund wave gap must not block the complete national runtime');
assert.ok(
  integratedRuntime.indexOf('preflightFeggesundOperationalWaveReadiness({')
    < integratedRuntime.indexOf('buildRavScoreProductionPartSeries({'),
  'the exact wave preflight must run before expensive RavScore production scoring',
);
assert.doesNotMatch(integratedRuntime, /if \(!dmiRecord\) continue;/,
  'a primary integrated part may never disappear silently when its bulk zone is absent');
assert.match(integratedRuntime, /buildPartDmiForecastWithProtectedRetention\([\s\S]*?COASTAL_PART_HORIZON_MATERIALIZATION_INVARIANT/,
  'the primary runtime must use the protected DMI donor and fail on an impossible null result');
assert.match(source, /const dmiRecord = buildPartDmiForecastWithProtectedRetention\(feature, dmiBulkCache,[\s\S]*?planningRecords\.set/,
  'component planning must see the same protected DMI donor as scoring');
assert.match(integratedRuntime, /initialSelection\.source === 'POINT_ACTIVATION' \? null : deployedBulkCache/,
  'a point activation must not inherit the old sampling point');
const recoveryRuntime = integratedRuntime.slice(
  integratedRuntime.indexOf('// A promoted point has a deliberately new sampling context'),
  integratedRuntime.indexOf('const {\n        ravScoreState'),
);
assert.match(recoveryRuntime, /buildNewestValidRavScoreRecoverySources\(\{[\s\S]*?fallbackSource: deployedRecoverySource,[\s\S]*?preferredSource: progressiveRecoverySource/,
  'normal maintenance must resolve old/new verified DMI revisions component by component before replay');
assert.doesNotMatch(recoveryRuntime, /materializeMissingHorizon/,
  'deployed/progressive replay keeps its existing optional recovery behavior');
assert.match(integratedRuntime, /FEGGESUND_WAVE_RUNTIME_PREFLIGHT_MISMATCH/,
  'the final private proof must be hash-identical to the preflight proof');
assert.match(bulkConverter, /bulkZone\?\.collections/,
  'materializing an absent primary bulk zone must not dereference missing metadata');
assert.match(hourlyMerge, /selectAtomicComponentTuple\([\s\S]*?select\('wind'\)[\s\S]*?select\('wave'\)[\s\S]*?select\('current'\)/,
  'hourly retention must select wind, wave and current as atomic component tuples');
for (const mixedTuplePattern of [
  /item\.windSpeedMps \?\? fallback\.windSpeedMps/,
  /item\.waveDirectionDeg \?\? fallback\.waveDirectionDeg/,
  /item\.currentSpeedMps \?\? fallback\.currentSpeedMps/,
]) {
  assert.doesNotMatch(hourlyMerge, mixedTuplePattern,
    'hourly merge may not borrow one tuple field from another row/provider');
}
assert.match(hourlyMerge, /selectedCurrentVectorAvailable \? selectedCurrentU : null[\s\S]*?selectedCurrentVectorAvailable \? selectedCurrentV : null/,
  'U/V must be retained or rejected as a pair from the selected current row');
assert.match(fallbackMerge, /selectAtomicComponentTuple\([\s\S]*?atomicSelection\?\.values/,
  'the zone-level DMI/fallback merge must use the same atomic tuple selector');
assert.match(fallbackMerge, /fallbackZone\.forecast\?\.hourly \?\? \[\],[\s\S]*?\{ generatedAt \}/,
  'the zone-level merge must bind the public horizon to the current run reference');
assert.doesNotMatch(fallbackMerge, /mergeHourlyPreferDmi\([\s\S]*?\{\s*generatedAt:\s*dmiForecast\.generatedAt\s*\}/,
  'a stale DMI cache generation hour may not define the current public horizon');
const atmosphereReadiness = source.slice(
  source.indexOf('function recordHasAtmosphere('),
  source.indexOf('function waterLevelDiagnostic('),
);
assert.match(atmosphereReadiness, /atomicComponentForecastHorizonHours\(record, generatedAt, 'wave'\)/,
  'generic acquisition readiness must not false-green on wave height alone');
assert.match(openMeteoPartBank, /timezone: 'GMT'/,
  'Open-Meteo fallback skal levere entydige UTC-tider');
assert.doesNotMatch(source, /ocean_current_(?:velocity|direction)/,
  'Open-Meteos overfladestrøm må hverken hentes eller kunne bruges som reserve for aktiv strøm');
assert.match(source, /const result = withoutZoneCurrent\(await provider\(feature, generatedAt, forecast\)\)/,
  'alle eksterne fallbackresultater skal lukkes fail-closed for strøm før merge og scoring');
assert.match(source, /return withoutZoneCurrent\(\{ \.\.\.result, forecast, stale: false, fallback: true, attempts \}\)/,
  'fallbackprognosen skal også renses for tidligere eller indirekte strømfelter');

assert.match(bulk, /active_output_ids = \{[\s\S]*not zone\.get\("researchCurrent"\)[\s\S]*\}/,
  'bulkcache skal materialisere den aktuelle zone-/kilderegistrering før DMI-felter flettes ind');
assert.match(bulk, /\*\*\(sampling_identity\(zone_config_by_id\[zone_id\]\) or \{\}\)/,
  'hver offentlig bulkpost skal bindes til sin fulde aktuelle entity- og samplingidentitet');
assert.match(nativeProvenance, /"entityId": entity_id[\s\S]*?"parentZoneId": parent_zone_id[\s\S]*?"samplingContext": sampling_context[\s\S]*?"samplingPoint": \[round\(sampling_point\[0\], 7\), round\(sampling_point\[1\], 7\)\]/,
  'samplingidentiteten skal binde del, forældrezone og lokalt punkt sammen');
assert.match(bulk, /"zones": initial_zone_records/,
  'aktive zoner må ikke forsvinde fra bulkcache når et direkte DMI-hit mangler');
assert.doesNotMatch(bulk, /result\["zones"\]\s*=\s*\{[^\n]*if v\.get\("hourly"\)/,
  'clean/summarize må ikke slette materialiserede zoner uden direkte DMI-hit');
assert.match(bulk, /merge_previous\(result, previous, active_output_ids\)/,
  'stale bulkposter uden for den aktuelle registrering må ikke genindføres fra tidligere cache');


// Exercise the producer's real ESM bindings, separately from the older combined-source probes.
// Never paste the module-private tuple map into the updater's lexical scope: that hid a
// production ReferenceError after the shared-record extraction.
async function verifyActualWeatherComponentBindings(updaterSource) {
  const updater = updaterSource.replaceAll('\r\n', '\n');
  // Walk the leading static imports and their trivia so commented imports cannot bind the test.
  const headerTokens = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(import\b(?=\s|[{'"*])[^;]+;)/gy;
  const recordImport = /^import\s*\{[^}]*\}\s*from\s*(['"])\.\/lib\/private-dmi-recovery-record\.mjs\1[ \t]*;$/;
  const actualImports = [...updater.matchAll(headerTokens)]
    .filter(([, statement]) => statement !== undefined && recordImport.test(statement));
  assert.equal(actualImports.length, 1, 'use the single actual producer import from the weather record module');
  const [declaration] = actualImports;
  const actualImport = declaration[1];
  const importEndAt = declaration.index + actualImport.length;
  const [, quote] = recordImport.exec(actualImport);
  const moduleUrl = new URL('./lib/private-dmi-recovery-record.mjs', import.meta.url);
  const resolvedImport = actualImport.replace(
    quote + './lib/private-dmi-recovery-record.mjs' + quote,
    JSON.stringify(moduleUrl.href),
  ) + '\n';
  assert.notEqual(resolvedImport, actualImport, 'only the relative module specifier is resolved');
  function actualFunction(name, nextName) {
    const start = updater.indexOf('function ' + name + '(');
    const end = updater.indexOf('function ' + nextName + '(', start);
    assert.ok(start > importEndAt && end > start, 'the complete actual function must exist: ' + name);
    assert.equal(updater.indexOf('function ' + name + '(', start + 1), -1,
      'the actual producer function must be unambiguous: ' + name);
    return updater.slice(start, end);
  }
  const actualModule = resolvedImport
    + actualFunction('componentSource', 'componentHasValue')
    + actualFunction('componentRowHasValue', 'sourceForComponent')
    + actualFunction('mergeDmiWithFallback', 'componentForecastHorizonHours')
    + '\nexport { componentRowHasValue, mergeDmiWithFallback };\n';
  const realBindings = await import('data:text/javascript;base64,'
    + Buffer.from(actualModule).toString('base64'));
  const completeRows = {
    wind: { windSpeedMps: 4, windDirectionDeg: 90 },
    wave: { waveHeightM: 1, wavePeriodS: 6, waveDirectionDeg: 180 },
    current: { currentSpeedMps: 0.5, currentDirectionDeg: 45 },
    waterLevel: { waterLevelCm: 0 },
    waterTemperature: { waterTemperatureC: 0 },
  };
  const { ATOMIC_COMPONENT_TUPLE_KEYS: actualMap } = await import(moduleUrl.href);
  // Call first: the genuine old import must fail here with ReferenceError, rather
  // than being rescued by the old test's concatenated module-private declaration.
  assert.equal(realBindings.componentRowHasValue(completeRows.wind, 'wind'), true);
  assert.deepEqual(actualMap, {
    wind: ['windSpeedMps', 'windDirectionDeg'],
    wave: ['waveHeightM', 'wavePeriodS', 'waveDirectionDeg'],
    current: ['currentSpeedMps', 'currentDirectionDeg'],
    waterLevel: ['waterLevelCm'],
    waterTemperature: ['waterTemperatureC'],
  }, 'the producer imports the actual central tuple map');
  assert.equal(Object.isFrozen(actualMap), true);
  for (const [component, row] of Object.entries(completeRows)) {
    assert.equal(Object.isFrozen(actualMap[component]), true);
    assert.equal(realBindings.componentRowHasValue(row, component), true, component + ': complete');
    assert.equal(realBindings.componentRowHasValue({}, component), false, component + ': absent');
    assert.equal(realBindings.componentRowHasValue(null, component), false, component + ': null');
    for (const key of actualMap[component]) {
      assert.equal(realBindings.componentRowHasValue({ ...row, [key]: null }, component), false,
        component + ': no partial tuple for ' + key);
      assert.equal(realBindings.componentRowHasValue({ ...row, [key]: true }, component), false,
        component + ': no boolean tuple value for ' + key);
    }
  }
  assert.equal(realBindings.componentRowHasValue({ waveHeightM: 0, wavePeriodS: 0,
    waveDirectionDeg: null }, 'wave'), true, 'the existing zero-wave rule remains unchanged');
  assert.equal(realBindings.componentRowHasValue({ currentUMps: 0.3, currentVMps: 0.4 }, 'current'),
    true, 'a complete actual vector is evaluated by the normal imported tuple helper');
  assert.equal(realBindings.componentRowHasValue({ currentUMps: 0.3, currentVMps: null,
    currentSpeedMps: 0.5, currentDirectionDeg: 45 }, 'current'), false,
  'a partial raw vector cannot be rescued by derived fields');
  assert.equal(realBindings.componentRowHasValue({}, 'unknown'), false);
  assert.equal(realBindings.componentRowHasValue({ waterTemperatureC: 9 }, 'unknown'), true,
    'preserve the existing non-atomic branch rather than silently changing its policy');

  const generatedAt = '2026-10-16T12:00:00.000Z';
  const primary = { provider: 'dmi', generatedAt, current: {
    windSpeedMps: 4, windDirectionDeg: 90, waveHeightM: 1,
    currentUMps: 0.3, currentVMps: null, currentSpeedMps: 99, currentDirectionDeg: 99,
  } };
  const fallback = { provider: 'fallback', generatedAt, current: {
    windSpeedMps: 8, windDirectionDeg: 270,
    waveHeightM: 2, wavePeriodS: 7, waveDirectionDeg: 200,
    currentUMps: 0.3, currentVMps: 0.4,
    waterLevelCm: 20, waterLevelTrendCm3h: 3, waterTemperatureC: 8,
  } };
  const before = JSON.stringify({ primary, fallback });
  const merged = realBindings.mergeDmiWithFallback(primary, fallback, generatedAt);
  assert.equal(merged.current.windSpeedMps, 4);
  assert.equal(merged.sources.wind.provider, 'dmi');
  assert.deepEqual([merged.current.waveHeightM, merged.current.wavePeriodS,
    merged.current.waveDirectionDeg], [2, 7, 200], 'fallback wave is one complete tuple');
  assert.equal(merged.sources.wave.provider, 'fallback');
  assert.deepEqual([merged.current.currentUMps, merged.current.currentVMps,
    merged.current.currentSpeedMps, merged.current.currentDirectionDeg], [0.3, 0.4, 0.5, 37],
  'actual merge retains the selected complete raw vector and derives its fields together');
  assert.equal(merged.sources.current.provider, 'fallback');
  assert.equal(merged.current.waterLevelCm, null, 'the normal no-fallback water-level rule stays hard');
  assert.equal(merged.current.waterLevelTrendCm3h, null);
  assert.equal(merged.sources.waterLevel.provider, 'missing');
  assert.equal(merged.current.waterTemperatureC, 8);
  assert.equal(merged.sources.waterTemperature.provider, 'fallback');
  assert.equal(JSON.stringify({ primary, fallback }), before, 'this pure caller does not mutate its inputs');
  assert.equal(realBindings.mergeDmiWithFallback(primary, null, generatedAt), primary);
}

await verifyActualWeatherComponentBindings(source);

console.log('DMI bulk → forecast integration regression test passed.');
