#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createCoastalPartWeatherCoverage, formatCoastalPartWeatherCoverageSummary } from './lib/zone-mode-weather-coverage.mjs';
import { auditForecastShareProjectionFiles } from './build-forecast-share-projection.mjs';
import path from 'node:path';
import { publicDeliveryTransportEntries } from '../js/services/public-delivery-transport-binding.js';
import { assertPublicDeliveryDocument } from '../js/core/public-delivery-contract.js';
import { readPublicDeliveryJsonFile } from './lib/public-delivery-json-transport.mjs';
import { assertPublicDeliveryNestedBinding } from './lib/public-delivery-nested-binding.mjs';
import { fileURLToPath } from 'node:url';
import { getHeapStatistics } from 'node:v8';
import {
  CANDIDATE_G_STATE_MODEL_ID,
  CANDIDATE_G_STATE_SCHEMA_VERSION,
} from '../js/core/ravscore-candidate-g-state-pipeline.js';
import { evaluateRavScoreIntegrated } from '../js/core/ravscore-integrated.js';
import { buildCurrentSupplyScoreBounds }
  from '../js/core/ravscore-current-supply-memory.js';
import { waveMobilisationEnergy } from '../js/core/ravscore-mobilisation-memory.js';
import {
  RAVSCORE_WAVE_APPROACH_POLICY,
  RAVSCORE_WAVE_APPROACH_STATE_SCHEMA_VERSION,
  RAVSCORE_WAVE_APPROACH_STATUS,
  waveApproachDeliveryContext,
} from '../js/core/ravscore-wave-approach-state.js';
import { canonicalRavScoreTime } from '../js/core/ravscore-time.js';
import { selectLocalBestForDay } from '../js/core/local-zone-score.js';
import { buildIntegratedRavScoreStateSeries }
  from '../js/core/ravscore-integrated-state-pipeline.js';
import {
  buildBoundedCurrentTransportMemory,
  CURRENT_TRANSPORT_POTENTIAL_RECOMMENDED_RESEARCH_PROFILE,
} from '../js/core/ravscore-regime-memory.js';
import {
  RAVSCORE_COLD_REPLAY_ID,
  RAVSCORE_CURRENT_SUPPLY_POLICY,
  RAVSCORE_LAST_MILE_POLICY,
  RAVSCORE_MIGRATION_ID,
  RAVSCORE_MODEL_BUNDLE_SHA256,
  RAVSCORE_MODEL_CONTRACT_SHA256,
  RAVSCORE_MODEL_ID,
  RAVSCORE_PROFILE_ID,
  RAVSCORE_PUBLIC_FORECAST_HOURS,
  RAVSCORE_RECOVERY_POLICY,
  RAVSCORE_SCORE_QUALITY,
  RAVSCORE_STATE_SCHEMA_VERSION,
  RAVSCORE_VARIANT_ID,
  RAVSCORE_WEIGHTS,
  RAVSCORE_WAVE_MOBILISATION_POLICY,
  assertRavScoreModelBinding,
  ravScoreModelBinding,
} from '../js/core/ravscore-model-contract.js';
import {
  CANDIDATE_G_ROLLBACK_MODEL_ID,
  RAVSCORE_MEMORY_REFERENCE_SCOPE,
} from '../js/core/ravscore-public-model.js';
import {
  RAVSCORE_PUBLIC_DETAILS_KIND,
  RAVSCORE_PUBLIC_STARTUP_KIND,
  assertIntegratedPublicScoreAvailability,
  assertIntegratedPublicScoreResult,
  assertPublicRuntimeEnvelope,
  assertPublicRuntimeManifest,
  canonicalPublicRuntimeJson,
  publicRuntimeDocumentBody,
} from '../js/core/ravscore-public-runtime-contract.js';
import {
  assertExactPublicRavScoreProfile,
  assertSameExactPublicRavScoreProfile,
} from '../js/core/ravscore-public-profile-contract.js';
import {
  buildIntegratedZoneHourlyProjection,
} from './lib/ravscore-production-adapters.mjs';
import {
  compactIntegratedRavScoreMode,
  integratedInputCalibrationEligible,
} from './lib/ravscore-integrated-runtime.mjs';
import {
  assertOpenMeteoHistoryCalibration,
  openMeteoHistoryCalibrationLocked,
} from './lib/retained-open-meteo-current-history.mjs';
import {
  FEGGESUND_WAVE_DISPOSITIONS,
  FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID,
  buildFeggesundWaveCoverageProof,
} from './lib/feggesund-wave-proxy.mjs';
import {
  CANDIDATE_G_CONTINUATION_FIELDS,
  CANDIDATE_G_OPERATIONAL_ROLLBACK_ID,
  assertCandidateGRollbackContinuation,
} from './lib/ravscore-candidate-g-rollback-runtime.mjs';
import {
  assertRavScoreModelBinding as assertCandidateGRollbackModelBinding,
  ravScoreModelBinding as candidateGRollbackModelBinding,
} from './rollback-assets/ravscore-model-contract.js';
import { ravScoreSamplingContextKey } from './lib/ravscore-sampling-context.mjs';
import {
  assertPublicRuntimePrivacy,
  buildPublicConditionDetails,
  buildPublicConditions,
  buildPublicManifest,
  compactJson,
  sha256Text,
} from './public-conditions-lib.mjs';
import { hydratePrivateConditionsHourly } from './lib/private-conditions-hourly.mjs';
import { publicManifestWithoutBulkArchive } from './lib/public-bulk-details-archive.mjs';
import { validFurWaterRoutingDiagnostic } from './lib/fur-water-routing-diagnostic.mjs';
import { LF7_UNKNOWN_T3_REASONS, LF7_T3_DONOR_COUNTERS, LF7_WATER_ROUTING_COUNTERS, lf7WaterOnlyZone, waterRoutingConfigurationSha256 }
  from './lib/water-source-forecast-routing.mjs';

const DEFAULT_INPUT = 'data/live/conditions.json';
const DEFAULT_STARTUP = 'data/live/public-conditions.json';
const DEFAULT_DETAILS = 'data/live/public-condition-details.json';
const DEFAULT_MANIFEST = 'data/live/manifest.json';
const DEFAULT_COASTAL_PARTS = 'data/live/coastal-parts-v2.json';
const DEFAULT_ZONE_REGISTRY = 'data/zones.geojson';
const DEFAULT_OUTPUT = '.geometry-v2-work/ravscore-integrated-public-runtime-audit.json';
const EXPECTED_ZONES = 210;
const EXPECTED_PARTS = 673;
const MODES = Object.freeze(['waders', 'beach']);
const WAVE_APPROACH_STATE_FIELDS = Object.freeze([
  'schemaVersion',
  'policyId',
  'time',
  'waveReferenceAt',
  'waveActivityMoment',
  'waveNormalMoment',
  'waveTangentMoment',
  'latestWaveEnergyWeight',
  'latestWaveNormalAlignment',
  'latestWaveTangentAlignment',
  'readiness',
  'status',
]);
const HOUR_MS = 3_600_000;
const SHA256_KEY_PATTERN = /^sha256:[a-f0-9]{64}$/;
const HISTORY_REASON_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,127}$/;
const EPSILON = 1e-6;
const WAVE_APPROACH_EPSILON = 1e-9;
// The producer publishes three independently rounded contributions and one
// independently rounded total. Each six-decimal publication can move by half
// a micro-unit, so the sum can differ from the published total by at most two
// micro-units without any disagreement in the underlying full-precision sum.
const PUBLIC_ADDITIVE_ROUNDING_EPSILON = EPSILON * 2;
const CANDIDATE_G_MEASURED_WARMUP_STATUS = 'BUILDING_MEASURED_ONLY';
const CANDIDATE_G_MEASURED_WARMUP_EVIDENCE_POLICY = 'MEASURED_ONLY';
const scoreQualityRank = value => value === RAVSCORE_SCORE_QUALITY.FULL_HISTORY ? 0
  : value === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE ? 1
    : 2;

const INTEGRATED_STATE_FIELDS = Object.freeze([
  'schemaVersion',
  'modelId',
  'variantId',
  'profileId',
  'componentSchemaId',
  'explanationSchemaId',
  'rankingPolicyId',
  'bestTimePolicyId',
  'presentationPolicyId',
  'modelContractSha256',
  'modelBundleSha256',
  'samplingContextKey',
  'time',
  'currentReferenceAt',
  'currentMemoryReady',
  'currentMemoryStatus',
  'currentMemoryWindowHours',
  'currentMemoryCoverageHours',
  'currentEvidence',
  'currentNativeHoldAuthorization',
  'currentNativeHoldIntervalEnds',
  'supplyPotential',
  'historyBounds',
  'waveStateSchemaVersion',
  'wavePolicyId',
  'waveLastVerifiedAt',
  'waveMigrationSeedAt',
  'waveMemoryReady',
  'waveMemoryStatus',
  'waveEnergyScore',
  'waveMigrationSeedAwaitingReference',
  'mobilisationPotential',
  'rollbackCandidateGMobilisationPotential',
  'waveApproachState',
  'lineage',
]);

const INTEGRATED_PART_MODEL_FIELDS = Object.freeze([
  ...Object.keys(ravScoreModelBinding()),
  'weights',
  'scoreImpact',
  'automaticActivationAllowed',
  'publicScoreChanged',
  'referenceAt',
  'currentReferenceAt',
  'currentTransition',
  'currentMemoryReady',
  'currentMemoryStatus',
  'currentMemoryCoverageHours',
  'currentMemoryWindowHours',
  'waveLastVerifiedAt',
  'waveMemoryReady',
  'waveMemoryStatus',
  'lastMileWaveReferenceAt',
  'lastMileMemoryReady',
  'lastMileMemoryStatus',
  'migrationApplied',
  'migrationId',
  'initialStateAccepted',
  'initialStateSource',
  'currentState',
  'modes',
]);

const INTEGRATED_READY_MODE_FIELDS = Object.freeze([
  'available',
  'score',
  'scoreQuality',
  'calibrationEligible',
  'scoreSemantics',
  'conservativeTailResetApplied',
  'scoreBounds',
  'historyCoverageHours',
  'historyReasonCodes',
  'modelVersion',
  'modelId',
  'modelContractSha256',
  'modelBundleSha256',
  'modelBinding',
  'components',
  'scoreCalculation',
  'diagnostics',
  'explanation',
  'confidence',
]);
const INTEGRATED_UNAVAILABLE_MODE_FIELDS = Object.freeze([
  'available',
  'score',
  'scoreQuality',
  'calibrationEligible',
  'scoreSemantics',
  'conservativeTailResetApplied',
  'scoreBounds',
  'historyCoverageHours',
  'historyReasonCodes',
  'modelVersion',
  'modelId',
  'modelContractSha256',
  'modelBundleSha256',
  'modelBinding',
  'reason',
  'readiness',
]);

const finite = value => typeof value === 'number' && Number.isFinite(value);
const safeNonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0;
const validTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const close = (left, right) => finite(left) && finite(right)
  && Math.abs(left - right) <= EPSILON;
const sameKeys = (value, expected) => value && typeof value === 'object' && !Array.isArray(value)
  && JSON.stringify(Object.keys(value).sort()) === JSON.stringify([...expected].sort());
const sameCanonical = (left, right) => canonicalPublicRuntimeJson(left)
  === canonicalPublicRuntimeJson(right);
const exactRegionalHoldAuthorization = value => sameKeys(value, [
  'sourceClass',
  'source',
  'collection',
  'distanceKm',
])
  && value.sourceClass === 'owner-approved-regional-proxy'
  && value.source === 'dmi-dkss-lf-regional-proxy'
  && value.collection === 'dkss_lf'
  && finite(value.distanceKm)
  && value.distanceKm >= 0
  && value.distanceKm <= 15;

const exactColdReplayStateInitialization = model => {
  const state = model?.currentState;
  const lineage = state?.lineage;
  const completeCount = lineage?.completeCausalPositionCount;
  const unknownCount = lineage?.boundedUnknownPositionCount;
  const expectedSource = unknownCount === 0
    ? 'VERIFIED_PRIVATE_48H_COLD_REPLAY'
    : 'BOUNDED_PRIVATE_PARTIAL_HISTORY_COLD_REPLAY';
  return model?.initialStateAccepted === false
    && model?.migrationApplied === false
    && model?.initialStateSource === expectedSource
    && sameKeys(lineage, [
      'boundedUnknownPositionCount',
      'completeCausalPositionCount',
      'expectedCausalPositionCount',
      'historyTransition',
      'recoveryId',
      'source',
      'targetReferenceAt',
    ])
    && lineage.recoveryId === RAVSCORE_COLD_REPLAY_ID
    && lineage.source === RAVSCORE_RECOVERY_POLICY.source
    && lineage.expectedCausalPositionCount === RAVSCORE_RECOVERY_POLICY.coldReplayHours
    && safeNonNegativeInteger(completeCount)
    && safeNonNegativeInteger(unknownCount)
    && completeCount + unknownCount === RAVSCORE_RECOVERY_POLICY.coldReplayHours
    && lineage.historyTransition === (unknownCount > 0
      ? RAVSCORE_RECOVERY_POLICY.unknownHistoryTransition
      : RAVSCORE_RECOVERY_POLICY.completeHistoryTransition)
    && validTime(lineage.targetReferenceAt)
    && validTime(state?.time)
    && Date.parse(lineage.targetReferenceAt) <= Date.parse(state.time);
};

const exactNationalColdReplayStateInitialization = (parts, expectedPartCount) =>
  parts.length === expectedPartCount
  && parts.every(([, part]) =>
    part?.ravScoreModel?.initialStateAccepted === true
    || part?.ravScoreModel?.migrationApplied === true
    || exactColdReplayStateInitialization(part?.ravScoreModel));

function exactHistoryReasonCodes(value, { required = false } = {}) {
  return Array.isArray(value)
    && (!required || value.length > 0)
    && value.every(code => typeof code === 'string'
      && HISTORY_REASON_CODE_PATTERN.test(code))
    && new Set(value).size === value.length;
}

function exactPublicScoreQuality(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || !exactHistoryReasonCodes(value.historyReasonCodes)) return false;
  if (value.available === false) {
    return value.score === null
      && value.scoreQuality === RAVSCORE_SCORE_QUALITY.UNAVAILABLE
      && value.calibrationEligible === false
      && value.scoreSemantics === null
      && value.conservativeTailResetApplied === false
      && value.scoreBounds === null
      && value.historyCoverageHours === null
      && value.historyReasonCodes.length === 0;
  }
  const bounds=value.scoreBounds;
  if (value.available !== true || !finite(value.score)
    || !finite(value.historyCoverageHours)
    || value.historyCoverageHours < 0
    || value.historyCoverageHours > RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours
    || !sameKeys(bounds,['lower','upper','modelUncertaintyPoints','rawLower','rawUpper'])
    || !['lower','upper','modelUncertaintyPoints','rawLower','rawUpper']
      .every(field=>finite(bounds[field]))
    || bounds.lower<0||bounds.upper>100||bounds.lower>bounds.upper
    || bounds.rawLower<0||bounds.rawUpper>100||bounds.rawLower>bounds.rawUpper
    || !close(bounds.modelUncertaintyPoints,bounds.upper-bounds.lower)
    || value.score!==bounds.lower
    || typeof value.conservativeTailResetApplied!=='boolean') return false;
  if (value.scoreQuality === RAVSCORE_SCORE_QUALITY.FULL_HISTORY) {
    return typeof value.calibrationEligible === 'boolean'
      && value.historyCoverageHours === RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours
      && value.historyReasonCodes.length === 0
      && bounds.lower===bounds.upper&&bounds.rawLower===bounds.rawUpper
      && ['EXACT_POINT_SCORE','CONSERVATIVE_TAIL_RESET_POINT_SCORE']
        .includes(value.scoreSemantics)
      && value.conservativeTailResetApplied
        ===(value.scoreSemantics==='CONSERVATIVE_TAIL_RESET_POINT_SCORE');
  }
  return value.scoreQuality === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE
    && value.calibrationEligible === false
    && value.scoreSemantics==='CONSERVATIVE_ENCLOSING_LOWER_BOUND'
    && exactHistoryReasonCodes(value.historyReasonCodes, { required:true });
}

function exactHistoryIncompleteZoneSummary(value) {
  return sameKeys(value, [
    'zoneId', 'zoneName', 'modes', 'historyCoverageHours', 'historyReasonCodes',
  ])
    && typeof value.zoneId === 'string'
    && value.zoneId.length > 0
    && typeof value.zoneName === 'string'
    && value.zoneName.length > 0
    && Array.isArray(value.modes)
    && value.modes.length > 0
    && value.modes.every(mode => MODES.includes(mode))
    && new Set(value.modes).size === value.modes.length
    && finite(value.historyCoverageHours)
    && value.historyCoverageHours >= 0
    && value.historyCoverageHours <= RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours
    && exactHistoryReasonCodes(value.historyReasonCodes, { required:true });
}

function lastMileFactorFromTrack(track) {
  const activity = track.activityMoment;
  const penalty = Math.max(0, Math.min(
    activity,
    (activity - track.normalMoment)
      / (1 - RAVSCORE_LAST_MILE_POLICY.approachNeutralNormalAlignment),
  ));
  return Math.max(
    RAVSCORE_LAST_MILE_POLICY.minimumDeliveryFactor,
    Math.min(
      RAVSCORE_LAST_MILE_POLICY.maximumDeliveryFactor,
      1 - RAVSCORE_LAST_MILE_POLICY.maximumAttenuationShare * penalty,
    ),
  );
}

function historyScoreViewFromContinuation(
  state,
  persisted,
  currentTransition,
  currentDirectInputAvailable,
) {
  const bounds = state?.historyBounds;
  const current = bounds?.current;
  const wave = bounds?.waveMobilisation;
  const lastMile = bounds?.lastMile;
  if (![wave?.lowerPotential, wave?.upperPotential,
    lastMile?.minimumFactorTrack?.activityMoment,
    lastMile?.minimumFactorTrack?.normalMoment,
    lastMile?.maximumFactorTrack?.activityMoment,
    lastMile?.maximumFactorTrack?.normalMoment].every(finite)) {
    throw new Error('Schema-6 continuation lacks finite history bounds');
  }
  if (typeof currentDirectInputAvailable !== 'boolean') {
    throw new Error('Current direct-input availability must be explicit');
  }
  const waveOpen = wave.lastUnknownAt !== null && wave.conservativeResetAt === null;
  const lastMileOpen = lastMile.lastUnknownAt !== null
    && lastMile.conservativeResetAt === null;
  const currentScoreBounds = currentDirectInputAvailable
    ? buildCurrentSupplyScoreBounds(state?.currentEvidence, {
      referenceTime: state?.time,
      nativeHold: currentTransition === 'NATIVE_CADENCE_HOLD',
      nativeHoldIntervalEnds: state?.currentNativeHoldIntervalEnds,
      nativeHoldReferenceTime: currentTransition === 'NATIVE_CADENCE_HOLD'
        ? state?.currentReferenceAt
        : null,
    })
    : {
      available: false,
      quality: RAVSCORE_SCORE_QUALITY.UNAVAILABLE,
      windowHours: RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours,
      coverageHours: 0,
      lowerPotential: null,
      upperPotential: null,
      reasonCodes: ['CURRENT_DIRECT_INPUT_MISSING'],
    };
  const currentHistoryAvailable = currentScoreBounds.available === true;
  if (currentHistoryAvailable
    && (![current?.lowerPotential, current?.upperPotential].every(finite)
      || !close(current.lowerPotential, currentScoreBounds.lowerPotential)
      || !close(current.upperPotential, currentScoreBounds.upperPotential))) {
    throw new Error('Schema-6 continuation current bounds do not reconstruct');
  }
  if (!currentHistoryAvailable
    && (current?.lowerPotential !== null || current?.upperPotential !== null)) {
    throw new Error('Unavailable current history must have null continuation bounds');
  }
  const currentReasonCodes = currentScoreBounds.reasonCodes ?? [];
  const currentIncomplete = currentHistoryAvailable
    ? currentScoreBounds.quality === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE
    : true;
  const expectedTailReasonCodes = [
    ...(waveOpen ? ['WAVE_MOBILISATION_HISTORY_INCOMPLETE'] : []),
    ...(lastMileOpen ? ['LAST_MILE_HISTORY_INCOMPLETE'] : []),
  ];
  const expectedReasonCodes = [...currentReasonCodes, ...expectedTailReasonCodes];
  const incomplete = currentIncomplete || waveOpen || lastMileOpen;
  const quality = !currentHistoryAvailable
    ? RAVSCORE_SCORE_QUALITY.UNAVAILABLE
    : incomplete
      ? RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE
      : RAVSCORE_SCORE_QUALITY.FULL_HISTORY;
  const conservativeTailResetApplied = wave.conservativeResetAt !== null
    || lastMile.conservativeResetAt !== null;
  const persistedUnavailable = persisted?.scoreQuality
    === RAVSCORE_SCORE_QUALITY.UNAVAILABLE;
  if (persistedUnavailable && (persisted?.available !== false
    || persisted?.score !== null
    || persisted?.scoreBounds !== null
    || persisted?.scoreSemantics !== null
    || persisted?.calibrationEligible !== false
    || persisted?.historyCoverageHours !== null
    || !Array.isArray(persisted?.historyReasonCodes)
    || persisted.historyReasonCodes.length !== 0
    || persisted?.conservativeTailResetApplied !== false)) {
    throw new Error('Persisted UNAVAILABLE history envelope is not clean');
  }
  if (!currentHistoryAvailable && !persistedUnavailable) {
    throw new Error('Schema-6 continuation current history is unavailable for an available score');
  }
  if (!persistedUnavailable && (persisted?.scoreQuality !== quality
    || (incomplete
      ? persisted?.calibrationEligible !== false
      : typeof persisted?.calibrationEligible !== 'boolean')
    || persisted?.historyCoverageHours !== currentScoreBounds.coverageHours
    || persisted?.conservativeTailResetApplied !== conservativeTailResetApplied
    || sameCanonical(
      [...(persisted?.historyReasonCodes ?? [])].sort(),
      [...expectedReasonCodes].sort(),
    ) !== true
    || (currentIncomplete !== (currentReasonCodes.length > 0)))) {
    throw new Error('Persisted history quality is not derivable from schema-6 continuation');
  }
  return {
    available: currentHistoryAvailable,
    quality,
    calibrationEligible: currentHistoryAvailable && !incomplete,
    coverageHours: currentScoreBounds.coverageHours,
    requiredHours: RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours,
    reasonCodes: expectedReasonCodes,
    conservativeTailResetApplied,
    current: {
      lowerPotential: current.lowerPotential,
      upperPotential: current.upperPotential,
    },
    waveMobilisation: {
      lowerPotential: wave.lowerPotential,
      upperPotential: wave.upperPotential,
    },
    lastMile: {
      lowerFactor: lastMileFactorFromTrack(lastMile.minimumFactorTrack),
      upperFactor: lastMileFactorFromTrack(lastMile.maximumFactorTrack),
    },
  };
}

export function reconstructIntegratedEvaluationState(
  state,
  model,
  weather,
  persisted,
  onshoreDirectionDeg,
) {
  const lastMile = waveApproachDeliveryContext(state?.waveApproachState);
  const currentAlignment = finite(weather?.currentSpeedMps)
    && finite(weather?.currentDirectionDeg)
    && finite(onshoreDirectionDeg)
    ? Math.cos((Number(weather.currentDirectionDeg) - Number(onshoreDirectionDeg))
      * Math.PI / 180)
    : null;
  const currentVerified = weather?.currentProvenance?.status === 'verified'
    && model?.currentTransition !== 'NATIVE_CADENCE_HOLD';
  const currentDirectInputAvailable = currentVerified
    || model?.currentTransition === 'NATIVE_CADENCE_HOLD';
  const waveEnergy = waveMobilisationEnergy({
    waveHeightM: weather?.waveHeightM,
    wavePeriodS: weather?.wavePeriodS,
  });
  const lastMileEvidenceStatus = !waveEnergy.available
    ? `WAVE_PHYSICS_${waveEnergy.inputStatus}`
    : waveEnergy.exactCalm
      ? 'EXACT_CALM_DIRECTION_NEUTRAL'
      : !finite(weather?.waveDirectionDeg)
        ? 'ACTIVE_WAVE_DIRECTION_MISSING'
        : 'DIRECTIONAL_WAVE_EVIDENCE_READY';
  return {
    ...state,
    historyScoreView: historyScoreViewFromContinuation(
      state,
      persisted,
      model?.currentTransition,
      currentDirectInputAvailable,
    ),
    currentVerified,
    currentDirectInputAvailable,
    currentTransition: model?.currentTransition ?? null,
    currentCoastNormalSpeedMps: currentVerified
      && finite(weather?.currentSpeedMps) && finite(currentAlignment)
      ? Number(weather.currentSpeedMps) * currentAlignment
      : null,
    lastMileWaveReferenceAt: state?.waveApproachState?.waveReferenceAt ?? null,
    lastMileMemoryReady: state?.waveApproachState?.readiness === true,
    lastMileMemoryStatus: state?.waveApproachState?.status ?? null,
    lastMileEvidenceStatus,
    lastMileWaveActivity: lastMile.activity,
    lastMileNormalAlignment: lastMile.normalAlignment,
    lastMileTangentAlignment: lastMile.tangentAlignment,
    lastMileCoherence: lastMile.coherence,
    lastMileApproach: lastMile.approach,
    lastMileFactor: lastMile.factor,
  };
}

function createCollector() {
  const counts = new Map();
  return {
    add(condition, code, amount = 1) {
      if (condition) return;
      counts.set(code, (counts.get(code) ?? 0) + amount);
    },
    fail(code, amount = 1) {
      counts.set(code, (counts.get(code) ?? 0) + amount);
    },
    result() {
      return {
        errors: [...counts.keys()].sort(),
        errorCounts: Object.fromEntries([...counts.entries()].sort(([left], [right]) =>
          left.localeCompare(right))),
      };
    },
  };
}

function assertCanonicalBinding(binding) {
  const source = binding?.modelBinding ?? binding;
  const projected = Object.fromEntries(Object.keys(ravScoreModelBinding()).map(key => [
    key,
    key === 'stateSchemaVersion' && source?.stateSchemaVersion === undefined
      ? source?.schemaVersion
      : source?.[key],
  ]));
  assertRavScoreModelBinding(projected);
  return true;
}

export function waveApproachContinuationFailureKind(value) {
  if (!sameKeys(value, WAVE_APPROACH_STATE_FIELDS)
    || value.schemaVersion !== RAVSCORE_WAVE_APPROACH_STATE_SCHEMA_VERSION
    || value.policyId !== RAVSCORE_WAVE_APPROACH_POLICY.id) {
    return 'LAST_MILE_CONTINUATION_SCHEMA';
  }
  const time = canonicalRavScoreTime(value.time);
  const waveReferenceAt = value.waveReferenceAt === null
    ? null
    : canonicalRavScoreTime(value.waveReferenceAt);
  if (!time || value.time !== time
    || (value.waveReferenceAt !== null
      && (!waveReferenceAt || value.waveReferenceAt !== waveReferenceAt))
    || (waveReferenceAt !== null && Date.parse(waveReferenceAt) > Date.parse(time))) {
    return 'LAST_MILE_CONTINUATION_TIME';
  }
  const activity = value.waveActivityMoment;
  const normal = value.waveNormalMoment;
  const tangent = value.waveTangentMoment;
  if (!finite(activity) || activity < 0 || activity > 1
    || !finite(normal) || Math.abs(normal) > activity + WAVE_APPROACH_EPSILON
    || !finite(tangent) || Math.abs(tangent) > activity + WAVE_APPROACH_EPSILON
    || Math.hypot(normal, tangent) > activity + WAVE_APPROACH_EPSILON) {
    return 'LAST_MILE_CONTINUATION_MOMENTS';
  }
  const statuses = new Set(Object.values(RAVSCORE_WAVE_APPROACH_STATUS));
  const readyStatus = RAVSCORE_WAVE_APPROACH_POLICY.readyStatuses.includes(value.status);
  if (typeof value.readiness !== 'boolean'
    || !statuses.has(value.status)
    || value.readiness !== readyStatus) {
    return 'LAST_MILE_CONTINUATION_READINESS';
  }
  const exactZeroMoments = activity === 0 && normal === 0 && tangent === 0;
  if ((readyStatus && waveReferenceAt !== time)
    || (value.status === RAVSCORE_WAVE_APPROACH_STATUS.COLD_START
      && (waveReferenceAt !== time || !exactZeroMoments))
    || (value.status === RAVSCORE_WAVE_APPROACH_STATUS.MISSING_INPUT
      && waveReferenceAt !== null && Date.parse(waveReferenceAt) >= Date.parse(time))
    || (value.status === RAVSCORE_WAVE_APPROACH_STATUS.MISSING_INPUT
      && waveReferenceAt === null && !exactZeroMoments)) {
    return 'LAST_MILE_CONTINUATION_REFERENCE';
  }
  const latestEnergy = value.latestWaveEnergyWeight;
  const latestNormal = value.latestWaveNormalAlignment;
  const latestTangent = value.latestWaveTangentAlignment;
  const latestAllNull = latestEnergy === null
    && latestNormal === null
    && latestTangent === null;
  const latestAllPresent = latestEnergy !== null
    && latestNormal !== null
    && latestTangent !== null;
  const latestExactZeroVector = latestNormal === 0 && latestTangent === 0;
  const latestUnitVector = latestAllPresent
    && Math.abs(Math.hypot(latestNormal, latestTangent) - 1) <= WAVE_APPROACH_EPSILON;
  if ((waveReferenceAt === null ? !latestAllNull : !latestAllPresent)
    || (latestAllPresent && !latestExactZeroVector && !latestUnitVector)
    || (latestExactZeroVector && latestEnergy !== 0)
    || (latestEnergy !== null
      && (!finite(latestEnergy) || latestEnergy < 0 || latestEnergy > 1))
    || (latestNormal !== null
      && (!finite(latestNormal) || latestNormal < -1 || latestNormal > 1))
    || (latestTangent !== null
      && (!finite(latestTangent) || latestTangent < -1 || latestTangent > 1))) {
    return 'LAST_MILE_CONTINUATION_LATEST_VECTOR';
  }
  return 'LAST_MILE_CONTINUATION_OTHER';
}

// Replay exceptions are collapsed to a fixed, payload-free vocabulary. This
// keeps production diagnostics useful without logging state, evidence,
// coordinates or provider values.
export function stateReplayFailureKind(error, state = null) {
  const message = error instanceof Error ? error.message : '';
  const rules = [
    [/model metadata|state model/i, 'MODEL_BINDING'],
    [/sampling context/i, 'SAMPLING_CONTEXT'],
    [/field set/i, 'FIELD_SET'],
    [/causal time|non-canonical .*At|non-canonical .*time/i, 'CAUSAL_TIME'],
    [/native-hold proof|native-hold interval/i, 'NATIVE_HOLD_PROOF'],
    [/current evidence|signed current evidence|supply state/i, 'CURRENT_EVIDENCE'],
    [/current bounds/i, 'CURRENT_BOUNDS'],
    [/wave-approach continuation has an incompatible exact schema/i,
      'LAST_MILE_CONTINUATION_SCHEMA'],
    [/wave-approach continuation is internally inconsistent/i,
      waveApproachContinuationFailureKind(state?.waveApproachState)],
    [/wave-approach state is not bound to parent time/i, 'LAST_MILE_PARENT_TIME'],
    [/last-mile point lies outside its history bounds/i, 'LAST_MILE_HISTORY_POINT'],
    [/exact last-mile history must have collapsed tracks/i, 'LAST_MILE_HISTORY_BOUNDS'],
    [/wave-approach|last-mile/i, 'LAST_MILE_STATE'],
    [/wave point|wave history|wave state|wave mobilisation/i, 'WAVE_STATE'],
    [/history bounds/i, 'HISTORY_BOUNDS'],
    [/lineage/i, 'LINEAGE'],
  ];
  return rules.find(([pattern]) => pattern.test(message))?.[1] ?? 'UNKNOWN';
}

export function candidateGReferenceMatchesProduction({
  candidateState,
  integratedState,
  integratedModel,
  productionReferenceAt,
} = {}) {
  if (!validTime(productionReferenceAt)
    || candidateState?.time !== productionReferenceAt
    || !validTime(candidateState?.transportReferenceAt)) {
    return false;
  }
  if (candidateState.transportReferenceAt === productionReferenceAt) return true;
  const holdAgeHours = (Date.parse(productionReferenceAt)
    - Date.parse(candidateState.transportReferenceAt)) / 3_600_000;
  return Boolean(integratedModel?.currentTransition === 'NATIVE_CADENCE_HOLD'
    && integratedState?.time === productionReferenceAt
    && integratedState?.currentReferenceAt === candidateState.transportReferenceAt
    && integratedModel?.currentReferenceAt === integratedState.currentReferenceAt
    && exactRegionalHoldAuthorization(integratedState.currentNativeHoldAuthorization)
    && holdAgeHours > 0
    && holdAgeHours <= RAVSCORE_CURRENT_SUPPLY_POLICY.maximumGapHours);
}

function candidateGTransportReplayMatches(state) {
  try {
    const replay = buildBoundedCurrentTransportMemory(state.transportEvidence, {
      ...CURRENT_TRANSPORT_POTENTIAL_RECOMMENDED_RESEARCH_PROFILE,
      referenceTime: state.transportReferenceAt,
      restartAfterVerifiedTimeGap: true,
    });
    if (replay.memoryReady !== state.transportMemoryReady
      || replay.status !== state.transportMemoryStatus
      || replay.windowHours !== state.transportMemoryWindowHours
      || !close(replay.coverageHours, state.transportMemoryCoverageHours)
      || !sameCanonical(replay.evidence, state.transportEvidence)) {
      return false;
    }
    // A latest measured gap deliberately freezes the prior bounded value, so
    // no transport result can be reconstructed from the retained evidence
    // alone. Every replayable measured suffix must match the sealed oracle.
    return replay.result === null
      || (close(replay.result.transportPotential, state.transportPotential)
        && close(
          replay.result.outboundEpisodeEffectiveHours,
          state.outboundEpisodeEffectiveHours,
        ));
  } catch {
    return false;
  }
}

export function publicModeFormulaIsConsistent(mode, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (value.available !== true) {
    return exactPublicScoreQuality(value)
      && value.score === null
      && typeof value?.unavailability?.code === 'string'
      && Array.isArray(value.reasons)
      && value.reasons.length > 0;
  }
  const explanation = value.explanation;
  const components = value.components;
  const contributions = explanation?.contributions;
  if (!exactPublicScoreQuality(value)
    || !finite(value.score) || value.score < 0 || value.score > 100
    || (value.scoreProfileId !== undefined && value.scoreProfileId !== RAVSCORE_MODEL_ID)
    || !assertCanonicalBinding(value.modelBinding ?? explanation)
    || !assertCanonicalBinding(explanation)
    || !components || !contributions
    || !['huntability', 'transport', 'release'].every(key => finite(components[key]))
    || !['huntability', 'transport', 'release'].every(key => finite(contributions[key]))
    || explanation?.weights?.huntability !== RAVSCORE_WEIGHTS.huntability
    || explanation?.weights?.transport !== RAVSCORE_WEIGHTS.transport
    || explanation?.weights?.release !== RAVSCORE_WEIGHTS.mobilisation) {
    return false;
  }
  const reconstructedRawScore = contributions.huntability
    + contributions.transport
    + contributions.release;
  // The producer rounds the three public contributions and the raw total
  // independently to six decimals after rounding the original full-precision
  // total to an integer. At an exact published .5 boundary, that lossy public
  // raw total can therefore legitimately describe either neighbouring integer.
  // Accept only the integer outcomes inside that half-micro-unit publication
  // interval, while independently checking the published contribution sum.
  const roundedScoreCandidates = new Set([
    Math.round(Math.max(0, Math.min(100, explanation.rawScore - (EPSILON / 2)))),
    Math.round(Math.max(0, Math.min(100, explanation.rawScore + (EPSILON / 2)))),
  ]);
  const roundedScore = explanation.roundedScore;
  if (mode === 'waders'
    && (!finite(explanation.wadersHuntabilityMaximum)
      || explanation.wadersHuntabilityMaximum < 0
      || explanation.wadersHuntabilityMaximum > 100)) return false;
  const expectedFinal = mode === 'waders'
    ? Math.min(roundedScore, explanation.wadersHuntabilityMaximum)
    : roundedScore;
  return Math.abs(reconstructedRawScore - explanation.rawScore)
      <= PUBLIC_ADDITIVE_ROUNDING_EPSILON + (Number.EPSILON * 100)
    && Number.isInteger(roundedScore)
    && roundedScoreCandidates.has(roundedScore)
    && explanation.finalScore === expectedFinal
    && value.score === expectedFinal
    && (value.baseScore === undefined || value.baseScore === expectedFinal)
    && explanation.scoreIsSafetyAdvice === false
    && explanation.scoreIsFindProbability === false
    && explanation?.transportDiagnostics?.engine === 'INTEGRATED_COASTAL_PROCESS'
    && explanation?.transportDiagnostics?.outflowWholeScoreGateApplied === false
    && explanation?.transportDiagnostics?.resolvedSurfZoneIncluded === false
    && explanation?.waterLevelContext?.scoreEffectPoints === 0;
}

function containsRetiredPublicModelField(value) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(containsRetiredPublicModelField);
  return Object.entries(value).some(([key, nested]) =>
    (/^candidateG/i.test(key) || /shadow/i.test(key))
      || containsRetiredPublicModelField(nested));
}

function containsForbiddenStateMaterial(value) {
  if (Array.isArray(value)) {
    if (value.length === 2 && value.every(finite)) return true;
    return value.some(containsForbiddenStateMaterial);
  }
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, nested]) =>
    (/^(?:current)?[uv](?:mps)?$/i.test(key)
      || /^(?:current|wind|wave)(?:speed|direction|height|period)/i.test(key)
      || /^(?:waterPoint|landPoint|gridPoint|samplingPoint|coordinates?|latitude|longitude|lat|lon|lng)$/i.test(key)
      || containsForbiddenStateMaterial(nested)));
}

function containsForbiddenPublicDestinationMaterial(value) {
  if (Array.isArray(value)) return value.some(containsForbiddenPublicDestinationMaterial);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, nested]) =>
    (/^(?:current)?[uv](?:mps)?$/i.test(key)
      || /^(?:rawPayload|privatePayload|privateDiagnostic|gridPoint|samplingPoint|coordinates?|latitude|longitude|lat|lon|lng)$/i.test(key)
      || /^(?:currentEvidence|transportEvidence|waveEvidence|currentState|continuationState|stateKey|samplingContextKey)$/i.test(key)
      || containsForbiddenPublicDestinationMaterial(nested)));
}

// Match the same ASCII contract labels as the former joined/lowercased text,
// without allocating another copy of the entire public details document.
function containsPrivatePublicProofLabel(texts) {
  const labels = ['waveinputproofs', 'feggesundneighborwavesource', 'sourceevidencesha256'];
  // Preserve Array#join coercion/side effects for non-JSON helper callers.
  if (!texts.every(value => typeof value === 'string')) {
    const text = texts.join('').toLowerCase();
    return labels.some(label => text.includes(label));
  }
  const overlap = Math.max(...labels.map(label => label.length)) - 1;
  const chunkSize = 64 * 1024;
  let tail = '';
  for (const text of texts) {
    for (let offset = 0; offset < text.length; offset += chunkSize) {
      const chunk = tail + text.slice(offset, offset + chunkSize).toLowerCase();
      if (labels.some(label => chunk.includes(label))) return true;
      tail = chunk.slice(-overlap);
    }
  }
  return false;
}

function addPublicPackageChecks({
  full,
  startup,
  startupText,
  details,
  detailsText,
  coastalPartsText,
  zoneRegistryText,
  manifest,
  collector,
  expectedZoneCount,
  expectedPartCount,
}) {
  let expectedStartup;
  let expectedDetails;
  try {
    expectedStartup = buildPublicConditions(full);
    expectedDetails = buildPublicConditionDetails(full);
    const expectedStartupText = compactJson(expectedStartup);
    const expectedDetailsText = compactJson(expectedDetails);
    collector.add(sameCanonical(startup, expectedStartup), 'PUBLIC_STARTUP_NOT_CANONICAL');
    collector.add(sameCanonical(details, expectedDetails), 'PUBLIC_DETAILS_NOT_CANONICAL');
    // The production CLI always uses the fixed 210/673 defaults and therefore
    // verifies the exact canonical production manifest. Smaller expected counts
    // are retained solely for deterministic unit audits of individual score and
    // state contracts; the public manifest producer itself remains national-only.
    if (expectedZoneCount === EXPECTED_ZONES && expectedPartCount === EXPECTED_PARTS) {
      const expectedManifest = buildPublicManifest(
        full,
        expectedStartupText,
        expectedDetailsText,
        coastalPartsText,
        zoneRegistryText,
      );
      // `writePublicDelivery` adds the deterministic hour/zone descriptor
      // index after the static manifest has been built. Compare the static
      // manifest contract separately; the delivery index is validated by the
      // delivery-pack and privacy audits below. Treating the two phases as one
      // object caused every otherwise valid runtime to report a false
      // PUBLIC_MANIFEST_NOT_CANONICAL failure.
      // The bulk archive is another physical representation of the same
      // verified logical details. Keep their canonical size and digest here.
      const { detailDelivery: _actualDelivery, ...actualStaticManifest } =
        publicManifestWithoutBulkArchive(manifest ?? {});
      collector.add(sameCanonical(actualStaticManifest, expectedManifest), 'PUBLIC_MANIFEST_NOT_CANONICAL');
    }
  } catch {
    collector.fail('PUBLIC_PROJECTION_FAILED');
    return { startupBytes: 0, detailsBytes: 0 };
  }

  collector.add(startupText === compactJson(startup), 'PUBLIC_STARTUP_NOT_COMPACT');
  collector.add(detailsText === compactJson(details), 'PUBLIC_DETAILS_NOT_COMPACT');
  collector.add(!containsPrivatePublicProofLabel([
    startupText,
    detailsText,
    coastalPartsText ?? '',
    JSON.stringify(manifest ?? {}),
  ]), 'PUBLIC_FEGGESUND_PRIVATE_PROOF_PRESENT');
  collector.add(Object.keys(startup?.zones ?? {}).length === expectedZoneCount,
    'PUBLIC_STARTUP_ZONE_COUNT_MISMATCH');
  collector.add(Object.keys(details?.zones ?? {}).length === expectedZoneCount,
    'PUBLIC_DETAILS_ZONE_COUNT_MISMATCH');
  collector.add(Object.keys(startup?.coastalParts?.zones ?? {}).length === expectedZoneCount,
    'PUBLIC_STARTUP_COASTAL_ZONE_COUNT_MISMATCH');
  collector.add(Object.keys(details?.coastalParts?.zones ?? {}).length === expectedZoneCount,
    'PUBLIC_DETAILS_COASTAL_ZONE_COUNT_MISMATCH');
  collector.add(Object.keys(details?.coastalParts?.parts ?? {}).length === expectedPartCount,
    'PUBLIC_DETAILS_PART_COUNT_MISMATCH');
  const startupPartCount = Object.keys(startup?.coastalParts?.parts ?? {}).length;
  collector.add(startupPartCount > 0 && startupPartCount <= expectedZoneCount * MODES.length,
    'PUBLIC_STARTUP_WINNER_PART_SET_NOT_COMPACT');
  collector.add(Object.values(startup?.coastalParts?.parts ?? {})
    .every(part => part?.current === undefined && part?.ravScoreModel === undefined),
  'PUBLIC_STARTUP_CONTAINS_DETAIL_OR_STATE');

  try {
    assertPublicRuntimeEnvelope(startup, {
      kind: RAVSCORE_PUBLIC_STARTUP_KIND,
      datasetId: full.datasetId,
      productionReferenceAt: full.productionReferenceAt,
      label: 'startup payload',
    });
  } catch {
    collector.fail('PUBLIC_STARTUP_ENVELOPE_INVALID');
  }
  try {
    assertPublicRuntimeEnvelope(details, {
      kind: RAVSCORE_PUBLIC_DETAILS_KIND,
      datasetId: full.datasetId,
      productionReferenceAt: full.productionReferenceAt,
      label: 'details payload',
    });
  } catch {
    collector.fail('PUBLIC_DETAILS_ENVELOPE_INVALID');
  }
  try {
    const expectedBinding = ravScoreModelBinding();
    assertExactPublicRavScoreProfile(startup?.coastalParts?.scoreProfile, expectedBinding,
      'integrated startup score profile');
    assertSameExactPublicRavScoreProfile(details?.coastalParts?.scoreProfile,
      startup?.coastalParts?.scoreProfile, expectedBinding, 'integrated detail score profile');
    assertSameExactPublicRavScoreProfile(manifest?.ravScoreProfile,
      startup?.coastalParts?.scoreProfile, expectedBinding, 'integrated manifest score profile');
  } catch {
    collector.fail('PUBLIC_PROFILE_BINDING_INVALID');
  }
  try {
    assertPublicRuntimeManifest(manifest?.ravScoreRuntime, {
      modelBinding: ravScoreModelBinding(),
      startup: {
        payloadBodySha256: startup?.ravScoreRuntime?.payloadBodySha256,
        fileSha256: manifest?.publicConditionsSha256,
        bytes: manifest?.publicConditionsBytes,
      },
      details: {
        payloadBodySha256: details?.ravScoreRuntime?.payloadBodySha256,
        fileSha256: manifest?.publicConditionDetailsSha256,
        bytes: manifest?.publicConditionDetailsBytes,
      },
      label: 'integrated public manifest runtime',
    });
  } catch {
    collector.fail('PUBLIC_MANIFEST_RUNTIME_INVALID');
  }
  try {
    assertPublicRuntimePrivacy(startup, 'startup');
    assertPublicRuntimePrivacy(details, 'details');
    assertPublicRuntimePrivacy(manifest, 'manifest');
  } catch {
    collector.fail('PUBLIC_PRIVACY_CONTRACT_FAILED');
  }
  const publicCandidateGPrivateRootPattern =
    /ravScoreCandidateG(?:Rollback|Warmup)/;
  collector.add(![
    startupText,
    detailsText,
    JSON.stringify(manifest),
    coastalPartsText,
  ].some(value => typeof value === 'string'
    && publicCandidateGPrivateRootPattern.test(value)),
  'PUBLIC_PRIVACY_CONTRACT_FAILED');
  collector.add(!containsRetiredPublicModelField(startup)
    && !containsRetiredPublicModelField(details)
    && !containsRetiredPublicModelField(manifest),
  'PUBLIC_SHADOW_FIELD_PRESENT');

  const startupBodyDigest = sha256Text(canonicalPublicRuntimeJson(
    publicRuntimeDocumentBody(startup),
  ));
  const detailsBodyDigest = sha256Text(canonicalPublicRuntimeJson(
    publicRuntimeDocumentBody(details),
  ));
  collector.add(startup?.ravScoreRuntime?.payloadBodySha256 === startupBodyDigest,
    'PUBLIC_STARTUP_BODY_HASH_MISMATCH');
  collector.add(details?.ravScoreRuntime?.payloadBodySha256 === detailsBodyDigest,
    'PUBLIC_DETAILS_BODY_HASH_MISMATCH');
  collector.add(manifest?.publicConditionsSha256 === sha256Text(startupText),
    'PUBLIC_STARTUP_FILE_HASH_MISMATCH');
  collector.add(manifest?.publicConditionDetailsSha256 === sha256Text(detailsText),
    'PUBLIC_DETAILS_FILE_HASH_MISMATCH');
  collector.add(manifest?.publicConditionsBytes === Buffer.byteLength(startupText),
    'PUBLIC_STARTUP_BYTE_COUNT_MISMATCH');
  collector.add(manifest?.publicConditionDetailsBytes === Buffer.byteLength(detailsText),
    'PUBLIC_DETAILS_BYTE_COUNT_MISMATCH');
  collector.add(manifest?.ravScoreRuntime?.startup?.payloadBodySha256 === startupBodyDigest,
    'PUBLIC_MANIFEST_STARTUP_BODY_HASH_MISMATCH');
  collector.add(manifest?.ravScoreRuntime?.details?.payloadBodySha256 === detailsBodyDigest,
    'PUBLIC_MANIFEST_DETAILS_BODY_HASH_MISMATCH');
  collector.add(manifest?.complete === true
    && manifest?.zoneCount === expectedZoneCount
    && manifest?.coastalPartCount === expectedPartCount,
  'PUBLIC_MANIFEST_COVERAGE_INCOMPLETE');
  collector.add(manifest?.recoveryFallback === undefined
    && manifest?.ravScoreRecoveryFallback === undefined,
  'PUBLIC_CROSS_MODEL_FALLBACK_PRESENT');

  const dates = startup?.nationalForecast?.dates;
  collector.add(Array.isArray(dates) && dates.length === 5
    && new Set(dates).size === dates.length,
  'PUBLIC_FIVE_DAY_DATE_CONTRACT_INVALID');
  for (const mode of MODES) {
    const days = startup?.nationalForecast?.modes?.[mode];
    collector.add(Array.isArray(days) && days.length === 5,
      'PUBLIC_FIVE_DAY_MODE_CONTRACT_INVALID');
    for (const day of Array.isArray(days) ? days : []) {
      const eligibleZoneIds = Object.keys(full?.coastalParts?.zones ?? {})
        .filter(zoneId => selectLocalBestForDay({
          coastalParts: full.coastalParts,
          zoneId,
          mode,
          date: day?.date,
          now: 0,
        }))
        .sort();
      const eligibleZoneIdSet = new Set(eligibleZoneIds);
      collector.add(dates?.includes(day?.date)
        && Array.isArray(day?.rows)
        && day.rows.length === expectedStartup?.nationalForecast?.modes?.[mode]
          ?.find(expectedDay => expectedDay.date === day?.date)?.rows?.length
        && new Set(day.rows.map(row => row?.zoneId)).size === day.rows.length
        && day.rows.every(row => eligibleZoneIdSet.has(row?.zoneId)),
      'PUBLIC_FIVE_DAY_RANKING_CONTRACT_INVALID');
    }
  }

  return {
    startupBytes: Buffer.byteLength(startupText),
    detailsBytes: Buffer.byteLength(detailsText),
  };
}

function verifiedFeggesundCoverageSummary(coastal, parts) {
  const declared = coastal?.waveInputProofs?.feggesund;
  const actualPartIds = parts
    .filter(([, part]) => part?.zoneId === FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID)
    .map(([partId]) => partId)
    .sort();
  const rebuilt = buildFeggesundWaveCoverageProof({
    forecastStartAt: declared?.forecastStartAt,
    forecastHours: declared?.forecastHours,
    partIds: declared?.partIds,
    entries: declared?.entries,
  });
  const direct = rebuilt.counts[FEGGESUND_WAVE_DISPOSITIONS.direct];
  const proxy = rebuilt.counts[FEGGESUND_WAVE_DISPOSITIONS.proxy];
  const missing = rebuilt.counts[FEGGESUND_WAVE_DISPOSITIONS.missing];
  const expectedEntries = 3 * RAVSCORE_PUBLIC_FORECAST_HOURS;
  if (!sameCanonical(rebuilt, declared)
    || !sameCanonical(rebuilt.partIds, actualPartIds)
    || rebuilt.forecastHours !== RAVSCORE_PUBLIC_FORECAST_HOURS
    || direct + proxy + missing !== expectedEntries) {
    throw new Error('Feggesund wave coverage proof is incomplete');
  }
  return {
    targetPartCount: actualPartIds.length,
    forecastHours: rebuilt.forecastHours,
    expectedEntries,
    acceptedEntries: direct + proxy,
    directEntries: direct,
    proxyEntries: proxy,
    missingEntries: missing,
    policySha256: rebuilt.policySha256,
    coverageSha256: rebuilt.coverageSha256,
  };
}

// Additive diagnostics only: never a routing decision, score or audit gate.
export function projectFurWaterRoutingPresence(full) {
  const canonicalInstant = value => typeof value === 'string'
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
  const productionReferenceAt = canonicalInstant(full?.productionReferenceAt)
    && Date.parse(full.productionReferenceAt) % 3_600_000 === 0
    ? full.productionReferenceAt : null;
  const generatedAt = canonicalInstant(full?.generatedAt) ? full.generatedAt : null;
  const datasetId = typeof full?.datasetId === 'string' && full.datasetId.length <= 160
    && /^rr-[A-Za-z0-9._-]+$/.test(full.datasetId) ? full.datasetId : null;
  const identityValid = datasetId !== null && productionReferenceAt !== null
    && generatedAt !== null && generatedAt >= productionReferenceAt;
  const present = full !== null && typeof full === 'object'
    && Object.hasOwn(full, 'furWaterRoutingDiagnostic');
  const diagnostic = present ? full.furWaterRoutingDiagnostic : null;
  const qualified = identityValid && present
    && validFurWaterRoutingDiagnostic(diagnostic, { datasetId })
    && diagnostic.productionReferenceAt === productionReferenceAt
    && diagnostic.generatedAt === generatedAt;
  const trace = qualified ? diagnostic.trace : null;
  const hours = productionReferenceAt === null ? [] : Array.from(
    { length: RAVSCORE_PUBLIC_FORECAST_HOURS }, (_, offset) => {
      const time = new Date(Date.parse(productionReferenceAt) + offset * 3_600_000).toISOString();
      const row = trace?.hours[time];
      return { time, observation: row ? 'OBSERVED' : 'UNKNOWN',
        directPartValuePresent: row?.directPartValuePresent ?? null,
        routedValuePresent: row?.routedValuePresent ?? null,
        outputValuePresent: row?.outputValuePresent ?? null,
        previousSourceSetAvailable: row?.previousSourceSetAvailable ?? null };
    },
  );
  return { schemaVersion: 1, kind: 'FUR_WATER_ROUTING_PRESENCE_REPORT',
    status: !identityValid ? 'CONDITIONS_IDENTITY_INVALID'
      : !present ? 'TRACE_NOT_RECORDED'
        : qualified ? 'RECORDED_NORMAL_DIAGNOSTIC' : 'TRACE_IDENTITY_OR_FORMAT_INVALID',
    datasetId, productionReferenceAt, generatedAt, expectedHourCount: hours.length,
    contextSha256: trace?.contextSha256 ?? null,
    configurationSha256: trace?.configurationSha256 ?? null,
    selectionSha256: trace?.selectionSha256 ?? null,
    selectedSourceIdentitiesSha256: trace ? [...trace.selectedSourceIdentitiesSha256] : null,
    hours, rawValuesIncluded: false, sourceOrPartIdsIncluded: false,
    tPlus3Proved: false, nationalQueueProved: false, historicalCausalityProved: false };
}


// This projection observes a completed normal producer; missing legacy data is
// UNKNOWN. It neither changes source eligibility nor authorizes a model/state.
function lf7Unknown(reason) {
  return { status: 'UNKNOWN', reason, waterOnlyConformant: false,
    sourceTrendConformant: false, computedValuesMatch: false, coverageComplete: false,
    allRoutedT3Comparable: false, counts: null, rawValuesIncluded: false };
}
function prepareLf7WaterRoutingAcceptance(full, diagnostics, routing) {
  const unknown = lf7Unknown;
  const observation = diagnostics?.lf7WaterRouting;
  if (!observation) return unknown('NOT_RECORDED');
  if (!full?.datasetId || !validTime(full.productionReferenceAt) || !validTime(full.generatedAt)
    || diagnostics.datasetId !== full.datasetId || diagnostics.productionReferenceAt !== full.productionReferenceAt
    || diagnostics.generatedAt !== full.generatedAt || observation.referenceAt !== full.productionReferenceAt) return unknown('GENERATION_MISMATCH');
  const countKeys = [...LF7_WATER_ROUTING_COUNTERS, 'computedValueMismatchHours'];
  const keys = ['schemaVersion','kind','referenceAt','expectedPartCount','observedPartCount',
    'expectedPartHours','configurationSha256','selectionSha256','computedValuesSha256','counts'];
  const hasDonorCounts = observation.schemaVersion === 3;
  const hasTrendReasons = observation.schemaVersion === 2 || hasDonorCounts;
  if (hasTrendReasons) keys.push('unknownT3Reasons');
  if (hasDonorCounts) keys.push('comparableT3DonorHours');
  const exact = (value, names) => value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(',') === [...names].sort().join(',');
  const isPartHourCount = value => Number.isSafeInteger(value) && value >= 0 && value <= 673 * 118;
  if (!exact(observation, keys) || (!hasTrendReasons && observation.schemaVersion !== 1)
    || observation.kind !== 'LF7_WATER_ROUTING_OBSERVATION'
    || !exact(observation.counts, countKeys) || !countKeys.every(key => isPartHourCount(observation.counts[key]))
    || !Number.isSafeInteger(observation.expectedPartCount) || observation.expectedPartCount < 1 || observation.expectedPartCount > 673
    || !Number.isSafeInteger(observation.observedPartCount) || observation.observedPartCount < 0 || observation.observedPartCount > observation.expectedPartCount
    || observation.expectedPartHours !== observation.expectedPartCount * 118
    || !['configurationSha256','selectionSha256','computedValuesSha256'].every(key => /^[a-f0-9]{64}$/.test(observation[key]))) return unknown('FORMAT_INVALID');
  if (hasTrendReasons && (!exact(observation.unknownT3Reasons, LF7_UNKNOWN_T3_REASONS)
    || !LF7_UNKNOWN_T3_REASONS.every(key => isPartHourCount(observation.unknownT3Reasons[key]))
    || LF7_UNKNOWN_T3_REASONS.reduce((sum, key) => sum + observation.unknownT3Reasons[key], 0)
      !== observation.counts.unknownT3Hours)) return unknown('TREND_REASON_COUNTS_INVALID');
  // One comparison can use several banks, but each bank is counted at most once.
  if (hasDonorCounts && (!exact(observation.comparableT3DonorHours, LF7_T3_DONOR_COUNTERS)
    || !LF7_T3_DONOR_COUNTERS.every(key => isPartHourCount(observation.comparableT3DonorHours[key])
      && observation.comparableT3DonorHours[key] <= observation.counts.comparableT3Hours)))
    return unknown('TREND_DONOR_COUNTS_INVALID');
  if (waterRoutingConfigurationSha256(routing) !== observation.configurationSha256) return unknown('CONFIGURATION_MISMATCH');
  const parts = Object.entries(full.coastalParts?.parts ?? {}).filter(([,part]) => lf7WaterOnlyZone(part?.zoneId));
  const counts = observation.counts;
  if (parts.length !== observation.expectedPartCount || new Set(parts.map(([,part]) => part.zoneId)).size !== 7
    || observation.observedPartCount !== parts.length || counts.observedHours !== observation.expectedPartHours
    || counts.routedHours + counts.directHours + counts.missingWaterHours !== counts.observedHours
    || counts.comparableT3Hours + counts.unknownT3Hours !== counts.routedHours
    || counts.lfWaterHours > counts.routedHours + counts.directHours) return unknown('COVERAGE_OR_COUNTS_INCOMPLETE');
  return { parts, observation };
}

function finishLf7WaterRoutingAcceptance(values, observation) {
  const counts = observation.counts;
  const computedSha = sha256Text(JSON.stringify(values.sort((a,b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]))));
  const computedValuesMatch = computedSha === observation.computedValuesSha256 && counts.computedValueMismatchHours === 0;
  const waterOnlyConformant = counts.forbiddenLfCurrentHours === 0 && counts.forbiddenLfTemperatureHours === 0;
  const sourceTrendConformant = counts.invalidTrendHours === 0;
  return { status: computedValuesMatch && waterOnlyConformant && sourceTrendConformant ? 'OBSERVED_CONFORMANT' : 'OBSERVED_VIOLATION',
    reason: null, waterOnlyConformant, sourceTrendConformant, computedValuesMatch,
    coverageComplete: counts.missingWaterHours === 0, allRoutedT3Comparable: counts.unknownT3Hours === 0,
    configurationSha256: observation.configurationSha256, selectionSha256: observation.selectionSha256,
    counts: { ...counts },
    ...(observation.schemaVersion >= 2 ? { unknownT3Reasons: { ...observation.unknownT3Reasons } } : {}),
    ...(observation.schemaVersion === 3 ? { comparableT3DonorHours: { ...observation.comparableT3DonorHours } } : {}),
    rawValuesIncluded: false };
}

// Retain the synchronous pure API for callers with the original computed rows.
export function projectLf7WaterRoutingAcceptance(full, diagnostics, routing) {
  const prepared = prepareLf7WaterRoutingAcceptance(full, diagnostics, routing);
  if (prepared.status === 'UNKNOWN') return prepared;
  const { parts, observation } = prepared;
  const unknown = lf7Unknown;
  const values = [];
  for (const [partId, part] of parts) {
    const rows = new Map((part.hourly ?? []).map(row => [row.time, row.weather]));
    for (let offset = 0; offset < 118; offset++) {
      const time = new Date(Date.parse(full.productionReferenceAt) + offset * 3_600_000).toISOString();
      const weather = rows.get(time);
      if (!weather) return unknown('COMPUTED_HOUR_MISSING');
      values.push([partId, time, weather.waterLevelCm ?? null, weather.waterLevelTrendCm3h ?? null]);
    }
  }
  return finishLf7WaterRoutingAcceptance(values, observation);
}

// Qualify one persisted public hour at a time. Observing the accepted files
// is optional and never controls which files are read or accepted.
export async function projectLf7WaterRoutingAcceptanceFromPublicHours(full, diagnostics, routing, {
  manifest, liveDirectory, coastalWeatherCoverage,
} = {}) {
  const prepared = prepareLf7WaterRoutingAcceptance(full, diagnostics, routing);
  if (prepared.status === 'UNKNOWN') return prepared;
  const { parts, observation } = prepared;
  const values = [];
  let coverage = coastalWeatherCoverage;
  try {
    assertRavScoreModelBinding(manifest?.ravScoreModelBinding);
    if (manifest.datasetId !== full.datasetId || manifest.generatedAt !== full.generatedAt
      || manifest.productionReferenceAt !== full.productionReferenceAt
      || manifest.zoneCount !== Object.keys(full.zones ?? {}).length
      || manifest.coastalPartCount !== Object.keys(full.coastalParts.parts).length
      || !sameCanonical(manifest.ravScoreModelBinding, full.coastalParts.modelBinding)
      || typeof liveDirectory !== 'string' || !liveDirectory) return lf7Unknown('PUBLIC_HOUR_UNQUALIFIED');
    const hours = publicDeliveryTransportEntries(manifest).filter(entry => entry.kind === 'hour');
    if (hours.length !== RAVSCORE_PUBLIC_FORECAST_HOURS) return lf7Unknown('PUBLIC_HOUR_UNQUALIFIED');
    for (const entry of hours) {
      const loaded = await readPublicDeliveryJsonFile(path.join(liveDirectory, entry.path), entry,
        manifest.detailDelivery?.coldHoursSchema === 1);
      const document = loaded.value;
      assertPublicDeliveryDocument(document, manifest, entry);
      assertPublicDeliveryNestedBinding(document, manifest.ravScoreModelBinding);
      const publicParts = document.coastalParts.parts;
      const selectedIds = Object.keys(publicParts).filter(id => lf7WaterOnlyZone(publicParts[id]?.zoneId));
      if (selectedIds.length !== parts.length) return lf7Unknown('PUBLIC_HOUR_UNQUALIFIED');
      for (const [partId, part] of parts) {
        const publicPart = publicParts[partId];
        if (!publicPart || publicPart.id !== partId || publicPart.zoneId !== part.zoneId) {
          return lf7Unknown('PUBLIC_HOUR_UNQUALIFIED');
        }
        const current = publicPart.current, weather = current?.weather;
        if (current?.time !== entry.key || !weather || typeof weather !== 'object' || Array.isArray(weather)) {
          return lf7Unknown('COMPUTED_HOUR_MISSING');
        }
        for (const key of ['waterLevelCm', 'waterLevelTrendCm3h']) {
          if (weather[key] != null && !finite(weather[key])) return lf7Unknown('PUBLIC_HOUR_UNQUALIFIED');
        }
        // The normal projection copies these scalars without rounding. Its
        // omitted/undefined and explicit-null values share the producer's ?? null.
        values.push([partId, entry.key, weather.waterLevelCm ?? null, weather.waterLevelTrendCm3h ?? null]);
      }
      try {
        coverage?.observeAuthenticatedHour(entry.key, publicParts);
      } catch {
        coverage = undefined; // Only the optional diagnostic stops.
      }
    }
  } catch { return lf7Unknown('PUBLIC_HOUR_UNQUALIFIED'); }
  return finishLf7WaterRoutingAcceptance(values, observation);
}
async function readBoundedRoutingAuditJson(file, maximumBytes) {
  let handle;
  try {
    const leaf = await fs.lstat(file);
    if (!leaf.isFile() || leaf.isSymbolicLink() || leaf.size > maximumBytes) return null;
    handle = await fs.open(file, 'r'); const before = await handle.stat();
    if (!before.isFile() || before.size !== leaf.size || before.ino !== leaf.ino || before.dev !== leaf.dev) return null;
    const buffer = Buffer.alloc(before.size + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const after = await handle.stat();
    if (bytesRead !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs) return null;
    return JSON.parse(buffer.subarray(0, bytesRead).toString('utf8'));
  } catch { return null; } finally { if (handle) await handle.close(); }
}

export function auditIntegratedRavScorePublicRuntime(full, {
  startup,
  startupText = startup ? compactJson(startup) : '',
  details,
  detailsText = details ? compactJson(details) : '',
  coastalPartsText = null,
  zoneRegistryText = null,
  manifest,
  expectedZoneCount = EXPECTED_ZONES,
  expectedPartCount = EXPECTED_PARTS,
  lf7WaterRoutingDiagnostics = null, waterRoutingConfiguration = null,
} = {}) {
  const collector = createCollector();
  const coastal = full?.coastalParts;
  const zones = Object.entries(coastal?.zones ?? {});
  const parts = Object.entries(coastal?.parts ?? {});
  const rootZones = Object.entries(full?.zones ?? {});
  let openMeteoHistoryCalibration = null;
  if (full?.openMeteoCurrentHistoryCalibration !== undefined) {
    try {
      openMeteoHistoryCalibration = assertOpenMeteoHistoryCalibration(
        full.openMeteoCurrentHistoryCalibration, full.productionReferenceAt,
      );
      collector.add(Object.keys(openMeteoHistoryCalibration.parts)
        .every(partId => Object.hasOwn(coastal.parts, partId)),
      'OPEN_METEO_HISTORY_CALIBRATION_UNKNOWN_PART');
      collector.add(!Object.hasOwn(startup ?? {}, 'openMeteoCurrentHistoryCalibration')
        && !Object.hasOwn(details ?? {}, 'openMeteoCurrentHistoryCalibration'),
      'OPEN_METEO_HISTORY_CALIBRATION_PRIVATE_FIELD_LEAK');
    } catch {
      collector.fail('OPEN_METEO_HISTORY_CALIBRATION_DOCUMENT_INVALID');
    }
  }

  collector.add(typeof full?.datasetId === 'string' && full.datasetId.length > 0,
    'MISSING_DATASET_ID');
  collector.add(validTime(full?.generatedAt), 'INVALID_GENERATED_AT');
  collector.add(validTime(full?.productionReferenceAt), 'INVALID_PRODUCTION_REFERENCE');
  collector.add(coastal?.enabled === true, 'COASTAL_PARTS_NOT_ENABLED');
  collector.add(rootZones.length === expectedZoneCount, 'ROOT_ZONE_COUNT_MISMATCH');
  collector.add(zones.length === expectedZoneCount, 'ZONE_COUNT_MISMATCH');
  collector.add(parts.length === expectedPartCount, 'PART_COUNT_MISMATCH');
  collector.add(safeNonNegativeInteger(coastal?.expectedPartCount)
    && coastal.expectedPartCount === expectedPartCount,
    'EXPECTED_PART_COUNT_MISMATCH');
  collector.add(safeNonNegativeInteger(coastal?.scoredPartCount)
    && coastal.scoredPartCount === expectedPartCount,
    'SCORED_PART_COUNT_MISMATCH');
  const feggesundTargetPartCount = parts.filter(([, part]) =>
    part?.zoneId === FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID).length;
  const feggesundWaveCoverageRequired = (expectedZoneCount === 210
      && expectedPartCount === 673)
    || feggesundTargetPartCount > 0;
  let feggesundWaveCoverage = {
    targetPartCount: feggesundTargetPartCount,
    forecastHours: feggesundWaveCoverageRequired
      ? RAVSCORE_PUBLIC_FORECAST_HOURS
      : 0,
    expectedEntries: feggesundWaveCoverageRequired
      ? 3 * RAVSCORE_PUBLIC_FORECAST_HOURS
      : 0,
    acceptedEntries: 0,
    directEntries: 0,
    proxyEntries: 0,
    missingEntries: feggesundWaveCoverageRequired
      ? 3 * RAVSCORE_PUBLIC_FORECAST_HOURS
      : 0,
    policySha256: null,
    coverageSha256: null,
  };
  if (feggesundWaveCoverageRequired) {
    try {
      feggesundWaveCoverage = verifiedFeggesundCoverageSummary(coastal, parts);
    } catch {
      collector.fail('FEGGESUND_WAVE_COVERAGE_INCOMPLETE');
    }
  }
  collector.add(!containsRetiredPublicModelField(coastal), 'PUBLIC_SHADOW_FIELD_PRESENT');

  try {
    collector.add(assertCanonicalBinding(coastal?.modelBinding), 'ROOT_MODEL_BINDING_MISMATCH');
  } catch {
    collector.fail('ROOT_MODEL_BINDING_MISMATCH');
  }
  const profile = coastal?.scoreProfile;
  try {
    collector.add(assertExactPublicRavScoreProfile(profile, ravScoreModelBinding(),
      'integrated private/public score profile'), 'PUBLIC_PROFILE_NOT_INTEGRATED');
  } catch {
    collector.fail('PUBLIC_PROFILE_NOT_INTEGRATED');
  }
  collector.add(profile?.rollbackModelId === CANDIDATE_G_ROLLBACK_MODEL_ID,
    'EXPLICIT_ROLLBACK_MODEL_MISMATCH');
  collector.add(profile?.runtimeFallbackModelId === null
    && profile?.crossModelRuntimeFallbackAllowed === false,
  'CROSS_MODEL_RUNTIME_FALLBACK_PRESENT');
  collector.add(profile?.activationState === 'integrated-model-only-local-fail-closed'
    && profile?.publicAvailabilityPolicy === 'integrated-model-local-fail-closed'
    && profile?.automaticActivationAllowed === false,
  'INTEGRATED_ACTIVATION_POLICY_MISMATCH');
  collector.add(profile?.memoryReferenceScope === RAVSCORE_MEMORY_REFERENCE_SCOPE,
    'MEMORY_REFERENCE_SCOPE_MISMATCH');
  // Candidate G has exactly one private root. A READY runtime is the strict
  // manual rollback source. A measured warmup is continuation-only and can
  // never be treated as a rollback companion or activation proof.
  const rollbackDescriptor = full?.ravScoreCandidateGRollback;
  const warmupDescriptor = full?.ravScoreCandidateGWarmup;
  const rollbackDescriptorPresent = rollbackDescriptor !== null
    && rollbackDescriptor !== undefined;
  const warmupDescriptorPresent = warmupDescriptor !== null
    && warmupDescriptor !== undefined;
  const privateCandidateGRootExclusive = Number(rollbackDescriptorPresent)
    + Number(warmupDescriptorPresent) === 1;
  collector.add(privateCandidateGRootExclusive,
    'CANDIDATE_G_PRIVATE_RUNTIME_ROOT_INVALID');
  const candidateDescriptor = rollbackDescriptorPresent
    ? rollbackDescriptor : warmupDescriptor;
  const candidateRuntime = candidateDescriptor?.runtime;
  const candidateRuntimeParts = candidateRuntime?.parts
    && typeof candidateRuntime.parts === 'object'
    && !Array.isArray(candidateRuntime.parts)
    ? candidateRuntime.parts : {};
  const integratedPartIds = parts.map(([partId]) => partId).sort();
  const candidatePartIds = Object.keys(candidateRuntimeParts).sort();
  const rollbackDescriptorShapeValid = sameKeys(rollbackDescriptor, [
    'schemaVersion',
    'kind',
    'privacyClass',
    'sourceModelBinding',
    'rollbackModelBinding',
    'rollbackId',
    'automaticActivationAllowed',
    'publicDuringNormalOperation',
    'runtime',
  ])
    && rollbackDescriptor.schemaVersion === '1.0.0'
    && rollbackDescriptor.kind === 'PRIVATE_CANDIDATE_G_OPERATIONAL_ROLLBACK_RUNTIME'
    && rollbackDescriptor.privacyClass === 'PRIVATE_PRODUCTION_RUNTIME'
    && rollbackDescriptor.rollbackId === CANDIDATE_G_OPERATIONAL_ROLLBACK_ID
    && rollbackDescriptor.automaticActivationAllowed === false
    && rollbackDescriptor.publicDuringNormalOperation === false;
  const warmupDescriptorShapeValid = sameKeys(warmupDescriptor, [
    'schemaVersion',
    'kind',
    'privacyClass',
    'status',
    'evidencePolicy',
    'syntheticHistoryAllowed',
    'sourceModelBinding',
    'candidateModelBinding',
    'automaticActivationAllowed',
    'publicDuringNormalOperation',
    'runtime',
  ])
    && warmupDescriptor.schemaVersion === '1.0.0'
    && warmupDescriptor.kind === 'PRIVATE_CANDIDATE_G_MEASURED_WARMUP_RUNTIME'
    && warmupDescriptor.privacyClass === 'PRIVATE_PRODUCTION_RUNTIME'
    && warmupDescriptor.status === CANDIDATE_G_MEASURED_WARMUP_STATUS
    && warmupDescriptor.evidencePolicy
      === CANDIDATE_G_MEASURED_WARMUP_EVIDENCE_POLICY
    && warmupDescriptor.syntheticHistoryAllowed === false
    && warmupDescriptor.automaticActivationAllowed === false
    && warmupDescriptor.publicDuringNormalOperation === false;
  if (rollbackDescriptorPresent) {
    collector.add(rollbackDescriptorShapeValid,
      'ROLLBACK_COMPANION_DESCRIPTOR_INVALID');
  } else {
    collector.add(warmupDescriptorShapeValid,
      'CANDIDATE_G_WARMUP_DESCRIPTOR_INVALID');
  }
  let candidateBindingsValid = false;
  try {
    assertRavScoreModelBinding(candidateDescriptor?.sourceModelBinding);
    assertCandidateGRollbackModelBinding(
      rollbackDescriptorPresent
        ? candidateDescriptor?.rollbackModelBinding
        : candidateDescriptor?.candidateModelBinding,
    );
    assertCandidateGRollbackModelBinding(candidateRuntime?.modelBinding);
    candidateBindingsValid = sameCanonical(
      rollbackDescriptorPresent
        ? candidateDescriptor.rollbackModelBinding
        : candidateDescriptor.candidateModelBinding,
      candidateGRollbackModelBinding(),
    );
  } catch {
    candidateBindingsValid = false;
  }
  collector.add(candidateBindingsValid, rollbackDescriptorPresent
    ? 'ROLLBACK_COMPANION_BINDING_MISMATCH'
    : 'CANDIDATE_G_WARMUP_BINDING_MISMATCH');
  const rollbackRuntimeReady = rollbackDescriptorPresent
    && candidateRuntime?.schemaVersion === 1
    && candidateRuntime?.enabled === true
    && candidateRuntime?.generatedAt === full?.productionReferenceAt
    && safeNonNegativeInteger(candidateRuntime?.expectedPartCount)
    && candidateRuntime.expectedPartCount === expectedPartCount
    && safeNonNegativeInteger(candidateRuntime?.scoredPartCount)
    && candidateRuntime.scoredPartCount === expectedPartCount
    && candidateRuntime?.scoreProfile?.modelCoverageReady === true
    && candidateRuntime?.scoreProfile?.modelMemoryReady === true
    && candidateRuntime?.scoreProfile?.modelMigrationReady === true;
  const warmupRuntimeValid = warmupDescriptorPresent
    && sameKeys(candidateRuntime, [
      'schemaVersion',
      'enabled',
      'status',
      'generatedAt',
      'modelBinding',
      'expectedPartCount',
      'measuredPartCount',
      'parts',
    ])
    && candidateRuntime.schemaVersion === 1
    && candidateRuntime.enabled === true
    && candidateRuntime.status === CANDIDATE_G_MEASURED_WARMUP_STATUS
    && candidateRuntime.generatedAt === full?.productionReferenceAt
    && safeNonNegativeInteger(candidateRuntime.expectedPartCount)
    && candidateRuntime.expectedPartCount === expectedPartCount
    && safeNonNegativeInteger(candidateRuntime.measuredPartCount)
    && candidateRuntime.measuredPartCount === expectedPartCount;
  collector.add(rollbackDescriptorPresent ? rollbackRuntimeReady : warmupRuntimeValid,
    rollbackDescriptorPresent
      ? 'ROLLBACK_COMPANION_RUNTIME_NOT_READY'
      : 'CANDIDATE_G_WARMUP_RUNTIME_INVALID');
  collector.add(sameCanonical(candidatePartIds, integratedPartIds),
    rollbackDescriptorPresent
      ? 'ROLLBACK_COMPANION_PART_COVERAGE_MISMATCH'
      : 'CANDIDATE_G_WARMUP_PART_COVERAGE_MISMATCH');

  const availability = coastal?.scoreAvailability;
  let availabilityBaseReady = false;
  try {
    availabilityBaseReady = assertIntegratedPublicScoreAvailability(availability, {
      zoneIds: zones.map(([zoneId]) => zoneId),
      zones: coastal?.zones,
      label: 'integrated public runtime availability',
    });
  } catch {
    availabilityBaseReady = false;
  }
  collector.add(availabilityBaseReady, 'PUBLIC_CURRENT_AVAILABILITY_INCOMPLETE');
  const declaredHistoryIncompleteZones = Array.isArray(availability?.historyIncompleteZones)
    ? availability.historyIncompleteZones : [];
  const availabilityQualityShapeReady = typeof availability?.allCurrentScoresFullHistory === 'boolean'
    && safeNonNegativeInteger(availability?.fullHistoryModeCount)
    && safeNonNegativeInteger(availability?.historyIncompleteModeCount)
    && safeNonNegativeInteger(availability?.historyIncompleteZoneCount)
    && availability.historyIncompleteZoneCount === declaredHistoryIncompleteZones.length
    && declaredHistoryIncompleteZones.every(exactHistoryIncompleteZoneSummary)
    && new Set(declaredHistoryIncompleteZones.map(zone => zone.zoneId)).size
      === declaredHistoryIncompleteZones.length;

  const partCountByZone = new Map();
  for (const [, part] of parts) {
    partCountByZone.set(part?.zoneId, (partCountByZone.get(part?.zoneId) ?? 0) + 1);
  }
  let zoneModeCount = 0;
  let unavailableZoneModeCount = 0;
  let currentFullHistoryModeCount = 0;
  let currentHistoryIncompleteModeCount = 0;
  let currentUnavailableModeCount = 0;
  const expectedHistoryIncompleteZones = [];
  const currentRowsByZone = new Map();
  const publicReferenceMs = Date.parse(full?.productionReferenceAt ?? '');
  for (const [zoneId, zone] of zones) {
    const hourly = Array.isArray(zone?.hourly) ? zone.hourly : [];
    const exactPublicAxis = Number.isFinite(publicReferenceMs)
      && hourly.length === RAVSCORE_PUBLIC_FORECAST_HOURS
      && hourly.every((row, index) => Date.parse(row?.time ?? '')
        === publicReferenceMs + index * HOUR_MS);
    collector.add(exactPublicAxis, 'ZONE_PUBLIC_FORECAST_AXIS_INCOMPLETE');
    collector.add(validTime(zone?.currentReferenceAt), 'ZONE_REFERENCE_TIME_INVALID');
    collector.add(zone?.currentReferenceAt === full?.productionReferenceAt,
      'ZONE_REFERENCE_NOT_PUBLIC_FORECAST_START');
    collector.add(safeNonNegativeInteger(zone?.expectedPartCount)
      && safeNonNegativeInteger(zone?.scoredPartCount)
      && zone.expectedPartCount === (partCountByZone.get(zoneId) ?? 0)
      && zone.scoredPartCount === zone.expectedPartCount,
    'ZONE_PART_COVERAGE_MISMATCH');
    const current = hourly.find(row => row?.time === zone.currentReferenceAt);
    collector.add(Boolean(current), 'ZONE_CURRENT_ROW_MISSING');
    if (current) currentRowsByZone.set(zoneId, current);
    const contractDatesByMode = Object.fromEntries(MODES.map(mode => [mode, new Set()]));
    for (const row of hourly) {
      collector.add(validTime(row?.time), 'ZONE_SCORE_TIME_INVALID');
      for (const mode of MODES) {
        zoneModeCount += 1;
        let contractValid = false;
        let formulaValid = false;
        try {
          contractValid = assertIntegratedPublicScoreResult(
            row?.[mode],
            `integrated public zone ${zoneId} ${row?.time ?? 'invalid-time'} ${mode}`,
          );
        } catch {
          contractValid = false;
        }
        if (contractValid) {
          try {
            formulaValid = publicModeFormulaIsConsistent(mode, row?.[mode]);
          } catch {
            formulaValid = false;
          }
        }
        collector.add(contractValid, 'PUBLIC_ZONE_MODE_CONTRACT_INVALID');
        collector.add(!contractValid || formulaValid, 'PUBLIC_ZONE_MODE_FORMULA_INVALID');
        if (row?.[mode]?.available !== true) unavailableZoneModeCount += 1;
        if (contractValid && formulaValid) {
          contractDatesByMode[mode].add(String(row?.time ?? '').slice(0, 10));
        }
      }
    }
    collector.add(MODES.every(mode => contractDatesByMode[mode].size >= 5),
      'ZONE_FIVE_DAY_MODE_COVERAGE_INCOMPLETE');
    const historyIncompleteModes = [];
    const historyCoverageHours = [];
    const historyReasonCodes = new Set();
    for (const mode of MODES) {
      const result = current?.[mode];
      if (result?.available !== true || !finite(result.score)) {
        currentUnavailableModeCount += 1;
        continue;
      }
      if (result.scoreQuality === RAVSCORE_SCORE_QUALITY.FULL_HISTORY) {
        currentFullHistoryModeCount += 1;
      } else if (result.scoreQuality === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE) {
        currentHistoryIncompleteModeCount += 1;
        historyIncompleteModes.push(mode);
        historyCoverageHours.push(result.historyCoverageHours);
        for (const code of result.historyReasonCodes ?? []) historyReasonCodes.add(code);
      }
    }
    if (historyIncompleteModes.length > 0) {
      expectedHistoryIncompleteZones.push({
        zoneId,
        modes: historyIncompleteModes,
        historyCoverageHours: Math.min(...historyCoverageHours),
        historyReasonCodes: [...historyReasonCodes].sort(),
      });
    }
  }
  const normalizedDeclaredHistoryIncompleteZones = declaredHistoryIncompleteZones
    .map(zone => ({
      zoneId: zone.zoneId,
      modes: Array.isArray(zone.modes) ? [...zone.modes].sort() : [],
      historyCoverageHours: zone.historyCoverageHours,
      historyReasonCodes: Array.isArray(zone.historyReasonCodes)
        ? [...zone.historyReasonCodes].sort() : [],
    }))
    .sort((left, right) => left.zoneId.localeCompare(right.zoneId));
  const normalizedExpectedHistoryIncompleteZones = expectedHistoryIncompleteZones
    .map(zone => ({ ...zone, modes:[...zone.modes].sort() }))
    .sort((left, right) => left.zoneId.localeCompare(right.zoneId));
  const currentHistoryQualitySummaryReady = availabilityBaseReady
    && availabilityQualityShapeReady
    && availability.fullHistoryModeCount === currentFullHistoryModeCount
    && availability.historyIncompleteModeCount === currentHistoryIncompleteModeCount
    && availability.historyIncompleteZoneCount === expectedHistoryIncompleteZones.length
    && availability.allCurrentScoresFullHistory
      === (currentHistoryIncompleteModeCount === 0 && currentUnavailableModeCount === 0)
    && currentFullHistoryModeCount + currentHistoryIncompleteModeCount
      + currentUnavailableModeCount === expectedZoneCount * MODES.length
    && sameCanonical(
      normalizedDeclaredHistoryIncompleteZones,
      normalizedExpectedHistoryIncompleteZones,
    );
  collector.add(currentHistoryQualitySummaryReady,
    'PUBLIC_CURRENT_HISTORY_QUALITY_INVALID');
  const expectedModelCoverageReady = parts.length === expectedPartCount
    && parts.every(([, part]) => MODES.every(mode => {
      const result = part?.ravScoreModel?.modes?.[mode];
      try {
        return result?.available === true
          && finite(result.score)
          && result.modelId === RAVSCORE_MODEL_ID
          && result.modelContractSha256 === RAVSCORE_MODEL_CONTRACT_SHA256
          && result.modelBundleSha256 === RAVSCORE_MODEL_BUNDLE_SHA256
          && assertRavScoreModelBinding(result.modelBinding) === true;
      } catch {
        return false;
      }
    }));
  const expectedModelMemoryReady = parts.length === expectedPartCount
    && parts.every(([, part]) => {
      const model = part?.ravScoreModel;
      return model?.currentMemoryReady === true
        && RAVSCORE_CURRENT_SUPPLY_POLICY.readyStatuses
          .includes(model.currentMemoryStatus)
        && model?.waveMemoryReady === true
        && RAVSCORE_WAVE_MOBILISATION_POLICY.readyStatuses
          .includes(model.waveMemoryStatus)
        && model?.lastMileMemoryReady === true
        && RAVSCORE_LAST_MILE_POLICY.readyStatuses
          .includes(model.lastMileMemoryStatus);
    });
  const expectedTransitionModelMigrationReady = parts.length === expectedPartCount
    && parts.every(([, part]) =>
      part?.ravScoreModel?.initialStateAccepted === true
        || part?.ravScoreModel?.migrationApplied === true);
  const expectedModelMigrationReady = expectedTransitionModelMigrationReady
    || exactNationalColdReplayStateInitialization(parts, expectedPartCount);
  const expectedProfileAdvisories = [
    ...(!expectedModelCoverageReady ? ['LOCAL_MODEL_COVERAGE_INCOMPLETE'] : []),
    ...(!expectedModelMemoryReady ? ['LOCAL_MODEL_MEMORY_INCOMPLETE'] : []),
    ...(!expectedModelMigrationReady
      ? ['MODEL_STATE_NOT_CONTINUED_OR_MIGRATED'] : []),
  ];
  // Part coverage and zone availability are deliberately different facts. A
  // multi-part zone can remain usable when one local part is unavailable, so
  // modelCoverageReady=false must not be equated with an unavailable zone.
  // The inverse remains mandatory: complete part coverage may never coexist
  // with an unavailable current zone score.
  collector.add(profile?.modelCoverageReady === expectedModelCoverageReady,
    'PUBLIC_PROFILE_COVERAGE_MISMATCH');
  collector.add(profile?.modelMemoryReady === expectedModelMemoryReady,
    'PUBLIC_PROFILE_MEMORY_MISMATCH');
  collector.add(profile?.modelMigrationReady === expectedModelMigrationReady,
    'PUBLIC_PROFILE_MIGRATION_MISMATCH');
  collector.add(profile?.modelMigrationReady === true,
    'PUBLIC_PROFILE_MIGRATION_NOT_READY');
  collector.add(profile?.modelCoverageReady !== true || currentUnavailableModeCount === 0,
    'PUBLIC_PROFILE_COVERAGE_CONTRADICTS_ZONE_AVAILABILITY');
  collector.add(sameCanonical(profile?.advisories, expectedProfileAdvisories),
    'PUBLIC_PROFILE_ADVISORIES_MISMATCH');
  collector.add(currentHistoryIncompleteModeCount === 0
      || expectedHistoryIncompleteZones.length > 0,
  'PUBLIC_PROFILE_HISTORY_SUMMARY_MISMATCH');

  let reconstructedModeCount = 0;
  let stateReplayCount = 0;
  const stateReplayFailureCounts = {};
  let rollbackReadyPartCount = 0;
  let rollbackEvidenceLimitExceededPartCount = 0;
  let rollbackReconstructionFailurePartCount = 0;
  let rollbackStateContractMismatchPartCount = 0;
  let rollbackOracleMismatchPartCount = 0;
  let migratedStateCount = 0;
  let continuedStateCount = 0;
  let coldReplayStateCount = 0;
  const stateKeys = new Set();
  const initialStateSources = new Set();
  const lineageSources = new Set();
  for (const [partId, part] of parts) {
    const zone = coastal?.zones?.[part?.zoneId];
    const model = part?.ravScoreModel;
    const state = model?.currentState;
    const persistedModesHaveExactQuality = MODES.every(mode =>
      exactPublicScoreQuality(model?.modes?.[mode]));
    const persistedHistoryIncomplete = persistedModesHaveExactQuality
      && MODES.some(mode =>
        model?.modes?.[mode]?.scoreQuality === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE);
    const persistedUnavailable = persistedModesHaveExactQuality
      && MODES.some(mode => model?.modes?.[mode]?.available === false);
    collector.add(Boolean(zone), 'PART_ZONE_MISSING');
    collector.add(part?.current?.time === zone?.currentReferenceAt,
      'PART_ZONE_REFERENCE_MISMATCH');
    collector.add(sameKeys(model, INTEGRATED_PART_MODEL_FIELDS),
      'PART_MODEL_FIELD_SET_MISMATCH');
    try {
      collector.add(assertCanonicalBinding(model), 'PART_MODEL_BINDING_MISMATCH');
    } catch {
      collector.fail('PART_MODEL_BINDING_MISMATCH');
    }
    collector.add(model?.scoreImpact === 'active-public'
      && model?.publicScoreChanged === true
      && model?.automaticActivationAllowed === false,
    'PART_MODEL_NOT_ACTIVE_INTEGRATED_ONLY');
    collector.add(sameCanonical(model?.weights, RAVSCORE_WEIGHTS),
      'PART_MODEL_WEIGHT_MISMATCH');
    collector.add(model?.referenceAt === part?.current?.time
      && model?.referenceAt === state?.time
      && model?.currentReferenceAt === state?.currentReferenceAt,
    'PART_STATE_REFERENCE_MISMATCH');
    collector.add((model?.currentMemoryReady === true
        || persistedHistoryIncomplete || persistedUnavailable)
      && model?.currentMemoryReady === state?.currentMemoryReady
      && model?.currentMemoryStatus === state?.currentMemoryStatus
      && model?.currentMemoryCoverageHours === state?.currentMemoryCoverageHours
      && model?.currentMemoryWindowHours === state?.currentMemoryWindowHours,
    'PART_CURRENT_STATE_METADATA_MISMATCH');
    collector.add((model?.waveMemoryReady === true
        || persistedHistoryIncomplete || persistedUnavailable)
      && model?.waveMemoryReady === state?.waveMemoryReady
      && model?.waveMemoryStatus === state?.waveMemoryStatus
      && model?.waveLastVerifiedAt === state?.waveLastVerifiedAt,
    'PART_WAVE_STATE_METADATA_MISMATCH');
    let evaluationState = null;
    try {
      evaluationState = reconstructIntegratedEvaluationState(
        state,
        model,
        part?.current?.weather ?? {},
        model?.modes?.waders,
        part?.onshoreDirectionDeg,
      );
      collector.add((model?.lastMileMemoryReady === true
          || persistedHistoryIncomplete || persistedUnavailable)
        && model?.lastMileMemoryReady === state?.waveApproachState?.readiness
        && model?.lastMileMemoryStatus === state?.waveApproachState?.status
        && model?.lastMileWaveReferenceAt === state?.waveApproachState?.waveReferenceAt,
      'PART_LAST_MILE_STATE_METADATA_MISMATCH');
    } catch {
      collector.fail('PART_LAST_MILE_STATE_METADATA_MISMATCH');
    }
    collector.add(!containsForbiddenPublicDestinationMaterial(part?.current),
      'PART_CURRENT_CONTAINS_PRIVATE_MATERIAL');
    const migratedTransition = model?.migrationApplied === true
      && model?.initialStateAccepted !== true;
    const continuedTransition = model?.initialStateAccepted === true
      && model?.migrationApplied !== true;
    const coldReplayTransition = model?.initialStateAccepted === false
      && model?.migrationApplied === false
      && [
        'VERIFIED_PRIVATE_48H_COLD_REPLAY',
        'BOUNDED_PRIVATE_PARTIAL_HISTORY_COLD_REPLAY',
      ].includes(model?.initialStateSource);
    // Completeness is a truthful per-part fact, not a different initialization cohort.
    // Qualify the exact local label/accounting before sharing a provenance key.
    const coldReplayCohort = coldReplayTransition
      && exactColdReplayStateInitialization(model)
      && state.lineage.targetReferenceAt === full.productionReferenceAt
      ? canonicalPublicRuntimeJson({
        transition: 'COLD_REPLAY',
        recoveryId: state.lineage.recoveryId,
        source: state.lineage.source,
        targetReferenceAt: state.lineage.targetReferenceAt,
        expectedCausalPositionCount: state.lineage.expectedCausalPositionCount,
      })
      : null;
    collector.add([migratedTransition, continuedTransition, coldReplayTransition]
      .filter(Boolean).length === 1, 'PART_STATE_TRANSITION_AMBIGUOUS');
    if (migratedTransition) {
      migratedStateCount += 1;
      initialStateSources.add(model?.initialStateSource);
      collector.add(model?.migrationId === RAVSCORE_MIGRATION_ID
        && model?.initialStateSource === 'CANDIDATE_G_SCHEMA2_MIGRATION',
      'PART_MIGRATION_METADATA_INVALID');
    } else if (continuedTransition) {
      continuedStateCount += 1;
      initialStateSources.add(model?.initialStateSource);
      collector.add(model?.migrationId === null
        && model?.initialStateSource === 'INTEGRATED_CONTINUATION',
      'PART_CONTINUATION_METADATA_INVALID');
    } else if (coldReplayTransition) {
      coldReplayStateCount += 1;
      initialStateSources.add(coldReplayCohort ?? model.initialStateSource);
      collector.add(model?.migrationId === null && coldReplayCohort !== null,
        'PART_COLD_REPLAY_METADATA_INVALID');
    }

    collector.add(sameKeys(state, INTEGRATED_STATE_FIELDS), 'STATE_FIELD_SET_MISMATCH');
    try {
      collector.add(assertCanonicalBinding(state), 'STATE_MODEL_BINDING_MISMATCH');
    } catch {
      collector.fail('STATE_MODEL_BINDING_MISMATCH');
    }
    collector.add(SHA256_KEY_PATTERN.test(String(state?.samplingContextKey ?? '')),
      'STATE_SAMPLING_CONTEXT_KEY_INVALID');
    collector.add(!stateKeys.has(state?.samplingContextKey), 'STATE_SAMPLING_CONTEXT_KEY_REUSED');
    if (typeof state?.samplingContextKey === 'string') stateKeys.add(state.samplingContextKey);
    let expectedSamplingContextKey = null;
    try {
      expectedSamplingContextKey = ravScoreSamplingContextKey({ ...part, partId });
    } catch {
      collector.fail('PART_SAMPLING_CONTEXT_INCOMPLETE');
    }
    collector.add(state?.samplingContextKey === expectedSamplingContextKey,
      'STATE_SAMPLING_CONTEXT_MISMATCH');
    const boundedCurrentHistoryState = persistedHistoryIncomplete
      && finite(state?.historyBounds?.current?.lowerPotential)
      && finite(state?.historyBounds?.current?.upperPotential)
      && state.historyBounds.current.lowerPotential >= 0
      && state.historyBounds.current.upperPotential <= 100
      && state.historyBounds.current.lowerPotential
        <= state.historyBounds.current.upperPotential;
    collector.add(persistedUnavailable || ((state?.currentMemoryReady === true
        && finite(state?.supplyPotential)
        && state.supplyPotential >= 0
        && state.supplyPotential <= 100)
      || boundedCurrentHistoryState),
    'STATE_CURRENT_MEMORY_NOT_READY');
    collector.add(persistedUnavailable || ((state?.waveMemoryReady === true
        || persistedHistoryIncomplete)
      && (RAVSCORE_WAVE_MOBILISATION_POLICY.readyStatuses.includes(state?.waveMemoryStatus)
        || persistedHistoryIncomplete)
      && finite(state?.mobilisationPotential)
      && state.mobilisationPotential >= 0
      && state.mobilisationPotential <= 100),
    'STATE_WAVE_MEMORY_NOT_READY');
    const migrationLineage = sameKeys(state?.lineage, [
      'currentEvidenceSource',
      'migratedAt',
      'migrationId',
      'sourceModelId',
      'sourceStateSchemaVersion',
      'waveApproachBootstrapHours',
      'waveApproachMaximumOmittedMomentShare',
      'waveApproachMaximumScoreErrorBeforeRounding',
    ])
      && state.lineage.migrationId === RAVSCORE_MIGRATION_ID
      && state?.lineage?.sourceModelId === CANDIDATE_G_STATE_MODEL_ID
      && state?.lineage?.sourceStateSchemaVersion === CANDIDATE_G_STATE_SCHEMA_VERSION
      && state.lineage.currentEvidenceSource
        === RAVSCORE_RECOVERY_POLICY.candidateMigrationCurrentEvidenceSource
      && state.lineage.waveApproachBootstrapHours
        === RAVSCORE_RECOVERY_POLICY.candidateMigrationWaveApproachReplayHours
      && close(
        state.lineage.waveApproachMaximumOmittedMomentShare,
        RAVSCORE_RECOVERY_POLICY
          .candidateMigrationWaveApproachMaximumOmittedMomentShare,
      )
      && close(
        state.lineage.waveApproachMaximumScoreErrorBeforeRounding,
        RAVSCORE_RECOVERY_POLICY
          .candidateMigrationWaveApproachMaximumScoreErrorBeforeRounding,
      )
      && validTime(state.lineage.migratedAt)
      && Date.parse(state.lineage.migratedAt) <= Date.parse(state.time);
    const coldReplayLineage = sameKeys(state?.lineage, [
      'boundedUnknownPositionCount',
      'completeCausalPositionCount',
      'expectedCausalPositionCount',
      'historyTransition',
      'recoveryId',
      'source',
      'targetReferenceAt',
    ])
      && state.lineage.recoveryId === RAVSCORE_COLD_REPLAY_ID
      && state.lineage.source === RAVSCORE_RECOVERY_POLICY.source
      && state.lineage.expectedCausalPositionCount
        === RAVSCORE_RECOVERY_POLICY.coldReplayHours
      && safeNonNegativeInteger(state.lineage.completeCausalPositionCount)
      && safeNonNegativeInteger(state.lineage.boundedUnknownPositionCount)
      && state.lineage.completeCausalPositionCount
        + state.lineage.boundedUnknownPositionCount
          === RAVSCORE_RECOVERY_POLICY.coldReplayHours
      && state.lineage.historyTransition
        === (state.lineage.boundedUnknownPositionCount > 0
          ? RAVSCORE_RECOVERY_POLICY.unknownHistoryTransition
          : RAVSCORE_RECOVERY_POLICY.completeHistoryTransition)
      && validTime(state.lineage.targetReferenceAt)
      && Date.parse(state.lineage.targetReferenceAt) <= Date.parse(state.time);
    collector.add(migrationLineage !== coldReplayLineage,
      'STATE_LINEAGE_MISSING_OR_AMBIGUOUS');
    if (migrationLineage) lineageSources.add('CANDIDATE_G_MIGRATION');
    if (coldReplayLineage) lineageSources.add(coldReplayCohort ?? model?.initialStateSource);
    if (migratedTransition) {
      collector.add(migrationLineage, 'STATE_MIGRATION_LINEAGE_MISSING');
    }
    if (coldReplayTransition) {
      collector.add(coldReplayLineage, 'STATE_COLD_REPLAY_LINEAGE_MISSING');
    }
    collector.add(Array.isArray(state?.currentEvidence)
      && state.currentEvidence.length >= 1
      && state.currentEvidence.length <= 50
      && state.currentEvidence.every((item, index, rows) =>
        sameKeys(item, ['time', 'strength'])
          && validTime(item.time)
          && (item.strength === null
            || (finite(item.strength)
              && item.strength >= -1
              && item.strength <= 1))
          && (index === 0 || Date.parse(item.time) > Date.parse(rows[index - 1].time))),
    'STATE_CURRENT_EVIDENCE_NOT_COMPACT');
    collector.add(state?.currentMemoryStatus === 'READY_NATIVE_HOLD'
      ? exactRegionalHoldAuthorization(state?.currentNativeHoldAuthorization)
      : state?.currentNativeHoldAuthorization === null
        || exactRegionalHoldAuthorization(state?.currentNativeHoldAuthorization),
    'STATE_NATIVE_HOLD_AUTHORIZATION_INVALID');
    collector.add(!containsForbiddenStateMaterial(state), 'STATE_CONTAINS_RAW_OR_COORDINATE_DATA');
    try {
      const replayed = buildIntegratedRavScoreStateSeries([], {
        initialState: state,
        samplingContextKey: expectedSamplingContextKey,
      });
      collector.add(replayed.initialStateAccepted === true
        && sameCanonical(replayed.continuationState, state),
      'STATE_REPLAY_MISMATCH');
      stateReplayCount += 1;
    } catch (error) {
      collector.fail('STATE_REPLAY_FAILED');
      const kind = stateReplayFailureKind(error, state);
      stateReplayFailureCounts[kind] = (stateReplayFailureCounts[kind] ?? 0) + 1;
    }

    const candidateState = candidateRuntimeParts?.[partId]?.ravScoreModel?.currentState;
    const candidateEvidenceCompatible = Array.isArray(candidateState?.transportEvidence)
      && candidateState.transportEvidence.length >= 1
      && candidateState.transportEvidence.length <= 49;
    collector.add(candidateEvidenceCompatible, rollbackDescriptorPresent
      ? 'ROLLBACK_EVIDENCE_LIMIT_EXCEEDED'
      : 'CANDIDATE_G_WARMUP_EVIDENCE_LIMIT_EXCEEDED');
    if (!candidateEvidenceCompatible) {
      rollbackEvidenceLimitExceededPartCount += 1;
    }
    const candidateCommonShapeValid = candidateEvidenceCompatible
      && sameKeys(candidateState, CANDIDATE_G_CONTINUATION_FIELDS)
      && candidateGReferenceMatchesProduction({
        candidateState,
        integratedState: state,
        integratedModel: model,
        productionReferenceAt: full?.productionReferenceAt,
      })
      && !containsForbiddenStateMaterial(candidateState);
    const candidateReadyShapeValid = candidateCommonShapeValid
      && candidateState?.transportMemoryReady === true
      && candidateState?.transportMemoryStatus === 'READY'
      && candidateState?.transportMemoryWindowHours === 48
      && close(candidateState?.transportMemoryCoverageHours, 48);
    const candidateStateContractValid = rollbackDescriptorPresent
      ? candidateReadyShapeValid : candidateCommonShapeValid;
    collector.add(candidateStateContractValid, rollbackDescriptorPresent
      ? 'ROLLBACK_STATE_CONTRACT_MISMATCH'
      : 'CANDIDATE_G_WARMUP_STATE_CONTRACT_MISMATCH');
    if (!candidateStateContractValid) rollbackStateContractMismatchPartCount += 1;
    let candidateOracleMatches = false;
    if (candidateStateContractValid) {
      try {
        candidateOracleMatches = assertCandidateGRollbackContinuation(
          candidateState,
          { ...part, partId },
          rollbackDescriptorPresent
            ? 'Private Candidate G READY runtime continuation'
            : 'Private Candidate G measured warmup continuation',
        ) && candidateGTransportReplayMatches(candidateState);
      } catch {
        candidateOracleMatches = false;
      }
    }
    collector.add(candidateOracleMatches, rollbackDescriptorPresent
      ? 'ROLLBACK_ORACLE_MISMATCH'
      : 'CANDIDATE_G_WARMUP_ORACLE_MISMATCH');
    if (!candidateOracleMatches) rollbackOracleMismatchPartCount += 1;
    if (candidateReadyShapeValid && candidateOracleMatches) {
      rollbackReadyPartCount += 1;
    }

    collector.add(sameKeys(model?.modes, MODES), 'PART_MODE_SET_MISMATCH');
    const weather = part?.current?.weather ?? {};
    let historyCalibrationLocked = false;
    if (openMeteoHistoryCalibration) {
      try {
        const identity = { ...part, partId };
        historyCalibrationLocked = openMeteoHistoryCalibrationLocked(
          openMeteoHistoryCalibration, identity, part.current.time,
        );
        let latestForecastOpenMeteo = Number.NEGATIVE_INFINITY;
        for (const hour of part.hourly ?? []) {
          const time = Date.parse(hour.time);
          if (hour.weather?.currentProvenance?.provider === 'open-meteo'
            && hour.weather.currentProvenance.calibrationEligible === false) {
            latestForecastOpenMeteo = time;
          }
          if (openMeteoHistoryCalibrationLocked(openMeteoHistoryCalibration, identity, hour.time)
            || time < latestForecastOpenMeteo + 48 * 3_600_000) {
            collector.add(MODES.every(mode => hour[mode]?.calibrationEligible === false),
              'OPEN_METEO_HISTORY_CALIBRATION_NOT_LOCKED');
          }
        }
      } catch {
        collector.fail('OPEN_METEO_HISTORY_CALIBRATION_PART_INVALID');
      }
    }
    for (const mode of MODES) {
      const persisted = model?.modes?.[mode];
      collector.add(!containsForbiddenPublicDestinationMaterial(persisted),
        'PART_MODE_CONTAINS_PRIVATE_MATERIAL');
      collector.add(sameKeys(
        persisted,
        persisted?.available === false
          ? INTEGRATED_UNAVAILABLE_MODE_FIELDS
          : INTEGRATED_READY_MODE_FIELDS,
      ),
        'PART_MODE_FIELD_SET_MISMATCH');
      try {
        const expected = compactIntegratedRavScoreMode(evaluateRavScoreIntegrated({
          mode,
          weather,
          zone: { onshoreDirectionDeg: part?.onshoreDirectionDeg },
        }, { state: evaluationState }), {
          inputCalibrationEligible: integratedInputCalibrationEligible(weather)
            && !historyCalibrationLocked,
        });
        collector.add(sameCanonical(persisted, expected), 'MODE_RECONSTRUCTION_MISMATCH');
        reconstructedModeCount += 1;
      } catch {
        collector.fail('MODE_RECONSTRUCTION_FAILED');
      }
      let publicModeContractValid = false;
      let publicModeFormulaValid = false;
      try {
        publicModeContractValid = assertIntegratedPublicScoreResult(
          part?.current?.[mode],
          `integrated public part ${partId} ${mode}`,
        );
      } catch {
        publicModeContractValid = false;
      }
      if (publicModeContractValid) {
        try {
          publicModeFormulaValid = publicModeFormulaIsConsistent(
            mode,
            part?.current?.[mode],
          );
        } catch {
          publicModeFormulaValid = false;
        }
      }
      collector.add(publicModeContractValid, 'PUBLIC_PART_MODE_CONTRACT_INVALID');
      collector.add(!publicModeContractValid || publicModeFormulaValid,
        'PUBLIC_PART_MODE_FORMULA_INVALID');
      collector.add(part?.current?.[mode]?.score === persisted?.score
        && part?.current?.[mode]?.scoreQuality === persisted?.scoreQuality
        && part?.current?.[mode]?.calibrationEligible === persisted?.calibrationEligible
        && part?.current?.[mode]?.scoreSemantics === persisted?.scoreSemantics
        && part?.current?.[mode]?.conservativeTailResetApplied
          === persisted?.conservativeTailResetApplied
        && sameCanonical(part?.current?.[mode]?.scoreBounds,persisted?.scoreBounds)
        && part?.current?.[mode]?.historyCoverageHours === persisted?.historyCoverageHours
        && sameCanonical(
          part?.current?.[mode]?.historyReasonCodes,
          persisted?.historyReasonCodes,
        )
        && (persisted?.available === true
          || part?.current?.[mode]?.unavailability?.code === persisted?.reason),
        'PUBLIC_PART_MODE_SCORE_MISMATCH');
    }

    const zoneCurrent = currentRowsByZone.get(part?.zoneId);
    for (const mode of MODES) {
      if (zoneCurrent?.[mode]?.winningPartId !== partId) continue;
      collector.add(zoneCurrent[mode].score === part?.current?.[mode]?.score,
        'ZONE_WINNER_SCORE_MISMATCH');
    }
  }
  collector.add(stateKeys.size === expectedPartCount, 'STATE_SAMPLING_CONTEXT_COVERAGE_MISMATCH');
  collector.add(initialStateSources.size === 1, 'MIXED_STATE_TRANSITION_COHORT');
  collector.add(lineageSources.size === 1, 'MIXED_STATE_LINEAGE_COHORT');
  collector.add(!warmupDescriptorPresent
    || rollbackReadyPartCount < expectedPartCount,
  'CANDIDATE_G_WARMUP_ALREADY_READY');

  for (const [zoneId, current] of currentRowsByZone) {
    const zoneParts = parts.filter(([, part]) => part?.zoneId === zoneId);
    let expectedCurrent = null;
    try {
      expectedCurrent = buildIntegratedZoneHourlyProjection({
        rows: zoneParts.map(([partId, part]) => ({
          partId,
          name: part?.name,
          scores: [part?.current],
        })),
        expectedPartCount: partCountByZone.get(zoneId) ?? 0,
        selectedMode: (scoreRow, mode) => scoreRow?.[mode],
      })[0] ?? null;
    } catch {
      expectedCurrent = null;
    }
    for (const mode of MODES) {
      if (current?.[mode]?.available === false) {
        const exactProjection = expectedCurrent !== null
          && sameCanonical(current[mode], expectedCurrent?.[mode]);
        collector.add(exactProjection, 'ZONE_CURRENT_WINNER_RECONSTRUCTION_MISMATCH');
        collector.add(exactProjection, 'ZONE_CURRENT_COVERAGE_CLASSIFICATION_MISMATCH');
        collector.add(exactProjection, 'ZONE_CURRENT_QUALITY_RECONSTRUCTION_MISMATCH');
        continue;
      }
      const available = zoneParts.map(([partId, part]) => ({
        partId,
        name: part?.name,
        detail: part?.current?.[mode],
      })).filter(row => row.detail?.available === true
        && finite(row.detail.score)
        && exactPublicScoreQuality(row.detail));
      available.sort((left, right) => right.detail.score - left.detail.score
        || scoreQualityRank(left.detail.scoreQuality)
          - scoreQualityRank(right.detail.scoreQuality)
        || left.partId.localeCompare(right.partId));
      const expectedWinner = available[0] ?? null;
      const scores = available.map(row => row.detail.score);
      const maximum = scores.length ? Math.max(...scores) : null;
      const minimum = scores.length ? Math.min(...scores) : null;
      const partialCoverage = available.length < zoneParts.length;
      const winnerId = current?.[mode]?.winningPartId;
      const winner = coastal?.parts?.[winnerId];
      collector.add(available.length > 0
        && Boolean(winner)
        && winnerId === expectedWinner?.partId
        && winner?.zoneId === zoneId
        && current?.[mode]?.score === expectedWinner?.detail?.scoreBounds?.lower
        && winner?.current?.[mode]?.score === expectedWinner?.detail?.score
        && current?.[mode]?.winningPartName === winner?.name
        && safeNonNegativeInteger(current?.[mode]?.comparisonPartCount)
        && current[mode].comparisonPartCount === available.length
        && (!partialCoverage || (current?.[mode]?.validPartCount === available.length
          && current?.[mode]?.expectedPartCount === zoneParts.length
          && Array.isArray(current?.[mode]?.unavailableParts)
          && Array.isArray(current?.[mode]?.reasons)
          && current[mode].reasons.length > 0)),
      'ZONE_CURRENT_WINNER_RECONSTRUCTION_MISMATCH');
      const nearCount = scores.filter(score => maximum - score <= 7).length;
      const expectedStatus = partialCoverage ? 'partial-zone'
        : maximum - minimum <= 7 ? 'whole-zone'
          : nearCount === 1 ? 'only-part' : 'several-parts';
      collector.add(current?.[mode]?.scoreSpread === maximum - minimum
        && current?.[mode]?.status === expectedStatus,
      'ZONE_CURRENT_COVERAGE_CLASSIFICATION_MISMATCH');
      if (!available.length) {
        collector.fail('ZONE_CURRENT_QUALITY_RECONSTRUCTION_MISMATCH');
        continue;
      }
      const lower = Math.max(...available.map(row => row.detail.scoreBounds.lower));
      const upper = Math.max(...available.map(row => row.detail.scoreBounds.upper));
      const rawLower = Math.max(...available.map(row => row.detail.scoreBounds.rawLower));
      const rawUpper = Math.max(...available.map(row => row.detail.scoreBounds.rawUpper));
      const historyIncomplete = available.some(row =>
        row.detail.scoreQuality === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE);
      const conservativeTailResetApplied = available.some(row =>
        row.detail.conservativeTailResetApplied === true);
      const expectedBounds = {
        lower,
        upper,
        modelUncertaintyPoints: upper - lower,
        rawLower,
        rawUpper,
      };
      const expectedReasonCodes = [...new Set(available.flatMap(row =>
        row.detail.scoreQuality === RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE
          ? row.detail.historyReasonCodes : []))].sort();
      const expectedPossibleWinningParts = available
        .filter(row => row.detail.scoreBounds.upper >= lower)
        .sort((left, right) => left.partId.localeCompare(right.partId))
        .map(row => ({
          partId: row.partId,
          name: row.name,
          score: row.detail.score,
          scoreBounds: { ...row.detail.scoreBounds },
        }));
      const expectedWinningPartUncertain = partialCoverage
        || (historyIncomplete && expectedPossibleWinningParts.some(part =>
          part.partId !== expectedWinner.partId));
      collector.add(current?.[mode]?.score === lower
        && sameCanonical(current?.[mode]?.scoreBounds, expectedBounds)
        && current?.[mode]?.scoreQuality === (historyIncomplete
          ? RAVSCORE_SCORE_QUALITY.HISTORY_INCOMPLETE
          : RAVSCORE_SCORE_QUALITY.FULL_HISTORY)
        && current?.[mode]?.calibrationEligible === (!partialCoverage && !historyIncomplete
          && available.every(row => row.detail.calibrationEligible === true))
        && current?.[mode]?.scoreSemantics === (historyIncomplete
          ? 'CONSERVATIVE_ENCLOSING_LOWER_BOUND'
          : conservativeTailResetApplied
            ? 'CONSERVATIVE_TAIL_RESET_POINT_SCORE'
            : 'EXACT_POINT_SCORE')
        && current?.[mode]?.conservativeTailResetApplied
          === conservativeTailResetApplied
        && current?.[mode]?.historyCoverageHours === Math.min(...available
          .map(row => row.detail.historyCoverageHours))
        && sameCanonical(current?.[mode]?.historyReasonCodes, expectedReasonCodes)
        && current?.[mode]?.winningPartUncertain === expectedWinningPartUncertain
        && current?.[mode]?.possibleWinningPartCount
          === expectedPossibleWinningParts.length
        && sameCanonical(
          current?.[mode]?.possibleWinningParts,
          expectedPossibleWinningParts,
        ), 'ZONE_CURRENT_QUALITY_RECONSTRUCTION_MISMATCH');
    }
  }

  const payload = addPublicPackageChecks({
    full,
    startup,
    startupText,
    details,
    detailsText,
    coastalPartsText,
    zoneRegistryText,
    manifest,
    collector,
    expectedZoneCount,
    expectedPartCount,
  });
  const result = collector.result();
  const publicPrivacyContractPassed = !result.errors.includes('PUBLIC_PRIVACY_CONTRACT_FAILED');
  const candidateDescriptorValid = rollbackDescriptorPresent
    ? rollbackDescriptorShapeValid && candidateBindingsValid
    : warmupDescriptorShapeValid && candidateBindingsValid;
  const candidateGenerationReferenceBound = candidateRuntime?.generatedAt
    === full?.productionReferenceAt;
  const rollbackActivationReady = privateCandidateGRootExclusive
    && rollbackDescriptorPresent
    && candidateDescriptorValid
    && rollbackRuntimeReady
    && sameCanonical(candidatePartIds, integratedPartIds)
    && rollbackReadyPartCount === expectedPartCount
    && rollbackEvidenceLimitExceededPartCount === 0
    && rollbackStateContractMismatchPartCount === 0
    && rollbackOracleMismatchPartCount === 0;
  return {
    schemaVersion: 1,
    status: result.errors.length ? 'failed' : 'passed',
    datasetId: full.datasetId,
    productionReferenceAt: full.productionReferenceAt,
    furWaterRoutingPresence: projectFurWaterRoutingPresence(full),
    lf7WaterRoutingAcceptance: projectLf7WaterRoutingAcceptance(full, lf7WaterRoutingDiagnostics, waterRoutingConfiguration),
    model: {
      modelId: RAVSCORE_MODEL_ID,
      stateSchemaVersion: RAVSCORE_STATE_SCHEMA_VERSION,
      modelContractSha256: RAVSCORE_MODEL_CONTRACT_SHA256,
      modelBundleSha256: RAVSCORE_MODEL_BUNDLE_SHA256,
    },
    coverage: {
      expectedZoneCount,
      zoneCount: zones.length,
      expectedPartCount,
      partCount: parts.length,
      publicForecastHours: RAVSCORE_PUBLIC_FORECAST_HOURS,
      expectedZoneModeCount: expectedZoneCount * RAVSCORE_PUBLIC_FORECAST_HOURS * MODES.length,
      stateReplayCount,
      reconstructedModeCount,
      zoneModeCount,
      unavailableZoneModeCount,
      feggesundWave: feggesundWaveCoverage,
    },
    continuation: {
      migratedStateCount,
      continuedStateCount,
      coldReplayStateCount,
      uniqueSamplingContextCount: stateKeys.size,
      stateReplayFailureCounts: Object.fromEntries(
        Object.entries(stateReplayFailureCounts).sort(([left], [right]) =>
          left.localeCompare(right)),
      ),
    },
    history: {
      allCurrentScoresFullHistory:
        currentFullHistoryModeCount === expectedZoneCount * MODES.length
          && currentHistoryIncompleteModeCount === 0
          && currentUnavailableModeCount === 0,
      currentFullHistoryModeCount,
      currentHistoryIncompleteModeCount,
      currentUnavailableModeCount,
    },
    profile: {
      declared: {
        modelCoverageReady: profile?.modelCoverageReady ?? null,
        modelMemoryReady: profile?.modelMemoryReady ?? null,
        modelMigrationReady: profile?.modelMigrationReady ?? null,
        advisories: Array.isArray(profile?.advisories) ? profile.advisories : null,
      },
      expected: {
        modelCoverageReady: expectedModelCoverageReady,
        modelMemoryReady: expectedModelMemoryReady,
        modelMigrationReady: expectedModelMigrationReady,
        advisories: expectedProfileAdvisories,
      },
      currentUnavailableModeCount,
    },
    rollback: {
      status: rollbackDescriptorPresent
        ? 'READY' : CANDIDATE_G_MEASURED_WARMUP_STATUS,
      activationReady: rollbackActivationReady,
      companionPresent: rollbackDescriptorPresent,
      warmupPresent: warmupDescriptorPresent,
      descriptorValid: candidateDescriptorValid,
      generationReferenceBound: candidateGenerationReferenceBound,
      runtimePartCount: candidatePartIds.length,
      readyPartCount: rollbackReadyPartCount,
      evidenceLimitExceededPartCount: rollbackEvidenceLimitExceededPartCount,
      reconstructionFailurePartCount: rollbackReconstructionFailurePartCount,
      stateContractMismatchPartCount: rollbackStateContractMismatchPartCount,
      oracleMismatchPartCount: rollbackOracleMismatchPartCount,
      reconstructedFromIntegratedState: false,
    },
    payload: {
      startupBytes: payload.startupBytes,
      detailsBytes: payload.detailsBytes,
      privacyContractPassed: publicPrivacyContractPassed,
      publicStateOrEvidenceIncluded: publicPrivacyContractPassed ? false : null,
      publicRawVectorIncluded: publicPrivacyContractPassed ? false : null,
      publicUnapprovedCoordinateIncluded: publicPrivacyContractPassed ? false : null,
      publicShadowIncluded: result.errors.includes('PUBLIC_SHADOW_FIELD_PRESENT'),
    },
    errors: result.errors,
    errorCounts: result.errorCounts,
  };
}

function argumentValue(arguments_, name, fallback) {
  const index = arguments_.indexOf(name);
  if (index < 0) return fallback;
  const value = arguments_[index + 1];
  if (!value || value.startsWith('--')) throw new Error('INVALID_ARGUMENT');
  return value;
}

const cliFailureState = {
  phase: 'ARGUMENTS', outputPath: DEFAULT_OUTPUT, reportWritten: false,
  inputBytes: { conditions: null, startup: null, details: null, manifest: null, coastalParts: null, zones: null },
};

function safeCliFailureClass(error) {
  try {
    if (error?.code === 'ENOENT') return 'FILE_NOT_FOUND';
    if (['EACCES', 'EPERM', 'EIO', 'ENOSPC', 'EMFILE', 'ENOMEM', 'EFBIG'].includes(error?.code)) return 'FILE_IO_ERROR';
    if (error instanceof SyntaxError) return 'JSON_SYNTAX_ERROR';
    if (error instanceof RangeError) return 'JS_RANGE_ERROR';
    if (error instanceof TypeError) return 'JS_TYPE_ERROR';
    return error instanceof Error ? 'JS_ERROR' : 'NON_ERROR_THROW';
  } catch { return 'UNKNOWN_ERROR'; }
}

async function recordCliFailureBeforeReport(error) {
  if (cliFailureState.reportWritten) return;
  const memory = process.memoryUsage();
  const receipt = {
    schemaVersion: 'ravscore-runtime-audit-failure-v1',
    status: 'FAILED_BEFORE_REPORT', phase: cliFailureState.phase,
    failureClass: safeCliFailureClass(error), inputBytes: cliFailureState.inputBytes,
    heapLimitBytes: getHeapStatistics().heap_size_limit,
    memoryBytes: { rss: memory.rss, heapUsed: memory.heapUsed, external: memory.external },
    reportWritten: false, readyEvidence: false, privatePayloadIncluded: false,
  };
  // Never turn this observation into an audit report or acceptance evidence.
  try {
    const target = cliFailureState.outputPath + '.failure.json';
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, JSON.stringify(receipt) + '\n');
  } catch { /* Keep the original audit failure and fixed stderr observation. */ }
  console.error('RavScore runtime audit failure observation: ' + JSON.stringify(receipt));
}

async function main() {
  const arguments_ = process.argv.slice(2);
  const inputPath = argumentValue(arguments_, '--input', DEFAULT_INPUT);
  const startupPath = argumentValue(arguments_, '--startup', DEFAULT_STARTUP);
  const detailsPath = argumentValue(arguments_, '--details', DEFAULT_DETAILS);
  const manifestPath = argumentValue(arguments_, '--manifest', DEFAULT_MANIFEST);
  const coastalPartsPath = argumentValue(arguments_, '--coastal-parts', DEFAULT_COASTAL_PARTS);
  const zoneRegistryPath = argumentValue(arguments_, '--zones', DEFAULT_ZONE_REGISTRY);
  const outputPath = argumentValue(arguments_, '--output', DEFAULT_OUTPUT);
  cliFailureState.outputPath = outputPath;
  cliFailureState.phase = 'READ_INPUTS';
  await Promise.all(Object.entries({ conditions: inputPath, startup: startupPath,
    details: detailsPath, manifest: manifestPath, coastalParts: coastalPartsPath, zones: zoneRegistryPath,
  }).map(async ([key, file]) => {
    try {
      const bytes = (await fs.stat(file)).size;
      if (Number.isSafeInteger(bytes) && bytes >= 0) cliFailureState.inputBytes[key] = bytes;
    } catch { /* Observation must not change the normal read failure. */ }
  }));
  const [fullText, startupText, detailsText, manifestText, coastalPartsText, zoneRegistryText] = await Promise.all([
    fs.readFile(inputPath, 'utf8'),
    fs.readFile(startupPath, 'utf8'),
    fs.readFile(detailsPath, 'utf8'),
    fs.readFile(manifestPath, 'utf8'),
    fs.readFile(coastalPartsPath, 'utf8'),
    fs.readFile(zoneRegistryPath, 'utf8'),
  ]);
  cliFailureState.phase = 'PARSE_CONDITIONS';
  let full = JSON.parse(fullText);
  cliFailureState.phase = 'HYDRATE_CONDITIONS';
  full = hydratePrivateConditionsHourly(full);
  cliFailureState.phase = 'PARSE_STARTUP';
  const startup = JSON.parse(startupText);
  cliFailureState.phase = 'PARSE_DETAILS';
  const details = JSON.parse(detailsText);
  cliFailureState.phase = 'PARSE_MANIFEST';
  const manifest = JSON.parse(manifestText);
  cliFailureState.phase = 'AUDIT_RUNTIME';
  // Check the detached sharing against the same already parsed public details.
  // No second large details JSON.parse and no new acceptance/failure schema.
  await auditForecastShareProjectionFiles({ liveDirectory: path.dirname(manifestPath), manifestText,
    details, registry: JSON.parse(zoneRegistryText) });
  const lf7WaterRoutingDiagnostics = await readBoundedRoutingAuditJson(
    path.join(path.dirname(inputPath), 'ravradar-runtime-diagnostics.json'), 64 * 1024 * 1024);
  const waterRoutingConfiguration = await readBoundedRoutingAuditJson(
    'data/water-level-station-routing.json', 256 * 1024);
  const report = auditIntegratedRavScorePublicRuntime(full, {
    startup, startupText, details, detailsText, coastalPartsText, zoneRegistryText, manifest,
    lf7WaterRoutingDiagnostics, waterRoutingConfiguration,
  });
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  let coastalWeatherCoverage;
  if (process.env.GITHUB_ACTIONS === 'true' && process.env.RAVRADAR_ORDINARY_PROVIDER_CLOSURE === 'true') {
    try {
      coastalWeatherCoverage = createCoastalPartWeatherCoverage(full);
    } catch { /* Optional reporting must preserve the actual audit outcome. */ }
  }
  report.lf7WaterRoutingAcceptance = await projectLf7WaterRoutingAcceptanceFromPublicHours(
    full, lf7WaterRoutingDiagnostics, waterRoutingConfiguration,
    { manifest, liveDirectory: path.dirname(manifestPath), coastalWeatherCoverage },
  );
  cliFailureState.phase = 'CREATE_OUTPUT_DIRECTORY';
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  cliFailureState.phase = 'WRITE_REPORT';
  await fs.writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
  cliFailureState.reportWritten = true;
  if (coastalWeatherCoverage) {
    // Keep these optional aggregate counts outside the sealed runtime audit.
    try {
      const coverage = coastalWeatherCoverage.result();
      const publicManifestSha256 = createHash('sha256').update(manifestText, 'utf8').digest('hex');
      const coverageReport = { ...coverage, publicManifestSha256 };
      const writes = [
        fs.writeFile(outputPath + '.coastal-part-weather-coverage.json', JSON.stringify(coverageReport) + '\n'),
      ];
      if (summaryPath && path.isAbsolute(summaryPath)) {
        writes.push(fs.appendFile(summaryPath, formatCoastalPartWeatherCoverageSummary(coverage)));
      }
      await Promise.allSettled(writes);
    } catch { /* Optional reporting must preserve the actual audit outcome. */ }
  }
  console.log([
    `Integreret RavScore public runtime: ${report.status}`,
    `${report.coverage.zoneCount}/${report.coverage.expectedZoneCount} zoner`,
    `${report.coverage.partCount}/${report.coverage.expectedPartCount} kystdele`,
    `${report.coverage.reconstructedModeCount} rekonstruerede aktuelle modes`,
  ].join('; '));
  if (report.status !== 'passed') {
    console.error(`Integreret RavScore public runtime fejlkoder: ${report.errors.join(', ')}`);
    console.error(`Integreret RavScore public runtime fejltal: ${JSON.stringify(report.errorCounts)}`);
    console.error(`Integreret RavScore replayfejl: ${JSON.stringify(report.continuation.stateReplayFailureCounts)}`);
    console.error(`Integreret RavScore profildiagnose: ${JSON.stringify(report.profile)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    try { await recordCliFailureBeforeReport(error); } catch { /* Original failure wins. */ }
    console.error('Integreret RavScore public runtime kunne ikke auditeres uden at bryde fail-closed-kontrakten.');
    process.exitCode = 1;
  }
}
