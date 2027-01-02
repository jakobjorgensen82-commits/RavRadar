import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { attachPublicWeatherDiagnostics, buildRuntimeDiagnosticsEnvelope } from './lib/runtime-diagnostics-envelope.mjs';
import { decodeRuntimeDiagnosticsEnvelope, hasProtectedRuntimeArchive } from '../js/services/protected-runtime-envelope.js';

const fixture = {
  schemaVersion: 7,
  generatedAt: '2026-08-19T10:00:00.000Z',
  version: '4.0.234',
  componentCoverage: { current: { completeZones: 210, providers: { dmi: 622, copernicus: 43, regional: 8 } } },
  acquisition: { attempts: Array.from({ length: 500 }, (_, index) => ({ index, status: 'ok', note: 'æøå' })) },
  zoneSamples: Array.from({ length: 673 }, (_, index) => ({ partId: `part-${index}`, values: Array(24).fill(index / 10) }))
};

const packed = buildRuntimeDiagnosticsEnvelope(fixture);
assert.deepEqual(
  buildRuntimeDiagnosticsEnvelope(fixture).payload,
  packed.payload,
  "Den beskyttede arkivpayload skal være deterministisk for samme input"
);
assert.equal(hasProtectedRuntimeArchive(packed.payload), true);
assert.deepEqual(packed.payload.componentCoverage, fixture.componentCoverage);
assert.ok(!('zoneSamples' in packed.payload), 'Store zonedata må ikke duplikeres uden for arkivet');
assert.ok(packed.storedBytes < packed.originalBytes * 0.35, 'Det tabsfrie Supabase-format skal være markant mindre end originalen');
assert.deepEqual(await decodeRuntimeDiagnosticsEnvelope(packed.payload), fixture);

const legacy = { generatedAt: fixture.generatedAt, zoneSamples: [{ partId: 'legacy' }] };
assert.equal(await decodeRuntimeDiagnosticsEnvelope(legacy), legacy, 'Ældre ukomprimerede dokumenter skal fortsat kunne downloades');

const corrupted = structuredClone(packed.payload);
corrupted.protectedRuntimeArchive.data = `${corrupted.protectedRuntimeArchive.data.slice(0, -4)}AAAA`;
await assert.rejects(() => decodeRuntimeDiagnosticsEnvelope(corrupted), /størrelse|fingeraftryk|arkiv/i);

console.log(`Runtime-diagnostik pakkes tabsfrit fra ${packed.originalBytes} til ${packed.storedBytes} byte og kan verificeres ved download.`);

const reference='2027-01-02T04:00:00.000Z';
const publicFixture={datasetId:'test-only',generatedAt:'2027-01-02T06:00:00.000Z',productionReferenceAt:reference};
const manifest={...publicFixture,zoneCount:210,coastalPartCount:673,publicConditionDetailsSha256:'test-details',
  weatherSourceAge:{productionReferenceAt:reference,knownCount:2687,unknownComparableAgeCount:5,oldestKnownSourceReferenceAt:'2026-12-28T00:00:00.000Z'}};
const manifestText=JSON.stringify(manifest);
const audit={status:'passed',datasetId:manifest.datasetId,productionReferenceAt:reference,coverage:{zoneCount:210,partCount:673,publicForecastHours:118}};
const expected=673*118;
const coverage={scope:'FINAL_PUBLIC_WEATHER_PER_COASTAL_PART_AND_FORECAST_HOUR',rawValuesIncluded:false,productionReferenceAt:reference,
  publicManifestSha256:createHash('sha256').update(manifestText).digest('hex'),expectedParts:673,expectedHours:118,
  counts:Object.fromEntries(['wind','wave','current','waterLevel','waterTemperature','allFive'].map(key=>[key,{expected,available:expected,missing:0,unknown:0}]))};
const trace={datasetId:manifest.datasetId,productionReferenceAt:reference,sourceAgeComparison:['wind','wave','current','waterLevel'].map(component=>({component,
  knownCount:component==='current'?668:673,unknownComparableAgeCount:component==='current'?5:0,oldestKnownAgeHours:component==='wave'?124:4}))};
const combined=attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage,trace});
assert.equal(combined.publicWeatherCoverage.counts.allFive.available,expected);
assert.equal(combined.publicWeatherAgeByComponent.components.wave.oldestKnownAgeHours,124);
assert.equal(combined.publicWeatherAgeByComponent.components.current.unknownComparableAgeCount,5);
assert.deepEqual(await decodeRuntimeDiagnosticsEnvelope(buildRuntimeDiagnosticsEnvelope(combined).payload),combined);
assert.deepEqual(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit:{...audit,datasetId:'old'},coverage,trace}),publicFixture);
assert.equal(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage:{...coverage,publicManifestSha256:'wrong'},trace}).publicWeatherCoverage,undefined);
assert.equal(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage,trace:{...trace,datasetId:'old'}}).publicWeatherAgeByComponent,undefined);
assert.equal(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage:{...coverage,counts:{...coverage.counts,allFive:{expected,available:expected+1,missing:0,unknown:0}}},trace}).publicWeatherCoverage,undefined);
const partial=structuredClone(coverage);partial.counts.allFive.available-=100;partial.counts.allFive.missing=100;partial.counts.wind.available-=100;partial.counts.wind.missing=100;
assert.equal(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage:partial,trace}).publicWeatherCoverage.counts.allFive.missing,100);
const inconsistent=structuredClone(partial);inconsistent.counts.wind=coverage.counts.wind;
assert.equal(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage:inconsistent,trace}).publicWeatherCoverage,undefined);
assert.equal(attachPublicWeatherDiagnostics(publicFixture,{manifestText,audit,coverage,trace:{...trace,sourceAgeComparison:[]}}).publicWeatherAgeByComponent,undefined);
console.log('Public coverage and source-age diagnostics: exact audit generation, hash binding and finite counts; missing/mismatched optional reports remain unknown.');
