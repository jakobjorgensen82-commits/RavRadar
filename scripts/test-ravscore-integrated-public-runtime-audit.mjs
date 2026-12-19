import observationFs from 'node:fs/promises';
import observationPath from 'node:path';
import {tmpdir as observationTmpdir} from 'node:os';
import {spawnSync as observationSpawn} from 'node:child_process';
import {fileURLToPath as observationFileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {
  buildCandidateGDerivedStateSeries,
  CANDIDATE_G_STATE_MODEL_ID,
  CANDIDATE_G_STATE_SCHEMA_VERSION,
} from '../js/core/ravscore-candidate-g-state-pipeline.js';
import { evaluateRavScoreIntegrated } from '../js/core/ravscore-integrated.js';
import { buildCurrentSupplyMemory } from '../js/core/ravscore-current-supply-memory.js';
import { buildIntegratedRavScoreStateSeries } from '../js/core/ravscore-integrated-state-pipeline.js';
import { ravScoreVerifiedEvidenceTrust } from '../js/core/ravscore-evidence-trust-contract.js';
import { waveApproachDeliveryContext } from '../js/core/ravscore-wave-approach-state.js';
import {
  RAVSCORE_COLD_REPLAY_ID,
  RAVSCORE_MIGRATION_ID,
  RAVSCORE_MODEL_ID,
  RAVSCORE_PUBLIC_FORECAST_HOURS,
  RAVSCORE_RECOVERY_POLICY,
  RAVSCORE_WEIGHTS,
  ravScoreModelBinding,
} from '../js/core/ravscore-model-contract.js';
import {
  resolvePublicRavScoreProfile,
  selectPublicRavScoreResult,
} from '../js/core/ravscore-public-model.js';
import {
  buildIntegratedPublicScoreAvailability,
} from '../js/core/ravscore-public-runtime-contract.js';
import {
  auditIntegratedRavScorePublicRuntime,
  projectFurWaterRoutingPresence,
  projectLf7WaterRoutingAcceptance,
  projectLf7WaterRoutingAcceptanceFromPublicHours,
  candidateGReferenceMatchesProduction,
  publicModeFormulaIsConsistent,
} from './audit-ravscore-integrated-public-runtime.mjs';
import {
  FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID,
  buildFeggesundWaveCoverageProof,
  buildFeggesundWaveInputProofEntry,
} from './lib/feggesund-wave-proxy.mjs';
import {
  compactIntegratedRavScoreMode,
  integratedInputCalibrationEligible,
} from './lib/ravscore-integrated-runtime.mjs';
import { buildIntegratedZoneHourlyProjection } from './lib/ravscore-production-adapters.mjs';
import { ravScoreSamplingContextKey } from './lib/ravscore-sampling-context.mjs';
import { candidateGStateKey } from './lib/coastal-point-staging-contract.mjs';
import {
  CANDIDATE_G_OPERATIONAL_ROLLBACK_ID,
} from './lib/ravscore-candidate-g-rollback-runtime.mjs';
import {
  ravScoreModelBinding as candidateGRollbackModelBinding,
} from './rollback-assets/ravscore-model-contract.js';
import {
  buildPublicConditionDetails,
  buildPublicConditions,
  buildPublicManifest,
  buildPublicDeliveryDocument,
  compactJson,
  sha256Text,
} from './public-conditions-lib.mjs';

const HOUR_MS = 3_600_000;
const REFERENCE_AT = '2026-08-29T12:00:00.000Z';
const referenceMs = Date.parse(REFERENCE_AT);
const time = offsetHours => new Date(referenceMs + offsetHours * HOUR_MS).toISOString();
const binding = ravScoreModelBinding();
const publicForecastOffsets = Array.from(
  { length: RAVSCORE_PUBLIC_FORECAST_HOURS },
  (_, index) => index,
);
const profile = resolvePublicRavScoreProfile({
  modelCoverageReady: true,
  modelMemoryReady: true,
  modelMigrationReady: true,
});
const weather = Object.freeze({
  time: REFERENCE_AT,
  windSpeedMps: 5,
  windDirectionDeg: 270,
  waveHeightM: 1,
  wavePeriodS: 6,
  waveDirectionDeg: 270,
  waterLevelCm: 8,
  waterLevelTrendCm3h: -2,
  waterTemperatureC: 15,
  currentSpeedMps: 0.09,
  currentDirectionDeg: 90,
  currentProvenance: {
    status: 'verified',
    provider: 'synthetic-dmi',
    collection: 'synthetic-current-grid',
  },
});

const nativeHoldReference = time(-2);
const exactNativeHoldAuthorization = {
  sourceClass: 'owner-approved-regional-proxy',
  source: 'dmi-dkss-lf-regional-proxy',
  collection: 'dkss_lf',
  distanceKm: 6,
};
assert.equal(candidateGReferenceMatchesProduction({
  candidateState: { time: REFERENCE_AT, transportReferenceAt: REFERENCE_AT },
  productionReferenceAt: REFERENCE_AT,
}), true, 'a direct Candidate G target reference must remain valid');
const exactNativeHoldReference = {
  candidateState: { time: REFERENCE_AT, transportReferenceAt: nativeHoldReference },
  integratedState: {
    time: REFERENCE_AT,
    currentReferenceAt: nativeHoldReference,
    currentNativeHoldAuthorization: exactNativeHoldAuthorization,
  },
  integratedModel: {
    currentTransition: 'NATIVE_CADENCE_HOLD',
    currentReferenceAt: nativeHoldReference,
  },
  productionReferenceAt: REFERENCE_AT,
};
assert.equal(candidateGReferenceMatchesProduction(exactNativeHoldReference), true,
  'an exact bounded H0 hold may retain its real source reference');
assert.equal(candidateGReferenceMatchesProduction({
  ...exactNativeHoldReference,
  integratedState: {
    ...exactNativeHoldReference.integratedState,
    currentNativeHoldAuthorization: null,
  },
}), false, 'an H0 hold without the integrated regional proof must fail');
assert.equal(candidateGReferenceMatchesProduction({
  ...exactNativeHoldReference,
  candidateState: { time: REFERENCE_AT, transportReferenceAt: time(-4) },
  integratedState: {
    ...exactNativeHoldReference.integratedState,
    currentReferenceAt: time(-4),
  },
  integratedModel: {
    ...exactNativeHoldReference.integratedModel,
    currentReferenceAt: time(-4),
  },
}), false, 'a Candidate G reference outside the bounded hold must fail');

const baseSamples = Array.from({ length: 290 }, (_, index) => ({
    time: time(index - 289),
    currentSpeedMps: weather.currentSpeedMps,
    currentAlignment: 1,
    currentVerified: true,
    waveHeightM: weather.waveHeightM,
    wavePeriodS: weather.wavePeriodS,
    waveDirectionDeg: weather.waveDirectionDeg,
  }));
const baseSeries = buildIntegratedRavScoreStateSeries(
  baseSamples,
  {
    samplingContextKey: `sha256:${'0'.repeat(64)}`,
    onshoreDirectionDeg: 90,
  },
);
const baseRow = baseSeries.rows.at(-1);
assert.equal(baseRow.currentMemoryReady, true);
assert.equal(baseRow.waveMemoryReady, true);
const exactColdReplayProof = Object.freeze({
  recoveryId: RAVSCORE_COLD_REPLAY_ID,
  expectedCausalPositionCount: RAVSCORE_RECOVERY_POLICY.coldReplayHours,
  completeCausalPositionCount: RAVSCORE_RECOVERY_POLICY.coldReplayHours,
  boundedUnknownPositionCount: 0,
  historyTransition: RAVSCORE_RECOVERY_POLICY.completeHistoryTransition,
  targetReferenceAt: REFERENCE_AT,
});
const coldBaseSeries = buildIntegratedRavScoreStateSeries(
  baseSamples.slice(-49),
  {
    samplingContextKey: `sha256:${'0'.repeat(64)}`,
    onshoreDirectionDeg: 90,
    coldReplayBootstrap: exactColdReplayProof,
  },
);
const coldBaseRow = coldBaseSeries.rows.at(-1);
assert.equal(coldBaseRow.historyScoreView.quality, 'HISTORY_INCOMPLETE',
  'exact 48-hour cold replay must remain bounded until the wave tail closes');
const candidateStateTemplate = buildCandidateGDerivedStateSeries(
  baseSamples.slice(-49),
  { stateKey: `sha256:${'1'.repeat(64)}` },
).continuationState;
assert.equal(candidateStateTemplate.transportMemoryReady, true);
const candidateWarmupStateTemplate = buildCandidateGDerivedStateSeries(
  baseSamples.slice(-13),
  { stateKey: `sha256:${'2'.repeat(64)}` },
).continuationState;
assert.equal(candidateWarmupStateTemplate.transportMemoryReady, false);
const historyIncompleteBaseSeries = buildIntegratedRavScoreStateSeries(
  baseSamples.map(sample => sample.time === time(-1)
    ? { ...sample, waveDirectionDeg:null }
    : sample),
  {
    samplingContextKey: `sha256:${'0'.repeat(64)}`,
    onshoreDirectionDeg: 90,
  },
);
const historyIncompleteBaseRow = historyIncompleteBaseSeries.rows.at(-1);
assert.equal(historyIncompleteBaseRow.currentDirectInputAvailable, true);
assert.equal(historyIncompleteBaseRow.historyScoreView.quality, 'HISTORY_INCOMPLETE');
assert.ok(historyIncompleteBaseRow.historyScoreView.reasonCodes
  .includes('LAST_MILE_HISTORY_INCOMPLETE'));
const currentHistoryIncompleteBaseSeries = buildIntegratedRavScoreStateSeries(
  baseSamples.map(sample => sample.time === time(-1)
    ? {
      ...sample,
      currentSpeedMps: null,
      currentAlignment: null,
      currentVerified: false,
    }
    : sample),
  {
    samplingContextKey: `sha256:${'0'.repeat(64)}`,
    onshoreDirectionDeg: 90,
  },
);
const currentHistoryIncompleteBaseRow = currentHistoryIncompleteBaseSeries.rows.at(-1);
assert.equal(currentHistoryIncompleteBaseRow.currentMemoryReady, false);
assert.equal(currentHistoryIncompleteBaseRow.currentDirectInputAvailable, true);
assert.equal(currentHistoryIncompleteBaseRow.historyScoreView.quality, 'HISTORY_INCOMPLETE');
const currentDirectMissingBaseSeries = buildIntegratedRavScoreStateSeries(
  baseSamples.map(sample => sample.time === REFERENCE_AT
    ? {
      ...sample,
      currentSpeedMps: null,
      currentAlignment: null,
      currentVerified: false,
    }
    : sample),
  {
    samplingContextKey: `sha256:${'0'.repeat(64)}`,
    onshoreDirectionDeg: 90,
  },
);
const currentDirectMissingBaseRow = currentDirectMissingBaseSeries.rows.at(-1);
assert.equal(currentDirectMissingBaseRow.currentMemoryReady, false);
assert.equal(currentDirectMissingBaseRow.currentDirectInputAvailable, false);
assert.equal(currentDirectMissingBaseRow.historyScoreView.quality, 'UNAVAILABLE');

function readyState(part, transition, series = baseSeries) {
  const state = {
    ...structuredClone(series.continuationState),
    samplingContextKey: ravScoreSamplingContextKey(part),
  };
  if (transition !== 'cold') state.lineage = {
      currentEvidenceSource:
        RAVSCORE_RECOVERY_POLICY.candidateMigrationCurrentEvidenceSource,
      migrationId: RAVSCORE_MIGRATION_ID,
      sourceModelId: CANDIDATE_G_STATE_MODEL_ID,
      sourceStateSchemaVersion: CANDIDATE_G_STATE_SCHEMA_VERSION,
      migratedAt: time(-48),
      waveApproachBootstrapHours:
        RAVSCORE_RECOVERY_POLICY.candidateMigrationWaveApproachReplayHours,
      waveApproachMaximumOmittedMomentShare:
        RAVSCORE_RECOVERY_POLICY
          .candidateMigrationWaveApproachMaximumOmittedMomentShare,
      waveApproachMaximumScoreErrorBeforeRounding:
        RAVSCORE_RECOVERY_POLICY
          .candidateMigrationWaveApproachMaximumScoreErrorBeforeRounding,
    };
  return state;
}

function candidateStateFor(part) {
  return {
    ...structuredClone(candidateStateTemplate),
    stateKey: candidateGStateKey(part),
  };
}

function candidateWarmupStateFor(part) {
  return {
    ...structuredClone(candidateWarmupStateTemplate),
    stateKey: candidateGStateKey(part),
  };
}

function scoreState(state, row = baseRow) {
  const lastMile = waveApproachDeliveryContext(state.waveApproachState);
  return {
    ...state,
    historyScoreView: structuredClone(row.historyScoreView),
    currentVerified: row.currentVerified === true,
    currentDirectInputAvailable: row.currentDirectInputAvailable,
    currentTransition: row.currentTransition,
    currentCoastNormalSpeedMps: row.currentCoastNormalSpeedMps,
    lastMileWaveReferenceAt: state.waveApproachState.waveReferenceAt,
    lastMileMemoryReady: state.waveApproachState.readiness,
    lastMileMemoryStatus: state.waveApproachState.status,
    lastMileEvidenceStatus: lastMile.available
      ? 'DIRECTIONAL_WAVE_EVIDENCE_READY'
      : 'WAVE_APPROACH_STATE_NOT_READY',
    lastMileWaveActivity: lastMile.activity,
    lastMileNormalAlignment: lastMile.normalAlignment,
    lastMileTangentAlignment: lastMile.tangentAlignment,
    lastMileCoherence: lastMile.coherence,
    lastMileApproach: lastMile.approach,
    lastMileFactor: lastMile.factor,
  };
}

function partRuntime(part, transition, {
  series = baseSeries,
  row = baseRow,
  scoreProfile = profile,
  scoreWeather = weather,
} = {}) {
  const state = readyState(part, transition, series);
  const evaluationState = scoreState(state, row);
  const publicContext = {
    windSpeedMps: scoreWeather.windSpeedMps,
    waveHeightM: scoreWeather.waveHeightM,
    currentSpeedMps: scoreWeather.currentSpeedMps,
    currentAlignment: 1,
    currentVerified: true,
    currentTransition: row.currentTransition,
    currentReferenceAt: state.currentReferenceAt,
    currentMemoryReady: state.currentMemoryReady,
    currentMemoryStatus: state.currentMemoryStatus,
    currentMemoryCoverageHours: state.currentMemoryCoverageHours,
    currentMemoryWindowHours: state.currentMemoryWindowHours,
    waveLastVerifiedAt: state.waveLastVerifiedAt,
    waveMemoryReady: state.waveMemoryReady,
    waveMemoryStatus: state.waveMemoryStatus,
    waveTransition: row.waveTransition,
    lastMileWaveReferenceAt: evaluationState.lastMileWaveReferenceAt,
    lastMileMemoryReady: evaluationState.lastMileMemoryReady,
    lastMileMemoryStatus: evaluationState.lastMileMemoryStatus,
    lastMileTransition: row.lastMileTransition,
  };
  const modes = Object.fromEntries(['waders', 'beach'].map(mode => [
    mode,
    compactIntegratedRavScoreMode(evaluateRavScoreIntegrated({
      mode,
      weather: scoreWeather,
      zone: { onshoreDirectionDeg: part.onshoreDirectionDeg },
    }, { state: evaluationState }), {
      inputCalibrationEligible: integratedInputCalibrationEligible(scoreWeather),
    }),
  ]));
  const publicModes = Object.fromEntries(['waders', 'beach'].map(mode => [
    mode,
    selectPublicRavScoreResult({
      profile: scoreProfile,
      modelResult: modes[mode],
      modelState: {
        currentMemoryReady: state.currentMemoryReady,
        currentMemoryStatus: state.currentMemoryStatus,
        waveMemoryReady: state.waveMemoryReady,
        waveMemoryStatus: state.waveMemoryStatus,
        lastMileMemoryReady: evaluationState.lastMileMemoryReady,
        lastMileMemoryStatus: evaluationState.lastMileMemoryStatus,
      },
      mode,
      context: publicContext,
    }),
  ]));
  return {
    state,
    modes,
    publicModes,
    model: {
      ...binding,
      weights: RAVSCORE_WEIGHTS,
      scoreImpact: 'active-public',
      automaticActivationAllowed: false,
      publicScoreChanged: true,
      referenceAt: REFERENCE_AT,
      currentReferenceAt: state.currentReferenceAt,
      currentTransition: row.currentTransition,
      currentMemoryReady: state.currentMemoryReady,
      currentMemoryStatus: state.currentMemoryStatus,
      currentMemoryCoverageHours: state.currentMemoryCoverageHours,
      currentMemoryWindowHours: state.currentMemoryWindowHours,
      waveLastVerifiedAt: state.waveLastVerifiedAt,
      waveMemoryReady: state.waveMemoryReady,
      waveMemoryStatus: state.waveMemoryStatus,
      lastMileWaveReferenceAt: evaluationState.lastMileWaveReferenceAt,
      lastMileMemoryReady: evaluationState.lastMileMemoryReady,
      lastMileMemoryStatus: evaluationState.lastMileMemoryStatus,
      migrationApplied: false,
      migrationId: null,
      initialStateAccepted: transition === 'continuation',
      initialStateSource: transition === 'cold'
        ? state.lineage.boundedUnknownPositionCount === 0
          ? 'VERIFIED_PRIVATE_48H_COLD_REPLAY'
          : 'BOUNDED_PRIVATE_PARTIAL_HISTORY_COLD_REPLAY'
        : 'INTEGRATED_CONTINUATION',
      currentState: state,
      modes,
    },
  };
}

function zoneMode(runtime, mode, partIds, partMap) {
  const selected = runtime.publicModes[mode];
  const sortedPartIds = [...partIds].sort();
  const winningPartId = sortedPartIds[0];
  const possibleWinningParts = sortedPartIds.map(partId => ({
    partId,
    name: partMap[partId].name,
    score: selected.score,
    scoreBounds: structuredClone(selected.scoreBounds),
  }));
  return {
    available: true,
    status: 'whole-zone',
    score: selected.score,
    scoreQuality: selected.scoreQuality,
    calibrationEligible: selected.calibrationEligible,
    scoreSemantics: selected.scoreSemantics,
    conservativeTailResetApplied: selected.conservativeTailResetApplied,
    scoreBounds: structuredClone(selected.scoreBounds),
    historyCoverageHours: selected.historyCoverageHours,
    historyReasonCodes: structuredClone(selected.historyReasonCodes),
    winningPartId,
    winningPartName: partMap[winningPartId].name,
    winningPartUncertain: selected.scoreQuality === 'HISTORY_INCOMPLETE'
      && possibleWinningParts.length > 1,
    possibleWinningPartCount: possibleWinningParts.length,
    possibleWinningParts,
    scoreSpread: 0,
    comparisonPartCount: partIds.length,
    components: structuredClone(selected.components),
    componentReasons: structuredClone(selected.componentReasons),
    explanation: structuredClone(selected.explanation),
    weather: structuredClone(weather),
    parts: [],
  };
}

function syntheticFull({
  zoneCount,
  partCounts,
  transition = 'continuation',
  historyIncomplete = false,
  currentHistoryIncomplete = false,
  currentDirectMissing = false,
  directMissing = false,
  includeFeggesund = false,
  coldSeriesByPart = null,
}) {
  assert.equal(partCounts.length, zoneCount);
  if (includeFeggesund) assert.equal(partCounts.at(-1), 3);
  const runtimeSeries = currentDirectMissing
    ? currentDirectMissingBaseSeries
    : currentHistoryIncomplete
    ? currentHistoryIncompleteBaseSeries
    : historyIncomplete ? historyIncompleteBaseSeries : baseSeries;
  const runtimeRow = transition === 'cold' ? coldBaseRow
    : currentDirectMissing ? currentDirectMissingBaseRow
      : currentHistoryIncomplete ? currentHistoryIncompleteBaseRow
      : historyIncomplete ? historyIncompleteBaseRow : baseRow;
  const scoreProfile = resolvePublicRavScoreProfile({
    modelCoverageReady: !directMissing && !currentDirectMissing,
    modelMemoryReady: runtimeRow.currentMemoryReady === true
      && runtimeRow.waveMemoryReady === true
      && runtimeRow.lastMileMemoryReady === true,
    modelMigrationReady: true,
  });
  const zones = {};
  const coastalZones = {};
  const parts = {};
  let partNumber = 0;
  for (let zoneNumber = 0; zoneNumber < zoneCount; zoneNumber += 1) {
    const zoneDirectMissing = directMissing && zoneNumber === 0;
    const zoneUnavailable = zoneNumber === 0 && (directMissing || currentDirectMissing);
    const zoneRuntimeSeries = currentDirectMissing && zoneNumber > 0 ? baseSeries : runtimeSeries;
    const zoneSelectedSeries = transition === 'cold' ? coldBaseSeries : zoneRuntimeSeries;
    const zoneRuntimeRow = transition === 'cold' ? coldBaseRow
      : currentDirectMissing && zoneNumber > 0 ? baseRow : runtimeRow;
    const scoreWeather = currentDirectMissing && zoneNumber === 0
      ? {
        ...weather,
        currentSpeedMps: null,
        currentDirectionDeg: null,
        currentProvenance: {
          status: 'unverified',
          reason: 'no-time-specific-verified-water-column',
        },
      }
      : zoneDirectMissing
      ? { ...weather, windSpeedMps: null }
      : weather;
    const zoneId = includeFeggesund && zoneNumber === zoneCount - 1
      ? FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID
      : `synthetic-zone-${zoneNumber + 1}`;
    const partIds = [];
    let firstRuntime = null;
    for (let localPart = 0; localPart < partCounts[zoneNumber]; localPart += 1) {
      partNumber += 1;
      const partId = `synthetic-part-${partNumber}`;
      const part = {
        partId,
        zoneId,
        name: `Synthetic part ${partNumber}`,
        marineCoverage: 'full',
        waterPoint: [8 + partNumber / 10_000, 55 + partNumber / 10_000],
        landPoint: [8.01 + partNumber / 10_000, 55.01 + partNumber / 10_000],
        onshoreDirectionDeg: 90,
        onshoreDirectionSource: 'synthetic-approved',
        flowPoints: {
          current: [8, 55],
          wind: [8.01, 55.01],
          wave: [8.02, 55.02],
          sources: {
            current: 'synthetic-current-grid',
            wind: 'synthetic-wind-grid',
            wave: 'synthetic-wave-grid',
          },
        },
      };
      const localColdSeries = transition === 'cold' ? coldSeriesByPart?.get(partId) : null;
      const runtime = partRuntime(part, transition, {
        series: localColdSeries ?? zoneSelectedSeries,
        row: localColdSeries?.rows.at(-1) ?? zoneRuntimeRow,
        scoreProfile,
        scoreWeather,
      });
      firstRuntime ??= runtime;
      partIds.push(partId);
      parts[partId] = {
        zoneId,
        name: part.name,
        marineCoverage: part.marineCoverage,
        waterPoint: part.waterPoint,
        landPoint: part.landPoint,
        onshoreDirectionDeg: part.onshoreDirectionDeg,
        onshoreDirectionSource: part.onshoreDirectionSource,
        flowPoints: part.flowPoints,
        current: {
          time: REFERENCE_AT,
          weather: structuredClone(scoreWeather),
          waders: runtime.publicModes.waders,
          beach: runtime.publicModes.beach,
        },
        ravScoreModel: runtime.model,
      };
    }
    const hourly = zoneUnavailable
      ? publicForecastOffsets.map(offsetHours => buildIntegratedZoneHourlyProjection({
        rows: partIds.map(partId => ({
          partId,
          name: parts[partId].name,
          scores: [{
            time: time(offsetHours),
            weather: { ...scoreWeather, time: time(offsetHours) },
            waders: parts[partId].current.waders,
            beach: parts[partId].current.beach,
          }],
        })),
        expectedPartCount: partIds.length,
        selectedMode: (scoreRow, mode) => scoreRow[mode],
      })[0])
      : publicForecastOffsets.map(offsetHours => ({
        time: time(offsetHours),
        waders: zoneMode(firstRuntime, 'waders', partIds, parts),
        beach: zoneMode(firstRuntime, 'beach', partIds, parts),
      }));
    coastalZones[zoneId] = {
      expectedPartCount: partIds.length,
      scoredPartCount: partIds.length,
      currentReferenceAt: REFERENCE_AT,
      hourly,
    };
    zones[zoneId] = {
      provider: 'synthetic-dmi',
      providerLabel: 'Synthetic DMI',
      flowPoints: {
        current: [8, 55],
        wind: [8.01, 55.01],
        wave: [8.02, 55.02],
        sources: {
          current: 'synthetic-current-grid',
          wind: 'synthetic-wind-grid',
          wave: 'synthetic-wave-grid',
        },
      },
      sources: { current: { provider: 'synthetic-dmi' } },
      current: {
        windSpeedMps: weather.windSpeedMps,
        waveHeightM: weather.waveHeightM,
        wavePeriodS: weather.wavePeriodS,
        currentSpeedMps: weather.currentSpeedMps,
        currentDirectionDeg: weather.currentDirectionDeg,
      },
      history: {},
      forecast: {
        provider: 'synthetic-dmi',
        providerLabel: 'Synthetic DMI',
        generatedAt: REFERENCE_AT,
        validUntil: time(RAVSCORE_PUBLIC_FORECAST_HOURS - 1),
        hourly: publicForecastOffsets.map(offsetHours => ({
          ...weather,
          time: time(offsetHours),
          currentProvenance: undefined,
        })),
      },
    };
  }
  const scoreAvailability = buildIntegratedPublicScoreAvailability({
    zones: coastalZones,
    referenceAt: REFERENCE_AT,
    zoneNames: new Map(Object.keys(coastalZones).map(zoneId => [
      zoneId,
      `Synthetic zone ${zoneId.split('-').at(-1)}`,
    ])),
  });
  const rollbackBinding = candidateGRollbackModelBinding();
  const candidateRollbackParts = Object.fromEntries(Object.entries(parts)
    .map(([partId, part]) => [partId, {
      ravScoreModel: {
        currentState: candidateStateFor({ ...part, partId }),
      },
    }]));
  const feggesundPartIds = Object.entries(parts)
    .filter(([, part]) => part.zoneId === FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID)
    .map(([partId]) => partId);
  const waveInputProofs = includeFeggesund ? {
    feggesund: buildFeggesundWaveCoverageProof({
      forecastStartAt: REFERENCE_AT,
      forecastHours: RAVSCORE_PUBLIC_FORECAST_HOURS,
      partIds: feggesundPartIds,
      entries: feggesundPartIds.flatMap(partId => publicForecastOffsets
        .map(offsetHours => buildFeggesundWaveInputProofEntry({
          partId,
          time: time(offsetHours),
          hour: {
            waveHeightM: weather.waveHeightM,
            wavePeriodS: weather.wavePeriodS,
            waveDirectionDeg: weather.waveDirectionDeg,
            waveInputSource: 'DIRECT_OFFICIAL',
            waveInputNoticeId: null,
            waveProvenance: {
              status: 'verified',
              provider: 'dmi',
              collection: 'wam_dw',
              component: 'wave',
            },
          },
        }))),
    }),
  } : null;
  return {
    datasetId: `synthetic-integrated-${zoneCount}-${partNumber}`,
    generatedAt: REFERENCE_AT,
    productionReferenceAt: REFERENCE_AT,
    zones,
    ravScoreCandidateGRollback: {
      schemaVersion: '1.0.0',
      kind: 'PRIVATE_CANDIDATE_G_OPERATIONAL_ROLLBACK_RUNTIME',
      privacyClass: 'PRIVATE_PRODUCTION_RUNTIME',
      sourceModelBinding: binding,
      rollbackModelBinding: rollbackBinding,
      rollbackId: CANDIDATE_G_OPERATIONAL_ROLLBACK_ID,
      automaticActivationAllowed: false,
      publicDuringNormalOperation: false,
      runtime: {
        schemaVersion: 1,
        enabled: true,
        generatedAt: REFERENCE_AT,
        modelBinding: rollbackBinding,
        expectedPartCount: partNumber,
        scoredPartCount: partNumber,
        scoreProfile: {
          modelCoverageReady: true,
          modelMemoryReady: true,
          modelMigrationReady: true,
        },
        parts: candidateRollbackParts,
      },
    },
    coastalParts: {
      schemaVersion: 1,
      enabled: true,
      datasetVersion: 'synthetic',
      sourceRunId: 'synthetic',
      generatedAt: REFERENCE_AT,
      modelBinding: binding,
      evidenceTrust: ravScoreVerifiedEvidenceTrust(),
      scoreProfile,
      scoreAvailability,
      ...(waveInputProofs ? { waveInputProofs } : {}),
      expectedPartCount: partNumber,
      scoredPartCount: partNumber,
      parts,
      zones: coastalZones,
    },
  };
}

function withCandidateGMeasuredWarmup(source, { clone = true } = {}) {
  const full = clone ? structuredClone(source) : source;
  const candidateBinding = candidateGRollbackModelBinding();
  delete full.ravScoreCandidateGRollback;
  const warmupParts = Object.fromEntries(Object.entries(full.coastalParts.parts)
    .map(([partId, part]) => [partId, {
      ravScoreModel: {
        currentState: candidateWarmupStateFor({ ...part, partId }),
      },
    }]));
  full.ravScoreCandidateGWarmup = {
    schemaVersion: '1.0.0',
    kind: 'PRIVATE_CANDIDATE_G_MEASURED_WARMUP_RUNTIME',
    privacyClass: 'PRIVATE_PRODUCTION_RUNTIME',
    status: 'BUILDING_MEASURED_ONLY',
    evidencePolicy: 'MEASURED_ONLY',
    syntheticHistoryAllowed: false,
    sourceModelBinding: binding,
    candidateModelBinding: candidateBinding,
    automaticActivationAllowed: false,
    publicDuringNormalOperation: false,
    runtime: {
      schemaVersion: 1,
      enabled: true,
      status: 'BUILDING_MEASURED_ONLY',
      generatedAt: full.productionReferenceAt,
      modelBinding: candidateBinding,
      expectedPartCount: Object.keys(warmupParts).length,
      measuredPartCount: Object.keys(warmupParts).length,
      parts: warmupParts,
    },
  };
  return full;
}

function unitAuditManifest(full, startup, startupText, details, detailsText) {
  const startupSha256 = sha256Text(startupText);
  const detailsSha256 = sha256Text(detailsText);
  return {
    schemaVersion: 4,
    datasetId: full.datasetId,
    generatedAt: full.generatedAt,
    productionReferenceAt: full.productionReferenceAt,
    zoneCount: Object.keys(full.zones).length,
    coastalPartCount: Object.keys(full.coastalParts.parts).length,
    ravScoreEvidenceTrust: structuredClone(full.coastalParts.evidenceTrust),
    ravScoreProfile: structuredClone(full.coastalParts.scoreProfile),
    publicConditionsSha256: startupSha256,
    publicConditionsBytes: Buffer.byteLength(startupText),
    publicConditionDetailsSha256: detailsSha256,
    publicConditionDetailsBytes: Buffer.byteLength(detailsText),
    ravScoreRuntime: {
      schemaVersion: startup.ravScoreRuntime.schemaVersion,
      modelBinding: structuredClone(startup.ravScoreRuntime.modelBinding),
      startup: {
        kind: startup.ravScoreRuntime.kind,
        payloadBodySha256: startup.ravScoreRuntime.payloadBodySha256,
        fileSha256: startupSha256,
        bytes: Buffer.byteLength(startupText),
      },
      details: {
        kind: details.ravScoreRuntime.kind,
        payloadBodySha256: details.ravScoreRuntime.payloadBodySha256,
        fileSha256: detailsSha256,
        bytes: Buffer.byteLength(detailsText),
      },
    },
    complete: true,
  };
}

function publicPackage(full) {
  const startup = buildPublicConditions(full);
  const details = buildPublicConditionDetails(full);
  const startupText = compactJson(startup);
  const detailsText = compactJson(details);
  const coastalPartsText = '{}\n';
  const zoneRegistryText = compactJson({
    type: 'FeatureCollection',
    features: Object.keys(full.zones).map(id => ({
      type: 'Feature', properties: { id, zoneStatus: 'active' }, geometry: null,
    })),
  });
  const productionCoverage = Object.keys(full.zones).length === 210
    && Object.keys(full.coastalParts.parts).length === 673;
  return {
    startup,
    startupText,
    details,
    detailsText,
    coastalPartsText,
    zoneRegistryText,
    manifest: productionCoverage
      ? buildPublicManifest(full, startupText, detailsText, coastalPartsText, zoneRegistryText)
      : unitAuditManifest(full, startup, startupText, details, detailsText),
  };
}

function audit(full, package_, expectedZoneCount, expectedPartCount) {
  return auditIntegratedRavScorePublicRuntime(full, {
    ...package_,
    expectedZoneCount,
    expectedPartCount,
  });
}

function assertColdReplayProvenanceCohort() {
  const partialSeries = buildIntegratedRavScoreStateSeries(
    baseSamples.slice(-49).map(sample => sample.time === time(-48)
      ? { ...sample, waveDirectionDeg: null } : sample),
    {
      samplingContextKey: 'sha256:' + '0'.repeat(64), onshoreDirectionDeg: 90,
      coldReplayBootstrap: {
        ...exactColdReplayProof, completeCausalPositionCount: 47,
        boundedUnknownPositionCount: 1,
        historyTransition: RAVSCORE_RECOVERY_POLICY.unknownHistoryTransition,
      },
    },
  );
  assert.equal(coldBaseSeries.initialStateSource, 'VERIFIED_PRIVATE_48H_COLD_REPLAY');
  assert.equal(partialSeries.initialStateSource, 'BOUNDED_PRIVATE_PARTIAL_HISTORY_COLD_REPLAY');
  assert.equal(coldBaseSeries.continuationState.lineage.completeCausalPositionCount, 48);
  assert.equal(partialSeries.continuationState.lineage.completeCausalPositionCount, 47);
  assert.equal(partialSeries.continuationState.lineage.boundedUnknownPositionCount, 1);
  const build = entries => syntheticFull({ zoneCount: 2, partCounts: [1, 1],
    transition: 'cold', coldSeriesByPart: new Map(entries) });
  const inspect = full => {
    const before = compactJson(full), report = audit(full, publicPackage(full), 2, 2);
    assert.equal(compactJson(full), before, 'Audit must not mutate state, labels or numerical data');
    return report;
  };
  for (const [label, entries] of [
    ['both-full', []],
    ['both-partial', [['synthetic-part-1', partialSeries], ['synthetic-part-2', partialSeries]]],
    ['same-cold-provenance-different-completeness', [['synthetic-part-2', partialSeries]]],
  ]) {
    const full = build(entries), report = inspect(full);
    assert.deepEqual(report.errors, [], label);
    assert.equal(report.status, 'passed');
    assert.equal(report.continuation.coldReplayStateCount, 2);
    assert.equal(report.continuation.migratedStateCount, 0);
    assert.equal(report.continuation.continuedStateCount, 0);
    assert.equal(report.coverage.stateReplayCount, 2);
    assert.equal(report.coverage.reconstructedModeCount, 4);
  }
  const bothMixedErrors = ['MIXED_STATE_LINEAGE_COHORT', 'MIXED_STATE_TRANSITION_COHORT'];
  const mutations = [
    ['other-target', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.currentState.lineage.targetReferenceAt = time(-1); }, bothMixedErrors],
    ['all-same-wrong-target', full => { for (const part of Object.values(full.coastalParts.parts)) part.ravScoreModel.currentState.lineage.targetReferenceAt = time(-1); }, ['PART_COLD_REPLAY_METADATA_INVALID']],
    ['false-full-label', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.initialStateSource = 'VERIFIED_PRIVATE_48H_COLD_REPLAY'; }, ['PART_COLD_REPLAY_METADATA_INVALID']],
    ['false-partial-label', full => { full.coastalParts.parts['synthetic-part-1'].ravScoreModel.initialStateSource = 'BOUNDED_PRIVATE_PARTIAL_HISTORY_COLD_REPLAY'; }, ['PART_COLD_REPLAY_METADATA_INVALID']],
    ['unknown-label', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.initialStateSource = 'UNKNOWN_COLD_REPLAY'; }, ['PART_STATE_TRANSITION_AMBIGUOUS']],
    ['missing-label', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.initialStateSource = 'MISSING'; }, ['PART_STATE_TRANSITION_AMBIGUOUS']],
    ['empty-label', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.initialStateSource = 'EMPTY'; }, ['PART_STATE_TRANSITION_AMBIGUOUS']],
    ['other-recovery', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.currentState.lineage.recoveryId = 'forged-recovery'; }, ['STATE_LINEAGE_MISSING_OR_AMBIGUOUS', 'STATE_REPLAY_FAILED']],
    ['other-source', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.currentState.lineage.source = 'forged-source'; }, ['STATE_LINEAGE_MISSING_OR_AMBIGUOUS', 'STATE_REPLAY_FAILED']],
    ['other-expected-count', full => { full.coastalParts.parts['synthetic-part-2'].ravScoreModel.currentState.lineage.expectedCausalPositionCount = 47; }, ['STATE_LINEAGE_MISSING_OR_AMBIGUOUS', 'STATE_REPLAY_FAILED']],
    ['mixed-continuation', full => {
      const model = full.coastalParts.parts['synthetic-part-2'].ravScoreModel;
      const continued = buildIntegratedRavScoreStateSeries([], {
        initialState: model.currentState, samplingContextKey: model.currentState.samplingContextKey,
      });
      assert.equal(continued.initialStateAccepted, true);
      assert.deepEqual(continued.continuationState, model.currentState);
      model.initialStateAccepted = continued.initialStateAccepted;
      model.initialStateSource = continued.initialStateSource;
    }, bothMixedErrors],
    ['mixed-migration', full => {
      const part = full.coastalParts.parts['synthetic-part-2'], model = part.ravScoreModel;
      model.migrationApplied = true; model.migrationId = RAVSCORE_MIGRATION_ID;
      model.initialStateSource = 'CANDIDATE_G_SCHEMA2_MIGRATION';
      model.currentState.lineage = readyState({ ...part, partId: 'synthetic-part-2' }, 'continuation').lineage;
    }, bothMixedErrors],
  ];
  for (const [label, mutate, required] of mutations) {
    const full = build([['synthetic-part-2', partialSeries]]); mutate(full);
    const report = inspect(full); assert.equal(report.status, 'failed', label);
    for (const code of required) assert(report.errors.includes(code), label + ': ' + code);
  }
  assert.throws(() => buildIntegratedRavScoreStateSeries(baseSamples.slice(-49), {
    samplingContextKey: 'sha256:' + '0'.repeat(64), onshoreDirectionDeg: 90,
    coldReplayBootstrap: { ...exactColdReplayProof, completeCausalPositionCount: 47,
      boundedUnknownPositionCount: 1, historyTransition: RAVSCORE_RECOVERY_POLICY.unknownHistoryTransition },
  }), /causal-position proof is invalid/, 'A false partial proof cannot replace complete real rows');
  console.log(JSON.stringify({ status: 'PASS', contract: 'same cold provenance; truthful local48/0 and47/1',
    positive: 3, negative: mutations.length + 1, originalLabelsPreserved: true,
    numericalAndLineageInputsUnchanged: true, actualAuditorAndStateBuilders: true, realNetwork: 0 }));
}
if (!process.argv.includes('--lf7-only')) {
assertColdReplayProvenanceCohort();
let national = syntheticFull({
  zoneCount: 210,
  partCounts: Array.from({ length: 210 }, (_, index) => index < 43 ? 4 : 3),
  includeFeggesund: true,
});
assert.equal(Object.keys(national.coastalParts.parts).length, 673);
let nationalPackage = publicPackage(national);
// The normal integrated audit runs on the raw logical details while the Pages
// manifest also binds the separately verified physical archive descriptor.
const nationalBulkSha256 = 'a'.repeat(64);
const archivedNationalManifest = {
  ...nationalPackage.manifest,
  detailDelivery: { schemaVersion: 1 },
  publicConditionDetailsArchive: {
    kind: 'gzip-single-v1',
    path: './public-condition-details-' + nationalBulkSha256 + '.json.gz',
    bytes: 1024,
    sha256: nationalBulkSha256,
  },
};
let nationalReport = audit(national, { ...nationalPackage, manifest: archivedNationalManifest }, 210, 673);
assert.deepEqual(nationalReport.errors, []);
assert.equal(nationalReport.status, 'passed');
assert.equal(nationalReport.productionReferenceAt, REFERENCE_AT);
assert.equal(nationalReport.coverage.zoneCount, 210);
assert.equal(nationalReport.coverage.partCount, 673);
assert.equal(nationalReport.coverage.publicForecastHours, RAVSCORE_PUBLIC_FORECAST_HOURS);
assert.equal(nationalReport.coverage.expectedZoneModeCount,
  210 * RAVSCORE_PUBLIC_FORECAST_HOURS * 2);
assert.equal(nationalReport.coverage.stateReplayCount, 673);
assert.equal(nationalReport.coverage.reconstructedModeCount, 1_346);
assert.equal(nationalReport.coverage.zoneModeCount,
  210 * RAVSCORE_PUBLIC_FORECAST_HOURS * 2);
assert.deepEqual(
  {
    targetPartCount: nationalReport.coverage.feggesundWave.targetPartCount,
    forecastHours: nationalReport.coverage.feggesundWave.forecastHours,
    expectedEntries: nationalReport.coverage.feggesundWave.expectedEntries,
    acceptedEntries: nationalReport.coverage.feggesundWave.acceptedEntries,
    directEntries: nationalReport.coverage.feggesundWave.directEntries,
    proxyEntries: nationalReport.coverage.feggesundWave.proxyEntries,
    missingEntries: nationalReport.coverage.feggesundWave.missingEntries,
  },
  {
    targetPartCount: 3,
    forecastHours: 118,
    expectedEntries: 354,
    acceptedEntries: 354,
    directEntries: 354,
    proxyEntries: 0,
    missingEntries: 0,
  },
  'the national audit must account for every Feggesund part and forecast hour',
);
assert.match(nationalReport.coverage.feggesundWave.policySha256, /^[0-9a-f]{64}$/);
assert.match(nationalReport.coverage.feggesundWave.coverageSha256, /^[0-9a-f]{64}$/);
for (const publicDestination of [
  nationalPackage.startupText,
  nationalPackage.detailsText,
  nationalPackage.coastalPartsText,
  JSON.stringify(nationalPackage.manifest),
]) {
  assert.doesNotMatch(
    publicDestination.toLowerCase(),
    /waveinputproofs|feggesundneighborwavesource|sourceevidencesha256/,
    'the private Feggesund proof chain must not enter public payloads',
  );
}
// Both ledger cases run the same auditor and all 354 Feggesund entries.
const feggesund = syntheticFull({ zoneCount: 1, partCounts: [3], includeFeggesund: true });
const feggesundPackage = publicPackage(feggesund);
const savedFeggesundProof = feggesund.coastalParts.waveInputProofs.feggesund;
delete feggesund.coastalParts.waveInputProofs;
assert.ok(audit(feggesund, feggesundPackage, 1, 3).errors
  .includes('FEGGESUND_WAVE_COVERAGE_INCOMPLETE'),
'the runtime must reject a Feggesund zone without its exact proof ledger');
feggesund.coastalParts.waveInputProofs = { feggesund: savedFeggesundProof };
const missingProofEntry = buildFeggesundWaveInputProofEntry({
  partId: savedFeggesundProof.entries[0].partId,
  time: savedFeggesundProof.entries[0].time,
  hour: {
    waveHeightM: null,
    wavePeriodS: null,
    waveDirectionDeg: null,
    waveInputSource: null,
    waveInputNoticeId: null,
    waveProvenance: {
      status: 'unverified',
      reason: 'no-exact-authorized-wave-source',
    },
  },
});
const oneMissingFeggesundHour = {
  ...feggesund,
  coastalParts: {
    ...feggesund.coastalParts,
    waveInputProofs: {
      feggesund: buildFeggesundWaveCoverageProof({
        forecastStartAt: savedFeggesundProof.forecastStartAt,
        forecastHours: savedFeggesundProof.forecastHours,
        partIds: savedFeggesundProof.partIds,
        entries: savedFeggesundProof.entries.map((entry, index) =>
          index === 0 ? missingProofEntry : entry),
      }),
    },
  },
};
const oneMissingFeggesundHourReport = audit(
  oneMissingFeggesundHour,
  feggesundPackage,
  1,
  3,
);
assert.equal(
  oneMissingFeggesundHourReport.errors.includes('FEGGESUND_WAVE_COVERAGE_INCOMPLETE'),
  false,
  'an honestly materialized local MISSING Feggesund hour must satisfy the coverage-ledger check',
);
assert.deepEqual(
  {
    acceptedEntries: oneMissingFeggesundHourReport.coverage.feggesundWave.acceptedEntries,
    missingEntries: oneMissingFeggesundHourReport.coverage.feggesundWave.missingEntries,
  },
  { acceptedEntries: 353, missingEntries: 1 },
  'the final audit must preserve exact local Feggesund coverage accounting',
);
assert.equal(nationalReport.continuation.continuedStateCount, 673);
assert.equal(nationalReport.continuation.uniqueSamplingContextCount, 673);
assert.deepEqual(nationalReport.history, {
  allCurrentScoresFullHistory: true,
  currentFullHistoryModeCount: 420,
  currentHistoryIncompleteModeCount: 0,
  currentUnavailableModeCount: 0,
});
assert.equal(nationalReport.rollback.status, 'READY');
assert.equal(nationalReport.rollback.activationReady, true);
assert.equal(nationalReport.rollback.readyPartCount, 673);
assert.equal(nationalReport.rollback.evidenceLimitExceededPartCount, 0);
assert.equal(nationalReport.rollback.reconstructionFailurePartCount, 0);
assert.equal(nationalReport.rollback.stateContractMismatchPartCount, 0);
assert.equal(nationalReport.rollback.oracleMismatchPartCount, 0);
assert.ok(nationalReport.payload.startupBytes < nationalReport.payload.detailsBytes);

let nationalWarmup = withCandidateGMeasuredWarmup(national, { clone: false });
let nationalWarmupReport = audit(nationalWarmup, nationalPackage, 210, 673);
assert.deepEqual(nationalWarmupReport.errors, []);
assert.equal(nationalWarmupReport.status, 'passed');
assert.equal(nationalWarmupReport.rollback.status, 'BUILDING_MEASURED_ONLY');
assert.equal(nationalWarmupReport.rollback.activationReady, false);
assert.equal(nationalWarmupReport.rollback.companionPresent, false);
assert.equal(nationalWarmupReport.rollback.warmupPresent, true);
assert.equal(nationalWarmupReport.rollback.runtimePartCount, 673);
assert.equal(nationalWarmupReport.rollback.readyPartCount, 0);
assert.equal(nationalWarmupReport.rollback.stateContractMismatchPartCount, 0);
assert.equal(nationalWarmupReport.rollback.oracleMismatchPartCount, 0);
nationalReport = null;
nationalWarmupReport = null;
nationalPackage = null;
nationalWarmup = null;
national = null;

// A previously admitted Open-Meteo hour can still affect this H0 after the
// latest direct current becomes native. Its numeric score is unchanged, and
// the normal release auditor must accept the extra calibration restriction.
const retainedFixture = syntheticFull({ zoneCount: 1, partCounts: [1] });
const retainedPartId = 'synthetic-part-1';
const retainedPart = retainedFixture.coastalParts.parts[retainedPartId];
retainedFixture.openMeteoCurrentHistoryCalibration = {
  schemaVersion: 1, kind: 'PRIVATE_OPEN_METEO_CURRENT_HISTORY_CALIBRATION', referenceAt: REFERENCE_AT,
  legacyUnknownUntil: null,
  parts: { [retainedPartId]: { samplingContextKey: ravScoreSamplingContextKey({ ...retainedPart, partId: retainedPartId }), lastOpenMeteoAt: time(-47) } },
};
for (const mode of ['beach','waders']) {
  retainedPart.ravScoreModel.modes[mode].calibrationEligible = false;
  retainedPart.current[mode].calibrationEligible = false;
  retainedFixture.coastalParts.zones['synthetic-zone-1'].hourly[0][mode].calibrationEligible = false;
}
const retainedFixturePackage = publicPackage(retainedFixture);
const retainedFixtureAudit = audit(retainedFixture, retainedFixturePackage, 1, 1);
assert.equal(retainedFixtureAudit.status, 'passed', JSON.stringify(retainedFixtureAudit.errors));
assert.equal(Object.hasOwn(retainedFixturePackage.startup, 'openMeteoCurrentHistoryCalibration'), false);
assert.equal(Object.hasOwn(retainedFixturePackage.details, 'openMeteoCurrentHistoryCalibration'), false);
retainedPart.ravScoreModel.modes.beach.calibrationEligible = true;
assert.equal(audit(retainedFixture, publicPackage(retainedFixture), 1, 1).status, 'failed');

const small = syntheticFull({ zoneCount: 1, partCounts: [1] });
assert.throws(
  () => buildPublicManifest(
    small,
    compactJson(buildPublicConditions(small)),
    compactJson(buildPublicConditionDetails(small)),
    '{}\n',
    compactJson({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        properties: { id: 'synthetic-zone-1', zoneStatus: 'active' },
        geometry: null,
      }],
    }),
  ),
  /complete 210\/673 package/,
  'the production manifest builder must reject a partial unit fixture',
);
small.zones['synthetic-zone-1'].history = {
  maxWave24hM: 1.4,
  hoursSinceHighEnergy: 7,
  mobilisationPotential: 88,
  nearshorePotential: 77,
  eventPhase: 'legacy-shadow-phase',
  inboundCurrentMomentum: 66,
};
for (const result of [
  small.coastalParts.parts['synthetic-part-1'].current.waders,
  small.coastalParts.parts['synthetic-part-1'].current.beach,
  small.coastalParts.zones['synthetic-zone-1'].hourly[0].waders,
  small.coastalParts.zones['synthetic-zone-1'].hourly[0].beach,
]) {
  result.explanation.transportEvent = {
    stateExplanation:'legacy Candidate G state explanation',
  };
  result.explanation.transportDiagnostics.coastTransportExplanation = {
    summary:'legacy Candidate G coast explanation',
    items:[{ id:'legacy', name:'legacy', text:'legacy', selected:true }],
  };
}
const smallPackage = publicPackage(small);
const smallReport = audit(small, smallPackage, 1, 1);
assert.equal(smallReport.status, 'passed');
assert.deepEqual(smallReport.coverage.feggesundWave, {
  targetPartCount: 0,
  forecastHours: 0,
  expectedEntries: 0,
  acceptedEntries: 0,
  directEntries: 0,
  proxyEntries: 0,
  missingEntries: 0,
  policySha256: null,
  coverageSha256: null,
}, 'small fixtures without Feggesund must not require a national proof ledger');
const publicProofLeak = structuredClone(smallPackage);
publicProofLeak.manifest.waveInputProofs = { forbidden: true };
assert.ok(audit(small, publicProofLeak, 1, 1).errors
  .includes('PUBLIC_FEGGESUND_PRIVATE_PROOF_PRESENT'),
'any private Feggesund proof marker in a public destination must fail closed');

const historyIncompleteSmall = syntheticFull({
  zoneCount: 1,
  partCounts: [1],
  historyIncomplete: true,
});
const historyIncompleteCurrent = historyIncompleteSmall.coastalParts
  .zones['synthetic-zone-1'].hourly[0];
for (const mode of ['waders', 'beach']) {
  assert.equal(historyIncompleteCurrent[mode].available, true);
  assert.equal(historyIncompleteCurrent[mode].scoreQuality, 'HISTORY_INCOMPLETE');
  assert.equal(historyIncompleteCurrent[mode].calibrationEligible, false);
  assert.equal(historyIncompleteCurrent[mode].historyCoverageHours, 48,
    'wave/last-mile history can be incomplete even with a complete current window');
  assert.ok(historyIncompleteCurrent[mode].historyReasonCodes
    .includes('LAST_MILE_HISTORY_INCOMPLETE'));
}
assert.equal(historyIncompleteSmall.coastalParts.scoreProfile.modelMemoryReady, true,
  'historical score bounds and the point-memory readiness flag are independent facts');
assert.equal(historyIncompleteSmall.coastalParts.scoreAvailability.historyIncompleteModeCount, 2);
const historyIncompletePackage = publicPackage(historyIncompleteSmall);
const historyIncompleteReport = audit(
  historyIncompleteSmall,
  historyIncompletePackage,
  1,
  1,
);
assert.deepEqual(historyIncompleteReport.errors, [],
  'canonical wave/last-mile HISTORY_INCOMPLETE must pass without weakening rollback');
assert.deepEqual(historyIncompleteReport.history, {
  allCurrentScoresFullHistory: false,
  currentFullHistoryModeCount: 0,
  currentHistoryIncompleteModeCount: 2,
  currentUnavailableModeCount: 0,
});
assert.equal(historyIncompleteReport.rollback.activationReady, true);
assert.equal(historyIncompleteReport.rollback.readyPartCount, 1);

const directMissingSmall = syntheticFull({
  zoneCount: 2,
  partCounts: [1, 1],
  directMissing: true,
});
const directMissingPackage = publicPackage(directMissingSmall);
const directMissingReport = audit(directMissingSmall, directMissingPackage, 2, 2);
assert.deepEqual(directMissingReport.errors, [],
  'Et reelt manglende direkte H0-input skal være lokalt UNAVAILABLE uden nationalt stop.');
assert.equal(directMissingReport.history.currentUnavailableModeCount, 2);
assert.equal(directMissingReport.coverage.unavailableZoneModeCount,
  RAVSCORE_PUBLIC_FORECAST_HOURS * 2);
for (const mode of ['waders', 'beach']) {
  assert.ok(directMissingPackage.startup.nationalForecast.modes[mode]
    .every(day => day.rows.length === 1
      && day.rows[0].zoneId === 'synthetic-zone-2'),
  'En lokalt utilgængelig zone skal udelades, mens den aktive zone fortsat rangeres.');
}
assert.equal(directMissingSmall.coastalParts.scoreProfile.modelCoverageReady, false);
assert.deepEqual(directMissingSmall.coastalParts.scoreProfile.advisories,
  ['LOCAL_MODEL_COVERAGE_INCOMPLETE']);

const partialPartMissing = syntheticFull({ zoneCount: 1, partCounts: [2] });
const onePartMissing = syntheticFull({ zoneCount: 1, partCounts: [1], directMissing: true });
partialPartMissing.coastalParts.parts['synthetic-part-1'] = structuredClone(
  onePartMissing.coastalParts.parts['synthetic-part-1'],
);
partialPartMissing.coastalParts.scoreProfile = structuredClone(
  onePartMissing.coastalParts.scoreProfile,
);
partialPartMissing.coastalParts.zones['synthetic-zone-1'].hourly = publicForecastOffsets
  .map(offsetHours => buildIntegratedZoneHourlyProjection({
    rows: ['synthetic-part-1', 'synthetic-part-2'].map(partId => ({
      partId,
      name: partialPartMissing.coastalParts.parts[partId].name,
      scores: [{
        time: time(offsetHours),
        weather: {
          ...partialPartMissing.coastalParts.parts[partId].current.weather,
          time: time(offsetHours),
          waveInputSource: 'DIRECT_OFFICIAL',
          waveInputUncertainty: 'LOW',
          waveInputNoticeId: null,
        },
        waders: partialPartMissing.coastalParts.parts[partId].current.waders,
        beach: partialPartMissing.coastalParts.parts[partId].current.beach,
      }],
    })),
    expectedPartCount: 2,
    selectedMode: (scoreRow, mode) => scoreRow[mode],
  })[0]);
partialPartMissing.coastalParts.scoreAvailability = buildIntegratedPublicScoreAvailability({
  zones: partialPartMissing.coastalParts.zones,
  referenceAt: REFERENCE_AT,
  zoneNames: new Map([['synthetic-zone-1', 'Synthetic zone 1']]),
});
const partialPartMissingPackage = publicPackage(partialPartMissing);
const partialPartMissingReport = audit(
  partialPartMissing,
  partialPartMissingPackage,
  1,
  2,
);
assert.deepEqual(partialPartMissingReport.errors, [],
  'En fler-kystdelszone skal forblive brugbar, når én lokal del mangler gyldigt input.');
assert.equal(partialPartMissingReport.history.currentUnavailableModeCount, 0);
assert.equal(partialPartMissing.coastalParts.scoreProfile.modelCoverageReady, false);
assert.deepEqual(partialPartMissing.coastalParts.scoreProfile.advisories,
  ['LOCAL_MODEL_COVERAGE_INCOMPLETE']);

const allDirectMissing = syntheticFull({
  zoneCount: 1,
  partCounts: [1],
  directMissing: true,
});
const allDirectMissingPackage = publicPackage(allDirectMissing);
assert.deepEqual(audit(allDirectMissing, allDirectMissingPackage, 1, 1).errors, [],
  'Et helt lokalt UNAVAILABLE startøjeblik skal bevare en kompakt kystdels-identitet.');
assert.deepEqual(
  Object.keys(allDirectMissingPackage.startup.coastalParts.parts),
  ['synthetic-part-1'],
);

const currentDirectMissingSmall = syntheticFull({
  zoneCount: 2,
  partCounts: [1, 1],
  currentDirectMissing: true,
});
const currentDirectMissingPackage = publicPackage(currentDirectMissingSmall);
const currentDirectMissingReport = audit(
  currentDirectMissingSmall,
  currentDirectMissingPackage,
  2,
  2,
);
assert.deepEqual(currentDirectMissingReport.errors, [],
  'Et ægte manglende H0-current skal være lokalt UNAVAILABLE uden falsk auditstop.');
assert.equal(currentDirectMissingReport.history.currentUnavailableModeCount, 2);
assert.equal(currentDirectMissingSmall.coastalParts.scoreProfile.modelCoverageReady, false);
assert.equal(currentDirectMissingSmall.coastalParts.scoreProfile.modelMemoryReady, false);
assert.deepEqual(currentDirectMissingSmall.coastalParts.scoreProfile.advisories, [
  'LOCAL_MODEL_COVERAGE_INCOMPLETE',
  'LOCAL_MODEL_MEMORY_INCOMPLETE',
]);

const currentHistoryIncompleteSmall = syntheticFull({
  zoneCount: 1,
  partCounts: [1],
  currentHistoryIncomplete: true,
});
const currentHistoryIncompletePackage = publicPackage(currentHistoryIncompleteSmall);
assert.deepEqual(
  audit(currentHistoryIncompleteSmall, currentHistoryIncompletePackage, 1, 1).errors,
  [],
  'Aktuel verificeret strøm skal kunne rekonstrueres selv med et ældre historikhul.',
);

const mismatchedHistorySummary = structuredClone(historyIncompleteSmall);
mismatchedHistorySummary.coastalParts.scoreAvailability.historyIncompleteModeCount = 1;
assert.ok(audit(
  mismatchedHistorySummary,
  historyIncompletePackage,
  1,
  1,
).errors.includes('PUBLIC_CURRENT_HISTORY_QUALITY_INVALID'),
'a declared history summary must match every reconstructed current mode');

const falseFullHistoryProfile = structuredClone(historyIncompleteSmall);
falseFullHistoryProfile.coastalParts.scoreProfile.modelMemoryReady = false;
falseFullHistoryProfile.coastalParts.scoreProfile.advisories = [
  'LOCAL_MODEL_MEMORY_INCOMPLETE',
];
assert.ok(audit(
  falseFullHistoryProfile,
  historyIncompletePackage,
  1,
  1,
).errors.includes('PUBLIC_PROFILE_MEMORY_MISMATCH'),
'modelMemoryReady=false must not contradict independently READY point memory');

for (const [label, mutate] of [
  ['numeric-string score', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.score = '68'; }],
  ['numeric-string spread', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.scoreSpread = '0'; }],
  ['boolean comparison count', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.comparisonPartCount = true; }],
  ['array valid count', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.validPartCount = [1]; }],
  ['object expected count', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.expectedPartCount = { value:1 }; }],
  ['string huntability component', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.components.huntability = '70'; }],
  ['boolean transport component', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.components.transport = true; }],
  ['array mobilisation component', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.components.release = [60]; }],
  ['string weather', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.weather.windSpeedMps = '7.2'; }],
  ['boolean weather', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.weather.waveHeightM = false; }],
  ['array weather', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.weather.wavePeriodS = [8]; }],
  ['object weather', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.weather.currentSpeedMps = { value:0.1 }; }],
  ['short full-history coverage', full => { full.coastalParts.zones['synthetic-zone-1'].hourly[0].waders.historyCoverageHours = 47; }],
]) {
  const poisonedProducerInput = structuredClone(small);
  mutate(poisonedProducerInput);
  assert.throws(
    () => publicPackage(poisonedProducerInput),
    /strict|finite number|safe integer|in range|complete history window/,
    `public producer must reject ${label} before artifact creation`);
}
for (const malformed of ['1', true, [1]]) {
  const poisonedRootCount = structuredClone(small);
  poisonedRootCount.coastalParts.expectedPartCount = malformed;
  assert.throws(() => publicPackage(poisonedRootCount), /strict non-negative safe integer/,
    `public manifest must reject expectedPartCount=${JSON.stringify(malformed)}`);
}
for (const malformed of ['true', 1, [true]]) {
  const poisonedAvailability = structuredClone(small);
  poisonedAvailability.coastalParts.scoreAvailability.allZonesActive = malformed;
  assert.throws(() => publicPackage(poisonedAvailability),
    /exact boolean|inexact integrated availability contract/,
    `public producer must reject allZonesActive=${JSON.stringify(malformed)}`);
}
for (const [label, mutate] of [
  ['rawScore string', explanation => { explanation.rawScore = '68'; }],
  ['roundedScore boolean', explanation => { explanation.roundedScore = true; }],
  ['finalScore array', explanation => { explanation.finalScore = [68]; }],
  ['weight string', explanation => { explanation.weights.huntability = '0.2'; }],
  ['contribution boolean', explanation => { explanation.contributions.transport = true; }],
  ['contribution array', explanation => { explanation.contributions.release = [20]; }],
  ['alignment string', explanation => { explanation.transportDiagnostics.currentAlignment = '0.5'; }],
  ['supply boolean', explanation => { explanation.transportDiagnostics.supplyPotential = true; }],
  ['transport array', explanation => { explanation.transportDiagnostics.transportPotential = [70]; }],
  ['coverage string', explanation => { explanation.transportDiagnostics.currentMemoryCoverageHours = '48'; }],
  ['mobilisation string', explanation => { explanation.mobilisationDiagnostics.mobilisationPotential = '60'; }],
  ['water score string', explanation => { explanation.waterLevelContext.scoreEffectPoints = '0'; }],
]) {
  const poisonedExplanation = structuredClone(small);
  mutate(poisonedExplanation.coastalParts.zones['synthetic-zone-1'].hourly[0]
    .waders.explanation);
  assert.throws(() => publicPackage(poisonedExplanation), /strict|finite number|safe integer|in range|exact boolean/,
    `public producer must reject explanation ${label}`);
}

for (const [label, malformed] of [
  ['numeric string', '1'],
  ['boolean', true],
  ['single-item array', [1]],
]) {
  for (const [fieldLabel, expectedError, mutate] of [
    ['root expected part count', 'EXPECTED_PART_COUNT_MISMATCH', full => {
      full.coastalParts.expectedPartCount = structuredClone(malformed);
    }],
    ['root scored part count', 'SCORED_PART_COUNT_MISMATCH', full => {
      full.coastalParts.scoredPartCount = structuredClone(malformed);
    }],
    ['active zone count', 'PUBLIC_CURRENT_AVAILABILITY_INCOMPLETE', full => {
      full.coastalParts.scoreAvailability.activeZoneCount = structuredClone(malformed);
    }],
    ['unavailable zone count', 'PUBLIC_CURRENT_AVAILABILITY_INCOMPLETE', full => {
      full.coastalParts.scoreAvailability.unavailableZoneCount = structuredClone(malformed);
    }],
    ['total zone count', 'PUBLIC_CURRENT_AVAILABILITY_INCOMPLETE', full => {
      full.coastalParts.scoreAvailability.totalZoneCount = structuredClone(malformed);
    }],
    ['zone expected part count', 'ZONE_PART_COVERAGE_MISMATCH', full => {
      full.coastalParts.zones['synthetic-zone-1'].expectedPartCount = structuredClone(malformed);
    }],
    ['zone scored part count', 'ZONE_PART_COVERAGE_MISMATCH', full => {
      full.coastalParts.zones['synthetic-zone-1'].scoredPartCount = structuredClone(malformed);
    }],
    ['winner comparison part count', 'ZONE_CURRENT_WINNER_RECONSTRUCTION_MISMATCH', full => {
      full.coastalParts.zones['synthetic-zone-1'].hourly[0]
        .waders.comparisonPartCount = structuredClone(malformed);
    }],
    ['waders maximum', 'PUBLIC_PART_MODE_FORMULA_INVALID', full => {
      full.coastalParts.parts['synthetic-part-1'].current
        .waders.explanation.wadersHuntabilityMaximum = structuredClone(malformed);
    }],
  ]) {
    const invalidNumericType = structuredClone(small);
    mutate(invalidNumericType);
    assert.ok(audit(invalidNumericType, smallPackage, 1, 1).errors.includes(expectedError),
      `${fieldLabel} must reject ${label} instead of coercing it`);
  }
}
assert.deepEqual(
  smallPackage.startup.zones['synthetic-zone-1'].history,
  { maxWave24hM: 1.4, hoursSinceHighEnergy: 7 },
  'startup må kun bevare de to modeluafhængige trip-covariater fra legacy-history',
);
const projectedDiagnostics = smallPackage.details.coastalParts
  .zones['synthetic-zone-1'].hourly[0].waders.explanation.transportDiagnostics;
assert.equal(projectedDiagnostics.currentMemoryCoverageHours, baseRow.currentMemoryCoverageHours,
  'detaljefilens endelige projektion skal bevare memory coverage');
assert.equal(projectedDiagnostics.currentMemoryWindowHours, baseRow.currentMemoryWindowHours,
  'detaljefilens endelige projektion skal bevare memory window');
const projectedCurrentDiagnostics = smallPackage.details.coastalParts
  .parts['synthetic-part-1'].current.waders.explanation.transportDiagnostics;
assert.equal(projectedCurrentDiagnostics.currentMemoryCoverageHours, baseRow.currentMemoryCoverageHours,
  'den aktuelle kystdelsprojektion skal bevare memory coverage');
assert.equal(projectedCurrentDiagnostics.currentMemoryWindowHours, baseRow.currentMemoryWindowHours,
  'den aktuelle kystdelsprojektion skal bevare memory window');
const halfPointRounding = structuredClone(
  smallPackage.details.coastalParts.parts['synthetic-part-1'].current.beach,
);
halfPointRounding.explanation.contributions = {
  huntability: 10.166667,
  transport: 25.166667,
  release: 15.166665,
};
halfPointRounding.explanation.rawScore = 50.5;
halfPointRounding.explanation.roundedScore = 51;
halfPointRounding.explanation.finalScore = 51;
halfPointRounding.score = 51;
halfPointRounding.baseScore = 51;
halfPointRounding.scoreBounds = {
  lower: 51,
  upper: 51,
  modelUncertaintyPoints: 0,
  rawLower: 50.5,
  rawUpper: 50.5,
};
assert.equal(publicModeFormulaIsConsistent('beach', halfPointRounding), true,
  'auditten skal bruge det forseglede rawScore ved heltalsafrunding, når separat afrundede bidrag ligger præcis én mikroenhed på den anden side af .5');
const oppositeHalfPointRounding = structuredClone(halfPointRounding);
oppositeHalfPointRounding.explanation.roundedScore = 50;
oppositeHalfPointRounding.explanation.finalScore = 50;
oppositeHalfPointRounding.score = 50;
oppositeHalfPointRounding.baseScore = 50;
oppositeHalfPointRounding.scoreBounds = {
  ...oppositeHalfPointRounding.scoreBounds,
  lower: 50,
  upper: 50,
};
assert.equal(publicModeFormulaIsConsistent('beach', oppositeHalfPointRounding), true,
  'auditten skal ved et publiceret eksakt .5 acceptere begge mulige heltalsresultater fra den oprindelige fuldpræcisionsværdi');
const maximumPublishedRoundingDrift = structuredClone(halfPointRounding);
maximumPublishedRoundingDrift.explanation.contributions = {
  huntability: 10.166667,
  transport: 25.166667,
  release: 15.166668,
};
assert.equal(publicModeFormulaIsConsistent('beach', maximumPublishedRoundingDrift), true,
  'tre separat afrundede bidrag må samlet afvige to mikroenheder fra den separat afrundede råsum');
const impossiblePublishedRoundingDrift = structuredClone(maximumPublishedRoundingDrift);
impossiblePublishedRoundingDrift.explanation.contributions.release = 15.166669;
assert.equal(publicModeFormulaIsConsistent('beach', impossiblePublishedRoundingDrift), false,
  'en afvigelse over den matematisk mulige publiceringstolerance skal fortsat afvises');
assert.doesNotMatch(JSON.stringify(smallPackage),
  /transportEvent|stateExplanation|coastTransportExplanation|legacy Candidate G|legacy-shadow-phase|nearshorePotential|inboundCurrentMomentum/,
  'offentlige slutartifacts må hverken bære gamle forklaringer eller legacy/shadow-history');

const coldReplay = syntheticFull({
  zoneCount: 1,
  partCounts: [1],
  transition: 'cold',
});
const coldReplayPackage = publicPackage(coldReplay);
const coldReplayReport = audit(coldReplay, coldReplayPackage, 1, 1);
assert.deepEqual(coldReplayReport.errors, [],
  'Gyldig measured-only cold replay skal kunne bevise first-cutover-initialisering.');
assert.equal(coldReplayReport.status, 'passed');
assert.equal(coldReplay.coastalParts.scoreProfile.modelMigrationReady, true);
assert.deepEqual(coldReplay.coastalParts.scoreProfile.advisories, []);
assert.equal(coldReplayReport.continuation.coldReplayStateCount, 1);
assert.equal(coldReplayReport.continuation.continuedStateCount, 0);

const incompleteColdReplay = structuredClone(coldReplay);
incompleteColdReplay.coastalParts.parts['synthetic-part-1']
  .ravScoreModel.currentState.lineage.completeCausalPositionCount = 47;
const incompleteColdReplayReport = audit(
  incompleteColdReplay,
  coldReplayPackage,
  1,
  1,
);
assert.ok(incompleteColdReplayReport.errors
  .includes('STATE_LINEAGE_MISSING_OR_AMBIGUOUS'));
assert.ok(incompleteColdReplayReport.errors
  .includes('STATE_COLD_REPLAY_LINEAGE_MISSING'));

const fiveIsolatedReadyHours = structuredClone(small);
const readyIndexes = new Set([0, 24, 48, 72, 96]);
for (const [index, row] of fiveIsolatedReadyHours.coastalParts
  .zones['synthetic-zone-1'].hourly.entries()) {
  if (readyIndexes.has(index)) continue;
  for (const mode of ['waders', 'beach']) {
    row[mode] = {
      modelBinding: binding,
      status: 'unavailable',
      available: false,
      score: null,
      scoreBounds: null,
      scoreQuality: 'UNAVAILABLE',
      calibrationEligible: false,
      scoreSemantics: null,
      conservativeTailResetApplied: false,
      historyCoverageHours: null,
      historyReasonCodes: [],
      validPartCount: 0,
      expectedPartCount: 1,
      unavailableParts: [{
        partId: 'synthetic-part-1',
        name: 'Synthetic part 1',
        code: 'CURRENT_DIRECT_INPUT_NOT_READY',
        reason: 'Syntetisk manglende sammenhængende strømbevis.',
      }],
      reasons: ['Syntetisk manglende sammenhængende strømbevis.'],
      unavailability: {
        available: false,
        code: 'INTEGRATED_RAVSCORE_LOCAL_DATA_INCOMPLETE',
        messageDa: 'Syntetisk manglende sammenhængende strømbevis.',
        policy: 'integrated-model-local-fail-closed',
        validPartCount: 0,
        expectedPartCount: 1,
      },
    };
  }
}
const fiveIsolatedReadyPackage = publicPackage(fiveIsolatedReadyHours);
const fiveIsolatedReadyReport = audit(
  fiveIsolatedReadyHours,
  fiveIsolatedReadyPackage,
  1,
  1,
);
assert.deepEqual(fiveIsolatedReadyReport.errors, [],
  'Eksakte lokale UNAVAILABLE-timer må ikke stoppe andre gyldige fremtidstimer.');
assert.equal(fiveIsolatedReadyReport.coverage.unavailableZoneModeCount,
  (RAVSCORE_PUBLIC_FORECAST_HOURS - readyIndexes.size) * 2);

const malformedLocalUnavailable = structuredClone(fiveIsolatedReadyHours);
malformedLocalUnavailable.coastalParts.zones['synthetic-zone-1'].hourly[1]
  .waders.unavailability.code = 'not-a-safe-code';
const malformedLocalUnavailablePackage = publicPackage(fiveIsolatedReadyHours);
assert.ok(audit(
  malformedLocalUnavailable,
  malformedLocalUnavailablePackage,
  1,
  1,
).errors.includes('PUBLIC_ZONE_MODE_CONTRACT_INVALID'),
'En lokal mangel må kun fortsætte, når dens eksplicitte UNAVAILABLE-kontrakt er gyldig.');

const missingForecastHour = structuredClone(small);
missingForecastHour.coastalParts.zones['synthetic-zone-1'].hourly.splice(57, 1);
const missingForecastHourPackage = publicPackage(missingForecastHour);
assert.ok(audit(missingForecastHour, missingForecastHourPackage, 1, 1).errors
  .includes('ZONE_PUBLIC_FORECAST_AXIS_INCOMPLETE'));

const wrongActiveModel = structuredClone(small);
wrongActiveModel.coastalParts.scoreProfile.activeProfileId = CANDIDATE_G_STATE_MODEL_ID;
assert.ok(audit(wrongActiveModel, smallPackage, 1, 1).errors
  .includes('PUBLIC_PROFILE_NOT_INTEGRATED'));

for (const [label, mutate] of [
  ['partial private profile', profile => { delete profile.rankingPolicyId; }],
  ['extra private profile', profile => { profile.unexpectedShadowBinding = 'forbidden'; }],
  ['forged private profile', profile => { profile.bestTimePolicyId = 'forged-best-time'; }],
]) {
  const invalid = structuredClone(small);
  mutate(invalid.coastalParts.scoreProfile);
  assert.ok(audit(invalid, smallPackage, 1, 1).errors
    .includes('PUBLIC_PROFILE_NOT_INTEGRATED'), label);
}
for (const [label, mutate] of [
  ['partial startup profile', package_ => {
    delete package_.startup.coastalParts.scoreProfile.rankingPolicyId;
  }],
  ['extra details profile', package_ => {
    package_.details.coastalParts.scoreProfile.unexpectedShadowBinding = 'forbidden';
  }],
  ['forged manifest profile', package_ => {
    package_.manifest.ravScoreProfile.bestTimePolicyId = 'forged-best-time';
  }],
]) {
  const invalidPackage = structuredClone(smallPackage);
  mutate(invalidPackage);
  assert.ok(audit(small, invalidPackage, 1, 1).errors
    .includes('PUBLIC_PROFILE_BINDING_INVALID'), label);
}
const extraStartupEnvelope = structuredClone(smallPackage);
extraStartupEnvelope.startup.ravScoreRuntime.hiddenFallback = true;
assert.ok(audit(small, extraStartupEnvelope, 1, 1).errors
  .includes('PUBLIC_STARTUP_ENVELOPE_INVALID'));
const extraManifestRuntime = structuredClone(smallPackage);
extraManifestRuntime.manifest.ravScoreRuntime.hiddenFallback = true;
assert.ok(audit(small, extraManifestRuntime, 1, 1).errors
  .includes('PUBLIC_MANIFEST_RUNTIME_INVALID'));
const partialManifestDescriptor = structuredClone(smallPackage);
delete partialManifestDescriptor.manifest.ravScoreRuntime.details.fileSha256;
assert.ok(audit(small, partialManifestDescriptor, 1, 1).errors
  .includes('PUBLIC_MANIFEST_RUNTIME_INVALID'));

const publicShadow = structuredClone(small);
publicShadow.coastalParts.parts['synthetic-part-1'].candidateG = { modes: {} };
assert.ok(audit(publicShadow, smallPackage, 1, 1).errors
  .includes('PUBLIC_SHADOW_FIELD_PRESENT'));

const incompatibleState = structuredClone(small);
incompatibleState.coastalParts.parts['synthetic-part-1']
  .ravScoreModel.currentState.schemaVersion = CANDIDATE_G_STATE_SCHEMA_VERSION;
const incompatibleStateReport = audit(incompatibleState, smallPackage, 1, 1);
assert.ok(incompatibleStateReport.errors.includes('STATE_MODEL_BINDING_MISMATCH'));
assert.ok(incompatibleStateReport.errors.includes('STATE_REPLAY_FAILED'));
assert.deepEqual(incompatibleStateReport.continuation.stateReplayFailureCounts,
  { MODEL_BINDING: 1 },
  'Replaydiagnostik må kun udlevere en fast fejlklasse og et antal.');

const incompatibleStatePolicy = structuredClone(small);
incompatibleStatePolicy.coastalParts.parts['synthetic-part-1']
  .ravScoreModel.currentState.componentSchemaId = 'forged-component-schema';
assert.ok(audit(incompatibleStatePolicy, smallPackage, 1, 1).errors
  .includes('STATE_MODEL_BINDING_MISMATCH'));
assert.ok(audit(incompatibleStatePolicy, smallPackage, 1, 1).errors
  .includes('STATE_REPLAY_FAILED'));

for (const [label, mutate] of [
  ['missing current-evidence source', lineage => { delete lineage.currentEvidenceSource; }],
  ['forged wave bootstrap length', lineage => { lineage.waveApproachBootstrapHours += 1; }],
  ['forged omitted-tail bound', lineage => {
    lineage.waveApproachMaximumOmittedMomentShare *= 2;
  }],
  ['forged last-mile score-error bound', lineage => {
    lineage.waveApproachMaximumScoreErrorBeforeRounding *= 2;
  }],
]) {
  const invalidLineage = structuredClone(small);
  mutate(invalidLineage.coastalParts.parts['synthetic-part-1']
    .ravScoreModel.currentState.lineage);
  const invalidLineageReport = audit(invalidLineage, smallPackage, 1, 1);
  assert.ok(invalidLineageReport.errors.includes('STATE_LINEAGE_MISSING_OR_AMBIGUOUS'),
    `${label} must fail the explicit schema-5 lineage gate`);
  assert.ok(invalidLineageReport.errors.includes('STATE_REPLAY_FAILED'),
    `${label} must fail state replay`);
  assert.equal(invalidLineageReport.continuation.stateReplayFailureCounts.LINEAGE, 1,
    `${label} must expose only the payload-free lineage failure class`);
  assert.equal(invalidLineageReport.rollback.readyPartCount, 1,
    `${label} must not damage the independent Candidate G companion`);
  assert.ok(!invalidLineageReport.errors.includes('ROLLBACK_STATE_CONTRACT_MISMATCH'),
    `${label} must not relabel an independent Candidate G companion`);
}

const wrongContext = structuredClone(small);
wrongContext.coastalParts.parts['synthetic-part-1']
  .ravScoreModel.currentState.samplingContextKey = `sha256:${'f'.repeat(64)}`;
assert.ok(audit(wrongContext, smallPackage, 1, 1).errors
  .includes('STATE_SAMPLING_CONTEXT_MISMATCH'));

const rawStateLeak = structuredClone(small);
rawStateLeak.coastalParts.parts['synthetic-part-1']
  .ravScoreModel.currentState.currentUMps = 0.123;
assert.ok(audit(rawStateLeak, smallPackage, 1, 1).errors
  .includes('STATE_CONTAINS_RAW_OR_COORDINATE_DATA'));

const fiftyPointEvidence = [
  ...Array.from({ length: 49 }, (_, index) => ({
    time: time(-48.5 + index),
    strength: 0.5,
  })),
  { time: REFERENCE_AT, strength: 0.5 },
];
const fiftyPointMemory = buildCurrentSupplyMemory(fiftyPointEvidence, {
  referenceTime: REFERENCE_AT,
  maximumRetainedEvidencePoints: 50,
});
assert.equal(fiftyPointMemory.memoryReady, true);
assert.equal(fiftyPointMemory.evidence.length, 50,
  'The regression fixture must preserve the historical 50-point edge exactly.');
const rollbackLimit = structuredClone(small);
const rollbackLimitState = {
  ...rollbackLimit.coastalParts.parts['synthetic-part-1'].ravScoreModel.currentState,
  currentReferenceAt: fiftyPointMemory.referenceTime,
  currentMemoryReady: fiftyPointMemory.memoryReady,
  currentMemoryStatus: fiftyPointMemory.status,
  currentMemoryWindowHours: fiftyPointMemory.windowHours,
  currentMemoryCoverageHours: fiftyPointMemory.coverageHours,
  currentEvidence: fiftyPointMemory.evidence,
  supplyPotential: fiftyPointMemory.supplyPotential,
};
const rollbackLimitModel = rollbackLimit.coastalParts.parts['synthetic-part-1'].ravScoreModel;
rollbackLimitModel.currentState = rollbackLimitState;
rollbackLimitModel.currentReferenceAt = rollbackLimitState.currentReferenceAt;
rollbackLimitModel.currentMemoryReady = rollbackLimitState.currentMemoryReady;
rollbackLimitModel.currentMemoryStatus = rollbackLimitState.currentMemoryStatus;
rollbackLimitModel.currentMemoryCoverageHours = rollbackLimitState.currentMemoryCoverageHours;
rollbackLimitModel.currentMemoryWindowHours = rollbackLimitState.currentMemoryWindowHours;
rollbackLimitModel.waveLastVerifiedAt = rollbackLimitState.waveLastVerifiedAt;
rollbackLimitModel.waveMemoryReady = rollbackLimitState.waveMemoryReady;
rollbackLimitModel.waveMemoryStatus = rollbackLimitState.waveMemoryStatus;
const rollbackLimitReport = audit(rollbackLimit, smallPackage, 1, 1);
assert.ok(rollbackLimitReport.errors.includes('STATE_REPLAY_FAILED'),
  'A stale or forged 50-point continuation must now fail the schema-5 replay gate too.');
assert.ok(!rollbackLimitReport.errors.includes('ROLLBACK_EVIDENCE_LIMIT_EXCEEDED'),
  'Schema-6 evidence must not be reused as Candidate G rollback evidence.');
assert.equal(rollbackLimitReport.rollback.readyPartCount, 1);
assert.equal(rollbackLimitReport.rollback.evidenceLimitExceededPartCount, 0);

const companionRollbackLimit = structuredClone(small);
companionRollbackLimit.ravScoreCandidateGRollback.runtime.parts['synthetic-part-1']
  .ravScoreModel.currentState.transportEvidence = fiftyPointEvidence;
const companionRollbackLimitReport = audit(
  companionRollbackLimit,
  smallPackage,
  1,
  1,
);
assert.ok(companionRollbackLimitReport.errors.includes('ROLLBACK_EVIDENCE_LIMIT_EXCEEDED'));
assert.ok(companionRollbackLimitReport.errors.includes('ROLLBACK_STATE_CONTRACT_MISMATCH'));
assert.equal(companionRollbackLimitReport.rollback.readyPartCount, 0);
assert.equal(companionRollbackLimitReport.rollback.evidenceLimitExceededPartCount, 1);

const missingCompanion = structuredClone(small);
delete missingCompanion.ravScoreCandidateGRollback;
const missingCompanionReport = audit(missingCompanion, smallPackage, 1, 1);
assert.ok(missingCompanionReport.errors
  .includes('CANDIDATE_G_PRIVATE_RUNTIME_ROOT_INVALID'));
assert.equal(missingCompanionReport.rollback.activationReady, false);

const incompleteCompanion = structuredClone(small);
delete incompleteCompanion.ravScoreCandidateGRollback.runtime.parts['synthetic-part-1'];
incompleteCompanion.ravScoreCandidateGRollback.runtime.scoredPartCount = 0;
const incompleteCompanionReport = audit(incompleteCompanion, smallPackage, 1, 1);
assert.ok(incompleteCompanionReport.errors.includes('ROLLBACK_COMPANION_RUNTIME_NOT_READY'));
assert.ok(incompleteCompanionReport.errors.includes('ROLLBACK_COMPANION_PART_COVERAGE_MISMATCH'));

const tamperedCompanion = structuredClone(small);
tamperedCompanion.ravScoreCandidateGRollback.runtime.parts['synthetic-part-1']
  .ravScoreModel.currentState.transportPotential += 1;
const tamperedCompanionReport = audit(tamperedCompanion, smallPackage, 1, 1);
assert.ok(tamperedCompanionReport.errors.includes('ROLLBACK_ORACLE_MISMATCH'));
assert.equal(tamperedCompanionReport.rollback.readyPartCount, 0);

const crossBindingCompanion = structuredClone(small);
crossBindingCompanion.ravScoreCandidateGRollback.rollbackModelBinding.modelId = binding.modelId;
assert.ok(audit(crossBindingCompanion, smallPackage, 1, 1).errors
  .includes('ROLLBACK_COMPANION_BINDING_MISMATCH'));

const validSmallWarmup = withCandidateGMeasuredWarmup(small);
const validSmallWarmupPackage = publicPackage(validSmallWarmup);
const validSmallWarmupReport = audit(
  validSmallWarmup,
  validSmallWarmupPackage,
  1,
  1,
);
assert.deepEqual(validSmallWarmupReport.errors, []);
assert.equal(validSmallWarmupReport.rollback.status, 'BUILDING_MEASURED_ONLY');
assert.equal(validSmallWarmupReport.rollback.activationReady, false);
assert.equal(validSmallWarmupReport.rollback.readyPartCount, 0);

const ambiguousCandidateGRoots = structuredClone(validSmallWarmup);
ambiguousCandidateGRoots.ravScoreCandidateGRollback =
  structuredClone(small.ravScoreCandidateGRollback);
const ambiguousCandidateGRootsReport = audit(
  ambiguousCandidateGRoots,
  validSmallWarmupPackage,
  1,
  1,
);
assert.ok(ambiguousCandidateGRootsReport.errors
  .includes('CANDIDATE_G_PRIVATE_RUNTIME_ROOT_INVALID'));
assert.equal(ambiguousCandidateGRootsReport.rollback.activationReady, false);

const malformedWarmupDescriptor = structuredClone(validSmallWarmup);
malformedWarmupDescriptor.ravScoreCandidateGWarmup.syntheticHistoryAllowed = true;
assert.ok(audit(
  malformedWarmupDescriptor,
  validSmallWarmupPackage,
  1,
  1,
).errors.includes('CANDIDATE_G_WARMUP_DESCRIPTOR_INVALID'));

const incompleteWarmup = structuredClone(validSmallWarmup);
delete incompleteWarmup.ravScoreCandidateGWarmup.runtime.parts['synthetic-part-1'];
incompleteWarmup.ravScoreCandidateGWarmup.runtime.measuredPartCount = 0;
const incompleteWarmupReport = audit(
  incompleteWarmup,
  validSmallWarmupPackage,
  1,
  1,
);
assert.ok(incompleteWarmupReport.errors
  .includes('CANDIDATE_G_WARMUP_RUNTIME_INVALID'));
assert.ok(incompleteWarmupReport.errors
  .includes('CANDIDATE_G_WARMUP_PART_COVERAGE_MISMATCH'));

const tamperedWarmup = structuredClone(validSmallWarmup);
tamperedWarmup.ravScoreCandidateGWarmup.runtime.parts['synthetic-part-1']
  .ravScoreModel.currentState.transportPotential += 1;
const tamperedWarmupReport = audit(
  tamperedWarmup,
  validSmallWarmupPackage,
  1,
  1,
);
assert.ok(tamperedWarmupReport.errors
  .some(code => code.startsWith('CANDIDATE_G_WARMUP_')),
'a tampered measured warmup continuation must fail its private warmup contract');
assert.equal(tamperedWarmupReport.rollback.activationReady, false);

const mislabeledReadyWarmup = structuredClone(validSmallWarmup);
mislabeledReadyWarmup.ravScoreCandidateGWarmup.runtime.parts['synthetic-part-1']
  .ravScoreModel.currentState = structuredClone(
    small.ravScoreCandidateGRollback.runtime.parts['synthetic-part-1']
      .ravScoreModel.currentState,
  );
const mislabeledReadyWarmupReport = audit(
  mislabeledReadyWarmup,
  validSmallWarmupPackage,
  1,
  1,
);
assert.ok(mislabeledReadyWarmupReport.errors
  .includes('CANDIDATE_G_WARMUP_ALREADY_READY'));
assert.equal(mislabeledReadyWarmupReport.rollback.activationReady, false);

const scoreMismatch = structuredClone(small);
scoreMismatch.coastalParts.parts['synthetic-part-1']
  .ravScoreModel.modes.waders.score += 1;
assert.ok(audit(scoreMismatch, smallPackage, 1, 1).errors
  .includes('MODE_RECONSTRUCTION_MISMATCH'));

for (const [field, value] of [
  ['currentUMps', 0.123],
  ['gridPoint', [8, 55]],
  ['currentEvidence', [{ time: REFERENCE_AT, strength: 1 }]],
]) {
  const leakedPackage = structuredClone(smallPackage);
  leakedPackage.details.coastalParts.parts['synthetic-part-1'].current[field] = value;
  leakedPackage.detailsText = compactJson(leakedPackage.details);
  const leaked = audit(small, leakedPackage, 1, 1);
  assert.ok(leaked.errors.includes('PUBLIC_PRIVACY_CONTRACT_FAILED'),
    `${field} must be rejected from the public details payload`);
  assert.ok(leaked.errors.includes('PUBLIC_DETAILS_NOT_CANONICAL'));
}

const publicWarmupLeak = structuredClone(smallPackage);
publicWarmupLeak.details.ravScoreCandidateGWarmup = {
  status: 'BUILDING_MEASURED_ONLY',
};
publicWarmupLeak.detailsText = compactJson(publicWarmupLeak.details);
assert.ok(audit(small, publicWarmupLeak, 1, 1).errors
  .includes('PUBLIC_PRIVACY_CONTRACT_FAILED'),
'The private measured warmup root must never enter a public payload.');

const staleManifest = structuredClone(smallPackage);
staleManifest.manifest.publicConditionsSha256 = '0'.repeat(64);
assert.ok(audit(small, staleManifest, 1, 1).errors
  .includes('PUBLIC_STARTUP_FILE_HASH_MISMATCH'));

const nonCompactStartup = { ...smallPackage, startupText: JSON.stringify(smallPackage.startup, null, 2) };
assert.ok(audit(small, nonCompactStartup, 1, 1).errors
  .includes('PUBLIC_STARTUP_NOT_COMPACT'));

// Additive normal report diagnostics; no new producer, router or test harness.
{
  const metadata = { datasetId: 'rr-synthetic-fur-report',
    productionReferenceAt: REFERENCE_AT, generatedAt: REFERENCE_AT };
  const observedRow = (direct = false, routed = true) => ({
    directPartValuePresent: direct, selectedSourceCount: 1,
    verifiedSelectedSourceCount: Number(routed), permittedSelectedSourceCount: Number(routed),
    routedValuePresent: routed, outputValuePresent: direct || routed,
    previousSourceSetAvailable: null,
  });
  const normalDiagnostic = () => ({
    schemaVersion: 1, kind: 'PRIVATE_FUR_WATER_ROUTING_DIAGNOSTIC',
    privacyClass: 'PRIVATE_PRODUCTION_RUNTIME', ...metadata,
    trace: { partId: 'dk-b05-17-national-part-04', zoneId: 'DK-B05-17',
      contextSha256: '1'.repeat(64), configurationSha256: '2'.repeat(64),
      selectionSha256: '3'.repeat(64), selectedSourceIdentitiesSha256: ['4'.repeat(64)],
      previousDiagnosticDatasetId: null,
      hours: { [REFERENCE_AT]: observedRow() } },
  });
  const unknown = projectFurWaterRoutingPresence(metadata);
  assert.equal(unknown.status, 'TRACE_NOT_RECORDED');
  assert.equal(unknown.expectedHourCount, RAVSCORE_PUBLIC_FORECAST_HOURS);
  assert.equal(unknown.hours.length, 118);
  assert.equal(unknown.hours[0].time, REFERENCE_AT);
  assert.equal(unknown.hours.at(-1).time, time(117));
  const unknownRows = result => {
    assert.equal(result.hours.length, RAVSCORE_PUBLIC_FORECAST_HOURS);
    for (const row of result.hours) {
      assert.equal(row.observation, 'UNKNOWN');
      for (const key of ['directPartValuePresent', 'routedValuePresent',
        'outputValuePresent', 'previousSourceSetAvailable']) assert.equal(row[key], null);
    }
    assert.equal(result.contextSha256, null);
    assert.equal(result.selectedSourceIdentitiesSha256, null);
  };
  unknownRows(unknown);
  const input = { ...metadata, furWaterRoutingDiagnostic: normalDiagnostic(),
    privateUnrelated: { currentU: 0.42, sourceKey: 'SYNTHETIC_PRIVATE_SENTINEL' } };
  const original = structuredClone(input);
  const sparse = projectFurWaterRoutingPresence(input);
  assert.equal(sparse.status, 'RECORDED_NORMAL_DIAGNOSTIC');
  assert.deepEqual(sparse.hours[0], { time: REFERENCE_AT, observation: 'OBSERVED',
    directPartValuePresent: false, routedValuePresent: true, outputValuePresent: true,
    previousSourceSetAvailable: null });
  assert.equal(sparse.hours[1].observation, 'UNKNOWN');
  assert.equal(sparse.hours[1].outputValuePresent, null);
  assert.deepEqual(input, original, 'Pure presence projection never mutates input');
  sparse.selectedSourceIdentitiesSha256.push('5'.repeat(64));
  assert.deepEqual(input, original, 'Projected hash lists do not alias private input');
  for (const mutate of [
    value => { value.furWaterRoutingDiagnostic = null; },
    value => { value.furWaterRoutingDiagnostic.datasetId = 'rr-another-generation'; },
    value => { value.furWaterRoutingDiagnostic.productionReferenceAt = time(1); },
    value => { value.furWaterRoutingDiagnostic.generatedAt = time(1); },
    value => { value.furWaterRoutingDiagnostic.trace.hours[REFERENCE_AT].routedValuePresent = 'true'; },
    value => { value.furWaterRoutingDiagnostic.trace.hours[time(118)] = observedRow(); },
    value => { value.furWaterRoutingDiagnostic.trace.hours[REFERENCE_AT].privateValue = 'SYNTHETIC_PRIVATE_SENTINEL'; },
    value => { value.furWaterRoutingDiagnostic.trace.privateValues = [0.42, 0.71]; },
    value => { value.furWaterRoutingDiagnostic.trace.selectedSourceIdentitiesSha256.push('not-a-hash'); },
  ]) {
    const changed = structuredClone(input); mutate(changed);
    const before = structuredClone(changed), result = projectFurWaterRoutingPresence(changed);
    assert.equal(result.status, 'TRACE_IDENTITY_OR_FORMAT_INVALID');
    unknownRows(result);
    assert.deepEqual(changed, before);
    assert.equal(JSON.stringify(result).includes('SYNTHETIC_PRIVATE_SENTINEL'), false);
  }
  for (const changed of [
    { ...metadata, datasetId: 'SYNTHETIC_PRIVATE_SENTINEL' },
    { ...metadata, productionReferenceAt: 'invalid' },
    { ...metadata, productionReferenceAt: '2026-08-29T12:01:00.000Z' },
    { ...metadata, generatedAt: time(-1) },
  ]) {
    const result = projectFurWaterRoutingPresence(changed);
    assert.equal(result.status, 'CONDITIONS_IDENTITY_INVALID');
    assert.ok(result.hours.every(row => row.observation === 'UNKNOWN' && row.outputValuePresent === null));
    if (changed.productionReferenceAt !== REFERENCE_AT) assert.equal(result.hours.length, 0);
    assert.equal(JSON.stringify(result).includes('SYNTHETIC_PRIVATE_SENTINEL'), false);
  }
  const complete = normalDiagnostic();
  complete.trace.hours = Object.fromEntries(publicForecastOffsets.map((offset) => [
    time(offset), observedRow(offset % 3 === 0, offset % 2 === 0),
  ]));
  const completeReport = projectFurWaterRoutingPresence({ ...metadata, furWaterRoutingDiagnostic: complete });
  assert.equal(completeReport.status, 'RECORDED_NORMAL_DIAGNOSTIC');
  assert.equal(completeReport.hours.filter(row => row.observation === 'OBSERVED').length, 118);
  for (const key of ['tPlus3Proved', 'nationalQueueProved', 'historicalCausalityProved',
    'rawValuesIncluded', 'sourceOrPartIdsIncluded']) assert.equal(completeReport[key], false);
  assert.deepEqual(Object.keys(completeReport).sort(), [
    'schemaVersion', 'kind', 'status', 'datasetId', 'productionReferenceAt', 'generatedAt',
    'expectedHourCount', 'contextSha256', 'configurationSha256', 'selectionSha256',
    'selectedSourceIdentitiesSha256', 'hours', 'rawValuesIncluded', 'sourceOrPartIdsIncluded',
    'tPlus3Proved', 'nationalQueueProved', 'historicalCausalityProved',
  ].sort());
  assert.deepEqual(Object.keys(completeReport.hours[0]).sort(), [
    'time', 'observation', 'directPartValuePresent', 'routedValuePresent',
    'outputValuePresent', 'previousSourceSetAvailable',
  ].sort());
  const text = JSON.stringify(completeReport);
  for (const forbidden of ['partId', 'zoneId', 'sourceKey', 'stationId',
    'waterLevelCm', 'currentU', 'currentV', 'samplingPoint', 'coordinates',
    'SYNTHETIC_PRIVATE_SENTINEL', 'dk-b05-17-national-part-04', 'DK-B05-17'])
    assert.equal(text.includes(forbidden), false, forbidden);
  assert.ok(Buffer.byteLength(text) <= 32 * 1024, 'Presence-only 118-hour report is bounded');

  const auditInput = structuredClone(small);
  auditInput.datasetId = metadata.datasetId;
  const packageBefore = publicPackage(auditInput);
  const baseline = audit(auditInput, packageBefore, 1, 1);
  const prior = structuredClone(auditInput);
  auditInput.furWaterRoutingDiagnostic = normalDiagnostic();
  const before = structuredClone(auditInput), withDiagnostic = audit(auditInput, packageBefore, 1, 1);
  const withoutAddedSection = report => {
    const { furWaterRoutingPresence, ...legacy } = report; return legacy;
  };
  assert.deepEqual(withoutAddedSection(withDiagnostic), withoutAddedSection(baseline),
    'All prior audit results, status, errors and counts remain exactly unchanged');
  assert.deepEqual(auditInput, before, 'Normal audit leaves full private conditions unchanged');
  assert.equal(withDiagnostic.furWaterRoutingPresence.status, 'RECORDED_NORMAL_DIAGNOSTIC');
  assert.equal(withDiagnostic.furWaterRoutingPresence.hours[0].routedValuePresent, true);
  assert.equal(compactJson(buildPublicConditions(auditInput)), compactJson(buildPublicConditions(prior)),
    'The private diagnostic report does not enter public startup');
  assert.equal(compactJson(buildPublicConditionDetails(auditInput)), compactJson(buildPublicConditionDetails(prior)),
    'The private diagnostic report does not enter public details');
  auditInput.furWaterRoutingDiagnostic.trace.privateValues = [0.42, 0.71];
  const invalidReport = audit(auditInput, packageBefore, 1, 1);
  assert.equal(invalidReport.furWaterRoutingPresence.status, 'TRACE_IDENTITY_OR_FORMAT_INVALID');
  assert.deepEqual(withoutAddedSection(invalidReport), withoutAddedSection(baseline),
    'Invalid observation metadata must not become a new weather/audit acceptance rule');
}

console.log('Integreret RavScore public runtimeaudit: 210/673 og datasikre negative fixtures bestået.');

async function assertBoundedAuditTextAndFailureReceipt() {
  for(const [label,change]of [
    ['chunk-crossing',value=>{value.startupText='x'.repeat(65530)+'WAVEINPUTPROOFS';}],
    ['file-crossing',value=>{value.startupText='prefixWAVEINPUT';value.detailsText='PROOFSsuffix';}],
  ]){
    const full=syntheticFull({zoneCount:1,partCounts:[1]}),package_=publicPackage(full);
    change(package_);
    const report=audit(full,package_,1,1);
    assert.equal(report.status,'failed',label);
    assert.ok(report.errors.includes('PUBLIC_FEGGESUND_PRIVATE_PROOF_PRESENT'),label);
  }
  const temporary=await observationFs.mkdtemp(observationPath.join(observationTmpdir(),'rr-audit-failure-'));
  const report=observationPath.join(temporary,'audit.json'),marker='PRIVATE_AUDIT_CATCH_MARKER';
  const inputs=['data/live/conditions.json','data/live/public-conditions.json','data/live/public-condition-details.json',
    'data/live/manifest.json','data/live/coastal-parts-v2.json','data/zones.geojson'];
  try{
    for(const relative of inputs){
      const file=observationPath.join(temporary,relative);
      await observationFs.mkdir(observationPath.dirname(file),{recursive:true});
      await observationFs.writeFile(file,'{"private":"'+marker+'"');
    }
    const child=observationSpawn(process.execPath,[observationFileURLToPath(new URL('./audit-ravscore-integrated-public-runtime.mjs',import.meta.url)),
      '--input','data/live/conditions.json','--output',report],{cwd:temporary,encoding:'utf8'});
    assert.equal(child.status,1);
    await assert.rejects(()=>observationFs.stat(report),{code:'ENOENT'});
    const text=await observationFs.readFile(report+'.failure.json','utf8'),value=JSON.parse(text);
    assert.deepEqual(Object.keys(value).sort(),['failureClass','heapLimitBytes','inputBytes','memoryBytes','phase','privatePayloadIncluded','readyEvidence','reportWritten','schemaVersion','status'].sort());
    assert.equal(value.status,'FAILED_BEFORE_REPORT');assert.equal(value.phase,'PARSE_CONDITIONS');
    assert.equal(value.failureClass,'JSON_SYNTAX_ERROR');assert.equal(value.reportWritten,false);
    assert.equal(value.readyEvidence,false);assert.equal(value.privatePayloadIncluded,false);
    assert.deepEqual(Object.keys(value.inputBytes).sort(),['conditions','startup','details','manifest','coastalParts','zones'].sort());
    for(const bytes of Object.values(value.inputBytes))assert.equal(bytes,Buffer.byteLength('{"private":"'+marker+'"'));
    assert.ok(Number.isSafeInteger(value.heapLimitBytes)&&value.heapLimitBytes>0);
    assert.ok(Buffer.byteLength(text)<2048);
    for(const output of [text,child.stdout,child.stderr]){
      assert.equal(output.includes(marker),false);
      assert.equal(output.includes(temporary),false);
      assert.doesNotMatch(output,/"stack"|"message"|NODE_OPTIONS|currentU|currentV/);
    }
  }finally{
    const absolute=observationPath.resolve(temporary),allowed=observationPath.resolve(observationTmpdir())+observationPath.sep;
    assert.ok(absolute.startsWith(allowed)&&observationPath.basename(absolute).startsWith('rr-audit-failure-'));
    await observationFs.rm(absolute,{recursive:true,force:true});
  }
}

await assertBoundedAuditTextAndFailureReceipt();
}

// Synthetic parser/producer evidence, never a claim about a real generation.
{
  const {buildWaterSourceForecastIndex,applyVerifiedWaterSourceRoutingToPartHourly,summarizeLf7WaterRouting,
    packWaterSourceForecastContinuity,unpackWaterSourceForecastContinuity}
    = await import('./lib/water-source-forecast-routing.mjs');
  const {dmiWaterSourceFixture}=await import('./test-helpers/dmi-water-source-fixture.mjs');
  const at='2026-08-05T06:00:00.000Z',zones=['DK-B01-01','DK-B01-02','DK-B02-08','DK-B02-09','DK-B02-11','DK-B03-01','DK-B03-02'];
  const source={sourceKey:'SYNTHETIC_PRIVATE_SENTINEL',stationId:'private',point:[10,56],routingEligible:true};
  const native=Array.from({length:121},(_,i)=>{const time=new Date(Date.parse(at)+i*3600000).toISOString();
    const row=dmiWaterSourceFixture(source,time,5,at);row.sources.waterLevel.collection='dkss_lf';return row;});
  const bulk = (rows, key = source.sourceKey) => ({generatedAt:at,zones:{['SOURCE::'+key]:{
    hourly:Object.fromEntries(rows.map(row=>[row.time,row]))}}});
  const originals = buildWaterSourceForecastIndex([source], bulk(native), at);
  const pack = await packWaterSourceForecastContinuity(originals, at);
  const retained = await unpackWaterSourceForecastContinuity(pack, at);
  const index = buildWaterSourceForecastIndex([source], bulk(native.slice(0, 30)), at, {
    protectedBulkCache: bulk(native.slice(0, 60)), historicalBulkCache: bulk(native.slice(0, 90)),
    retainedSourceIndex: retained,
  });
  const routing={zones:Object.fromEntries(zones.map(zone=>[zone,{enabled:true,requireAll:true,
    method:'manual-weights',stations:[{sourceKey:source.sourceKey,weight:1}]}]))};
  const full={datasetId:'rr-synthetic-lf7',productionReferenceAt:at,generatedAt:at,coastalParts:{parts:{}}};
  const contract={zones:{}},rows=[];
  for(const zoneId of zones){const part={zoneId,partId:zoneId+'-synthetic',waterPoint:[10,56]};contract.zones[zoneId]=[part];
    const result=applyVerifiedWaterSourceRoutingToPartHourly({part,parentFeature:{properties:{id:zoneId}},
      hourly:native.map(row=>({time:row.time,waterLevelCm:null})),sources:[source],index,routing,haversineKm:()=>0,diagnosticReferenceAt:at});
    const scores=result.hourly.slice(0,118).map(hour=>({time:hour.time,weather:{waterLevelCm:hour.waterLevelCm,waterLevelTrendCm3h:hour.waterLevelTrendCm3h}}));
    assert.ok(scores.every(row => row.weather.waterLevelTrendCm3h === 0));
    rows.push({...part,record:{hourly:result.hourly},scores,waterRoutingObservation:result.waterRoutingObservation});
    full.coastalParts.parts[part.partId]={...part,hourly:scores};
  }
  const diagnostics={datasetId:full.datasetId,productionReferenceAt:at,generatedAt:at,
    lf7WaterRouting:summarizeLf7WaterRouting(rows,contract,at)};
  const report=projectLf7WaterRoutingAcceptance(full,diagnostics,routing);
  assert.equal(report.status,'OBSERVED_CONFORMANT');assert.equal(report.counts.lfWaterHours,7*118);
  assert.equal(report.computedValuesMatch,true);assert.equal(report.allRoutedT3Comparable,true);
  assert.deepEqual(report.unknownT3Reasons, {
    missingVerifiedFutureEndpointHours: 0, nonComparableFutureSeriesHours: 0,
  });
  assert.ok(report.comparableT3DonorHours.protectedBulkHours > 0);
  assert.ok(report.comparableT3DonorHours.historicalBulkHours > 0);
  assert.ok(report.comparableT3DonorHours.retainedSourceHours > 0);
  assert.ok(Object.values(report.comparableT3DonorHours).every(hours => hours < report.counts.comparableT3Hours));
  assert.doesNotMatch(JSON.stringify([...index]), /protectedBulkHours|historicalBulkHours|retainedSourceHours/);
  const activeSource = { ...source, sourceKey: 'OWN_ACTIVE_SOURCE', stationId: 'active' };
  const activeRows = native.map(({ time }) => {
    const row = dmiWaterSourceFixture(activeSource, time, 2, at);
    row.sources.waterLevel.collection = 'dkss_lf';
    return row;
  });
  const active = buildWaterSourceForecastIndex([activeSource], bulk(activeRows, activeSource.sourceKey), at);
  const zeroWeightRouting = { zones: { [zones[0]]: { enabled: true, requireAll: true, method: 'manual-weights', stations: [
    { sourceKey: source.sourceKey, weight: 0 }, { sourceKey: activeSource.sourceKey, weight: 1 },
  ] } } };
  const zeroWeight = applyVerifiedWaterSourceRoutingToPartHourly({ part: contract.zones[zones[0]][0],
    parentFeature: { properties: { id: zones[0] } }, hourly: native.map(({ time }) => ({ time })),
    sources: [source, activeSource], index: new Map([...index, ...active]), routing: zeroWeightRouting,
    haversineKm: () => 0, diagnosticReferenceAt: at });
  assert.equal(zeroWeight.waterRoutingObservation.counts.comparableT3Hours, 118);
  assert.deepEqual(zeroWeight.waterRoutingObservation.comparableT3DonorHours,
    { protectedBulkHours: 0, historicalBulkHours: 0, retainedSourceHours: 0 });
  const legacy = structuredClone(diagnostics);
  legacy.lf7WaterRouting.schemaVersion = 1;
  delete legacy.lf7WaterRouting.unknownT3Reasons;
  delete legacy.lf7WaterRouting.comparableT3DonorHours;
  const legacyReport = projectLf7WaterRoutingAcceptance(full, legacy, routing);
  assert.equal(legacyReport.status, 'OBSERVED_CONFORMANT');
  assert.equal(Object.hasOwn(legacyReport, 'unknownT3Reasons'), false);
  assert.equal(Object.hasOwn(legacyReport, 'comparableT3DonorHours'), false);
  const prior = structuredClone(diagnostics);
  prior.lf7WaterRouting.schemaVersion = 2;
  delete prior.lf7WaterRouting.comparableT3DonorHours;
  const priorReport = projectLf7WaterRoutingAcceptance(full, prior, routing);
  assert.equal(priorReport.status, 'OBSERVED_CONFORMANT');
  assert.deepEqual(priorReport.unknownT3Reasons, report.unknownT3Reasons);
  const impossibleDonor = structuredClone(diagnostics);
  impossibleDonor.lf7WaterRouting.comparableT3DonorHours.protectedBulkHours = report.counts.comparableT3Hours + 1;
  assert.equal(projectLf7WaterRoutingAcceptance(full, impossibleDonor, routing).reason, 'TREND_DONOR_COUNTS_INVALID');

  const wrongTotal = structuredClone(diagnostics);
  wrongTotal.lf7WaterRouting.unknownT3Reasons.nonComparableFutureSeriesHours = 1;
  assert.equal(projectLf7WaterRoutingAcceptance(full, wrongTotal, routing).reason, 'TREND_REASON_COUNTS_INVALID');
  const privateReason = structuredClone(diagnostics);
  privateReason.lf7WaterRouting.unknownT3Reasons.nativeEndpoint = 'SYNTHETIC_PRIVATE_SENTINEL';
  const rejectedReasons = projectLf7WaterRoutingAcceptance(full, privateReason, routing);
  assert.equal(rejectedReasons.reason, 'TREND_REASON_COUNTS_INVALID');
  assert.equal(JSON.stringify(rejectedReasons).includes('SYNTHETIC_PRIVATE_SENTINEL'), false);
  assert.equal(JSON.stringify(report).includes('SYNTHETIC_PRIVATE_SENTINEL'),false);
  assert.equal(projectLf7WaterRoutingAcceptance(full,null,routing).status,'UNKNOWN');
  assert.equal(projectLf7WaterRoutingAcceptance(full,{},routing).reason,'NOT_RECORDED');
  for(const key of ['datasetId','productionReferenceAt','generatedAt']){
    const changed=structuredClone(diagnostics);changed[key]=key==='datasetId'?'rr-other':'2026-08-05T07:00:00.000Z';
    assert.equal(projectLf7WaterRoutingAcceptance(full,changed,routing).reason,'GENERATION_MISMATCH');
  }
  const changedConfig=structuredClone(routing);changedConfig.zones[zones[0]].enabled=false;
  assert.equal(projectLf7WaterRoutingAcceptance(full,diagnostics,changedConfig).reason,'CONFIGURATION_MISMATCH');
  const changedOutput=structuredClone(full);changedOutput.coastalParts.parts[rows[0].partId].hourly[0].weather.waterLevelCm+=1;
  assert.equal(projectLf7WaterRoutingAcceptance(changedOutput,diagnostics,routing).status,'OBSERVED_VIOLATION');
  for(const counter of ['forbiddenLfCurrentHours','forbiddenLfTemperatureHours','invalidTrendHours','computedValueMismatchHours']){
    const changed=structuredClone(diagnostics);changed.lf7WaterRouting.counts[counter]=1;
    assert.equal(projectLf7WaterRoutingAcceptance(full,changed,routing).status,'OBSERVED_VIOLATION',counter);
  }
  const malformed=structuredClone(diagnostics);malformed.lf7WaterRouting.counts.privateValue='SYNTHETIC_PRIVATE_SENTINEL';
  const unknown=projectLf7WaterRoutingAcceptance(full,malformed,routing);
  assert.equal(unknown.reason,'FORMAT_INVALID');assert.equal(JSON.stringify(unknown).includes('SYNTHETIC_PRIVATE_SENTINEL'),false);
  const incomplete=structuredClone(diagnostics);incomplete.lf7WaterRouting.observedPartCount--;
  assert.equal(projectLf7WaterRoutingAcceptance(full,incomplete,routing).status,'UNKNOWN');
}
console.log('LF7_RUNTIME_AUDIT: genuine synthetic normal routing, exact generation/config/output binding, legacy UNKNOWN and payload-free refusals.');

// Normal persisted conditions have no PART hourly arrays. Read back the exact
// public-hour projections instead; this fixture is synthetic, not a live claim.
async function assertLf7CompactedPublicHourAcceptance(projectFromFiles) {
  const { buildPrivatePublicHourDeliveryPack, compactPrivateConditionsForPersistence }
    = await import('./lib/public-hour-delivery-pack.mjs');
  const { buildWaterSourceForecastIndex, applyVerifiedWaterSourceRoutingToPartHourly, summarizeLf7WaterRouting }
    = await import('./lib/water-source-forecast-routing.mjs');
  const { dmiWaterSourceFixture } = await import('./test-helpers/dmi-water-source-fixture.mjs');
  const at = REFERENCE_AT;
  const zones = ['DK-B01-01','DK-B01-02','DK-B02-08','DK-B02-09','DK-B02-11','DK-B03-01','DK-B03-02'];
  const source = { sourceKey: 'SYNTHETIC_PRIVATE_SENTINEL', stationId: 'private', point: [10,56], routingEligible: true };
  const native = Array.from({ length: 121 }, (_, i) => {
    const row = dmiWaterSourceFixture(source, time(i), (i - 60) / 10, at);
    row.sources.waterLevel.collection = 'dkss_lf'; return row;
  });
  const index = buildWaterSourceForecastIndex([source], { generatedAt: at, zones: {
    ['SOURCE::' + source.sourceKey]: { hourly: Object.fromEntries(native.map(row => [row.time,row])) },
  } }, at);
  const routing = { zones: Object.fromEntries(zones.map(zone => [zone, { enabled: true, requireAll: true,
    method: 'manual-weights', stations: [{ sourceKey: source.sourceKey, weight: 1 }] }])) };
  const full = syntheticFull({ zoneCount: 7, partCounts: Array(7).fill(1) });
  const contract = { zones: {} }, rows = [];
  for (const [i, zoneId] of zones.entries()) {
    const old = 'synthetic-zone-' + (i + 1), partId = 'synthetic-part-' + (i + 1);
    full.zones[zoneId] = full.zones[old]; delete full.zones[old];
    full.coastalParts.zones[zoneId] = full.coastalParts.zones[old]; delete full.coastalParts.zones[old];
    const part = full.coastalParts.parts[partId]; part.zoneId = zoneId;
    const definition = { ...part, partId, waterPoint: [10,56] }; contract.zones[zoneId] = [definition];
    const routed = applyVerifiedWaterSourceRoutingToPartHourly({ part: definition,
      parentFeature: { properties: { id: zoneId } }, hourly: native.map(row => ({ time: row.time, waterLevelCm: null })),
      sources: [source], index, routing, haversineKm: () => 0, diagnosticReferenceAt: at });
    const scores = routed.hourly.slice(0,118).map(hour => {
      const current = structuredClone(part.current);
      current.time = hour.time; current.weather = { ...current.weather, time: hour.time,
        waterLevelCm: hour.waterLevelCm, waterLevelTrendCm3h: hour.waterLevelTrendCm3h };
      for (const mode of ['waders','beach']) if (current[mode]?.weather) current[mode].weather.time = hour.time;
      return current;
    });
    part.hourly = scores; part.current = structuredClone(scores[0]);
    rows.push({ ...definition, record: { hourly: routed.hourly }, scores, waterRoutingObservation: routed.waterRoutingObservation });
  }
  full.coastalParts.scoreAvailability = buildIntegratedPublicScoreAvailability({ zones: full.coastalParts.zones,
    referenceAt: at, zoneNames: new Map(zones.map(id => [id,id])) });
  const diagnostics = { datasetId: full.datasetId, generatedAt: at, productionReferenceAt: at,
    lf7WaterRouting: summarizeLf7WaterRouting(rows,contract,at) };
  const package_ = publicPackage(full);
  const manifest = { ...package_.manifest, ravScoreModelBinding: binding,
    detailDelivery: { schemaVersion: 1, forecastHours: 118,
      sourceDetailsSha256: package_.manifest.publicConditionDetailsSha256, hours: {}, zones: {} } };
  const temporary = await observationFs.mkdtemp(observationPath.join(observationTmpdir(),'rr-lf7-public-hour-'));
  try {
    await observationFs.mkdir(observationPath.join(temporary,'forecast'));
    const write = async (document) => {
      const text = compactJson(document), sha256 = sha256Text(text);
      await observationFs.writeFile(observationPath.join(temporary,'forecast',sha256 + '.json'),text);
      return { path: './forecast/' + sha256 + '.json', sha256, bytes: Buffer.byteLength(text) };
    };
    for (const id of zones) manifest.detailDelivery.zones[id] = await write(
      buildPublicDeliveryDocument(full,package_.details,manifest,'zone',id));
    for (let i = 0; i < 118; i++) manifest.detailDelivery.hours[time(i)] = await write(
      buildPublicDeliveryDocument(full,package_.details,manifest,'hour',time(i)));
    const packed = await buildPrivatePublicHourDeliveryPack({ liveDirectory: temporary, publicManifest: manifest,
      startupNationalForecast: package_.startup.nationalForecast, outputPath: observationPath.join(temporary,'private-hour-pack.bin') });
    const compact = compactPrivateConditionsForPersistence(full,packed.marker);
    assert.ok(Object.values(compact.coastalParts.parts).every(part => !Object.hasOwn(part,'hourly')));
    assert.equal(projectLf7WaterRoutingAcceptance(compact,diagnostics,routing).reason,'COMPUTED_HOUR_MISSING');
    const context = { manifest, liveDirectory: temporary };
    const report = await projectFromFiles(compact,diagnostics,routing,context);
    assert.equal(report.status,'OBSERVED_CONFORMANT','Real compaction must retain auditable LF7 values through normal public-hour files');
    assert.equal(report.computedValuesMatch,true);
    assert.equal(report.counts.observedHours,7 * 118);
    assert.equal(JSON.stringify(report).includes(source.sourceKey),false);

    const read = (value = compact, meta = diagnostics, config = routing, selected = manifest) =>
      projectFromFiles(value,meta,config,{ manifest: selected, liveDirectory: temporary });
    assert.equal((await read(compact,null)).reason,'NOT_RECORDED');
    const authenticatedTimes = [];
    const coverageContext = { ...context, coastalWeatherCoverage: {
      observeAuthenticatedHour(time) { authenticatedTimes.push(time); },
    } };
    const unrecorded = await projectFromFiles(compact, null, routing, coverageContext);
    assert.equal(unrecorded.reason, 'NOT_RECORDED');
    assert.deepEqual(authenticatedTimes, [], 'an absent LF7 record must not start reading time files');
    const observed = await projectFromFiles(compact, diagnostics, routing, coverageContext);
    assert.deepEqual(observed, report, 'observing the existing scan preserves the LF7 result');
    assert.deepEqual(authenticatedTimes, Array.from({ length: 118 }, (_, offset) => time(offset)));
    let failedObservations = 0;
    const brokenObserver = { ...context, coastalWeatherCoverage: {
      observeAuthenticatedHour() { failedObservations++; throw new Error('test observer failure'); },
    } };
    assert.deepEqual(await projectFromFiles(compact, diagnostics, routing, brokenObserver), report);
    assert.equal(failedObservations, 1, 'a faulty observer must stop without interrupting LF7');
    assert.equal((await read(compact,{})).reason,'NOT_RECORDED');
    const otherDiagnostics = structuredClone(diagnostics); otherDiagnostics.datasetId = 'other-generation';
    assert.equal((await read(compact,otherDiagnostics)).reason,'GENERATION_MISMATCH');
    const wrongConfig = structuredClone(routing); wrongConfig.zones[zones[0]].enabled = false;
    assert.equal((await read(compact,diagnostics,wrongConfig)).reason,'CONFIGURATION_MISMATCH');
    const first = time(0), firstPart = 'synthetic-part-1';
    const original = JSON.parse(await observationFs.readFile(observationPath.join(temporary,manifest.detailDelivery.hours[first].path),'utf8'));
    const changedHour = async mutate => {
      const document = structuredClone(original); mutate(document);
      const selected = structuredClone(manifest); selected.detailDelivery.hours[first] = await write(document); return selected;
    };
    for (const [label, mutate] of [
      ['dataset',d => { d.datasetId = 'other-generation'; }],
      ['generated',d => { d.generatedAt = time(1); }],
      ['reference',d => { d.productionReferenceAt = time(1); }],
      ['selection',d => { d.delivery.key = time(1); }],
      ['source-details',d => { d.delivery.sourceDetailsSha256 = '1'.repeat(64); }],
      ['model',d => { d.delivery.modelBinding.modelBundleSha256 = '1'.repeat(64); }],
      ['nested-model',d => { d.coastalParts.modelBinding.modelBundleSha256 = '1'.repeat(64); }],
      ['part-zone',d => { d.coastalParts.parts[firstPart].zoneId = zones[1]; }],
      ['part-id',d => { d.coastalParts.parts[firstPart].id = 'other-part'; }],
      ['part-time',d => { d.coastalParts.parts[firstPart].current.time = time(1); }],
      ['weather-time',d => { d.coastalParts.parts[firstPart].current.weather.time = time(1); }],
    ]) assert.equal((await read(compact,diagnostics,routing,await changedHour(mutate))).reason,'PUBLIC_HOUR_UNQUALIFIED',label);
    const changedScalar = await changedHour(d => { d.coastalParts.parts[firstPart].current.weather.waterLevelCm += 0.001; });
    const violation = await read(compact,diagnostics,routing,changedScalar);
    assert.equal(violation.status,'OBSERVED_VIOLATION'); assert.equal(violation.computedValuesMatch,false);
    // The CLI file API must never fall back to seemingly correct in-memory hourly rows.
    assert.equal((await read(full,diagnostics,routing,changedScalar)).status,'OBSERVED_VIOLATION');
    const missingWeather = await changedHour(d => { delete d.coastalParts.parts[firstPart].current.weather; });
    assert.equal((await read(compact,diagnostics,routing,missingWeather)).reason,'COMPUTED_HOUR_MISSING');
    for (const mutate of [
      m => { m.datasetId = 'other-generation'; },
      m => { m.ravScoreModelBinding.modelBundleSha256 = '1'.repeat(64); },
      m => { m.detailDelivery.hours[first].bytes++; },
      m => { m.detailDelivery.hours[first].bytes = 16 * 1024 * 1024 + 1; },
      m => { m.detailDelivery.hours[first].path = '../conditions.json'; },
      m => { delete m.detailDelivery.hours[first]; },
      m => { m.detailDelivery.hours[first].sha256 = '1'.repeat(64); m.detailDelivery.hours[first].path = './forecast/' + '1'.repeat(64) + '.json'; },
    ]) { const selected = structuredClone(manifest); mutate(selected);
      assert.equal((await read(full,diagnostics,routing,selected)).reason,'PUBLIC_HOUR_UNQUALIFIED'); }
    const damagedFile = observationPath.join(temporary,manifest.detailDelivery.hours[first].path);
    const originalBytes = await observationFs.readFile(damagedFile);
    try {
      const corrupted = Buffer.from(originalBytes); corrupted[0] ^= 1;
      await observationFs.writeFile(damagedFile,corrupted);
      assert.equal((await read(full)).reason,'PUBLIC_HOUR_UNQUALIFIED','Outer SHA mismatch cannot fall back');
      authenticatedTimes.length = 0;
      const corruptedCoverage = await projectFromFiles(compact, diagnostics, routing, coverageContext);
      assert.equal(corruptedCoverage.reason, 'PUBLIC_HOUR_UNQUALIFIED');
      assert.deepEqual(authenticatedTimes, [], 'an invalid hash cannot contribute to coastal coverage');
    } finally { await observationFs.writeFile(damagedFile,originalBytes); }
    // Projection equivalence includes fractional/negative/zero and nullish values.
    for (const value of [-12.345678901,0,0.123456789,null,undefined]) {
      const selected = structuredClone(full), row = selected.coastalParts.parts[firstPart].hourly[0];
      row.weather.waterLevelCm = value; row.weather.waterLevelTrendCm3h = value;
      const document = buildPublicDeliveryDocument(selected,package_.details,manifest,'hour',first);
      const transported = JSON.parse(compactJson(document)).coastalParts.parts[firstPart].current.weather;
      assert.equal(transported.waterLevelCm ?? null,value ?? null);
      assert.equal(transported.waterLevelTrendCm3h ?? null,value ?? null);
    }
    // Exercise the current 12 raw + 106 encoded normal transport, with actual map
    // frames from its existing producer rather than an invented schema marker.
    const { createMapHourWriter } = await import('./lib/public-map-hour-projection.mjs');
    const { writeColdPublicHour } = await import('./lib/public-cold-hour-transport.mjs');
    const cold = structuredClone(manifest); cold.zoneRegistryFeatureCount = 7;
    cold.detailDelivery.mapHoursLandingSchema = 1;
    const writer = createMapHourWriter({ manifest: cold, liveDirectory: temporary, zoneIds: zones,
      coastalParts: { zones: Object.fromEntries(zones.map((id,i) => [id,[{ sourceZoneId:id,partId:'synthetic-part-'+(i+1) }]])) },
      zoneRegistry: { type:'FeatureCollection',features:zones.map(id => ({ type:'Feature',properties:{id,zoneStatus:'active'},geometry:null })) } });
    for (let i = 0; i < 118; i++) {
      const entry = { ...manifest.detailDelivery.hours[time(i)],kind:'hour',key:time(i) };
      const raw = await observationFs.readFile(observationPath.join(temporary,entry.path));
      await writer.write(entry,JSON.parse(raw));
      if (i >= 12) cold.detailDelivery.hours[entry.key] = await writeColdPublicHour({ liveDirectory:temporary,entry,raw });
    }
    cold.detailDelivery.mapHours = writer.descriptors; cold.detailDelivery.coldHoursSchema = 1;
    assert.equal((await read(compact,diagnostics,routing,cold)).status,'OBSERVED_CONFORMANT');
    const badLogical = structuredClone(cold); badLogical.detailDelivery.hours[time(12)].rawSha256 = '2'.repeat(64);
    assert.equal((await read(compact,diagnostics,routing,badLogical)).reason,'PUBLIC_HOUR_UNQUALIFIED');
    for (const result of [report,violation,await read(compact,null)]) {
      const serialized = JSON.stringify(result);
      assert.equal(serialized.includes(source.sourceKey),false); assert.equal(result.rawValuesIncluded,false);
      assert.equal(serialized.includes('waterLevelCm'),false); assert.equal(serialized.includes(firstPart),false);
    }
    console.log('LF7_COMPACT_PUBLIC_HOURS: PASS; real compactor, normal public-hour builder and 826 scalar tuples.');
  } finally {
    const absolute = observationPath.resolve(temporary), allowed = observationPath.resolve(observationTmpdir()) + observationPath.sep;
    assert.ok(absolute.startsWith(allowed) && observationPath.basename(absolute).startsWith('rr-lf7-public-hour-'));
    await observationFs.rm(absolute,{recursive:true,force:true});
  }
}
await assertLf7CompactedPublicHourAcceptance(projectLf7WaterRoutingAcceptanceFromPublicHours);
