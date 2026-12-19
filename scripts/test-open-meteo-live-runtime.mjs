import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { privateRuntimeBundleContentSha256 } from './private-production-runtime-bundle.mjs';
import {
  buildOperationalCurrentEntryIndex,
  verifyCoastalPartCurrentProjection,
} from './lib/current-spatial-runtime-proof.mjs';
import {
  controlledLiveCurrentEnabled,
  mergeLiveCurrentPilotIntoRecord,
  openMeteoLiveRecordProjectionSha256,
  verifiedLivePilotSource,
} from './lib/live-current-pilot.mjs';
import { flowPointsFromForecastRecord } from './lib/flow-points-from-forecast-record.mjs';
import {
  buildIntegratedPartScoreSeries,
  integratedInputCalibrationEligible,
} from './lib/ravscore-integrated-runtime.mjs';
import {
  verifiedIntegratedPartHourly,
} from './lib/ravscore-production-adapters.mjs';
import {
  appendRetainedOpenMeteoCurrentHistory,
  readRetainedOpenMeteoCurrentHistory,
  retainedOpenMeteoCurrentHistory,
  assertOpenMeteoHistoryCalibration,
  createOpenMeteoHistoryCalibration,
  applyOpenMeteoHistoryCalibration,
} from './lib/retained-open-meteo-current-history.mjs';

const canonicalJson = value => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
};
const sha256 = value => `sha256:${crypto.createHash('sha256')
  .update(canonicalJson(value), 'utf8').digest('hex')}`;
const fingerprint = part => sha256({
  schemaVersion: 1,
  targets: [[
    part.partId,
    part.zoneId,
    part.waterPoint[0].toFixed(7),
    part.waterPoint[1].toFixed(7),
  ]],
});

const part = {
  partId: 'P1', zoneId: 'Z1', waterPoint: [10, 55], onshoreDirectionDeg: 90,
};
const referenceAt = '2026-09-05T01:00:00Z';
const acquiredAt = '2026-09-05T01:20:00Z';
const closureId = sha256('closure');
const recordId = sha256('open-meteo-record');
const ref = {
  partId: part.partId,
  validTime: referenceAt,
  recordId,
  source: 'open-meteo-meteofrance-currents',
};
const recordRefSha256 = sha256({
  contractId: 'open-meteo-current-record-ref-v1',
  recordRef: ref,
});
const assignmentIdentity = {
  ...ref,
  classification: 'OPEN_METEO_COMBINED_CURRENT',
  model: 'meteofrance_currents',
  acquiredAt,
  recordRefSha256,
  physicalScope: 'eulerian-waves-and-tides-combined-surface-current',
  scoreInputPolicyId: 'combined-current-single-channel-no-wave-or-tide-reprojection-v1',
  calibrationEligible: false,
};
const closureAssignmentSha256 = sha256({
  schemaVersion: 1,
  contractId: 'current-operational-source-assignment-v3',
  assignment: assignmentIdentity,
});
const entry = {
  recordProjectionContractId: 'open-meteo-live-current-record-fixed-decimal-v1',
  recordId,
  collectionId: closureId,
  productionReferenceAt: referenceAt,
  partId: part.partId,
  parentZoneId: part.zoneId,
  targetIdentityFingerprint: fingerprint(part),
  validTime: referenceAt,
  capturedAt: acquiredAt,
  acquisitionAt: acquiredAt,
  acquiredAt,
  requestContractId: 'open-meteo-marine-exact-residual-multilocation-v1',
  selectionPolicyId: 'explicit-meteofrance-currents-sea-cell-v1',
  samplingPoint: part.waterPoint,
  provider: 'open-meteo',
  sourceClass: 'external-combined-surface-current',
  source: 'open-meteo-meteofrance-currents',
  model: 'meteofrance_currents',
  physicalScope: 'eulerian-waves-and-tides-combined-surface-current',
  scoreInputPolicyId: 'combined-current-single-channel-no-wave-or-tide-reprojection-v1',
  calibrationEligible: false,
  gridPoint: part.waterPoint,
  distanceKm: 0,
  verticalLayer: 'surface',
  layerQuality: 'combined-surface-current',
  componentPair: 'derived-speed-toward-direction-same-hour',
  interpolation: false,
  vectorSemanticsVersion: 4,
  uMps: 0.25,
  vMps: 0,
  closureContractId: 'current-operational-673x118-closure-v3',
  closureId,
  closureAssignmentSha256,
  classification: 'OPEN_METEO_COMBINED_CURRENT',
  recordRefSha256,
};
entry.recordProjectionSha256 = openMeteoLiveRecordProjectionSha256(entry);
assert.match(entry.recordProjectionSha256, /^sha256:[0-9a-f]{64}$/);

const closure = {
  schemaVersion: 3,
  contractId: 'current-operational-673x118-closure-safe-v3',
  closureId,
  status: 'READY',
  productionReferenceAt: referenceAt,
  operationalRangeEndAt: '2026-09-09T22:00:00Z',
  targetCount: 673,
  operationalHourCount: 118,
  totalPairCount: 673 * 118,
  sourceOrderContractId: 'dmi-verified-then-copernicus-baltic-then-amm15-then-regional-dmi-then-open-meteo-v2',
  dmiVerifiedPairCount: (673 * 118) - 1,
  copernicusBalticPairCount: 0,
  copernicusAmm15PairCount: 0,
  regionalNativePairCount: 0,
  regionalDerivedHoldPairCount: 0,
  regionalResidualPairCount: 0,
  openMeteoRequiredPairCount: 1,
  openMeteoPairCount: 1,
  assignedPairCount: 673 * 118,
  supplementalAssignmentCount: 1,
  supplementalAssignmentsSha256: sha256([closureAssignmentSha256]),
  missingPairCount: 0,
  missingAssignmentsSha256: sha256([]),
  copernicusCompleteWithoutSourceStage: false,
  copernicusSourceStageStatus: 'READY',
  copernicusBoundedProgressAccepted: false,
  targetRegistrySha256: fingerprint(part),
  dmiCurrentInputSha256: sha256('dmi'),
  dmiLedgerSha256: sha256('ledger'),
  dmiAttestationSha256: sha256('attestation'),
  copernicusRegistrySha256: sha256('registry'),
  copernicusShadowSha256: sha256('shadow'),
  copernicusSourceStageSha256: sha256('stage'),
  copernicusRecordRefsSha256: sha256([]),
  regionalEvidenceSha256: sha256('regional'),
  regionalPolicySha256: sha256('policy'),
  regionalPairRefsSha256: sha256([]),
  openMeteoDocumentSha256: sha256('open-meteo-document'),
  openMeteoRecordRefsSha256: sha256([ref]),
  openMeteoPhysicalScope: 'eulerian-waves-and-tides-combined-surface-current',
  openMeteoScoreInputPolicyId: 'combined-current-single-channel-no-wave-or-tide-reprojection-v1',
  openMeteoCalibrationEligible: false,
  assignmentsSha256: sha256('all-assignments'),
  advisoryHistoryRequiredPairCount: 0,
  advisoryHistoryRequiredPairsSha256: sha256('advisory-required'),
  advisoryHistoryAvailablePairCount: 0,
  advisoryHistoryMissingPairCount: 0,
  advisoryHistoryRecordRefsSha256: sha256([]),
  advisoryHistoryAssignmentCount: 0,
  advisoryHistoryAssignmentsSha256: sha256([]),
  coordinatesIncluded: false,
  rawVectorsIncluded: false,
  partIdsIncluded: false,
  pairRefsIncluded: false,
};
closure.safeProjectionSha256 = sha256(closure);
const document = {
  schemaVersion: 1,
  controlledLivePilot: true,
  mode: 'controlled-live',
  enabled: true,
  credentialsIncluded: false,
  targetFingerprint: fingerprint(part),
  copernicusRangeSeal: null,
  operationalClosure: closure,
  entries: [entry],
  advisoryEntries: [],
};

assert.equal(controlledLiveCurrentEnabled(document), true);
const oldButFutureValidAcquiredAt = '2026-09-04T12:00:00Z';
const oldButFutureValidAssignment = {
  ...assignmentIdentity,
  acquiredAt: oldButFutureValidAcquiredAt,
};
const oldButFutureValidEntry = {
  ...entry,
  acquiredAt: oldButFutureValidAcquiredAt,
  acquisitionAt: oldButFutureValidAcquiredAt,
  capturedAt: oldButFutureValidAcquiredAt,
  closureAssignmentSha256: sha256({
    schemaVersion: 1,
    contractId: 'current-operational-source-assignment-v3',
    assignment: oldButFutureValidAssignment,
  }),
};
oldButFutureValidEntry.recordProjectionSha256 =
  openMeteoLiveRecordProjectionSha256(oldButFutureValidEntry);
const oldButFutureValidClosure = {
  ...closure,
  supplementalAssignmentsSha256: sha256([
    oldButFutureValidEntry.closureAssignmentSha256,
  ]),
};
delete oldButFutureValidClosure.safeProjectionSha256;
oldButFutureValidClosure.safeProjectionSha256 = sha256(oldButFutureValidClosure);
const oldButFutureValidDocument = {
  ...document,
  operationalClosure: oldButFutureValidClosure,
  entries: [oldButFutureValidEntry],
};
assert.equal(controlledLiveCurrentEnabled(oldButFutureValidDocument), true,
  'structurally valid future Open-Meteo rows remain available when acquired more than four hours before the target');
for (const invalidValidTime of [
  '2026-09-05T00:00:00Z',
  '2026-09-09T23:00:00Z',
]) {
  const outsideHorizon = { ...oldButFutureValidEntry, validTime: invalidValidTime };
  outsideHorizon.recordProjectionSha256 = openMeteoLiveRecordProjectionSha256(outsideHorizon);
  assert.equal(verifiedLivePilotSource(outsideHorizon, part), null,
    'expired and out-of-horizon Open-Meteo rows remain unavailable');
}
const original = {
  hourly: [{
    time: '2026-09-05T01:00:00.000Z',
    waveHeightM: 0.7,
    waterLevelCm: 12,
    currentUMps: null,
    currentVMps: null,
    sources: { wave: { provider: 'dmi' }, waterLevel: { provider: 'dmi' } },
  }],
};
const merged = mergeLiveCurrentPilotIntoRecord(original, part, document);
assert.equal(merged.hourly[0].currentUMps, 0.25);
assert.equal(merged.hourly[0].waveHeightM, 0.7);
assert.equal(merged.hourly[0].waterLevelCm, 12);
assert.equal(merged.hourly[0].sources.wave.provider, 'dmi');
assert.equal(merged.hourly[0].sources.waterLevel.provider, 'dmi');
assert.equal(merged.hourly[0].currentProvenance.calibrationEligible, false);
assert.equal(merged.hourly[0].currentProvenance.scoreInputPolicyId,
  'combined-current-single-channel-no-wave-or-tide-reprojection-v1');
const oldButFutureValidMerged = mergeLiveCurrentPilotIntoRecord(
  original,
  part,
  oldButFutureValidDocument,
);
assert.equal(oldButFutureValidMerged.hourly[0].currentUMps, 0.25);
assert.ok(verifiedLivePilotSource(
  oldButFutureValidMerged.hourly[0].currentProvenance,
  part,
  { requireStatus: true },
), 'the runtime projection must retain an old-but-future-valid Open-Meteo row');
for (const unbound of [
  { modelRun: merged.hourly[0].currentProvenance.acquisitionAt },
  { modelReference: { kind: 'response-forecast-reference-time', modelRun: '2026-09-02T00:00:00Z' } },
]) {
  assert.equal(verifiedLivePilotSource({ ...merged.hourly[0].currentProvenance, ...unbound }, part), null,
    'Legacy current projections cannot gain model age from unbound metadata or acquisition time');
}
assert.equal(integratedInputCalibrationEligible(merged.hourly[0]), false);
const sanitized = verifiedIntegratedPartHourly(
  merged,
  { zones: {} },
  `PART::${part.partId}`,
  part,
);
assert.equal(sanitized[0].currentUMps, 0.25,
  'closure-verified Open-Meteo must survive the actual integrated sanitizer');
assert.equal(sanitized[0].currentProvenance.provider, 'open-meteo');
const score = buildIntegratedPartScoreSeries({
  part,
  zone: { id: part.zoneId, onshoreDirectionDeg: part.onshoreDirectionDeg },
  hourly: sanitized,
}).scores[0];
assert.ok(score);
assert.equal(Object.hasOwn(score.weather, 'currentUMps'), false);
assert.equal(Object.hasOwn(score.weather, 'currentVMps'), false);
const flowPoints = flowPointsFromForecastRecord(
  { hourly: sanitized }, part.waterPoint, score.time, part,
);
const runtimePart = { flowPoints, current: { time: score.time, weather: score.weather } };
const publicProvenanceFields = [
  'status','reason','provider','collection','source','sourceClass','controlledLivePilot',
  'temporalResolution','verticalLayer','vectorSelection','vectorSemanticsVersion','method',
  'fallback','distanceKm',
];
const publicPart = {
  flowPoints: structuredClone(flowPoints),
  current: {
    time: score.time,
    weather: {
      currentSpeedMps: score.weather.currentSpeedMps,
      currentDirectionDeg: score.weather.currentDirectionDeg,
      currentProvenance: Object.fromEntries(publicProvenanceFields
        .filter(field => score.weather.currentProvenance?.[field] !== undefined)
        .map(field => [field, score.weather.currentProvenance[field]])),
    },
  },
};
const spatialProof = verifyCoastalPartCurrentProjection({
  part,
  runtimePart,
  publicPart,
  bulkZone: null,
  operationalEntryIndex: buildOperationalCurrentEntryIndex(document),
  verifyBulkRow: () => null,
});
assert.deepEqual(spatialProof, {
  ok: true,
  sourceClass: 'open-meteo-combined-current',
  expectedArrowSource: 'supplemental-current-grid',
  expectedSpeedMps: 0.25,
  expectedDirectionDeg: 90,
});

const primary = {
  hourly: [{ ...original.hourly[0], currentUMps: 0.1, currentVMps: 0.2 }],
};
const closureSelectedOverStaleDmi = mergeLiveCurrentPilotIntoRecord(
  primary,
  part,
  document,
  { primaryCurrentVerified: () => true },
);
assert.equal(closureSelectedOverStaleDmi.hourly[0].currentUMps, 0.25,
  'The exact operational closure assignment must supersede stale structural DMI.');

for (const mutation of [
  { physicalScope: 'ocean-current-only' },
  { scoreInputPolicyId: 'reproject-wave-and-tide' },
  { calibrationEligible: true },
  { source: 'open-meteo-unbound' },
]) {
  const poisoned = { ...entry, ...mutation };
  const poisonedDocument = { ...document, entries: [poisoned] };
  assert.equal(controlledLiveCurrentEnabled(poisonedDocument), false);
}

assert.throws(() => integratedInputCalibrationEligible({
  currentProvenance: {
    ...merged.hourly[0].currentProvenance,
    physicalScope: 'ocean-current-only',
  },
}), /calibration contract is invalid/);

const nextReference = '2026-09-05T05:00:00.000Z';
const historyInput = {
  previousPilot: document,
  previousReferenceAt: referenceAt,
  targetReferenceAt: nextReference,
  registry: { zones: { [part.zoneId]: [part] } },
};
const history = retainedOpenMeteoCurrentHistory(historyInput);
const historyRows = history.get(part.partId);
assert.equal(historyRows.length, 1);
assert.equal(historyRows[0].time, '2026-09-05T01:00:00.000Z');
assert.equal(historyRows[0].currentUMps, 0.25);
assert.equal(historyRows[0].currentProvenance.calibrationEligible, false);
assert.equal(retainedOpenMeteoCurrentHistory({
  ...historyInput, targetReferenceAt: referenceAt,
}).size, 0, 'the previous closure must never enter the current or future direct forecast');
assert.equal(retainedOpenMeteoCurrentHistory({
  ...historyInput, targetReferenceAt: '2026-09-07T02:00:00.000Z',
}).size, 0, 'past the active 48-hour memory, the row must expire');
assert.equal(retainedOpenMeteoCurrentHistory({
  ...historyInput, registry: { zones: { [part.zoneId]: [{ ...part, waterPoint: [10.1, 55] }] } },
}).size, 0, 'a previous point assignment cannot follow a changed sampling point');
assert.equal(retainedOpenMeteoCurrentHistory({
  ...historyInput, previousPilot: { ...document, entries: [{ ...entry, uMps: 0.5 }] },
}).size, 0, 'tampered original evidence must not enter the history');

const candidate = {
  source: 'current-record',
  record: { point: part.waterPoint, hourly: [{ time: historyRows[0].time }] },
};
const append = recoverySources => appendRetainedOpenMeteoCurrentHistory({
  recoverySources, rows: historyRows, part,
  startAt: '2026-09-05T00:00:00.000Z', targetReferenceAt: nextReference,
});
const sources = [candidate];
assert.deepEqual(append(sources), [historyRows[0].time]);
assert.equal(sources[1].record.hourly[0].currentUMps, 0.25);
for (const existing of [
  { currentProvenance: { status: 'verified', provider: 'dmi' } },
  { currentProvenance: { status: 'verified', provider: 'copernicus' } },
  { currentStateOnlyHold: { sourceValidTime: historyRows[0].time } },
]) {
  const occupied = [{ ...candidate, record: { ...candidate.record,
    hourly: [{ time: historyRows[0].time, ...existing }] } }];
  assert.deepEqual(append(occupied), []);
  assert.equal(occupied.length, 1);
}
const calibration = createOpenMeteoHistoryCalibration({
  previousDocument: null,
  previousReferenceAt: '2026-09-02T00:00:00.000Z',
  targetReferenceAt: nextReference,
});
assert.equal(calibration.legacyUnknownUntil, null);
const makeScore = (time, provenance = null) => ({
  time, weather: { currentProvenance: provenance },
  ravScoreModel: { modes: { beach: { score: 55, calibrationEligible: true },
    waders: { score: 60, calibrationEligible: true } } },
});
const forecastScores = [
  makeScore(nextReference),
  makeScore('2026-09-07T01:00:00.000Z'),
  makeScore('2026-09-07T02:00:00.000Z', historyRows[0].currentProvenance),
  makeScore('2026-09-07T03:00:00.000Z'),
  makeScore('2026-09-09T02:00:00.000Z'),
];
applyOpenMeteoHistoryCalibration({
  document: calibration, part, scores: forecastScores,
  retainedTimes: [historyRows[0].time],
});
assert.equal(calibration.parts[part.partId].lastOpenMeteoAt, historyRows[0].time);
assertOpenMeteoHistoryCalibration(calibration, nextReference);
assert.deepEqual(forecastScores.map(row => row.ravScoreModel.modes.beach.calibrationEligible),
  [false, true, false, false, true]);
assert.deepEqual(forecastScores.map(row => row.ravScoreModel.modes.beach.score),
  [55,55,55,55,55], 'the eligibility ceiling never changes a score');
const laterReference = '2026-09-05T09:00:00.000Z';
const later = createOpenMeteoHistoryCalibration({
  previousDocument: calibration, previousReferenceAt: nextReference,
  targetReferenceAt: laterReference,
});
const laterScores = [makeScore(laterReference), makeScore('2026-09-07T01:00:00.000Z')];
applyOpenMeteoHistoryCalibration({
  document: later, previousDocument: calibration, part, scores: laterScores,
});
assert.equal(later.parts[part.partId].lastOpenMeteoAt, historyRows[0].time);
assert.deepEqual(laterScores.map(row => row.ravScoreModel.modes.waders.calibrationEligible), [false,true]);
const legacy = createOpenMeteoHistoryCalibration({
  previousDocument: null, previousReferenceAt: referenceAt, targetReferenceAt: nextReference,
});
assert.equal(legacy.legacyUnknownUntil, '2026-09-07T01:00:00.000Z');
// Exercise the exact immutable manifest and previously read baseline binding.
const tmp = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'rr-om-history-'));
const root = path.join(tmp, 'bundle'), payload = path.join(root, 'payload');
const live = path.join(payload, 'data', 'live');
const pilotFile = path.join(live, 'current-pilot-history.json');
const manifestFile = path.join(root, 'manifest.json');
const descriptorFile = path.join(tmp, 'private-runtime-current-source.json');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
try {
  await fs.mkdir(live, { recursive: true });
  const priorCalibration = createOpenMeteoHistoryCalibration({
    previousDocument: null, targetReferenceAt: referenceAt,
    previousReferenceAt: '2026-09-04T00:00:00.000Z',
  });
  const priorConditions = JSON.stringify({ productionReferenceAt: referenceAt,
    openMeteoCurrentHistoryCalibration: priorCalibration });
  const pilot = JSON.stringify(document);
  const manifest = { productionReferenceAt: referenceAt, datasetId: 'synthetic-only', files: [
    { id: 'full-conditions', relativePath: 'data/live/conditions.json', sha256: digest(priorConditions) },
    { id: 'current-pilot-history', relativePath: 'data/live/current-pilot-history.json',
      sha256: digest(pilot), bytes: Buffer.byteLength(pilot) },
  ] };
  manifest.bundleContentSha256 = privateRuntimeBundleContentSha256(manifest);
  await fs.writeFile(pilotFile, pilot); await fs.writeFile(manifestFile, JSON.stringify(manifest));
  await fs.writeFile(descriptorFile, JSON.stringify({ productionReferenceAt: referenceAt,
    datasetId: manifest.datasetId, bundleContentSha256: manifest.bundleContentSha256 }));
  const args = { targetReferenceAt: nextReference, registry: historyInput.registry,
    privateRoot: tmp, bundlePath: root, runnerTemp: tmp,
    previousConditionsProof: { sha256: digest(priorConditions), referenceAt,
      calibration: priorCalibration } };
  const verified = await readRetainedOpenMeteoCurrentHistory(args);
  assert.deepEqual(verified.previousCalibration, priorCalibration);
  assert.deepEqual(verified.history.get(part.partId), historyRows);
  const substituted = await readRetainedOpenMeteoCurrentHistory({ ...args,
    previousConditionsProof: { ...args.previousConditionsProof, sha256: '0'.repeat(64) } });
  assert.equal(substituted.previousCalibration, null);
  await fs.writeFile(pilotFile, '{}');
  await assert.rejects(readRetainedOpenMeteoCurrentHistory(args), /HISTORY_FILE_CHANGED/);
} finally {
  for (const file of [pilotFile, manifestFile, descriptorFile]) await fs.unlink(file).catch(() => {});
  for (const dir of [live, path.dirname(live), payload, root, tmp]) await fs.rmdir(dir).catch(() => {});
}
console.log('OK: Open-Meteo is closure-bound, final-priority, single-channel and calibration-ineligible.');
