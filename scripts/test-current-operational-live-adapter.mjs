import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import {
  buildOperationalCurrentEntryIndex,
  verifyCoastalPartCurrentProjection,
  verifyCoastalPartMissingCurrent,
  verifyCoastalPartNativeCadenceHold,
} from './lib/current-spatial-runtime-proof.mjs';
import {
  controlledLiveCurrentEnabled,
  copernicusLiveRecordProjectionSha256,
  latestVerifiedNativeCadenceSampleForPart,
  mergeLiveCurrentPilotIntoRecord,
  nativeCadenceHoldHoursForPart,
  stateOnlyCurrentRowForbiddenFields,
  verifiedNativeCadenceReferenceForPart,
  verifiedStateOnlyCurrentHold,
} from './lib/live-current-pilot.mjs';
import { flowPointsFromForecastRecord } from './lib/flow-points-from-forecast-record.mjs';
import { buildIntegratedPartScoreSeries } from './lib/ravscore-integrated-runtime.mjs';
import { buildRavScoreRecoveryReplay } from './lib/ravscore-recovery-replay.mjs';
import {
  buildIntegratedPartPublicProjection,
  verifiedIntegratedPartHourly,
} from './lib/ravscore-production-adapters.mjs';
import {
  RAVSCORE_STATE_ONLY_CURRENT_HOLD_CLOSURE_CONTRACT_ID,
  canonicalRavScoreStateOnlyCurrentHold,
} from '../js/core/ravscore-integrated-state-pipeline.js';

const canonicalJson = value => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
};
const sha256 = value => `sha256:${crypto.createHash('sha256').update(canonicalJson(value)).digest('hex')}`;
const REFERENCE = '2026-09-02T08:00:00Z';
const SOURCE_TIME = '2026-09-02T07:00:00Z';
const NATIVE_TIME = '2026-09-02T11:00:00Z';
const END = '2026-09-07T05:00:00Z';
const CLOSURE_ID = sha256({ fixture: 'closure' });
const TARGET_REGISTRY_SHA = sha256({ fixture: 'targets' });
const SOURCE_ASSET_SHA = sha256({ fixture: 'source-asset' });
const SOURCE_PROOF_SHA = sha256({ fixture: 'source-proof' });
const MODEL_RUN = '2026-09-02T05:00:00Z';
const ASSIGNMENT_CONTRACT = 'current-operational-source-assignment-v3';
const ADVISORY_ASSIGNMENT_CONTRACT = 'current-advisory-past-model-field-source-assignment-v1';

const fingerprint = part => sha256({
  schemaVersion: 1,
  targets: [[
    part.partId,
    part.zoneId,
    part.waterPoint[0].toFixed(7),
    part.waterPoint[1].toFixed(7),
  ]],
});
const publicProvenanceFields = [
  'status','reason','provider','collection','source','sourceClass','controlledLivePilot',
  'temporalResolution','verticalLayer','vectorSelection','vectorSemanticsVersion','method',
  'fallback','distanceKm',
];
const spatialProjectionProof = ({ part, hour, live }) => {
  const score = buildIntegratedPartScoreSeries({
    part,
    zone: { id: part.zoneId, onshoreDirectionDeg: part.onshoreDirectionDeg },
    hourly: [{
      ...hour,
      windSpeedMps: 5,
      windDirectionDeg: 270,
      waveHeightM: 1,
      wavePeriodS: 6,
      waveDirectionDeg: 270,
    }],
  }).scores[0];
  const flowPoints = flowPointsFromForecastRecord(
    { hourly: [hour] }, part.waterPoint, score.time, part,
  );
  const runtimePart = { flowPoints, current: { time: score.time, weather: score.weather } };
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
  return {
    score,
    proof: verifyCoastalPartCurrentProjection({
      part,
      runtimePart,
      publicPart,
      bulkZone: null,
      operationalEntryIndex: buildOperationalCurrentEntryIndex(live),
      verifyBulkRow: () => null,
    }),
  };
};
const assignmentSha = assignment => sha256({
  schemaVersion: 1,
  contractId: ASSIGNMENT_CONTRACT,
  assignment,
});
const regionalVectorSha = ({ partId, validTime, uMps, vMps }) => sha256({
  schemaVersion: 1,
  contractId: 'regional-dmi-private-vector-commitment-v1',
  partId,
  collection: 'dkss_lf',
  modelRun: MODEL_RUN,
  validTime,
  sourceAssetSha256: SOURCE_ASSET_SHA,
  verticalLayer: 'depthbelowsea:5',
  verticalLayerRankM: '5.000',
  uMps: uMps.toFixed(5),
  vMps: vMps.toFixed(5),
});

const copPart = {
  partId: 'FIXTURE-COP', zoneId: 'FIXTURE-ZONE-COP',
  waterPoint: [0, 0], onshoreDirectionDeg: 90,
};
const regionalPart = {
  partId: 'FIXTURE-REGIONAL', zoneId: 'FIXTURE-ZONE-REGIONAL',
  waterPoint: [0, 0], onshoreDirectionDeg: 45,
};
const recordId = sha256({ fixture: 'record' });
const acquisitionId = sha256({ fixture: 'acquisition' });
const copRef = {
  partId: copPart.partId,
  validTime: REFERENCE,
  recordId,
  acquisitionId,
  source: 'copernicus-baltic-nemo',
};
const copIdentity = {
  partId: copPart.partId,
  validTime: REFERENCE,
  classification: 'COPERNICUS_BALTIC',
  source: copRef.source,
  recordId,
  acquisitionId,
  recordRefSha256: sha256({
    contractId: 'current-operational-copernicus-record-ref-v1', recordRef: copRef,
  }),
};
const copEntry = {
  recordProjectionContractId: 'copernicus-live-current-record-fixed-decimal-v1',
  recordId, acquisitionId, collectionId: CLOSURE_ID, productionReferenceAt: REFERENCE,
  partId: copPart.partId, parentZoneId: copPart.zoneId,
  targetIdentityFingerprint: fingerprint(copPart), validTime: REFERENCE,
  capturedAt: '2026-09-02T08:20:00Z', acquisitionAt: '2026-09-02T08:20:00Z',
  acquisitionStatus: 'COMPLETE',
  requestContractId: 'copernicus-current-multitime-bounded-spatial-shards-v1',
  selectionPolicyId: 'per-native-time-nearest-shared-uv-column-then-deepest-common-layer-v1',
  samplingPoint: copPart.waterPoint, provider: 'copernicus',
  sourceClass: 'supplemental-local-current', source: copRef.source,
  productId: 'BALTICSEA_ANALYSISFORECAST_PHY_003_006',
  datasetId: 'cmems_mod_bal_phy_anfc_PT1H-i', datasetVersion: '202411',
  gridPoint: copPart.waterPoint, distanceKm: 0, verticalLayer: 'depth:5',
  verticalLayerM: 5, verticalLayerRankM: 5, layerQuality: 'deepest-common-layer',
  sharedLayerCount: 1, componentPair: 'same-time-cell-layer', interpolation: false,
  vectorSemanticsVersion: 4, uMps: 0.3, vMps: -0.4,
  closureContractId: 'current-operational-673x118-closure-v3',
  closureId: CLOSURE_ID, closureAssignmentSha256: assignmentSha(copIdentity),
  classification: copIdentity.classification, recordRefSha256: copIdentity.recordRefSha256,
};
copEntry.recordProjectionSha256 = copernicusLiveRecordProjectionSha256(copEntry);

const regionalEntry = ({ validTime, sourceValidTime, classification, holdAgeHours }) => {
  const uMps = 0.12345;
  const vMps = -0.23456;
  const vectorCommitmentSha256 = regionalVectorSha({
    partId: regionalPart.partId, validTime: sourceValidTime, uMps, vMps,
  });
  const identity = {
    partId: regionalPart.partId,
    validTime,
    classification,
    sourceValidTime,
    sourceModelRun: MODEL_RUN,
    sourceAssetSha256: SOURCE_ASSET_SHA,
    sourceProofSha256: SOURCE_PROOF_SHA,
    vectorCommitmentSha256,
  };
  if (classification === 'REGIONAL_DMI_DERIVED_HOLD') identity.holdAgeHours = holdAgeHours;
  const entry = {
    partId: regionalPart.partId, parentZoneId: regionalPart.zoneId,
    targetIdentityFingerprint: fingerprint(regionalPart), validTime, sourceValidTime,
    capturedAt: '2026-09-02T08:00:00Z', productionReferenceAt: REFERENCE,
    provider: 'dmi',
    sourceClass: 'owner-approved-regional-proxy', source: 'dmi-dkss-lf-regional-proxy',
    collection: 'dkss_lf', modelRun: MODEL_RUN,
    closureContractId: 'current-operational-673x118-closure-v3',
    closureId: CLOSURE_ID, classification,
    closureAssignmentSha256: assignmentSha(identity), sourceAssetSha256: SOURCE_ASSET_SHA,
    sourceProofSha256: SOURCE_PROOF_SHA, vectorCommitmentSha256,
  };
  if (classification === 'REGIONAL_DMI_DERIVED_HOLD') {
    Object.assign(entry, {
      holdAgeHours, stateOnly: true, currentVectorAvailable: false, arrowAvailable: false,
    });
  } else {
    Object.assign(entry, {
      samplingPoint: regionalPart.waterPoint, gridPoint: [0.1, 0], distanceKm: 11.11949,
      verticalLayer: 'depthbelowsea:5', verticalLayerRankM: 5,
      layerQuality: 'regional-proxy-bottom-layer', componentPair: 'same-time-cell-layer',
      interpolation: false, vectorSemanticsVersion: 4, uMps, vMps,
    });
  }
  return entry;
};
const heldEntry = regionalEntry({
  validTime: REFERENCE, sourceValidTime: SOURCE_TIME,
  classification: 'REGIONAL_DMI_DERIVED_HOLD', holdAgeHours: 1,
});
const nativeEntry = regionalEntry({
  validTime: NATIVE_TIME, sourceValidTime: NATIVE_TIME,
  classification: 'REGIONAL_DMI_NATIVE',
});
const entries = [copEntry, heldEntry, nativeEntry]
  .sort((left, right) => left.validTime.localeCompare(right.validTime)
    || left.partId.localeCompare(right.partId));
const safeClosure = {
  schemaVersion: 3,
  contractId: 'current-operational-673x118-closure-safe-v3',
  closureId: CLOSURE_ID,
  status: 'READY', productionReferenceAt: REFERENCE, operationalRangeEndAt: END,
  targetCount: 673, operationalHourCount: 118, totalPairCount: 673 * 118,
  sourceOrderContractId: 'dmi-verified-then-copernicus-baltic-then-amm15-then-regional-dmi-then-open-meteo-v2',
  dmiVerifiedPairCount: 673 * 118 - 3, copernicusBalticPairCount: 1,
  copernicusAmm15PairCount: 0, regionalNativePairCount: 1,
  regionalDerivedHoldPairCount: 1, regionalResidualPairCount: 2,
  openMeteoRequiredPairCount: 0, openMeteoPairCount: 0,
  assignedPairCount: 673 * 118,
  supplementalAssignmentCount: 3, missingPairCount: 0,
  missingAssignmentsSha256: sha256([]),
  copernicusCompleteWithoutSourceStage: false,
  copernicusSourceStageStatus: 'READY', copernicusBoundedProgressAccepted: false,
  targetRegistrySha256: TARGET_REGISTRY_SHA, dmiCurrentInputSha256: sha256({ fixture: 'dmi' }),
  dmiLedgerSha256: sha256({ fixture: 'ledger' }), dmiAttestationSha256: sha256({ fixture: 'attestation' }),
  copernicusRegistrySha256: sha256({ fixture: 'registry' }),
  copernicusShadowSha256: sha256({ fixture: 'cop-shadow' }),
  copernicusSourceStageSha256: sha256({ fixture: 'source-stage' }),
  copernicusRecordRefsSha256: sha256([copRef]),
  regionalEvidenceSha256: sha256({ fixture: 'regional-evidence' }),
  regionalPolicySha256: sha256({ fixture: 'regional-policy' }),
  regionalPairRefsSha256: sha256({ fixture: 'regional-refs' }),
  openMeteoDocumentSha256: sha256({ fixture: 'open-meteo-document' }),
  openMeteoRecordRefsSha256: sha256([]),
  openMeteoPhysicalScope: 'eulerian-waves-and-tides-combined-surface-current',
  openMeteoScoreInputPolicyId: 'combined-current-single-channel-no-wave-or-tide-reprojection-v1',
  openMeteoCalibrationEligible: false,
  advisoryHistoryRequiredPairCount: 1,
  advisoryHistoryRequiredPairsSha256: sha256({
    contractId: 'copernicus-required-part-time-pairs-v1',
    pairs: [{ partId: copPart.partId, validTime: SOURCE_TIME }],
  }),
  advisoryHistoryAvailablePairCount: 0,
  advisoryHistoryMissingPairCount: 1,
  advisoryHistoryRecordRefsSha256: sha256([]),
  advisoryHistoryAssignmentCount: 0,
  advisoryHistoryAssignmentsSha256: sha256([]),
  supplementalAssignmentsSha256: sha256(entries.map(entry => entry.closureAssignmentSha256)),
  assignmentsSha256: sha256({ fixture: 'all-assignments' }),
  coordinatesIncluded: false, rawVectorsIncluded: false,
  partIdsIncluded: false, pairRefsIncluded: false,
};
safeClosure.safeProjectionSha256 = sha256(safeClosure);
const live = {
  schemaVersion: 1, controlledLivePilot: true, mode: 'controlled-live', enabled: true,
  credentialsIncluded: false, targetFingerprint: TARGET_REGISTRY_SHA,
  operationalClosure: safeClosure, copernicusRangeSeal: null, entries, advisoryEntries: [],
};
const regionalReferenceSeed = regionalEntry({
  validTime: SOURCE_TIME,
  sourceValidTime: SOURCE_TIME,
  classification: 'REGIONAL_DMI_NATIVE',
});
const {
  closureAssignmentSha256: _discardedReferenceAssignment,
  ...regionalReferenceBody
} = regionalReferenceSeed;
const regionalReferenceEntry = {
  referenceContractId: 'regional-dmi-private-native-cadence-reference-v1',
  ...regionalReferenceBody,
  authorizedHoldAssignmentSha256s: [heldEntry.closureAssignmentSha256],
};
const liveWithRegionalReference = {
  ...live,
  regionalReferenceEntries: [regionalReferenceEntry],
};

const liveWithSourceStageDisposition = (status, boundedProgressAccepted) => {
  const operationalClosure = {
    ...safeClosure,
    copernicusSourceStageStatus: status,
    copernicusBoundedProgressAccepted: boundedProgressAccepted,
  };
  delete operationalClosure.safeProjectionSha256;
  operationalClosure.safeProjectionSha256 = sha256(operationalClosure);
  return { ...live, operationalClosure };
};

assert.equal(controlledLiveCurrentEnabled(live), true,
  'missing past model fields must not block operational readiness');
const liveWithExplicitCurrentGap = structuredClone(live);
Object.assign(liveWithExplicitCurrentGap.operationalClosure, {
  status: 'READY_WITH_MISSING',
  dmiVerifiedPairCount: 673 * 118 - 4,
  assignedPairCount: 673 * 118 - 1,
  openMeteoRequiredPairCount: 1,
  missingPairCount: 1,
  missingAssignmentsSha256: sha256([sha256({ fixture: 'explicit-missing' })]),
  assignmentsSha256: sha256({ fixture: 'all-assignments-with-explicit-missing' }),
});
delete liveWithExplicitCurrentGap.operationalClosure.safeProjectionSha256;
liveWithExplicitCurrentGap.operationalClosure.safeProjectionSha256 =
  sha256(liveWithExplicitCurrentGap.operationalClosure);
assert.equal(controlledLiveCurrentEnabled(liveWithExplicitCurrentGap), true,
  'one explicit current gap must keep the controlled document usable');
assert.equal(controlledLiveCurrentEnabled(liveWithRegionalReference), true,
  'an exact private regional source reference must preserve operational readiness');
assert.equal(
  latestVerifiedNativeCadenceSampleForPart(regionalPart, live, SOURCE_TIME),
  null,
  'a legacy document without the private source row must not reconstruct it from hashes',
);
const exactPrivateReference = latestVerifiedNativeCadenceSampleForPart(
  regionalPart,
  liveWithRegionalReference,
  SOURCE_TIME,
);
assert.equal(exactPrivateReference.time, new Date(SOURCE_TIME).toISOString());
assert.equal(exactPrivateReference.currentVerified, true);
const privateRecoveryMerge = mergeLiveCurrentPilotIntoRecord(
  { hourly: [] },
  regionalPart,
  liveWithRegionalReference,
  { includePrivateNativeCadenceReferences: true },
);
assert.equal(privateRecoveryMerge.hourly.length, 1);
assert.equal(privateRecoveryMerge.hourly[0].time, SOURCE_TIME);
assert.equal(privateRecoveryMerge.hourly[0].currentUMps, 0.12345);
assert.equal(privateRecoveryMerge.hourly[0].currentVMps, -0.23456);
const sanitizedPrivateRecovery = verifiedIntegratedPartHourly(
  privateRecoveryMerge,
  { zones: {} },
  'PART::FIXTURE-REGIONAL',
  regionalPart,
);
assert.equal(
  mergeLiveCurrentPilotIntoRecord({ hourly: [] }, regionalPart, liveWithRegionalReference)
    .hourly.length,
  0,
  'the private boundary row must be added only to causal recovery, never public forecast rows',
);
const tamperedRegionalReference = structuredClone(liveWithRegionalReference);
tamperedRegionalReference.regionalReferenceEntries[0].uMps += 0.01;
assert.equal(controlledLiveCurrentEnabled(tamperedRegionalReference), false,
  'a changed private regional vector must invalidate the controlled document');
assert.ok(buildOperationalCurrentEntryIndex(tamperedRegionalReference),
  'a changed optional regional reference must not invalidate independently sealed operational rows');
assert.equal(buildOperationalCurrentEntryIndex({ ...live, operationalClosure: null }), null,
  'the spatial index must still reject a missing operational closure');
const unboundRegionalReference = structuredClone(liveWithRegionalReference);
unboundRegionalReference.regionalReferenceEntries[0].authorizedHoldAssignmentSha256s = [
  sha256({ unbound: true }),
];
assert.equal(controlledLiveCurrentEnabled(unboundRegionalReference), false,
  'a private regional source row must remain bound to its exact closure hold assignment');
assert.equal(
  controlledLiveCurrentEnabled(liveWithSourceStageDisposition('IN_PROGRESS', true)),
  true,
  'a complete 79,414-pair closure may be live with reusable bounded Copernicus progress',
);
assert.equal(
  controlledLiveCurrentEnabled(liveWithSourceStageDisposition('READY', true)),
  false,
  'READY must not be mislabeled as bounded progress',
);
assert.equal(
  controlledLiveCurrentEnabled(liveWithSourceStageDisposition('IN_PROGRESS', false)),
  false,
  'IN_PROGRESS must carry its exact bounded-progress disposition',
);
assert.equal(controlledLiveCurrentEnabled({ ...live, operationalClosure: null }), false);
assert.equal(controlledLiveCurrentEnabled({ ...live, entries: entries.slice(1) }), false);
assert.equal(controlledLiveCurrentEnabled({
  ...live, operationalClosure: { ...safeClosure, dmiLedgerSha256: sha256({ tampered: true }) },
}), false, 'the safe projection must reject opaque upstream-hash tampering');

const pureDmiSafeClosure = {
  ...safeClosure,
  dmiVerifiedPairCount: 673 * 118,
  copernicusBalticPairCount: 0,
  copernicusAmm15PairCount: 0,
  regionalNativePairCount: 0,
  regionalDerivedHoldPairCount: 0,
  regionalResidualPairCount: 0,
  openMeteoRequiredPairCount: 0,
  openMeteoPairCount: 0,
  supplementalAssignmentCount: 0,
  copernicusCompleteWithoutSourceStage: true,
  copernicusSourceStageStatus: 'NOT_APPLICABLE',
  copernicusSourceStageSha256: null,
  copernicusRecordRefsSha256: sha256([]),
  advisoryHistoryRequiredPairCount: 0,
  advisoryHistoryRequiredPairsSha256: sha256({
    contractId: 'copernicus-required-part-time-pairs-v1', pairs: [],
  }),
  advisoryHistoryAvailablePairCount: 0,
  advisoryHistoryMissingPairCount: 0,
  advisoryHistoryRecordRefsSha256: sha256([]),
  advisoryHistoryAssignmentCount: 0,
  advisoryHistoryAssignmentsSha256: sha256([]),
  supplementalAssignmentsSha256: sha256([]),
};
delete pureDmiSafeClosure.safeProjectionSha256;
pureDmiSafeClosure.safeProjectionSha256 = sha256(pureDmiSafeClosure);
const pureDmiLive = {
  ...live,
  operationalClosure: pureDmiSafeClosure,
  copernicusRangeSeal: null,
  entries: [],
  advisoryEntries: [],
};
assert.equal(controlledLiveCurrentEnabled(pureDmiLive), true,
  '79,414 verified DMI assignments must remain operational without supplements');
assert.equal(controlledLiveCurrentEnabled({
  ...pureDmiLive,
  operationalClosure: null,
  copernicusRangeSeal: { status: 'COMPLETE' },
}), false, 'a legacy closure-less zero-gap Copernicus seal cannot replace the DMI closure');

const copRecord = { hourly: [{ time: REFERENCE, currentUMps: null, currentVMps: null }] };
const mergedCop = mergeLiveCurrentPilotIntoRecord(copRecord, copPart, live);
assert.equal(mergedCop.hourly[0].currentUMps, 0.3);
const newBalticLive = structuredClone(live);
const newBalticEntry = newBalticLive.entries.find(entry => entry.recordId === copEntry.recordId);
newBalticEntry.datasetVersion = '202611';
newBalticEntry.recordProjectionSha256 = copernicusLiveRecordProjectionSha256(newBalticEntry);
assert.equal(mergeLiveCurrentPilotIntoRecord(copRecord, copPart, newBalticLive).hourly[0].currentUMps, 0.3,
  'an authenticated 202611 projection must pass through the normal live adapter');
const unknownBalticLive = structuredClone(newBalticLive);
const unknownBalticEntry = unknownBalticLive.entries.find(entry => entry.recordId === copEntry.recordId);
unknownBalticEntry.datasetVersion = '202612';
unknownBalticEntry.recordProjectionSha256 = copernicusLiveRecordProjectionSha256(unknownBalticEntry);
assert.equal(mergeLiveCurrentPilotIntoRecord(copRecord, copPart, unknownBalticLive).hourly[0].currentUMps, null,
  'a matching projection digest must not admit an unpinned dataset version');
const sanitizedCop = verifiedIntegratedPartHourly(
  mergedCop,
  { zones: {} },
  `PART::${copPart.partId}`,
  copPart,
);
const copSpatial = spatialProjectionProof({ part: copPart, hour: sanitizedCop[0], live });
assert.equal(Object.hasOwn(copSpatial.score.weather, 'currentUMps'), false);
assert.equal(Object.hasOwn(copSpatial.score.weather, 'currentVMps'), false);
assert.deepEqual(copSpatial.proof, {
  ok: true,
  sourceClass: 'copernicus-local',
  expectedArrowSource: 'copernicus-current-grid',
  expectedSpeedMps: 0.5,
  expectedDirectionDeg: 143,
});
const staleButStructuralDmi = {
  hourly: [{
    time: REFERENCE,
    currentUMps: 0.91,
    currentVMps: -0.82,
    sources: { current: { provider: 'dmi' } },
  }],
};
const closureAuthoritativeCop = mergeLiveCurrentPilotIntoRecord(
  staleButStructuralDmi,
  copPart,
  live,
  { primaryCurrentVerified: () => true },
);
assert.equal(closureAuthoritativeCop.hourly[0].currentUMps, 0.3,
  'an operational closure assignment must replace stale structural DMI for the exact pair');
assert.equal(closureAuthoritativeCop.hourly[0].currentProvenance.source, copRef.source);

const regionalRecord = { hourly: [
  {
    time: REFERENCE,
    currentUMps: 9,
    currentVMps: -8,
    currentSpeedMps: 12,
    currentDirectionDeg: 123,
    currentCoastNormalSpeedMps: 7,
    coastNormalSpeedMps: 6,
    currentAlignment: 0.4,
    gridPoint: [1, 2],
    samplingPoint: [3, 4],
    arrow: { directionDeg: 123 },
    arrowSource: 'stale-current-grid',
    currentGridCell: { id: 'stale' },
    flowPoints: { current: [1, 2] },
    sources: { current: { provider: 'stale' }, wave: { provider: 'fixture-wave' } },
  },
  { time: NATIVE_TIME, currentUMps: null, currentVMps: null },
] };
const mergedRegional = mergeLiveCurrentPilotIntoRecord(regionalRecord, regionalPart, live);
assert.deepEqual(stateOnlyCurrentRowForbiddenFields(mergedRegional.hourly[0]), [],
  'state-only merge must remove every stale current vector/grid/arrow projection');
assert.deepEqual(
  Object.keys(mergedRegional.hourly[0])
    .filter(field => field.toLowerCase().startsWith('current'))
    .sort(),
  ['currentProvenance', 'currentStateOnlyHold'],
  'state-only merge may retain only the provenance and exact hold marker as current fields',
);
assert.equal(Object.hasOwn(mergedRegional.hourly[0].sources, 'current'), false,
  'state-only merge must remove a stale nested current source');
assert.equal(mergedRegional.hourly[0].sources.wave.provider, 'fixture-wave');
assert.equal(mergedRegional.hourly[0].currentProvenance.validTime, REFERENCE);
assert.equal(mergedRegional.hourly[0].currentProvenance.sourceValidTime, SOURCE_TIME);
assert.equal(mergedRegional.hourly[0].currentProvenance.holdAgeHours, 1);
assert.equal(mergedRegional.hourly[0].currentProvenance.classification, 'REGIONAL_DMI_DERIVED_HOLD');
assert.equal(mergedRegional.hourly[0].currentProvenance.status, 'verified-derived-state-only');
assert.equal(mergedRegional.hourly[0].currentProvenance.stateOnly, true);
assert.deepEqual(
  mergedRegional.hourly[0].currentStateOnlyHold,
  verifiedStateOnlyCurrentHold(
    mergedRegional.hourly[0].currentProvenance,
    REFERENCE,
    regionalPart,
  ),
  'the merge must bind the state-only hold to this exact part/hour',
);
for (const forbidden of [
  'uMps', 'vMps', 'currentUMps', 'currentVMps', 'currentSpeedMps',
  'currentDirectionDeg', 'currentCoastNormalSpeedMps', 'gridPoint', 'arrow', 'arrowSource',
]) {
  assert.equal(Object.hasOwn(mergedRegional.hourly[0].currentProvenance, forbidden), false,
    `regional state-only provenance must not publish ${forbidden}`);
  assert.equal(Object.hasOwn(mergedRegional.hourly[0].currentStateOnlyHold, forbidden), false,
    `regional state-only marker must not publish ${forbidden}`);
}
const sanitizedRegional = verifiedIntegratedPartHourly(
  mergedRegional,
  { zones: {} },
  'PART::FIXTURE-REGIONAL',
  regionalPart,
);
const coldHoldRecovery = buildRavScoreRecoveryReplay({
  part: regionalPart,
  initialState: null,
  targetReferenceAt: REFERENCE,
  sourceRecords: [{
    source: 'private-regional-boundary-reference',
    record: { point: regionalPart.waterPoint, hourly: sanitizedPrivateRecovery },
  }],
  publicHourly: [sanitizedRegional[0]],
  nativeCadenceHoldHours: 3,
});
const coldHoldState = buildIntegratedPartScoreSeries({
  part: regionalPart,
  zone: { id: regionalPart.zoneId, onshoreDirectionDeg: regionalPart.onshoreDirectionDeg },
  hourly: coldHoldRecovery.hourly,
  initialState: null,
  nativeCadenceHoldHours: 3,
  coldReplayBootstrap: coldHoldRecovery.coldStartHistoryLineage,
  scoreStartAt: coldHoldRecovery.scoreStartAt,
});
assert.equal(coldHoldState.ravScoreState.rows.at(-1).time, new Date(REFERENCE).toISOString());
assert.equal(coldHoldState.ravScoreState.rows.at(-1).currentTransition, 'NATIVE_CADENCE_HOLD');
assert.equal(coldHoldState.ravScoreState.rows.at(-1).currentDirectInputAvailable, true,
  'a cold production replay must accept H0 hold only after seeing its exact private source row');
const coldHoldScore = coldHoldState.scores[0];
const integratedHoldProof = verifyCoastalPartNativeCadenceHold({
  part: regionalPart,
  runtimePart: {
    current: { time: coldHoldScore.time, weather: coldHoldScore.weather },
    ravScoreModel: coldHoldScore.ravScoreModel,
  },
  pilotHistory: liveWithRegionalReference,
});
assert.equal(integratedHoldProof.ok, true,
  'the spatial audit must read the integrated hold from the real publicContext shape');
assert.equal(integratedHoldProof.referenceAt, new Date(SOURCE_TIME).toISOString());
assert.equal(integratedHoldProof.ageHours, 1);
const projectedHold = buildIntegratedPartPublicProjection({
  row: { ...regionalPart, scores: [coldHoldScore] },
  score: coldHoldScore,
  scoreProfile: { activeProfileId: coldHoldScore.ravScoreModel.modelId },
  selectedMode: (hour, mode) => hour.ravScoreModel.modes[mode],
});
assert.equal(projectedHold.ravScoreModel.publicContext, undefined,
  'the production projection stores its transition at the top level');
assert.equal(verifyCoastalPartNativeCadenceHold({
  part: regionalPart,
  runtimePart: projectedHold,
  pilotHistory: liveWithRegionalReference,
}).ok, true, 'the spatial audit must recognize an actual production-projected hold');
for (const memoryStatus of [
  'WINDOW_INCOMPLETE',
  'WINDOW_HAS_MISSING_EVIDENCE',
  'WINDOW_HAS_TIME_GAP',
]) {
  assert.equal(verifyCoastalPartNativeCadenceHold({
    part: regionalPart,
    runtimePart: {
      current: { time: coldHoldScore.time, weather: coldHoldScore.weather },
      ravScoreModel: {
        ...coldHoldScore.ravScoreModel,
        currentMemoryReady: false,
        currentMemoryStatus: memoryStatus,
      },
    },
    pilotHistory: liveWithRegionalReference,
  }).ok, true, `a verified integrated hold may have incomplete ${memoryStatus} history`);
}
for (const memoryStatus of ['LATEST_SAMPLE_MISSING', 'UNKNOWN']) {
  assert.equal(verifyCoastalPartNativeCadenceHold({
    part: regionalPart,
    runtimePart: {
      current: { time: coldHoldScore.time, weather: coldHoldScore.weather },
      ravScoreModel: {
        ...coldHoldScore.ravScoreModel,
        currentMemoryReady: false,
        currentMemoryStatus: memoryStatus,
      },
    },
    pilotHistory: liveWithRegionalReference,
  }).ok, false, `a hold cannot excuse ${memoryStatus}`);
}
assert.equal(verifyCoastalPartNativeCadenceHold({
  part: regionalPart,
  runtimePart: {
    current: { time: coldHoldScore.time, weather: coldHoldScore.weather },
    ravScoreModel: {
      ...coldHoldScore.ravScoreModel,
      publicContext: {
        ...coldHoldScore.ravScoreModel.publicContext,
        currentTransition: 'MISSING',
      },
      currentTransition: 'NATIVE_CADENCE_HOLD',
    },
  },
  pilotHistory: liveWithRegionalReference,
}).ok, false, 'a conflicting top-level legacy field cannot override the integrated public context');
const missingRuntimePart = {
  flowPoints: {
    current: regionalPart.waterPoint,
    wind: regionalPart.waterPoint,
    sources: { current: 'zone-marine-anchor', wind: 'zone-marine-anchor' },
  },
  current: {
    time: REFERENCE,
    weather: {
      currentSpeedMps: null,
      currentDirectionDeg: null,
      currentProvenance: { status: 'unverified', reason: 'NO_EXACT_CURRENT' },
    },
    waders: { available: false, score: null },
    beach: { available: false, score: null },
  },
};
const missingPublicPart = structuredClone(missingRuntimePart);
assert.equal(verifyCoastalPartMissingCurrent({
  part: regionalPart,
  runtimePart: missingRuntimePart,
  publicPart: missingPublicPart,
}).ok, true, 'et lokalt ærligt MISSING må ikke gøre hele produktionen rød');
missingPublicPart.current.waders = { available: true, score: 42 };
assert.equal(verifyCoastalPartMissingCurrent({
  part: regionalPart,
  runtimePart: missingRuntimePart,
  publicPart: missingPublicPart,
}).ok, false, 'MISSING må aldrig skjule en offentlig score');
assert.equal(sanitizedRegional[0].currentProvenance.status, 'unverified');
assert.equal(sanitizedRegional[0].currentStateOnlyHold.validTime, REFERENCE);
assert.equal(sanitizedRegional[0].currentStateOnlyHold.sourceValidTime, SOURCE_TIME);
assert.equal(sanitizedRegional[0].currentStateOnlyHold.partId, regionalPart.partId);
assert.equal(
  sanitizedRegional[0].currentStateOnlyHold.closureContractId,
  RAVSCORE_STATE_ONLY_CURRENT_HOLD_CLOSURE_CONTRACT_ID,
  'the live producer and RavScore consumer must share the exact closure contract',
);
assert.deepEqual(
  canonicalRavScoreStateOnlyCurrentHold(
    sanitizedRegional[0].currentStateOnlyHold,
    REFERENCE,
  ),
  {
    ...sanitizedRegional[0].currentStateOnlyHold,
    validTime: new Date(REFERENCE).toISOString(),
    sourceValidTime: new Date(SOURCE_TIME).toISOString(),
    modelRun: new Date(MODEL_RUN).toISOString(),
  },
  'the exact live v2 marker must cross the RavScore trust boundary',
);
assert.deepEqual(stateOnlyCurrentRowForbiddenFields(sanitizedRegional[0]), [],
  'integrated sanitizer must retain only the state marker, never a current projection');
const regionalSpatial = spatialProjectionProof({
  part: regionalPart,
  hour: sanitizedRegional[1],
  live,
});
assert.equal(Object.hasOwn(regionalSpatial.score.weather, 'currentUMps'), false);
assert.equal(Object.hasOwn(regionalSpatial.score.weather, 'currentVMps'), false);
assert.deepEqual(regionalSpatial.proof, {
  ok: true,
  sourceClass: 'dmi-regional-proxy',
  expectedArrowSource: 'dmi-regional-proxy-grid',
  expectedSpeedMps: 0.27,
  expectedDirectionDeg: 152,
});
for (const [field, poison] of [
  ['gridPoint', [1, 2]],
  ['arrow', { directionDeg: 123 }],
  ['currentAlignment', 0.5],
  ['coastNormalSpeedMps', 0.1],
  ['currentGridCell', { id: 'stale' }],
  ['rawUMps', 0.2],
  ['currentVectorAvailable', false],
]) {
  assert.throws(() => verifiedIntegratedPartHourly(
    { hourly: [{ ...mergedRegional.hourly[0], [field]: poison }] },
    { zones: {} },
    'PART::FIXTURE-REGIONAL',
    regionalPart,
  ), /cannot contain current vector or projection fields/,
  `integrated sanitizer must reject state-only ${field}`);
}
assert.equal(mergedRegional.hourly[1].currentProvenance.classification, 'REGIONAL_DMI_NATIVE');
const verifiedPrimaryRegional = mergeLiveCurrentPilotIntoRecord(
  regionalRecord,
  regionalPart,
  live,
  { primaryCurrentVerified: () => true },
);
assert.deepEqual(stateOnlyCurrentRowForbiddenFields(verifiedPrimaryRegional.hourly[0]), [],
  'an exact operational state-only assignment must strip stale structural DMI even when its row shape verifies');
assert.equal(nativeCadenceHoldHoursForPart(regionalPart, live), 1,
  'only the maximum explicit closure-authorized state hold may be retained');
assert.equal(verifiedNativeCadenceReferenceForPart(regionalPart, live, NATIVE_TIME), true);
assert.ok(latestVerifiedNativeCadenceSampleForPart(regionalPart, live, NATIVE_TIME));
assert.equal(latestVerifiedNativeCadenceSampleForPart(regionalPart, live, REFERENCE), null,
  'a derived hold is not an exact native source reference');

// Past model-field advisory history is closure-bound but remains outside the operational
// 79,414 assignments; an OPERATIONAL_COMPLETE seal is optional legacy evidence.
const advisoryRecordId = sha256({ fixture: 'advisory-record' });
const advisoryRef = {
  partId: copPart.partId, validTime: SOURCE_TIME, recordId: advisoryRecordId,
  acquisitionId, source: 'copernicus-baltic-nemo',
};
const operationalIdentity = {
  sealContractId: 'copernicus-current-operational118-advisory-history48-seal-v1',
  productionReferenceAt: REFERENCE,
  operationalRangeStartAt: REFERENCE,
  operationalRangeEndAt: END,
  operationalHourCount: 118,
  advisoryHistoryStartAt: '2026-08-31T08:00:00Z',
  advisoryHistoryEndAt: SOURCE_TIME,
  advisoryHistoryHourCount: 48,
  targetRegistrySha256: TARGET_REGISTRY_SHA,
  dmiCurrentInputSha256: safeClosure.dmiCurrentInputSha256,
  dmiVerifierContractId: 'dmi-native-current-provenance-v1',
  operationalRequiredPairsSha256: sha256({
    contractId: 'copernicus-required-part-time-pairs-v1',
    pairs: [{ partId: copPart.partId, validTime: REFERENCE }],
  }),
  operationalRequiredPairCount: 1,
  operationalRecordRefs: [copRef],
  operationalRecordRefsSha256: sha256([copRef]),
  advisoryHistoryRequiredPairsSha256: sha256({
    contractId: 'copernicus-required-part-time-pairs-v1',
    pairs: [{ partId: copPart.partId, validTime: SOURCE_TIME }],
  }),
  advisoryHistoryRequiredPairCount: 1,
  advisoryHistoryRecordRefs: [advisoryRef],
  advisoryHistoryRecordRefsSha256: sha256([advisoryRef]),
  advisoryHistoryAvailablePairCount: 1,
  advisoryHistoryMissingPairCount: 0,
  advisoryHistoryComplete: true,
  selectionPolicyId: 'per-native-time-nearest-shared-uv-column-then-deepest-common-layer-v1',
  acquisitionIds: [acquisitionId],
};
const operationalCollectionId = sha256(operationalIdentity);
const rangeSeal = {
  collectionId: operationalCollectionId,
  status: 'OPERATIONAL_COMPLETE',
  ...Object.fromEntries(Object.entries(operationalIdentity).filter(([key]) => ![
    'operationalRecordRefs', 'advisoryHistoryRecordRefs', 'acquisitionIds',
  ].includes(key))),
  sealedAt: '2026-09-02T08:30:00Z',
};
const advisoryEntry = {
  ...copEntry,
  recordId: advisoryRecordId,
  collectionId: CLOSURE_ID,
  validTime: SOURCE_TIME,
  classification: 'COPERNICUS_ADVISORY_PAST_MODEL_FIELD',
  recordRefSha256: sha256({
    contractId: 'current-advisory-copernicus-record-ref-v1',
    recordRef: advisoryRef,
  }),
  uMps: 0.07,
  vMps: 0.02,
};
const advisoryIdentity = {
  ...advisoryRef,
  classification: 'COPERNICUS_ADVISORY_PAST_MODEL_FIELD',
  recordRefSha256: advisoryEntry.recordRefSha256,
};
advisoryEntry.closureAssignmentSha256 = sha256({
  schemaVersion: 1,
  contractId: ADVISORY_ASSIGNMENT_CONTRACT,
  assignment: advisoryIdentity,
});
advisoryEntry.recordProjectionSha256 = copernicusLiveRecordProjectionSha256(advisoryEntry);
const pureClosure = {
  ...safeClosure,
  dmiVerifiedPairCount: 673 * 118 - 1,
  regionalNativePairCount: 0,
  regionalDerivedHoldPairCount: 0,
  regionalResidualPairCount: 0,
  supplementalAssignmentCount: 1,
  copernicusCompleteWithoutSourceStage: false,
  advisoryHistoryAvailablePairCount: 1,
  advisoryHistoryMissingPairCount: 0,
  advisoryHistoryRecordRefsSha256: sha256([advisoryRef]),
  advisoryHistoryAssignmentCount: 1,
  advisoryHistoryAssignmentsSha256: sha256([advisoryEntry.closureAssignmentSha256]),
  supplementalAssignmentsSha256: sha256([copEntry.closureAssignmentSha256]),
};
delete pureClosure.safeProjectionSha256;
pureClosure.safeProjectionSha256 = sha256(pureClosure);
const pastModelHistoryLive = {
  ...live,
  operationalClosure: pureClosure,
  entries: [copEntry],
  copernicusRangeSeal: null,
  advisoryEntries: [advisoryEntry],
};
assert.equal(controlledLiveCurrentEnabled(pastModelHistoryLive), true);
const mergedAdvisory = mergeLiveCurrentPilotIntoRecord(
  { hourly: [{ time: SOURCE_TIME, currentUMps: null, currentVMps: null }] },
  copPart,
  pastModelHistoryLive,
);
assert.equal(mergedAdvisory.hourly[0].currentUMps, 0.07);
assert.equal(pastModelHistoryLive.operationalClosure.supplementalAssignmentCount, 1,
  'advisory history must never count as an operational assignment');
const dmiFirstRecord = {
  hourly: [{ time: SOURCE_TIME, currentUMps: 0.41, currentVMps: -0.12 }],
};
assert.equal(mergeLiveCurrentPilotIntoRecord(
  dmiFirstRecord,
  copPart,
  pastModelHistoryLive,
  { primaryCurrentVerified: () => true },
), dmiFirstRecord, 'verified local DMI must win over a bound Copernicus past field');
assert.equal(controlledLiveCurrentEnabled({
  ...pastModelHistoryLive,
  copernicusRangeSeal: rangeSeal,
}), true, 'legacy OPERATIONAL_COMPLETE proof must remain accepted');
const oldButStructurallyValidSealLive = structuredClone(pastModelHistoryLive);
for (const source of [
  ...oldButStructurallyValidSealLive.entries,
  ...oldButStructurallyValidSealLive.advisoryEntries,
]) {
  source.acquisitionAt = '2026-09-01T20:00:00Z';
  source.capturedAt = source.acquisitionAt;
  source.recordProjectionSha256 = copernicusLiveRecordProjectionSha256(source);
}
oldButStructurallyValidSealLive.copernicusRangeSeal = {
  ...rangeSeal,
  sealedAt: '2026-09-01T20:30:00Z',
};
assert.equal(controlledLiveCurrentEnabled(oldButStructurallyValidSealLive), true,
  'a structurally valid Copernicus seal older than four hours remains usable while its future horizon is valid');
const acquisitionAfterSeal = structuredClone(oldButStructurallyValidSealLive);
acquisitionAfterSeal.entries[0].acquisitionAt = '2026-09-01T21:00:00Z';
acquisitionAfterSeal.entries[0].capturedAt = acquisitionAfterSeal.entries[0].acquisitionAt;
acquisitionAfterSeal.entries[0].recordProjectionSha256 =
  copernicusLiveRecordProjectionSha256(acquisitionAfterSeal.entries[0]);
assert.equal(controlledLiveCurrentEnabled(acquisitionAfterSeal), false,
  'acquisition after the exact seal remains fail-closed regardless of age policy');
const advisoryTamper = structuredClone(pastModelHistoryLive);
advisoryTamper.advisoryEntries[0].uMps = 0.08;
assert.equal(controlledLiveCurrentEnabled(advisoryTamper), false);
assert.ok(buildOperationalCurrentEntryIndex(advisoryTamper),
  'a changed optional advisory row must not invalidate independently sealed operational rows');
const interpolatedAdvisory = structuredClone(pastModelHistoryLive);
interpolatedAdvisory.advisoryEntries[0].interpolation = true;
interpolatedAdvisory.advisoryEntries[0].recordProjectionSha256 =
  copernicusLiveRecordProjectionSha256(interpolatedAdvisory.advisoryEntries[0]);
assert.equal(controlledLiveCurrentEnabled(interpolatedAdvisory), false,
  'past model fields must remain exact and non-interpolated');

for (const [field, value] of [
  ['uMps', 0.12345],
  ['rawU', 0.12345],
  ['eastwardCurrent', 0.12345],
  ['currentAlignment', 0.5],
  ['gridCoordinates', [8, 55]],
  ['rawVector', [0.1, 0.2]],
  ['flowPoints', [[8, 55]]],
  ['flowArrow', { directionDeg: 90 }],
  ['arrow', { directionDeg: 90 }],
  ['currentGridCell', { id: 'stale' }],
  ['currentVerified', false],
]) {
  const forbiddenHeldProjection = structuredClone(live);
  forbiddenHeldProjection.entries.find(
    entry => entry.classification === 'REGIONAL_DMI_DERIVED_HOLD',
  )[field] = value;
  assert.equal(controlledLiveCurrentEnabled(forbiddenHeldProjection), false,
    `a derived hold must fail closed if ${field} is materialized`);
}
const sourceTimeTamper = structuredClone(live);
const poisonedHold = sourceTimeTamper.entries.find(entry => entry.classification === 'REGIONAL_DMI_DERIVED_HOLD');
poisonedHold.sourceValidTime = '2026-09-02T04:00:00Z';
poisonedHold.holdAgeHours = 4;
assert.equal(controlledLiveCurrentEnabled(sourceTimeTamper), false);

// One full trust-boundary validation may build the indexes. Subsequent per-part
// production lookups must use those indexes instead of rescanning either array.
const indexedLookupLive = structuredClone(live);
assert.equal(controlledLiveCurrentEnabled(indexedLookupLive), true);
const countIterations = array => {
  const inheritedIterator = array[Symbol.iterator];
  let count = 0;
  Object.defineProperty(array, Symbol.iterator, {
    configurable: true,
    value() {
      count += 1;
      return inheritedIterator.call(this);
    },
  });
  return {
    count: () => count,
    restore: () => delete array[Symbol.iterator],
  };
};
const operationalIterations = countIterations(indexedLookupLive.entries);
const advisoryIterations = countIterations(indexedLookupLive.advisoryEntries);
for (let partIndex = 0; partIndex < 673; partIndex += 1) {
  mergeLiveCurrentPilotIntoRecord(copRecord, copPart, indexedLookupLive);
}
assert.equal(operationalIterations.count(), 0,
  '673 indexed part lookups must not rescan all operational assignments');
assert.equal(advisoryIterations.count(), 0,
  '673 indexed part lookups must not rescan all advisory assignments');
operationalIterations.restore();
advisoryIterations.restore();

// A proof may be cached only while both entry contents and array membership stay exact.
const cachedEntryMutation = structuredClone(live);
assert.equal(controlledLiveCurrentEnabled(cachedEntryMutation), true);
cachedEntryMutation.entries.find(
  entry => entry.classification === 'REGIONAL_DMI_DERIVED_HOLD',
).holdAgeHours = 2;
assert.equal(controlledLiveCurrentEnabled(cachedEntryMutation), false,
  'a cached closure proof must not survive in-place entry mutation');
const cachedMemberReplacement = structuredClone(live);
assert.equal(controlledLiveCurrentEnabled(cachedMemberReplacement), true);
cachedMemberReplacement.entries[1] = cachedMemberReplacement.entries[0];
assert.equal(controlledLiveCurrentEnabled(cachedMemberReplacement), false,
  'a cached closure proof must not survive in-place array-member replacement');
const rollback = { ...live, mode: 'dmi-only-rollback', enabled: false };
assert.equal(controlledLiveCurrentEnabled(rollback), false);
assert.equal(mergeLiveCurrentPilotIntoRecord(copRecord, copPart, rollback), copRecord);

console.log('Current operational live adapter targeted tests passed');
