import { isDeepStrictEqual } from 'node:util';
import {
  ACCEPTED_FORECAST_HOURS,
  SHORT_DMI_WATER_GAP_HOURS,
  WATER_LEVEL_JUMP_WARN_CM,
  CURRENT_VECTOR_SEMANTICS_VERSION,
  num,
  ravScoreNumber,
  zonePoint,
  samePoint,
  withoutCurrent,
  withOnlyVerifiedCurrent,
  haversineKm,
  dmiCollections,
  bulkZoneToForecastRecord,
  publicCurrentDecoderTransition,
  buildPartDmiForecastWithProtectedRetention,
  buildPrivateDmiRecoveryRecord,
  verifiedFeggesundNeighborSource,
  ATOMIC_COMPONENT_TUPLE_KEYS,
  atomicComponentTupleValues,
  selectAtomicComponentTuple,
  exactPublicForecastTimes,
  materializeExactPublicWeatherHorizon,
  mergeHourlyPreferDmi,
} from './lib/private-dmi-recovery-record.mjs';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { assertWeatherTransportSettlement, isWeatherTransportStopUnproved, throwWeatherTransportStopUnproved } from './lib/weather-transport-settlement.mjs';
import { writePublicRuntimeFromFull } from './public-conditions-lib.mjs';
import { hydratePrivateConditionsHourly, packPrivateConditionsHourly } from './lib/private-conditions-hourly.mjs';
import { enrichCurrentProvenanceDocuments } from './enrich-current-provenance.mjs';
import { build as buildPublicCoastalParts } from './build-public-coastal-parts-v2.mjs';
import {
  integratedRavScoreProfileReadiness,
  integratedRavScoreReferenceReadiness,
  publicRavScoreConfigurationFromDocument,
  resolvePublicRavScoreProfile,
  selectPublicRavScoreResult,
} from '../js/core/ravscore-public-model.js';
import {
  RAVSCORE_CURRENT_SUPPLY_POLICY,
  RAVSCORE_PUBLIC_FORECAST_HOURS,
  assertRavScoreModelBinding,
  ravScoreModelBinding,
} from '../js/core/ravscore-model-contract.js';
import {
  buildIntegratedPublicScoreAvailability,
} from '../js/core/ravscore-public-runtime-contract.js';
import { buildPublicWeatherSourceAge } from '../js/core/ravscore-public-weather-source-age.js';
import { ravScoreVerifiedEvidenceTrust } from '../js/core/ravscore-evidence-trust-contract.js';
import { recommendWaterStationBracket } from '../js/core/water-station-routing.js';
import {
  DMI_FORECAST_HOURS,
  buildDmiForecastHourly,
  canonicalForecastHour,
  createDmiForecastRecord,
  dmiForecastCoverage,
  normalizeForecastHourly,
  inspectDmiForecastGridSampling,
  interpolateWaterLevelStations,
  interpolateWaterLevelAlongCoast,
  selectDmiForecastAt
} from './lib/dmi-forecast-store.mjs';
import {
  buildDmiMarineComponentwiseHourly,
  recoverDmiMarineRunSeamHours,
} from './lib/dmi-marine-run-seam-recovery.mjs';
import { buildDataQuality } from './lib/data-quality.mjs';
import { repairWaterLevelContinuity } from './lib/water-level-continuity.mjs';
import { readDmiBulkDocument } from './lib/dmi-bulk-storage.mjs';
import { readCurrentPrivateRuntimeCompanions } from './read-authenticated-dmi-current-companions.mjs';
import {
  readRetainedOpenMeteoCurrentHistory,
  appendRetainedOpenMeteoCurrentHistory,
  createOpenMeteoHistoryCalibration,
  applyOpenMeteoHistoryCalibration,
} from './lib/retained-open-meteo-current-history.mjs';
import { readDmiForecastFile, writeDmiForecastFileAtomic, isDmiForecastCheckpointStopUnproved } from './lib/dmi-forecast-file.mjs';
import { dmiWaveDirectionMatchesSource } from './lib/dmi-wave-tuple-proof.mjs';
import { originalContextForProtectedDmiCurrent, verifiedProtectedDmiPartHourly } from './lib/protected-dmi-current-context.mjs';
import { mergeProtectedLiveCurrentPilotIntoRecord,
  mergeActiveNativeLiveCurrentPilotIntoRecord } from './lib/protected-live-current-assembly.mjs';
import { createProtectedDmiNativeCurrentInspector, buildProtectedDmiNativeCurrentProofs, verifyProtectedDmiNativeCurrentProof } from './lib/protected-dmi-native-current-proofs.mjs';
import { readDmiLegacyCurrentOriginals } from './lib/dmi-legacy-current-originals.mjs';
import { packDmiPartContinuity, unpackDmiPartContinuity } from './lib/dmi-part-continuity.mjs';
import { countDmiBackedZones, createPersistentDmiStore, prioritizeDmiFeatures, summarizeAvailableCoverage } from './lib/dmi-acquisition-state.mjs';
import { buildWaterSourceForecastIndex, applyWaterSourceForecastStatus, applyWaterSourceRouting, applyVerifiedWaterSourceRoutingToPartHourly, packWaterSourceForecastContinuity, unpackWaterSourceForecastContinuity, lf7WaterOnlyZone, summarizeLf7WaterRouting, summarizeRomoWaterT3 } from './lib/water-source-forecast-routing.mjs';
import { buildFurWaterRoutingDiagnostic } from './lib/fur-water-routing-diagnostic.mjs';
import { applyCurrentTransportToHistory } from './lib/current-transport-history.mjs';
import { retainWeatherHistory, RESEARCH_HISTORY_HOURS } from './lib/weather-history-retention.mjs';
import { buildEffectiveRoutingCacheAlerts } from './lib/water-station-routing-alerts.mjs';
import { flowPointsFromForecastRecord } from './lib/flow-points-from-forecast-record.mjs';
import { writeBoundedJsonAtomic } from './lib/bounded-json-writer.mjs';
import {
  PRIVATE_PUBLIC_HOUR_DELIVERY_PACK_FILE,
} from './lib/private-weather-component-inventory.mjs';
import {
  buildPrivatePublicHourDeliveryPack,
  compactPrivateConditionsForPersistence,
  installPrivateConditionsAndHourPack,
} from './lib/public-hour-delivery-pack.mjs';
import {
  selectLatestLocalScoreRowAtOrBefore,
} from './lib/local-current-reference.mjs';
import { localPartRuntimeProperties } from './lib/local-part-runtime.mjs';
import {
  readLiveCurrentPilot,
  controlledLiveCurrentProofStatus,
  latestVerifiedNativeCadenceSampleForPart,
  nativeCadenceHoldHoursForPart,
} from './lib/live-current-pilot.mjs';
import { resolveProductionReferenceTime } from './lib/production-reference-time.mjs';
import { OPEN_METEO_FUTURE_HOURS, trimOpenMeteoForecast } from './lib/open-meteo-forecast-window.mjs';
import { buildOpenMeteoIndependentHourlyComponents, fetchOpenMeteoComponentResponses } from './lib/open-meteo-hourly-components.mjs';
import { OPEN_METEO_PART_COMPONENTS, OPEN_METEO_NATIVE_NEAREST_POLICIES, openMeteoComponentRequestParts, openMeteoComponentGridMatches } from './lib/open-meteo-part-bank.mjs';
import { preferQualifiedDmiComponentSource } from './lib/weather-component-selection.mjs';
import { prepareWeatherComponentRuntime, persistWeatherComponentSelections, verifiedPartScalarPlanningHourly } from './lib/weather-component-runtime.mjs';
import {
  createBalticCurrentSeriesObservation, observeBalticCurrentSeries, observeLf7ReplayCurrentCollections,
  safeCurrentHistoryComparison, safeLf7CurrentHistoryPart, safeWeatherComponentSummary,
  safeWaterTemperatureEligibility, safeWeatherSourceAgeComparison, shouldCompareCurrentHistoryPart, summarizeLf7CurrentHistory,
} from './lib/weather-component-safe-summary.mjs';
import { recordSelectedWeatherComponents } from './lib/weather-component-selection-history.mjs';
import {
  CANDIDATE_G_OPERATIONAL_ROLLBACK_ID,
  assertCandidateGRollbackContinuation,
  candidateGRollbackReferenceReadiness,
  candidateGRollbackScoreProfile,
} from './lib/ravscore-candidate-g-rollback-runtime.mjs';
import {
  RAVSCORE_WEIGHTS as CANDIDATE_G_ROLLBACK_WEIGHTS,
  ravScoreModelBinding as candidateGRollbackModelBinding,
} from './rollback-assets/ravscore-model-contract.js';
import {
  assertCoastalPointActivationStateInjection,
  selectCoastalPointCandidateGRollbackContinuation,
} from './lib/coastal-point-staging-contract.mjs';
import { loadRavScoreContinuationCheckpointForTarget } from './ravscore-continuation-checkpoint.mjs';
import { assertWeatherStateEpochInputViewForTarget }
  from './lib/weather-state-epoch-input-view.mjs';
import {
  RAVSCORE_CURRENT_VECTOR_SEMANTICS_VERSION,
  RAVSCORE_LOCAL_MARGIN_POINTS,
  buildIntegratedPartPublicProjection,
  buildIntegratedZoneHourlyProjection,
  coastNormalSpeedMpsFromUv,
  dmiExpectedIdentityForPart,
  eligibleDmiForecastComponentSource as verifiedDmiForecastComponentSource,
  eligibleDmiNativeComponentSource as verifiedDmiNativeComponentSource,
  eligibleBulkCurrent as verifiedBulkCurrent,
  verifiedIntegratedPartHourly,
  assertDmiPartHourlyGridSamplingApplicable,
} from './lib/ravscore-production-adapters.mjs';
import {
  FEGGESUND_WAVE_DISPOSITIONS,
  FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS,
  FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID,
  bindVerifiedFeggesundWaveSource,
  buildFeggesundWaveCoverageProof,
  buildFeggesundWaveInputProofEntry,
  buildFeggesundWaveProxy,
} from './lib/feggesund-wave-proxy.mjs';
import {
  buildRavScoreProductionPartSeries,
  ravScoreOwnerCurrentHistoryStartAt,
  readOwnerCurrentTransitionArchive,
  retainOwnerCurrentTransitionOriginal,
  selectRavScoreProductionInitialState,
} from './lib/ravscore-production-part-pipeline.mjs';
import {
  readEstablishedNativeCurrentOrigin,
  buildEstablishedNativeCurrentOriginAttestation,
} from './lib/established-native-current-origin.mjs';
import { CURRENT_FAMILY_COLD_START_CONTEXT_ENV,
  loadCurrentFamilyColdStartForTarget, currentFamilyColdStartScoreInputs,
  currentFamilyColdStartAcquisitionChoices, currentFamilyColdStartScalarRecord }
  from './current-family-cold-start.mjs';
import { ARCHIVED_WEATHER_RESTART_CONTEXT_ENV,
  loadArchivedWeatherRestartInputViewForTarget } from './archived-weather-restart.mjs';
import { archivedWeatherRestartScoreInputs } from './lib/archived-weather-restart-input-view.mjs';
import { summarizeRavScoreInitialCurrentWindow } from './lib/ravscore-initial-current-window-audit.mjs';
import { summarizeSavedCurrentReplayGridFailure } from './lib/saved-current-replay-grid-audit.mjs';
import { createSavedCurrentForwardOriginalPlan, persistSavedCurrentForwardOriginalPlan }
  from './lib/saved-current-forward-original-plan.mjs';
import {
  buildNewestValidRavScoreRecoverySources,
  summarizeIsolatedRavScoreWaveReplayConflicts,
  summarizeRavScoreCurrentRecoveryConflicts,
  summarizeRavScoreWaveRecoveryConflictCandidates,
} from './lib/ravscore-recovery-source-priority.mjs';
import {
  exactNationalOperationalColdReplayInitialization,
} from './lib/ravscore-operational-state-readiness.mjs';
import {
  RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES,
  RAVSCORE_RECOVERY_REPLAY_MAXIMUM_AGE_HOURS,
  buildRavScoreRecoveryReplay,
  ravScoreRecoverySourceStartAt,
} from './lib/ravscore-recovery-replay.mjs';
import {
  historicalWaveMeasuredColdPipelineInitialization,
  loadHistoricalWaveInputTransition,
} from './lib/historical-wave-input-transition.mjs';
import {
  CANDIDATE_G_RECONSTRUCTED_STATE_SCHEMA_VERSION,
} from '../js/core/ravscore-candidate-g-state-pipeline.js';
import {
  buildBoundedCurrentTransportMemory,
  CURRENT_TRANSPORT_POTENTIAL_RECOMMENDED_RESEARCH_PROFILE,
  RECONSTRUCTED_TRANSPORT_EVIDENCE_TRUST_STATUS,
  isReconstructedTransportEvidence,
} from '../js/core/ravscore-regime-memory.js';

const ZONES_PATH = 'data/zones.geojson';
const COASTAL_PARTS_SOURCE_PATH = 'data/geometry-v2/active-national-coastal-parts/manifest.json';
const OUTPUT_PATH = 'data/live/conditions.json';
const DMI_ROOT = 'https://opendataapi.dmi.dk/v1/forecastedr/collections';
const DMI_OCEAN_OBS_ROOT = 'https://opendataapi.dmi.dk/v2/oceanObs/collections';
const HEALTH_PATH = 'data/live/weather-health.json';
const DMI_FORECAST_STORE_PATH = 'data/live/dmi-forecast-cache.json';
const DMI_BULK_CACHE_PATH = process.env.DMI_BULK_CACHE_PATH || 'data/live/dmi-bulk-cache.json';
const DEPLOYED_DMI_BULK_CACHE_PATH = '.cache/deployed-dmi-bulk-cache.json';
const RUNTIME_DIAGNOSTICS_PATH = 'data/live/ravradar-runtime-diagnostics.json';
const CANDIDATE_G_MEASURED_WARMUP_STATUS = 'BUILDING_MEASURED_ONLY';
const CANDIDATE_G_MEASURED_WARMUP_EVIDENCE_POLICY = 'MEASURED_ONLY';
const WATER_STATION_ROUTING_PATH = 'data/water-level-station-routing.json';
const WATER_STATION_INVENTORY_PATH = 'data/live/dmi-water-stations.json';
const OFFICIAL_WATER_STATION_SUPPLEMENT_PATH = 'data/dmi-official-water-stations.json';
const WATER_STATION_ROUTING_AUDIT_PATH = 'data/live/water-station-routing-audit.json';
const WATER_STATION_NOTIFICATIONS_PATH = 'data/live/water-station-notifications.json';
const RAVSCORE_PROFILE_SELECTION_PATH = 'data/admin/ravscore-profile-selection.json';
const COASTAL_POINT_STATE_INJECTION_PATH = '.cache/coastal-point-staging/activation-state-injection.json';
const RAVSCORE_CONTINUATION_CHECKPOINT_PATH = '.cache/ravscore-continuation-checkpoint/checkpoint.json';
// Shared recovery record: constants
const ALERT_MAX_PER_24H = Number(process.env.WEATHER_ALERT_MAX_PER_24H ?? 2);
const ALERT_FAILURE_MINUTES = Number(process.env.WEATHER_ALERT_FAILURE_MINUTES ?? 60);
const REQUEST_TIMEOUT_MS = Number(process.env.WEATHER_REQUEST_TIMEOUT_MS ?? 30000);
const DMI_OCEAN_REQUEST_TIMEOUT_MS = Number(process.env.DMI_OCEAN_REQUEST_TIMEOUT_MS ?? 60000);
const REQUEST_GAP_MS = Number(process.env.DMI_REQUEST_GAP_MS ?? 12000);
const DMI_MAX_RETRIES = Number(process.env.DMI_MAX_RETRIES ?? 0);
const DMI_LIVE_ZONE_BUDGET = Math.max(1, Number(process.env.DMI_LIVE_ZONE_BUDGET ?? 4));
const DMI_RETRY_JITTER_MIN_MS = Math.max(0, Number(process.env.DMI_RETRY_JITTER_MIN_MS ?? 30000));
const DMI_RETRY_JITTER_MAX_MS = Math.max(DMI_RETRY_JITTER_MIN_MS, Number(process.env.DMI_RETRY_JITTER_MAX_MS ?? 180000));
const DMI_REQUEST_BUDGET = Math.max(1, Number(process.env.DMI_REQUEST_BUDGET ?? 6));
const DMI_REQUEST_CONCURRENCY = Math.max(1, Number(process.env.DMI_REQUEST_CONCURRENCY ?? 1));
const DMI_CACHE_REFRESH_BELOW_HOURS = Math.max(1, Number(process.env.DMI_CACHE_REFRESH_BELOW_HOURS ?? 24));
const DMI_SCHEDULE_INTERVAL_MINUTES = Math.max(1, Number(process.env.DMI_SCHEDULE_INTERVAL_MINUTES ?? 10));
const DMI_OBSERVATION_INTERVAL_MINUTES = Math.max(10, Number(process.env.DMI_OBSERVATION_INTERVAL_MINUTES ?? 60));
const STATION_CACHE_GRACE_HOURS = Math.max(1, Number(process.env.STATION_CACHE_GRACE_HOURS ?? 6));
const DMI_DEPLOYED_CACHE_URL = process.env.DMI_DEPLOYED_CACHE_URL ?? null;
const WEATHER_CACHE_ONLY = process.env.RAVRADAR_WEATHER_CACHE_ONLY === 'true';
// Bounded normal-run residual work; saved-weather/code delivery never fetches.
const COMPONENT_COPERNICUS_BUDGET_MS = WEATHER_CACHE_ONLY ? 0
  : Number(process.env.RAVRADAR_COMPONENT_COPERNICUS_BUDGET_MS ?? 90_000);
const COMPONENT_OPEN_METEO_BUDGET_MS = WEATHER_CACHE_ONLY ? 0
  : Number(process.env.RAVRADAR_COMPONENT_OPEN_METEO_BUDGET_MS ?? 600_000);
const WEATHER_CONCURRENCY = Math.max(1, Number(process.env.WEATHER_CONCURRENCY ?? 6));
const PROVIDER_FAILURE_THRESHOLD = Math.max(1, Number(process.env.WEATHER_PROVIDER_FAILURE_THRESHOLD ?? 4));
const PROVIDER_COOLDOWN_MS = Number(process.env.WEATHER_PROVIDER_COOLDOWN_MS ?? 10 * 60 * 1000);
const USER_AGENT = process.env.WEATHER_USER_AGENT ?? 'RavRadar/2.4 (central weather updater)';
const APP_VERSION = JSON.parse(await fs.readFile('package.json', 'utf8')).version;
const RAVSCORE_PROFILE_CONFIGURATION = publicRavScoreConfigurationFromDocument(
  await fs.readFile(RAVSCORE_PROFILE_SELECTION_PATH, 'utf8').then(JSON.parse).catch(() => null),
);
const PIPELINE_RUN_ID = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT ?? '1'}` : `local-${Date.now()}`;
// Shared recovery record: vector
const RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODE =
  process.env.RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODE
    ?? RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES.automatic;
const RAVSCORE_FIRST_CUTOVER_SOURCE_VALIDATED =
  process.env.RAVSCORE_FIRST_CUTOVER_SOURCE_VALIDATED === 'true';
const RAVSCORE_STATELESS_INTEGRATED_COLD_START_ALLOWED =
  process.env.RAVSCORE_STATELESS_INTEGRATED_COLD_START_ALLOWED === 'true';
const RAVSCORE_CURRENT_TRACE_PATH =
  process.env.RAVSCORE_CURRENT_TRACE_PATH?.trim() || null;
const RAVSCORE_HISTORICAL_WAVE_TRANSITION_PATH =
  process.env.RAVSCORE_HISTORICAL_WAVE_TRANSITION_PATH?.trim() || null;
const RAVSCORE_CURRENT_TRACE_PART_IDS = new Set(
  (process.env.RAVSCORE_CURRENT_TRACE_PART_IDS ?? '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean),
);
const WATER_TEMPERATURE_TRACE_PARTS = new Set([
  'dk-b05-24-national-part-03', 'dk-b05-24-national-part-06',
  'dk-b12-05-national-part-02', 'dk-b12-05-national-part-03',
]);
const RAVSCORE_EFFECTIVE_FIRST_CUTOVER_BOOTSTRAP_MODE =
  RAVSCORE_STATELESS_INTEGRATED_COLD_START_ALLOWED
    ? RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES.integratedStateLessRecovery
    : RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODE;
const RAVSCORE_EFFECTIVE_FIRST_CUTOVER_SOURCE_VALIDATED =
  RAVSCORE_STATELESS_INTEGRATED_COLD_START_ALLOWED
    ? false
    : RAVSCORE_FIRST_CUTOVER_SOURCE_VALIDATED;
if (!Object.values(RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES)
  .includes(RAVSCORE_EFFECTIVE_FIRST_CUTOVER_BOOTSTRAP_MODE)) {
  throw new Error('Unknown RavScore first-cutover bootstrap mode');
}

const coldPath = process.env[CURRENT_FAMILY_COLD_START_CONTEXT_ENV.path];
const coldSha256 = process.env[CURRENT_FAMILY_COLD_START_CONTEXT_ENV.sha256];
const coldRequested = coldPath !== undefined || coldSha256 !== undefined;
const archivedRestartRequested = process.env[ARCHIVED_WEATHER_RESTART_CONTEXT_ENV.path] !== undefined
  || process.env[ARCHIVED_WEATHER_RESTART_CONTEXT_ENV.sha256] !== undefined;
if (archivedRestartRequested && (!WEATHER_CACHE_ONLY || coldRequested
  || ![undefined, 'false'].includes(process.env.RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP)
  || ![undefined, 'false'].includes(process.env.CHECKPOINT_ONLY)
  || process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE !== 'true'
  || process.env.RAVRADAR_DMI_LEGACY_CURRENT_EXPECTATION
  || process.env.DMI_PART_CONTINUITY_DONOR_PATH
  || process.env.RAVRADAR_SAVED_CURRENT_REPLAY_DIAGNOSTIC
  || process.env.RAVRADAR_SAVED_CURRENT_FORWARD_ORIGINAL_PLAN
  || RAVSCORE_HISTORICAL_WAVE_TRANSITION_PATH
  || RAVSCORE_STATELESS_INTEGRATED_COLD_START_ALLOWED
  || RAVSCORE_FIRST_CUTOVER_SOURCE_VALIDATED
  || RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODE !== RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES.automatic)) {
  throw new Error('ARCHIVED_WEATHER_RESTART_MODE_COLLISION');
}
if (coldRequested && (!coldPath || !coldSha256 || archivedRestartRequested
  || ![undefined, 'false'].includes(process.env.RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP)
  || ![undefined, 'false'].includes(process.env.CHECKPOINT_ONLY)
  || process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE !== 'true'
  || process.env.RAVRADAR_DMI_LEGACY_CURRENT_EXPECTATION
  || RAVSCORE_HISTORICAL_WAVE_TRANSITION_PATH
  || RAVSCORE_STATELESS_INTEGRATED_COLD_START_ALLOWED
  || RAVSCORE_FIRST_CUTOVER_SOURCE_VALIDATED
  || RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODE !== RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES.automatic)) {
  throw new Error('CURRENT_FAMILY_COLD_START_MODE_COLLISION');
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
// Shared recovery record: numbers
const round = (value, digits = 2) => Number.isFinite(value) ? Number(value.toFixed(digits)) : null;
const normalizeDegrees = value => ((value % 360) + 360) % 360;
const scoreDigest = value => JSON.stringify(value);
const randomJitterMs = () => DMI_RETRY_JITTER_MIN_MS + Math.floor(Math.random() * Math.max(1, DMI_RETRY_JITTER_MAX_MS - DMI_RETRY_JITTER_MIN_MS + 1));
function parseRetryAfterMs(value) {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const when = Date.parse(value);
  return Number.isFinite(when) ? Math.max(0, when - Date.now()) : null;
}

let nextDmiRequestAt = 0;
let activeDmiRequests = 0;
const dmiRequestWaiters = [];

async function acquireDmiRequestSlot() {
  if (activeDmiRequests < DMI_REQUEST_CONCURRENCY) { activeDmiRequests += 1; return; }
  await new Promise(resolve => dmiRequestWaiters.push(resolve));
  activeDmiRequests += 1;
}

function releaseDmiRequestSlot() {
  activeDmiRequests = Math.max(0, activeDmiRequests - 1);
  dmiRequestWaiters.shift()?.();
}
let dmiTransientFailure = false;
let dmiRateLimitedUntil = 0;
let dmiRequestBudgetUsed = 0;
let dmiRateLimitTriggered = false;
let dmiHttp429Count = 0;
const dmiAcquisitionStats = { assignedZoneIds: [], attemptedZoneIds: [], successfulZoneIds: [], stoppedZoneIds: [], cursorAdvancedForZoneIds: [] };
let dmiObservationSkipReason = null;
let dmiPersistentRuntime = {
  nextZoneCursor: 0,
  rateLimitedUntil: null,
  lastAttemptedZoneId: null,
  lastAttemptAt: null,
  lastSuccessfulZoneId: null,
  lastSuccessAt: null,
  lastObservationAt: null
};
const providerRuntime = new Map();

function providerState(name) {
  if (!providerRuntime.has(name)) providerRuntime.set(name, { failures: 0, circuitOpenedAt: null, lastAttemptAt: null, lastSuccessAt: null, lastError: null, requests: 0, successes: 0, latencyTotalMs: 0 });
  return providerRuntime.get(name);
}

function providerCircuitOpen(name) {
  const state = providerState(name);
  if (!state.circuitOpenedAt) return false;
  if (Date.now() - state.circuitOpenedAt >= PROVIDER_COOLDOWN_MS) { state.circuitOpenedAt = null; state.failures = 0; return false; }
  return true;
}
let dmiWaterStationsPromise = null;
let dmiLatestSeaLevelPromise = null;
let dmiSeaLevelObservationRun = { attempted: false, succeeded: false, parameters: {}, featureCount: 0, validLevelCount: 0, error: null };
const DMI_WATER_LEVEL_PARAMETER_IDS = ['sealev_ln', 'sealev_dvr', 'sea_reg'];
let waterStationRoutingPromise = null;

async function waterStationRouting() {
  if (!waterStationRoutingPromise) {
    waterStationRoutingPromise = fs.readFile(WATER_STATION_ROUTING_PATH, 'utf8')
      .then(text => JSON.parse(text))
      .then(data => data?.zones && typeof data.zones === 'object' ? data : { schemaVersion: 1, zones: {} })
      .catch(() => ({ schemaVersion: 1, zones: {} }));
  }
  return waterStationRoutingPromise;
}


async function fetchJson(url, { provider, retries = 1, dmi = false, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  assertWeatherTransportSettlement();
  if (WEATHER_CACHE_ONLY) {
    const error = new Error(provider + ': network disabled in weather cache-only mode');
    error.code = 'WEATHER_CACHE_ONLY_NETWORK_DISABLED';
    throw error;
  }
  if (dmi && dmiRequestBudgetUsed >= DMI_REQUEST_BUDGET) {
    const error = new Error(`${provider}: DMI requestbudget opbrugt (${DMI_REQUEST_BUDGET} kald)`);
    error.code = 'DMI_REQUEST_BUDGET_EXHAUSTED';
    throw error;
  }
  if (dmi && Date.now() < dmiRateLimitedUntil) {
    const seconds = Math.ceil((dmiRateLimitedUntil - Date.now()) / 1000);
    const error = new Error(`${provider}: DMI rate-limit cooldown active (${seconds}s tilbage)`);
    error.code = 'DMI_RATE_LIMIT_COOLDOWN';
    throw error;
  }
  const state = providerState(provider);
  if (providerCircuitOpen(provider)) {
    const error = new Error(`${provider}: circuit breaker active`);
    error.code = 'CIRCUIT_OPEN';
    throw error;
  }
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    assertWeatherTransportSettlement();
    if (dmi) {
      if (dmiRequestBudgetUsed >= DMI_REQUEST_BUDGET) {
        const error = new Error(`${provider}: DMI requestbudget opbrugt (${DMI_REQUEST_BUDGET} kald)`);
        error.code = 'DMI_REQUEST_BUDGET_EXHAUSTED';
        throw error;
      }
      dmiRequestBudgetUsed += 1;
      await acquireDmiRequestSlot();
      const wait = Math.max(0, nextDmiRequestAt - Date.now());
      if (wait) await sleep(wait);
      nextDmiRequestAt = Date.now() + REQUEST_GAP_MS;
    }
    const startedAt = Date.now();
    state.lastAttemptAt = new Date().toISOString();
    state.requests += 1;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    let response = null, bodySettled = false, cancellation = null;
    try {
      assertWeatherTransportSettlement();
      response = await fetch(url, {
        headers: { Accept: 'application/json, application/geo+json', 'User-Agent': USER_AGENT },
        signal: controller.signal
      });
      if (!response.ok) {
        const error = new Error(`${provider}: HTTP ${response.status}`);
        error.status = response.status;
        const retryAfterHeader = response.headers.get('retry-after');
        if (retryAfterHeader) error.retryAfter = Number(retryAfterHeader);
        throw error;
      }
      const text = await response.text();
      bodySettled = true; // Fulfilled body consumption, before JSON parsing.
      const data = JSON.parse(text);
      assertWeatherTransportSettlement();
      state.failures = 0;
      state.circuitOpenedAt = null;
      state.lastSuccessAt = new Date().toISOString();
      state.lastError = null;
      state.successes += 1;
      state.latencyTotalMs += Date.now() - startedAt;
      return data;
    } catch (error) {
      const firstFailure = { error }; // Never use error truthiness for ownership.
      if (response && !bodySettled) {
        try {
          cancellation = response.body?.cancel();
          await cancellation;
          bodySettled = true;
        } catch {
          controller.abort();
          throwWeatherTransportStopUnproved({ response, controller, cancellation }, firstFailure.error);
        }
      }
      assertWeatherTransportSettlement();
      lastError = error?.name === 'AbortError' ? new Error(`${provider}: timeout after ${timeoutMs} ms`) : error;
      state.failures += 1;
      state.lastError = lastError instanceof Error ? lastError.message : String(lastError);
      state.latencyTotalMs += Date.now() - startedAt;
      if (state.failures >= PROVIDER_FAILURE_THRESHOLD) state.circuitOpenedAt = Date.now();
      if (dmi && (error?.status === 429 || error?.name === 'AbortError' || error instanceof TypeError)) dmiTransientFailure = true;
      if (dmi && error?.status === 429) {
        dmiRateLimitTriggered = true;
        dmiHttp429Count += 1;
        const retryAfterSeconds = Number(error?.retryAfter);
        const cooldownMs = Number.isFinite(retryAfterSeconds) ? Math.max(60_000, retryAfterSeconds * 1000) : 15 * 60 * 1000;
        dmiRateLimitedUntil = Math.max(dmiRateLimitedUntil, Date.now() + cooldownMs);
        dmiPersistentRuntime.rateLimits ??= {};
        dmiPersistentRuntime.rateLimits.forecastEdr = { ...(dmiPersistentRuntime.rateLimits.forecastEdr ?? {}), rateLimitedUntil: new Date(dmiRateLimitedUntil).toISOString(), last429At: new Date().toISOString() };
        state.circuitOpenedAt = Date.now();
        throw lastError;
      }
      const retryable = error?.status >= 500 || error?.name === 'AbortError' || error instanceof TypeError;
      if (!retryable || attempt >= retries) throw lastError;
      await sleep(Math.min(5000, 750 * 2 ** attempt));
    } finally {
      controller.abort();
      clearTimeout(timeout);
      if (dmi && (!response || bodySettled)) releaseDmiRequestSlot();
    }
  }
  throw lastError ?? new Error(`${provider}: ukendt fejl`);
}


async function fetchAllFeatures(baseUrl, params, options = {}, { pageSize = 1000, maxPages = 20 } = {}) {
  const all = [];
  let nextUrl = null;
  for (let page = 0; page < maxPages; page += 1) {
    const query = new URLSearchParams({ ...params, limit: String(pageSize), offset: String(page * pageSize) });
    const data = await fetchJson(nextUrl ?? `${baseUrl}?${query}`, options);
    const features = Array.isArray(data.features) ? data.features : [];
    all.push(...features);
    nextUrl = (data.links ?? []).find(link => link?.rel === 'next' && link?.href)?.href ?? null;
    if (!nextUrl && features.length < pageSize) break;
  }
  return all;
}

function pointInRing(point, ring) {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    const intersects = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInFeature(point, feature) {
  const geometry = feature?.geometry;
  if (!geometry) return false;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  return polygons.some(polygon => pointInRing(point, polygon[0]) && !(polygon.slice(1).some(hole => pointInRing(point, hole))));
}

function stationSiteKey(station) {
  const normalizedName = String(station.name ?? '')
    .toLocaleLowerCase('da-DK')
    .replace(/\b(havn|station)\b/g, '')
    .replace(/\b[ivx]+\b$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const [lon, lat] = station.point ?? [];
  return `${normalizedName}|${Number(lon).toFixed(3)}|${Number(lat).toFixed(3)}`;
}

function deduplicateStationSites(stations, levels) {
  const bySite = new Map();
  for (const station of stations) {
    const level = levels.get(station.stationId);
    if (!level || !Number.isFinite(Number(level.valueCm))) continue;
    const key = stationSiteKey(station);
    const existing = bySite.get(key);
    const candidateTime = Date.parse(level.observed) || 0;
    const existingTime = existing ? (Date.parse(levels.get(existing.stationId)?.observed) || 0) : -1;
    if (!existing || candidateTime > existingTime) bySite.set(key, station);
  }
  return [...bySite.values()];
}

// Shared recovery record: points

function withoutZoneCurrent(zone) {
  if (!zone) return null;
  const sources = { ...(zone.sources ?? {}), current: { provider: 'missing', fallback: false, fallbackReason: 'Ingen verificeret DMI-vandkolonne og dybdelag' } };
  const flowPoints = zone.flowPoints ? {
    ...zone.flowPoints,
    current: Array.isArray(zone.point) ? zone.point : null,
    sources: { ...(zone.flowPoints.sources ?? {}), current: 'zone-marine-anchor' },
  } : zone.flowPoints;
  return {
    ...zone,
    sources,
    flowPoints,
    current: {
      ...(zone.current ?? {}),
      currentSpeedMps: null,
      currentDirectionDeg: null,
      currentUMps: null,
      currentVMps: null,
      currentProvenance: { status: 'unverified', reason: 'no-verified-dmi-water-column' },
    },
    forecast: zone.forecast ? withoutCurrent(zone.forecast) : zone.forecast,
  };
}


// Legacy display/history policy only; PART admission remains independently
// verified. Explicit row sources win over a containing cache's provider.
function retainOnlyDmiWaterLevel(row, inheritedProvider = null) {
  if (!row) return row;
  const provider = row.sources?.waterLevel?.provider ?? row.waterLevelProvenance?.provider
    ?? row.waterLevelSource ?? inheritedProvider;
  if (typeof provider === 'string' && /^dmi(?:$|-)/.test(provider)) return row;
  const clean = { ...row, waterLevelCm: null, waterLevelTrendCm3h: null };
  for (const key of Object.keys(clean)) {
    if (key.startsWith('waterLevel') && !['waterLevelCm', 'waterLevelTrendCm3h'].includes(key)) delete clean[key];
  }
  if (row.sources) clean.sources = { ...row.sources, waterLevel: { provider: 'missing', fallback: false,
    fallbackReason: 'Vandstand bruger kun DMI' } };
  return clean;
}

function retainOnlyDmiZoneWaterLevel(zone) {
  if (!zone) return zone;
  const clean = { ...zone, current: retainOnlyDmiWaterLevel(zone.current,
    zone.sources?.waterLevel?.provider ?? zone.provider) };
  for (const key of ['forecast', 'dmiForecast']) {
    if (zone[key]) clean[key] = { ...zone[key], hourly: (zone[key].hourly ?? []).map(row =>
      retainOnlyDmiWaterLevel(row, zone[key].provider ?? (key === 'dmiForecast' ? 'dmi' : zone.provider))) };
  }
  const proofByTime = new Map((clean.dmiForecast?.hourly ?? clean.forecast?.hourly ?? []).map(row => [row.time, row]));
  for (const key of ['samples24h', 'samples72h']) {
    if (!Array.isArray(zone[key])) continue;
    clean[key] = zone[key].map(row => {
      if (!row) return row;
      const exact = proofByTime.get(row.at);
      const inherited = exact?.waterLevelCm === row.waterLevelCm && exact?.waterLevelCm != null
        ? exact.sources?.waterLevel?.provider ?? exact.waterLevelSource : null;
      const retained = retainOnlyDmiWaterLevel(row, inherited);
      const ownProvider = row.sources?.waterLevel?.provider ?? row.waterLevelProvenance?.provider
        ?? row.waterLevelSource;
      // A matching old level does not authenticate a different old T+3 trend.
      // Keep the proven level and independent weather fields, not that trend.
      return ownProvider == null && inherited != null && retained.waterLevelCm != null
        && retained.waterLevelTrendCm3h !== exact.waterLevelTrendCm3h
        ? { ...retained, waterLevelTrendCm3h: null } : retained;
    });
  }
  if (zone.current?.waterLevelCm != null && clean.current?.waterLevelCm == null) {
    clean.waterLevel = { source: 'missing', reference: null, interpolation: null, modelBiasCm: null };
    clean.sources = { ...(zone.sources ?? {}), waterLevel: { provider: 'missing', fallback: false } };
  }
  return clean;
}

// Shared recovery record: distance


async function readCachedWaterStations() {
  try { const doc=JSON.parse(await fs.readFile(WATER_STATION_INVENTORY_PATH,'utf8')); return Array.isArray(doc.stations)?doc.stations:[]; } catch { return []; }
}
async function readOfficialWaterStationSupplement(){
  try { const doc=JSON.parse(await fs.readFile(OFFICIAL_WATER_STATION_SUPPLEMENT_PATH,'utf8')); return Array.isArray(doc.stations)?doc.stations:[]; } catch { return []; }
}

function stationEffectiveStatus(properties, now = Date.now()) {
  const from = Date.parse(properties?.operationFrom ?? properties?.validFrom ?? '') || null;
  const to = Date.parse(properties?.operationTo ?? properties?.validTo ?? '') || null;
  if (from && from > now) return 'future';
  if (to && to < now) return 'historical';
  return String(properties?.status ?? '').toLowerCase() === 'active' ? 'active' : 'known';
}

function stationRegistryRecord(station, previous = null, seenAt = new Date().toISOString()) {
  const properties = { ...(previous?.properties ?? {}), ...(station?.properties ?? {}) };
  const registryStatus = stationEffectiveStatus(properties, Date.parse(seenAt));
  return {
    ...(previous ?? {}), sourceKey: station.sourceKey ?? previous?.sourceKey ?? `oceanobs:${String(station.stationId)}`, sourceType: station.sourceType ?? previous?.sourceType ?? 'observation-station', sourceTypes: station.sourceTypes ?? previous?.sourceTypes ?? ['observation','forecast'], stationId: String(station.stationId), name: station.name ?? previous?.name ?? 'DMI station', point: station.point ?? previous?.point,
    properties, registryStatus,
    firstSeenAt: previous?.firstSeenAt ?? seenAt, lastSeenAt: seenAt,
    lastActiveSeenAt: registryStatus === 'active' ? seenAt : (previous?.lastActiveSeenAt ?? null),
    hasEverDelivered: Boolean(previous?.hasEverDelivered || previous?.lastObservationAt || Number.isFinite(Number(previous?.lastObservationValueCm))),
    firstObservationAt: previous?.firstObservationAt ?? null,
    lastObservationAt: previous?.lastObservationAt ?? null,
    lastObservationValueCm: previous?.lastObservationValueCm ?? null,
    consecutiveMissingObservationRuns: previous?.consecutiveMissingObservationRuns ?? 0,
    deliveryStatus: previous?.deliveryStatus ?? 'unknown',
    forecastCacheGeneratedAt: previous?.forecastCacheGeneratedAt ?? null,
    forecastCacheValidUntil: previous?.forecastCacheValidUntil ?? null,
    forecastCacheStatus: previous?.forecastCacheStatus ?? 'unknown',
    overallUsabilityStatus: previous?.overallUsabilityStatus ?? 'unknown',
    forecastCacheZoneIds: Array.isArray(previous?.forecastCacheZoneIds) ? previous.forecastCacheZoneIds : []
  };
}


function stationForecastCacheIndex(forecastStore, generatedAt) {
  const index = new Map();
  for (const [zoneId, record] of Object.entries(forecastStore?.zones ?? {})) {
    const validUntilMs = Date.parse(record?.validUntil ?? '');
    if (!Number.isFinite(validUntilMs)) continue;
    const stations = record?.waterLevelInterpolation?.stations ?? [];
    for (const item of stations) {
      const stationId = String(item?.stationId ?? '');
      if (!stationId) continue;
      const current = index.get(stationId) ?? { generatedAt: null, validUntil: null, zoneIds: [] };
      if (!current.validUntil || validUntilMs > Date.parse(current.validUntil)) {
        current.generatedAt = record?.generatedAt ?? forecastStore?.generatedAt ?? generatedAt;
        current.validUntil = new Date(validUntilMs).toISOString();
      }
      if (!current.zoneIds.includes(zoneId)) current.zoneIds.push(zoneId);
      index.set(stationId, current);
    }
  }
  return index;
}

function applyStationForecastCacheStatus(stations, forecastStore, generatedAt) {
  const now = Date.parse(generatedAt);
  const index = stationForecastCacheIndex(forecastStore, generatedAt);
  return stations.map(station => {
    const cached = index.get(String(station.stationId));
    const inheritedUntil = Date.parse(station.forecastCacheValidUntil ?? '');
    const observationUntil = Number.isFinite(Date.parse(station.lastObservationAt ?? ''))
      ? Date.parse(station.lastObservationAt) + STATION_CACHE_GRACE_HOURS * 3600000
      : NaN;
    const candidates = [cached?.validUntil ? Date.parse(cached.validUntil) : NaN, inheritedUntil, observationUntil].filter(Number.isFinite);
    const candidateUntil = candidates.length ? Math.max(...candidates) : NaN;
    const validUntil = Number.isFinite(candidateUntil) ? new Date(candidateUntil).toISOString() : null;
    const cacheValid = validUntil ? Date.parse(validUntil) >= now : false;
    const forecastCacheStatus = cacheValid ? 'valid' : validUntil ? 'expired' : 'none';
    const observationUsable = station.deliveryStatus === 'delivering' || station.deliveryStatus === 'temporarily-missing';
    const lifecycleKnown = station.deliveryStatus && station.deliveryStatus !== 'unknown';
    const sourceForecastUsable = station.sourceForecastStatus === 'receiving' && Number(station.sourceForecastHours ?? 0) >= 96;
    const overallUsabilityStatus = sourceForecastUsable ? 'forecast-series' : observationUsable ? 'live-or-recent-observation' : cacheValid ? 'forecast-cache-only' : lifecycleKnown ? 'unavailable' : 'unknown';
    return {...station,
      forecastCacheGeneratedAt: cached?.generatedAt ?? station.forecastCacheGeneratedAt ?? null,
      forecastCacheValidUntil: validUntil,
      forecastCacheStatus,
      forecastCacheZoneIds: cached?.zoneIds ?? station.forecastCacheZoneIds ?? [],
      overallUsabilityStatus
    };
  });
}

async function cachedStationLevels(generatedAt) {
  const doc = await fs.readFile(WATER_STATION_INVENTORY_PATH, 'utf8').then(JSON.parse).catch(() => ({ stations: [] }));
  const now = Date.parse(generatedAt);
  const levels = new Map();
  for (const station of doc.stations ?? []) {
    const validUntil = Date.parse(station.forecastCacheValidUntil ?? '');
    const value = Number(station.lastObservationValueCm);
    if (!Number.isFinite(validUntil) || validUntil < now || !Number.isFinite(value)) continue;
    levels.set(String(station.stationId), {stationId:String(station.stationId),valueCm:value,
      observed:station.lastObservationAt ?? station.forecastCacheGeneratedAt ?? generatedAt,
      qcStatus:'cached-station-value',cacheSource:true,cacheValidUntil:station.forecastCacheValidUntil});
  }
  return levels;
}

function stationEvent(type, station, generatedAt, details = {}) {
  return { id: `${type}:${station.stationId}:${generatedAt}`, type, stationId: String(station.stationId), stationName: station.name, generatedAt, ...details };
}

async function updateStationObservationLifecycle(stations, levels, generatedAt, { observationAttempted = true, forecastStore = null } = {}) {
  const previousDoc = await fs.readFile(WATER_STATION_INVENTORY_PATH, 'utf8').then(JSON.parse).catch(() => ({ notifications: [] }));
  const previousById = new Map((previousDoc.stations ?? []).map(station => [String(station.stationId), station]));
  const notifications = [];
  const updated = stations.map(station => {
    const previous = previousById.get(String(station.stationId)) ?? station;
    const level = levels.get(String(station.stationId));
    let next = { ...station };
    if (level?.cacheSource && Number.isFinite(Number(level.valueCm))) {
      next = { ...next, hasEverDelivered: true, firstObservationAt: previous.firstObservationAt ?? previous.lastObservationAt ?? level.observed ?? generatedAt, lastObservationAt: previous.lastObservationAt ?? level.observed ?? null, lastObservationValueCm: Number.isFinite(Number(previous.lastObservationValueCm)) ? Number(previous.lastObservationValueCm) : round(Number(level.valueCm), 1), consecutiveMissingObservationRuns: previous.consecutiveMissingObservationRuns ?? 0, deliveryStatus: previous.deliveryStatus === 'never-delivered' ? 'temporarily-missing' : (previous.deliveryStatus ?? 'temporarily-missing') };
    } else if (level && Number.isFinite(Number(level.valueCm))) {
      const firstDelivery = !previous.hasEverDelivered;
      const resumed = previous.hasEverDelivered && ['temporarily-missing','not-delivering'].includes(previous.deliveryStatus);
      next = {
        ...next,
        hasEverDelivered: true,
        firstObservationAt: previous.firstObservationAt ?? level.observed ?? generatedAt,
        lastObservationAt: level.observed ?? generatedAt,
        lastObservationValueCm: round(Number(level.valueCm), 1),
        consecutiveMissingObservationRuns: 0,
        deliveryStatus: 'delivering'
      };
      if (firstDelivery) notifications.push(stationEvent('first-observation', next, generatedAt, { message: `${next.name} har leveret sin første brugbare vandstandsmåling til RavRadar.` }));
      else if (resumed) notifications.push(stationEvent('delivery-resumed', next, generatedAt, { message: `${next.name} leverer igen vandstandsmålinger efter et udfald.` }));
    } else if (observationAttempted && previous.hasEverDelivered) {
      const misses = Number(previous.consecutiveMissingObservationRuns ?? 0) + 1;
      const deliveryStatus = misses >= 3 ? 'not-delivering' : 'temporarily-missing';
      next = { ...next, consecutiveMissingObservationRuns: misses, deliveryStatus };
      if (misses === 3) notifications.push(stationEvent('delivery-stopped', next, generatedAt, { message: `${next.name} har manglet brugbare målinger i tre observationkørsler.`, consecutiveMissingObservationRuns: misses }));
    }
    return next;
  });
  const cacheAware = applyStationForecastCacheStatus(updated, forecastStore, generatedAt);
  for (const station of cacheAware) {
    const previous = previousById.get(String(station.stationId));
    if (station.forecastCacheStatus === 'valid' && previous?.forecastCacheStatus !== 'valid') notifications.push(stationEvent('forecast-cache-available', station, generatedAt, { message: `${station.name} kan fortsat bruges via gyldig prognosecache til ${station.forecastCacheValidUntil}.` }));
    if (station.forecastCacheStatus === 'expired' && previous?.forecastCacheStatus === 'valid') notifications.push(stationEvent('forecast-cache-expired', station, generatedAt, { message: `${station.name}s prognosecache er udløbet.` }));
  }
  const recent = [...notifications, ...(previousDoc.notifications ?? [])]
    .filter((item, index, all) => all.findIndex(other => other.id === item.id) === index)
    .slice(0, 250);
  const document = {
    ...previousDoc,
    schemaVersion: 3,
    generatedAt,
    source: 'persistent-dmi-station-registry-with-observation-lifecycle',
    stations: cacheAware,
    notifications: recent,
    summary: {
      total: cacheAware.length,
      delivering: cacheAware.filter(station => station.deliveryStatus === 'delivering').length,
      temporarilyMissing: cacheAware.filter(station => station.deliveryStatus === 'temporarily-missing').length,
      notDelivering: cacheAware.filter(station => station.deliveryStatus === 'not-delivering').length,
      neverDelivered: cacheAware.filter(station => !station.hasEverDelivered).length,
      forecastCacheValid: cacheAware.filter(station => station.forecastCacheStatus === 'valid').length,
      cacheOnlyUsable: cacheAware.filter(station => station.overallUsabilityStatus === 'forecast-cache-only').length,
      unavailable: cacheAware.filter(station => station.overallUsabilityStatus === 'unavailable').length,
      newNotifications: notifications.length
    }
  };
  await fs.writeFile(WATER_STATION_INVENTORY_PATH, `${JSON.stringify(document, null, 2)}\n`);
  await fs.writeFile(WATER_STATION_NOTIFICATIONS_PATH, `${JSON.stringify({ schemaVersion: 1, generatedAt, notifications: recent, newNotifications: notifications }, null, 2)}\n`);
  return { stations: cacheAware, notifications, document };
}

async function dmiWaterStations() {
  if (!dmiWaterStationsPromise) {
    dmiWaterStationsPromise = (async () => {
      const [cached, officialSupplement] = await Promise.all([readCachedWaterStations(), readOfficialWaterStationSupplement()]);
      try {
        const features = await fetchAllFeatures(`${DMI_OCEAN_OBS_ROOT}/station/items`, {}, { provider: 'DMI oceanObs stations', retries: DMI_MAX_RETRIES, dmi: false }, { pageSize: 1000, maxPages: 20 });
        const fetched = features.map(feature => ({ sourceKey:`oceanobs:${String(feature.properties?.stationId ?? feature.properties?.id ?? '')}`, sourceType:'observation-station', sourceTypes:['observation','forecast'], stationId: String(feature.properties?.stationId ?? feature.properties?.id ?? ''), name: feature.properties?.name ?? feature.properties?.stationName ?? feature.properties?.countryName ?? 'DMI station', point: feature.geometry?.coordinates, properties: feature.properties ?? {} })).filter(station => station.stationId && Array.isArray(station.point) && station.point.length === 2);
        const now = new Date().toISOString();
        const merged = new Map(cached.map(station => [String(station.sourceKey ?? `${station.sourceType==='forecast-point'?'tidewater':'oceanobs'}:${station.stationId}`), station]));
        for (const station of officialSupplement) {
          const sourceKey=String(station.sourceKey ?? `tidewater:${station.stationId}`);
          if (!merged.has(sourceKey)) merged.set(sourceKey, stationRegistryRecord({...station,sourceKey,sourceType:'forecast-point',sourceTypes:['forecast']}, null, now));
        }
        for (const station of fetched) merged.set(station.sourceKey, stationRegistryRecord(station, merged.get(station.sourceKey), now));
        const fetchedKeys = new Set(fetched.map(item => item.sourceKey));
        for (const [sourceKey, station] of merged) {
          if (fetchedKeys.has(sourceKey) || station.sourceType === 'forecast-point') continue;
          merged.set(sourceKey, { ...station, registryStatus: station.registryStatus === 'active' ? 'not-returned-this-run' : (station.registryStatus ?? 'known'), lastSeenAt: station.lastSeenAt ?? null });
        }
        const stations = [...merged.values()].filter(station => station.stationId && Array.isArray(station.point) && station.point.length === 2);
        const cachedKeys = new Set(cached.map(station => String(station.sourceKey ?? `${station.sourceType==='forecast-point'?'tidewater':'oceanobs'}:${station.stationId}`)));
        const newStationNotifications = stations.filter(station => !cachedKeys.has(String(station.sourceKey))).map(station => stationEvent('station-discovered', station, now, { message: `${station.name} er ny i RavRadars vandstandskilderegister.` }));
        if (newStationNotifications.length) console.log(`${newStationNotifications.length} nye vandstandskilder opdaget.`);
        return stations;
      } catch (error) {
        if (cached.length) { console.warn(`DMI stationsregister kunne ikke opdateres; bruger ${cached.length} persistente vandstandskilder`); return cached; }
        throw error;
      }
    })();
  }
  return dmiWaterStationsPromise;
}

async function dmiLatestSeaLevels() {
  if (!dmiLatestSeaLevelPromise) {
    dmiSeaLevelObservationRun = { attempted: true, succeeded: false, parameters: {}, featureCount: 0, validLevelCount: 0, error: null };
    dmiLatestSeaLevelPromise = (async () => {
      const latest = new Map();
      const failures = [];
      for (const parameterId of DMI_WATER_LEVEL_PARAMETER_IDS) {
        try {
          const features = await fetchAllFeatures(`${DMI_OCEAN_OBS_ROOT}/observation/items`, {
            parameterId, period: 'latest-hour', sortorder: 'observed,DESC'
          }, {
            provider: `DMI oceanObs water level ${parameterId}`, retries: DMI_MAX_RETRIES, dmi: false
          }, { pageSize: 1000, maxPages: 20 });
          let valid = 0;
          for (const feature of features) {
            const p = feature.properties ?? {};
            const stationId = String(p.stationId ?? '');
            const value = num(p.value);
            if (!stationId || value === null || !Number.isFinite(Date.parse(p.observed ?? ''))) continue;
            valid += 1;
            const existing = latest.get(stationId);
            if (!existing || Date.parse(p.observed) > Date.parse(existing.observed)) {
              latest.set(stationId, { stationId, valueCm: value, observed: p.observed, qcStatus: p.qcStatus ?? null, parameterId });
            }
          }
          dmiSeaLevelObservationRun.parameters[parameterId] = { ok: true, features: features.length, valid };
          dmiSeaLevelObservationRun.featureCount += features.length;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          dmiSeaLevelObservationRun.parameters[parameterId] = { ok: false, features: 0, valid: 0, error: message };
          failures.push(`${parameterId}: ${message}`);
        }
      }
      dmiSeaLevelObservationRun.validLevelCount = latest.size;
      dmiSeaLevelObservationRun.succeeded = latest.size > 0;
      if (!dmiSeaLevelObservationRun.succeeded) {
        dmiSeaLevelObservationRun.error = failures.length ? failures.join(' | ') : 'DMI OceanObs returned no valid water-level observations';
        const error = new Error(dmiSeaLevelObservationRun.error);
        error.code = 'DMI_OCEANOBS_NO_VALID_LEVELS';
        throw error;
      }
      return latest;
    })().catch(error => {
      dmiSeaLevelObservationRun.error ??= error instanceof Error ? error.message : String(error);
      throw error;
    });
  }
  return dmiLatestSeaLevelPromise;
}

async function interpolatedDmiWaterLevel(point) {
  try {
    const [stations, levels] = await Promise.all([dmiWaterStations(), dmiLatestSeaLevels()]);
    return interpolateWaterLevelStations(point, stations, levels, { haversineKm, maxStations: 2 });
  } catch (error) {
    dmiTransientFailure = true;
    console.warn(`DMI stationsvandstand fejlede: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}


function featureCoastLine(feature) {
  const line = feature?.properties?.coastLine;
  return Array.isArray(line) && line.length >= 2 ? line : [zonePoint(feature)];
}

function endpointDistanceKm(a, b) { return haversineKm(a, b); }
function featureDistanceKm(a, b) {
  const aa = featureCoastLine(a), bb = featureCoastLine(b);
  let best = Infinity;
  for (const x of [aa[0], aa.at(-1)]) for (const y of [bb[0], bb.at(-1)]) best = Math.min(best, endpointDistanceKm(x, y));
  return best;
}

function buildCoastCorridors(allFeatures) {
  const groups = new Map();
  for (const feature of allFeatures) {
    const key = `${feature.properties?.batch ?? 'legacy'}|${feature.properties?.coastType ?? 'unknown'}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(feature);
  }
  const byZone = new Map();
  for (const features of groups.values()) {
    const remaining = new Set(features);
    while (remaining.size) {
      const seed = remaining.values().next().value;
      const component = [seed]; remaining.delete(seed);
      let changed = true;
      while (changed) {
        changed = false;
        for (const candidate of [...remaining]) {
          if (component.some(item => featureDistanceKm(item, candidate) <= 30)) { component.push(candidate); remaining.delete(candidate); changed = true; }
        }
      }
      component.sort((a,b)=>String(a.properties?.id).localeCompare(String(b.properties?.id), 'en', {numeric:true}));
      let path = [];
      for (const feature of component) {
        let line = [...featureCoastLine(feature)];
        if (path.length) {
          const end = path.at(-1);
          if (haversineKm(end, line.at(-1)) < haversineKm(end, line[0])) line.reverse();
        }
        if (path.length && haversineKm(path.at(-1), line[0]) < 0.1) line = line.slice(1);
        path.push(...line);
      }
      for (const feature of component) byZone.set(feature.properties?.id, path);
    }
  }
  return byZone;
}

const FJORD_INTERPOLATION_RULES = [
  {
    id: 'mariager-fjord-mouth',
    zonePattern: /(øster hurup|als odde|helberskov|mariager fjord)/i,
    stationPatterns: [/hals/i, /(als odde|helberskov|\bals\b)/i],
    maxStationDistanceKm: 95
  }
];

function interpolateAllowedFjord(feature, point, stations, levels) {
  const zoneName = `${feature?.properties?.name ?? ''} ${feature?.properties?.id ?? ''}`;
  const rule = FJORD_INTERPOLATION_RULES.find(item => item.zonePattern.test(zoneName));
  if (!rule) return null;
  const selected = [];
  for (const pattern of rule.stationPatterns) {
    const candidates = stations
      .filter(station => pattern.test(String(station.name ?? '')) && levels.get(station.stationId))
      .map(station => ({ ...station, level: levels.get(station.stationId), distanceKm: haversineKm(point, station.point) }))
      .filter(item => item.distanceKm <= rule.maxStationDistanceKm)
      .sort((a,b)=>a.distanceKm-b.distanceKm);
    if (candidates[0]) selected.push(candidates[0]);
  }
  if (selected.length !== 2 || selected[0].stationId === selected[1].stationId) return null;
  const inverse = selected.map(item => 1 / Math.max(0.25, item.distanceKm));
  const total = inverse.reduce((a,b)=>a+b,0);
  const weights = inverse.map(value=>value/total);
  const valueCm = selected.reduce((sum,item,index)=>sum + Number(item.level.valueCm) * weights[index],0);
  return {
    valueCm: round(valueCm,0), method: 'fjord-bracket-2-stations', fjordRuleId: rule.id,
    stations: selected.map((item,index)=>({ stationId:item.stationId, name:item.name, valueCm:round(Number(item.level.valueCm),0), distanceKm:round(item.distanceKm,1), side:index===0?'fjord-side-a':'fjord-side-b', weight:round(weights[index],3), observed:item.level.observed, observationAgeMinutes:Number.isFinite(Date.parse(item.level.observed))?round((Date.now()-Date.parse(item.level.observed))/60000,0):null, qcStatus:item.level.qcStatus??null }))
  };
}

function manualStationInterpolation(feature, point, stations, levels, route) {
  const requested = Array.isArray(route?.stations) ? route.stations : [];
  if (!route?.enabled || !requested.length) return null;
  const byId = new Map(stations.map(station => [String(station.stationId), station]));
  const selected = requested.map((entry, index) => {
    const station = byId.get(String(entry.stationId));
    const level = station ? levels.get(station.stationId) : null;
    if (!station || !level || !Number.isFinite(Number(level.valueCm))) return null;
    return { ...station, level, requestedWeight: num(entry.weight), role: entry.role ?? (index === 0 ? 'primary' : 'secondary'), distanceKm: haversineKm(point, station.point) };
  }).filter(Boolean);
  if (!selected.length) return null;
  if (route.requireAll !== false && selected.length !== requested.length) return null;
  let weights;
  if (route.method === 'manual-weights' && selected.every(item => item.requestedWeight !== null && item.requestedWeight >= 0)) {
    const total = selected.reduce((sum, item) => sum + item.requestedWeight, 0);
    if (!(total > 0)) return null;
    weights = selected.map(item => item.requestedWeight / total);
  } else if (selected.length === 1) {
    weights = [1];
  } else {
    const inverse = selected.map(item => 1 / Math.max(0.25, item.distanceKm));
    const total = inverse.reduce((sum, value) => sum + value, 0);
    weights = inverse.map(value => value / total);
  }
  const valueCm = selected.reduce((sum, item, index) => sum + Number(item.level.valueCm) * weights[index], 0);
  return {
    valueCm: round(valueCm, 0), method: selected.length === 1 ? 'admin-selected-station' : 'admin-selected-interpolation',
    routingSource: 'data/water-level-station-routing.json', routingReviewed: route.reviewed === true,
    stations: selected.map((item, index) => ({ stationId: item.stationId, name: item.name, valueCm: round(Number(item.level.valueCm), 0), distanceKm: round(item.distanceKm, 1), side: item.role, weight: round(weights[index], 3), observed: item.level.observed, observationAgeMinutes: Number.isFinite(Date.parse(item.level.observed)) ? round((Date.now() - Date.parse(item.level.observed)) / 60000, 0) : null, qcStatus: item.level.qcStatus ?? null }))
  };
}

function topologyStationInterpolation(feature, point, stations, levels) {
  const recommendation = recommendWaterStationBracket({ zoneId: feature.properties?.id, zoneName: feature.properties?.name, point, coastLine: featureCoastLine(feature), onshoreDirectionDeg: feature.properties?.onshoreDirectionDeg, stations, levels, haversineKm });
  if (!recommendation.completeBracket || recommendation.stations.length !== 2) return null;
  const selected = recommendation.stations;
  const valueCm = selected.reduce((sum, item) => sum + Number(item.level.valueCm) * item.weight, 0);
  return {
    valueCm: round(valueCm, 0), method: 'topology-bracket-2-stations', routingMethod: recommendation.method, routingRuleId: recommendation.ruleId ?? null,
    stations: selected.map(item => ({ stationId: item.stationId, name: item.name, valueCm: round(Number(item.level.valueCm),0), distanceKm: round(item.distanceKm,1), alongCoastKm: round(item.alongKm,1), crossCoastKm: round(item.crossKm,1), side: item.role, weight: round(item.weight,3), observed: item.level.observed, observationAgeMinutes: Number.isFinite(Date.parse(item.level.observed)) ? round((Date.now()-Date.parse(item.level.observed))/60000,0) : null, qcStatus: item.level.qcStatus ?? null }))
  };
}

async function observedDmiWaterLevel(feature, coastCorridors) {
  try {
    const inputs = [dmiWaterStations(), dmiLatestSeaLevels(), waterStationRouting(), cachedStationLevels(new Date().toISOString())];
    let values;
    try { values = await Promise.all(inputs); }
    catch (firstError) {
      const settled = await Promise.allSettled(inputs);
      if (settled.some(result => result.status === 'rejected' && isWeatherTransportStopUnproved(result.reason))) {
        throwWeatherTransportStopUnproved(inputs, firstError);
      }
      throw firstError;
    }
    const [rawStations, freshLevels, routing, cachedLevels] = values;
    const levels = new Map(cachedLevels);
    for (const [stationId, level] of freshLevels) levels.set(String(stationId), level);
    const stations = deduplicateStationSites(rawStations, levels);
    const point = zonePoint(feature);
    const explicit = manualStationInterpolation(feature, point, stations, levels, routing.zones?.[feature.properties?.id]);
    if (explicit) return explicit;
    const inside = stations
      .filter(station => pointInFeature(station.point, feature))
      .sort((a, b) => haversineKm(point, a.point) - haversineKm(point, b.point));
    if (inside.length) {
      const station = inside[0];
      const level = levels.get(station.stationId);
      return {
        valueCm: round(Number(level.valueCm), 0),
        method: 'direct-zone-station',
        stations: [{ stationId: station.stationId, name: station.name, valueCm: round(Number(level.valueCm), 0), distanceKm: round(haversineKm(point, station.point), 1), side: 'inside-zone', weight: 1, observed: level.observed, observationAgeMinutes: Number.isFinite(Date.parse(level.observed)) ? round((Date.now() - Date.parse(level.observed)) / 60000, 0) : null, qcStatus: level.qcStatus ?? null }]
      };
    }
    const topology = topologyStationInterpolation(feature, point, stations, levels);
    if (topology) return topology;
    const fjord = interpolateAllowedFjord(feature, point, stations, levels);
    if (fjord) return fjord;
    const coastPath = coastCorridors.get(feature.properties?.id);
    return interpolateWaterLevelAlongCoast(point, coastPath, stations, levels, { haversineKm, requireBracket: true });
  } catch (error) {
    if (isWeatherTransportStopUnproved(error)) throw error;
    assertWeatherTransportSettlement();
    if (!['DMI_RATE_LIMIT_COOLDOWN', 'CIRCUIT_OPEN'].includes(error?.code) && error?.status !== 429) {
      console.warn(`DMI kystvandstand fejlede: ${error instanceof Error ? error.message : String(error)}`);
    }
    return null;
  }
}

function applyObservedWaterLevel(zone, feature, observation, generatedAt) {
  if (!zone?.current || !observation || !Number.isFinite(Number(observation.valueCm))) return zone;
  const previousValue = num(zone.current.waterLevelCm);
  zone.current.waterLevelCm = observation.valueCm;
  zone.waterLevel = {
    ...(zone.waterLevel ?? {}),
    source: ['direct-zone-station','direct-coast-station','admin-selected-station'].includes(observation.method) ? 'dmi-observation-direct' : 'dmi-observation-coast-interpolation',
    reference: observation.method === 'admin-selected-station' ? 'Administratorvalgt DMI-målestation' : observation.method === 'admin-selected-interpolation' ? 'Administratorvalgt interpolation mellem DMI-målestationer' : ['direct-zone-station','direct-coast-station'].includes(observation.method) ? 'Aktuel DMI-målestation ved zonen' : observation.method === 'topology-bracket-2-stations' ? 'Aktuel DMI-vandstand interpoleret mellem stationer på modsatte sider langs den lokale kystlinje' : observation.method === 'fjord-bracket-2-stations' ? 'Aktuel DMI-vandstand interpoleret mellem to stationer på hver sin side af samme fjord' : 'Aktuel DMI-vandstand interpoleret mellem én station på hver side langs samme kystkorridor',
    interpolation: observation,
    diagnostic: {
      ...(zone.waterLevel?.diagnostic ?? {}), zoneId: feature.properties?.id, zoneName: feature.properties?.name, generatedAt,
      displayValueCm: observation.valueCm, displaySource: observation.method, fallbackModelValueCm: previousValue,
      observationInterpolatedCm: observation.valueCm, observationMethod: observation.method, observationStations: observation.stations,
      observationUsedForDisplay: true
    }
  };
  return zone;
}


async function writeWaterStationRoutingAudit(features, stations, generatedAt) {
  const zones = {}, counts = { totalZones: 0, completeBracket: 0, incompleteBracket: 0, noCandidates: 0, namedRules: 0 };
  for (const feature of features) {
    const point = zonePoint(feature), recommendation = recommendWaterStationBracket({ zoneId: feature.properties?.id, zoneName: feature.properties?.name, point, coastLine: featureCoastLine(feature), onshoreDirectionDeg: feature.properties?.onshoreDirectionDeg, stations, haversineKm });
    counts.totalZones += 1; counts[recommendation.completeBracket ? 'completeBracket' : 'incompleteBracket'] += 1;
    if (!recommendation.candidates.length) counts.noCandidates += 1; if (recommendation.ruleId) counts.namedRules += 1;
    zones[feature.properties?.id] = { zoneName: feature.properties?.name, method: recommendation.method, ruleId: recommendation.ruleId ?? null, completeBracket: recommendation.completeBracket, reason: recommendation.reason, stations: recommendation.stations.map(item => ({ sourceKey:item.sourceKey??null,stationId:item.stationId,name:item.name,role:item.role,distanceKm:round(item.distanceKm,1),alongCoastKm:round(item.alongKm,1),crossCoastKm:round(item.crossKm,1),weight:round(item.weight,3),registryStatus:item.registryStatus??item.properties?.status??null })), candidates: recommendation.candidates.map(item => ({ sourceKey:item.sourceKey??null,stationId:item.stationId,name:item.name,distanceKm:round(item.distanceKm,1),alongCoastKm:round(item.alongKm,1),crossCoastKm:round(item.crossKm,1),registryStatus:item.registryStatus??item.properties?.status??null })) };
  }
  const doc = { schemaVersion: 2, generatedAt, description: 'Automatisk topologiaudit: stationer skal indramme zonen fra modsatte sider langs den lokale kystlinje.', stationInventoryCount: stations.length, counts, zones };
  await fs.writeFile(WATER_STATION_ROUTING_AUDIT_PATH, `${JSON.stringify(doc,null,2)}\n`);
  return doc;
}

async function readDmiBulkCache(cachePath = DMI_BULK_CACHE_PATH) {
  try {
    const parsed = await readDmiBulkDocument(cachePath, { optional: true });
    if ([1, 2].includes(parsed?.schemaVersion) && parsed?.zones) return parsed;
    if (process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE === 'true'
      && cachePath === DMI_BULK_CACHE_PATH) {
      throw new Error('The current DMI candidate is missing or invalid');
    }
    return null;
  } catch (error) {
    if (process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE === 'true'
      && cachePath === DMI_BULK_CACHE_PATH) {
      throw new Error('The current DMI candidate cannot be read', { cause: error });
    }
    return null;
  }
}

// Shared recovery record: records

function feggesundNeighborSourcesByTime(parentForecastStore, forecastStartAt) {
  const startMs = Date.parse(forecastStartAt);
  const endMs = startMs + (DMI_FORECAST_HOURS - 1) * 3_600_000;
  const byZone = new Map(FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS.map(zoneId => {
    const hourly = parentForecastStore?.zones?.[zoneId]?.hourly ?? [];
    return [zoneId, new Map(hourly
      .filter(hour => Date.parse(hour?.time) >= startMs && Date.parse(hour?.time) <= endMs)
      .filter(hour => hour?.feggesundNeighborWaveSource)
      .map(hour => [hour.time, hour.feggesundNeighborWaveSource]))];
  }));
  const byTime = new Map();
  for (let index = 0; index < DMI_FORECAST_HOURS; index += 1) {
    const time = new Date(startMs + index * 3_600_000).toISOString();
    const sources = FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS
      .map(zoneId => byZone.get(zoneId)?.get(time))
      .filter(Boolean);
    if (sources.length === FEGGESUND_WAVE_PROXY_SOURCE_ZONE_IDS.length) {
      byTime.set(time, sources);
    }
  }
  return byTime;
}

function applyFeggesundOperationalWaveProxy(record, part, sourcesByTime) {
  if (part?.zoneId !== FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID) return record;
  const targetEntityId = `PART::${part.partId}`;
  const hourly = (record?.hourly ?? []).map(hour => {
    const height = ravScoreNumber(hour?.waveHeightM);
    const period = ravScoreNumber(hour?.wavePeriodS);
    const direction = ravScoreNumber(hour?.waveDirectionDeg);
    const source = hour?.sources?.wave;
    const entireDirectTupleMissing = height === null
      && period === null
      && direction === null
      && (!source || source.provider === 'missing');
    if (!entireDirectTupleMissing) return hour;
    const sources = sourcesByTime.get(hour.time);
    if (!sources) return hour;
    try {
      const projection = buildFeggesundWaveProxy({
        targetEntityId,
        targetParentZoneId: FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID,
        time: hour.time,
        sources,
      });
      return {
        ...hour,
        waveHeightM: projection.waveHeightM,
        wavePeriodS: projection.wavePeriodS,
        waveDirectionDeg: projection.waveDirectionDeg,
        sources: { ...(hour.sources ?? {}), wave: projection.proxy },
      };
    } catch {
      return hour;
    }
  });
  return { ...record, hourly };
}

function missingFeggesundWaveHour(time) {
  return {
    time,
    waveHeightM: null,
    wavePeriodS: null,
    waveDirectionDeg: null,
    waveProvenance: {
      status: 'unverified',
      reason: 'no-exact-authorized-wave-source',
    },
    waveInputSource: null,
    waveInputUncertainty: null,
    waveInputNoticeId: null,
  };
}

function feggesundWaveProofEntriesForPart(
  hourly,
  partId,
  forecastStartAt,
  { part = null, componentInputs = null } = {},
) {
  const startMs = Date.parse(forecastStartAt);
  if (!Number.isFinite(startMs) || typeof partId !== 'string' || !partId) {
    throw new Error('FEGGESUND_WAVE_DOMAIN_INVALID');
  }
  const byTime = new Map(normalizeForecastHourly(hourly, {
    limit: Number.MAX_SAFE_INTEGER,
  }).map(hour => [hour.time, hour]));
  return Array.from({ length: RAVSCORE_PUBLIC_FORECAST_HOURS }, (_, index) => {
    const time = new Date(startMs + index * 3_600_000).toISOString();
    return buildFeggesundWaveInputProofEntry({
      partId,
      time,
      hour: byTime.get(time) ?? missingFeggesundWaveHour(time),
      part,
      componentInputs,
    });
  });
}

// The once-only epoch may retain independently verified scalar weather, never
// OLD current or replay state. This pure adapter keeps the ordinary component
// selector, exact PART identity and T+3 support; originals stay untouched.
function weatherStateEpochScalarHourly(record, partId, componentInputs,
  { generatedAt, startAt, expectedIdentity }) {
  const scalar = componentInputs.weatherStateEpochScalarPartRecords?.get(partId);
  if (!scalar) return record.hourly;
  return mergeHourlyPreferDmi(record.hourly, withoutCurrent(scalar).hourly,
    { generatedAt, startAt, expectedIdentity });
}

function preflightFeggesundOperationalWaveReadiness({
  contract,
  parentById,
  bulkCache,
  deployedBulkCache,
  historicalBulkCache,
  persistedDmiPartRows,
  pointStateInjections,
  generatedAt,
  forecastStartAt,
  sourcesByTime,
  componentInputs = {},
}) {
  const parts = contract?.zones?.[FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID];
  const partIds = Array.isArray(parts)
    ? parts.map(part => part?.partId).filter(Boolean)
    : [];
  if (!Array.isArray(parts) || parts.length !== 3
    || partIds.length !== 3 || new Set(partIds).size !== 3) {
    throw new Error('FEGGESUND_WAVE_DOMAIN_INVALID');
  }
  const entries = [];
  for (const part of parts) {
    const parent = parentById.get(FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID);
    const bulkId = `PART::${part.partId}`;
    const partWithZone = {
      ...part,
      zoneId: FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID,
    };
    const expectedIdentity = dmiExpectedIdentityForPart(partWithZone, bulkId);
    if (!parent || !expectedIdentity) {
      throw new Error('FEGGESUND_WAVE_DOMAIN_INVALID');
    }
    const feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: part.waterPoint },
      properties: localPartRuntimeProperties(parent.properties, part, bulkId),
    };
    const pointActivated = Boolean(pointStateInjections?.[part.partId]);
    // Match the scorer's protected donor and persisted-part selection. The
    // active bulk cache alone may lack a still-valid retained wave tuple.
    const dmiRecord = buildPartDmiForecastWithProtectedRetention(
      feature, bulkCache, pointActivated ? null : deployedBulkCache,
      generatedAt, {
        startAt: forecastStartAt,
        expectedIdentity,
        persistedHourly: pointActivated ? [] : persistedDmiPartRows.get(part.partId)?.hourly ?? [],
        historicalBulkCache: pointActivated ? null : historicalBulkCache,
      },
    );
    if (!dmiRecord) {
      throw new Error('FEGGESUND_WAVE_MATERIALIZATION_INVARIANT');
    }
    if (componentInputs.weatherStateEpochScalarPartRecords) {
      dmiRecord.hourly = weatherStateEpochScalarHourly(dmiRecord, part.partId,
        componentInputs, { generatedAt, startAt: forecastStartAt, expectedIdentity });
    }
    const operationalRecord = applyFeggesundOperationalWaveProxy(
      dmiRecord,
      partWithZone,
      sourcesByTime,
    );
    // This readiness ledger consumes waves only. Current qualification belongs
    // to the actual score/replay consumers, not this independent wave preflight.
    const hourly = verifiedIntegratedPartHourly(
      operationalRecord,
      bulkCache,
      bulkId,
      partWithZone,
      { ...componentInputs, requireNativeGridSampling: false },
    );
    entries.push(...feggesundWaveProofEntriesForPart(
      hourly,
      part.partId,
      forecastStartAt,
      { part: partWithZone, componentInputs },
    ));
  }
  const proof = buildFeggesundWaveCoverageProof({
    forecastStartAt,
    forecastHours: RAVSCORE_PUBLIC_FORECAST_HOURS,
    partIds,
    entries,
  });
  const direct = proof.counts[FEGGESUND_WAVE_DISPOSITIONS.direct] ?? 0;
  const proxy = proof.counts[FEGGESUND_WAVE_DISPOSITIONS.proxy] ?? 0;
  const missing = proof.counts[FEGGESUND_WAVE_DISPOSITIONS.missing] ?? 0;
  const expected = partIds.length * RAVSCORE_PUBLIC_FORECAST_HOURS;
  if (direct + proxy + missing !== expected) {
    const error = new Error(
      `FEGGESUND_WAVE_READINESS_ACCOUNTING_INVALID expected=${expected} direct=${direct} proxy=${proxy} missing=${missing}`,
    );
    error.code = 'FEGGESUND_WAVE_READINESS_ACCOUNTING_INVALID';
    throw error;
  }
  return proof;
}

function mergeBulkCacheIntoForecastStore(features, bulkCache, store, generatedAt) {
  const stats = { available: Boolean(bulkCache), zonesExamined: 0, zonesMerged: 0, marineZones: 0, waterLevelZones: 0, currentZones: 0, windZones: 0, waveZones: 0, bulkMarineCandidateZones: 0, conversionLossZones: [], conversionHealthy: true, errors: [] };
  if (!bulkCache) return stats;
  for (const feature of features) {
    const zoneId = feature.properties?.id;
    if (!zoneId || !bulkCache.zones?.[zoneId]) continue;
    stats.zonesExamined += 1;
    try {
      const record = bulkZoneToForecastRecord(feature, bulkCache, generatedAt, store.zones?.[zoneId] ?? null);
      if (!record) continue;
      store.zones[zoneId] = record;
      stats.zonesMerged += 1;
      const selected = selectDmiForecastAt(record, generatedAt);
      const hasCurrent = selected?.currentSpeedMps != null && selected?.currentDirectionDeg != null;
      const hasWaterLevel = selected?.waterLevelCm != null;
      const hasWind = selected?.windSpeedMps != null && selected?.windDirectionDeg != null;
      const hasWave = selected?.waveHeightM != null;
      if (hasCurrent && hasWaterLevel) stats.marineZones += 1;
      if (hasCurrent) stats.currentZones += 1;
      if (hasWaterLevel) stats.waterLevelZones += 1;
      if (hasWind) stats.windZones += 1;
      if (hasWave) stats.waveZones += 1;
      const bulkRows = Object.values(bulkCache.zones?.[zoneId]?.hourly ?? {});
      const bulkHasMarine = bulkRows.some(row => num(row?.['current-u']) !== null && num(row?.['current-v']) !== null && num(row?.['sea-mean-deviation']) !== null);
      if (bulkHasMarine) stats.bulkMarineCandidateZones += 1;
      if (bulkHasMarine && (!hasCurrent || !hasWaterLevel)) stats.conversionLossZones.push(zoneId);
    } catch (error) {
      stats.errors.push({ zoneId, message: error instanceof Error ? error.message : String(error) });
    }
  }
  stats.conversionLossPercent = stats.bulkMarineCandidateZones ? round(stats.conversionLossZones.length / stats.bulkMarineCandidateZones * 100, 1) : 0;
  stats.conversionHealthy = stats.conversionLossPercent <= 5;
  return stats;
}

function buildPrivateCandidateGRollbackRuntime({
  contract,
  parentById,
  expectedByZone,
  partRows,
  generatedAt,
  liveCurrentPilot,
}) {
  const candidateRows = partRows.map(row => ({
    ...row,
    scores: row.candidateGRollbackScores,
  }));
  const readiness = candidateGRollbackReferenceReadiness(candidateRows, generatedAt);
  const modelCoverageReady = candidateRows.length === Number(contract?.partCount)
    && readiness.referencePartCount === candidateRows.length
    && readiness.modelCoverageReady;
  const modelMemoryReady = modelCoverageReady && readiness.modelMemoryReady;
  const modelMigrationReady = modelCoverageReady && readiness.modelMigrationReady;
  const scoreProfile = candidateGRollbackScoreProfile({
    modelCoverageReady,
    modelMemoryReady,
    modelMigrationReady,
  });
  const selectedMode = (scoreRow, mode) =>
    scoreRow?.candidateG?.publicModes?.[mode] ?? {
      available: false,
      score: null,
      scoreBounds: null,
      scoreQuality: 'UNAVAILABLE',
      calibrationEligible: false,
      scoreSemantics: null,
      conservativeTailResetApplied: false,
      historyCoverageHours: null,
      historyReasonCodes: [],
      level: 'unavailable',
      label: 'RavScore midlertidigt utilgængelig',
      unavailability: {
        available: false,
        code: 'CANDIDATE_G_SCORE_MISSING',
        messageDa: 'Candidate G-datagrundlaget mangler for denne kystdel.',
      },
      reasons: ['Candidate G-datagrundlaget mangler for denne kystdel.'],
      scoreProfileId: scoreProfile.activeProfileId,
      modelBinding: candidateGRollbackModelBinding(),
    };
  const partRowsByZone = new Map();
  for (const row of candidateRows) {
    (partRowsByZone.get(row.zoneId)
      ?? partRowsByZone.set(row.zoneId, []).get(row.zoneId)).push(row);
  }
  const zones = {};
  const currentReferenceByZone = new Map();
  for (const [zoneId, expectedPartCount] of expectedByZone) {
    const rows = partRowsByZone.get(zoneId) ?? [];
    const times = [...new Set(rows.flatMap(row => row.scores.map(score => score.time)))].sort();
    const hourly = [];
    for (const time of times) {
      const result = { time };
      for (const mode of ['waders', 'beach']) {
        const evaluated = rows.map(row => {
          const scoreRow = row.scores.find(score => score.time === time);
          const detail = scoreRow ? selectedMode(scoreRow, mode) : null;
          return {
            partId: row.partId,
            name: row.name,
            score: detail?.score,
            detail,
            weather: scoreRow?.weather,
          };
        });
        const available = evaluated.filter(row =>
          row.detail?.available === true && Number.isFinite(row.score));
        if (available.length !== expectedPartCount) {
          const unavailableParts = evaluated
            .filter(row => row.detail?.available !== true)
            .map(row => ({
              partId: row.partId,
              name: row.name,
              code: row.detail?.unavailability?.code ?? 'CANDIDATE_G_SCORE_MISSING',
              reason: row.detail?.unavailability?.messageDa
                ?? 'Candidate G-datagrundlaget mangler for denne kystdel.',
            }));
          result[mode] = {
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
            validPartCount: available.length,
            expectedPartCount,
            unavailableParts,
            reasons: [...new Set(unavailableParts.map(part => part.reason))],
            scoreProfileId: scoreProfile.activeProfileId,
            modelBinding: candidateGRollbackModelBinding(),
          };
          continue;
        }
        available.sort((left, right) =>
          right.score - left.score || left.partId.localeCompare(right.partId));
        const winner = available[0];
        const high = winner.score;
        const low = available.at(-1).score;
        const near = available.filter(row => high - row.score <= 7);
        const status = high - low <= 7
          ? 'whole-zone'
          : near.length === 1 ? 'only-part' : 'several-parts';
        const weather = winner.weather ?? {};
        const explanation = winner.detail?.explanation ?? {};
        result[mode] = {
          available: true,
          status,
          score: high,
          scoreBounds: {
            lower: high,
            upper: high,
            modelUncertaintyPoints: 0,
            rawLower: high,
            rawUpper: high,
          },
          winningPartId: winner.partId,
          winningPartName: winner.name,
          winningPartUncertain: false,
          possibleWinningPartCount: 1,
          possibleWinningParts: [{
            partId: winner.partId,
            name: winner.name,
            score: high,
            scoreBounds: {
              lower: high,
              upper: high,
              modelUncertaintyPoints: 0,
              rawLower: high,
              rawUpper: high,
            },
          }],
          scoreSpread: high - low,
          comparisonPartCount: available.length,
          scoreQuality: 'FULL_HISTORY',
          calibrationEligible: false,
          scoreSemantics: 'EXACT_POINT_SCORE',
          conservativeTailResetApplied: false,
          historyCoverageHours: 48,
          historyReasonCodes: [],
          components: winner.detail?.components ?? {},
          componentReasons: winner.detail?.componentReasons ?? {},
          reasons: winner.detail?.reasons ?? [],
          scoreProfileId: winner.detail?.scoreProfileId ?? scoreProfile.activeProfileId,
          modelBinding: candidateGRollbackModelBinding(),
          explanation: {
            ...explanation,
            transportDiagnostics: {
              ...(explanation.transportDiagnostics ?? {}),
              coastTransportExplanation:
                explanation.transportDiagnostics?.coastTransportExplanation,
            },
          },
          weather: {
            windSpeedMps: weather.windSpeedMps,
            windDirectionDeg: weather.windDirectionDeg,
            waveHeightM: weather.waveHeightM,
            wavePeriodS: weather.wavePeriodS,
            waveDirectionDeg: weather.waveDirectionDeg,
            waterLevelCm: weather.waterLevelCm,
            waterLevelTrendCm3h: weather.waterLevelTrendCm3h,
            currentSpeedMps: weather.currentSpeedMps,
            currentDirectionDeg: weather.currentDirectionDeg,
            waterTemperatureC: weather.waterTemperatureC,
            currentProvenance: weather.currentProvenance,
          },
          parts: status === 'whole-zone'
            ? []
            : near.map(({ partId, name, score }) => ({ partId, name, score })),
        };
      }
      hourly.push(result);
    }
    const currentRow = selectLatestLocalScoreRowAtOrBefore(hourly, generatedAt);
    currentReferenceByZone.set(zoneId, currentRow?.time ?? null);
    zones[zoneId] = {
      expectedPartCount,
      scoredPartCount: rows.length,
      currentReferenceAt: currentRow?.time ?? null,
      hourly,
    };
  }
  const parts = Object.fromEntries(candidateRows.map(row => {
    const currentReferenceAt = currentReferenceByZone.get(row.zoneId);
    const score = currentReferenceAt
      ? row.scores.find(candidate =>
        Date.parse(candidate.time) === Date.parse(currentReferenceAt)) ?? null
      : null;
    const candidate = score?.candidateG ?? null;
    return [row.partId, {
      zoneId: row.zoneId,
      name: row.name,
      marineCoverage: row.marineCoverage,
      landPoint: row.landPoint,
      waterPoint: row.waterPoint,
      onshoreDirectionDeg: row.onshoreDirectionDeg,
      onshoreDirectionSource: row.onshoreDirectionSource,
      flowPoints: flowPointsFromForecastRecord(
        row.record,
        row.waterPoint,
        score?.time ?? generatedAt,
        row,
      ),
      current: score ? {
        time: score.time,
        weather: score.weather,
        waders: selectedMode(score, 'waders'),
        beach: selectedMode(score, 'beach'),
      } : null,
      ravScoreModel: candidate ? {
        ...candidateGRollbackModelBinding(),
        weights: CANDIDATE_G_ROLLBACK_WEIGHTS,
        rollbackId: candidate.rollbackId,
        scoreImpact: 'active-public-only-after-manual-rollback',
        automaticActivationAllowed: false,
        publicScoreChanged: true,
        referenceAt: candidate.referenceAt,
        currentReferenceAt: candidate.transportReferenceAt,
        currentTransition: candidate.publicContext?.currentTransition ?? null,
        currentMemoryReady: candidate.transportMemoryReady,
        currentMemoryStatus: candidate.transportMemoryStatus,
        currentMemoryCoverageHours: candidate.transportMemoryCoverageHours,
        currentMemoryWindowHours: candidate.transportMemoryWindowHours,
        initialStateAccepted: row.candidateGState?.initialStateAccepted ?? null,
        initialStateSource: row.candidateGState?.initialStateSource ?? null,
        currentState: candidate.continuationState,
        modes: candidate.modes,
      } : null,
    }];
  }));
  const unavailableZones = [];
  for (const [zoneId, zone] of Object.entries(zones)) {
    const current = selectLatestLocalScoreRowAtOrBefore(zone.hourly, generatedAt);
    const unavailableModes = ['waders', 'beach'].filter(mode =>
      current?.[mode]?.available !== true || !Number.isFinite(current?.[mode]?.score));
    if (!unavailableModes.length) continue;
    unavailableZones.push({
      zoneId,
      zoneName: parentById.get(zoneId)?.properties?.name ?? zoneId,
      modes: unavailableModes,
      reasons: [...new Set(unavailableModes.flatMap(mode =>
        current?.[mode]?.reasons ?? ['Candidate G-datagrundlaget er ikke sammenhængende.']))],
    });
  }
  const totalZoneCount = expectedByZone.size;
  return {
    schemaVersion: 1,
    enabled: true,
    datasetVersion: contract.datasetVersion,
    sourceRunId: contract.sourceRunId,
    modelBinding: candidateGRollbackModelBinding(),
    evidenceTrust: ravScoreVerifiedEvidenceTrust(),
    generatedAt,
    marginPoints: 7,
    expectedPartCount: contract.partCount,
    scoredPartCount: candidateRows.length,
    scoreProfile,
    currentPilotMode: liveCurrentPilot?.mode ?? 'unavailable',
    currentPilotEnabled:
      liveCurrentPilot?.mode === 'controlled-live' && liveCurrentPilot?.enabled === true,
    scoreAvailability: {
      schemaVersion: 1,
      policy: 'candidate-g-local-fail-closed',
      allZonesActive: unavailableZones.length === 0,
      activeZoneCount: totalZoneCount - unavailableZones.length,
      unavailableZoneCount: unavailableZones.length,
      totalZoneCount,
      evaluatedAt: generatedAt,
      unavailableZones,
    },
    parts,
    zones,
  };
}

function privateCandidateGRollbackRuntimeReady(runtime) {
  return runtime?.schemaVersion === 1
    && runtime?.enabled === true
    && Number.isSafeInteger(runtime?.expectedPartCount)
    && runtime.expectedPartCount > 0
    && runtime?.scoredPartCount === runtime.expectedPartCount
    && Object.keys(runtime?.parts ?? {}).length === runtime.expectedPartCount
    && runtime?.scoreProfile?.modelCoverageReady === true
    && runtime?.scoreProfile?.modelMemoryReady === true
    && runtime?.scoreProfile?.modelMigrationReady === true;
}

const exactObjectKeys = (value, keys) => value
  && typeof value === 'object'
  && !Array.isArray(value)
  && scoreDigest(Object.keys(value).sort()) === scoreDigest([...keys].sort());

const exactScalarContract = (value, expected) => expected
  && typeof expected === 'object'
  && !Array.isArray(expected)
  && exactObjectKeys(value, Object.keys(expected))
  && Object.entries(expected).every(([key, expectedValue]) =>
    value[key] === expectedValue);

function assertPrivateCandidateGContinuation(state, part, label) {
  assertCandidateGRollbackContinuation(state, part, label);
  const replay = buildBoundedCurrentTransportMemory(state.transportEvidence, {
    ...CURRENT_TRANSPORT_POTENTIAL_RECOMMENDED_RESEARCH_PROFILE,
    referenceTime: state.transportReferenceAt,
    restartAfterVerifiedTimeGap: true,
  });
  const compactReplayMatches = replay.memoryReady === state.transportMemoryReady
    && replay.status === state.transportMemoryStatus
    && replay.windowHours === state.transportMemoryWindowHours
    && Math.abs(replay.coverageHours - state.transportMemoryCoverageHours) <= 1e-6
    && scoreDigest(replay.evidence) === scoreDigest(state.transportEvidence);
  const derivedReplayMatches = replay.result === null
    || (Math.abs(replay.result.transportPotential - state.transportPotential) <= 1e-6
      && Math.abs(
        replay.result.outboundEpisodeEffectiveHours
          - state.outboundEpisodeEffectiveHours,
      ) <= 1e-6);
  if (!compactReplayMatches || !derivedReplayMatches) {
    throw new Error(`${label} does not match its bounded measured replay`);
  }
  return true;
}

function buildPrivateCandidateGWarmupRuntime(candidateRuntime) {
  const expectedPartCount = candidateRuntime?.expectedPartCount;
  const candidateParts = candidateRuntime?.parts;
  if (!Number.isSafeInteger(expectedPartCount)
    || expectedPartCount <= 0
    || !candidateParts
    || typeof candidateParts !== 'object'
    || Array.isArray(candidateParts)
    || Object.keys(candidateParts).length !== expectedPartCount) {
    throw new Error('Candidate G measured warmup requires complete canonical part coverage');
  }
  const parts = Object.fromEntries(Object.entries(candidateParts).map(([partId, part]) => {
    const currentState = part?.ravScoreModel?.currentState;
    assertPrivateCandidateGContinuation(
      currentState,
      { ...part, partId },
      'Measured Candidate G warmup continuation',
    );
    return [partId, {
      ravScoreModel: {
        currentState: structuredClone(currentState),
      },
    }];
  }));
  const readyPartCount = Object.values(parts).filter(part => {
    const state = part.ravScoreModel.currentState;
    return state.transportMemoryReady === true
      && state.transportMemoryStatus === 'READY'
      && state.transportMemoryWindowHours === 48
      && state.transportMemoryCoverageHours === 48;
  }).length;
  if (readyPartCount === expectedPartCount) {
    throw new Error('Candidate G measured warmup must not relabel a READY runtime');
  }
  return {
    schemaVersion: 1,
    enabled: true,
    status: CANDIDATE_G_MEASURED_WARMUP_STATUS,
    generatedAt: candidateRuntime.generatedAt,
    modelBinding: candidateGRollbackModelBinding(),
    expectedPartCount,
    measuredPartCount: expectedPartCount,
    parts,
  };
}

function selectPreviousPrivateCandidateGRuntime(previous) {
  const rollbackDescriptor = previous?.ravScoreCandidateGRollback;
  const warmupDescriptor = previous?.ravScoreCandidateGWarmup;
  const rollbackPresent = rollbackDescriptor !== null
    && rollbackDescriptor !== undefined;
  const warmupPresent = warmupDescriptor !== null
    && warmupDescriptor !== undefined;
  if (rollbackPresent && warmupPresent) {
    throw new Error('Previous private Candidate G runtime has ambiguous roots');
  }
  const previousBinding = previous?.coastalParts?.modelBinding;
  const currentBinding = ravScoreModelBinding();
  const previousIsIntegrated = previous?.coastalParts?.enabled === true
    && previousBinding?.modelId === currentBinding.modelId
    && previousBinding?.stateSchemaVersion === currentBinding.stateSchemaVersion;
  if (previousIsIntegrated && rollbackPresent === warmupPresent) {
    throw new Error('Previous integrated runtime requires exactly one private Candidate G root');
  }
  if (!rollbackPresent && !warmupPresent) return null;

  const expectedParts = previous?.coastalParts?.parts;
  const expectedPartIds = expectedParts
    && typeof expectedParts === 'object'
    && !Array.isArray(expectedParts)
    ? Object.keys(expectedParts).sort() : [];
  const expectedPartCount = Number(previous?.coastalParts?.expectedPartCount);
  const candidateBinding = candidateGRollbackModelBinding();
  const sourceBindingValid = exactScalarContract(
    rollbackPresent
      ? rollbackDescriptor.sourceModelBinding
      : warmupDescriptor.sourceModelBinding,
    previousBinding,
  );

  if (rollbackPresent) {
    const runtime = rollbackDescriptor.runtime;
    const descriptorValid = exactObjectKeys(rollbackDescriptor, [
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
      && rollbackDescriptor.kind
        === 'PRIVATE_CANDIDATE_G_OPERATIONAL_ROLLBACK_RUNTIME'
      && rollbackDescriptor.privacyClass === 'PRIVATE_PRODUCTION_RUNTIME'
      && rollbackDescriptor.rollbackId === CANDIDATE_G_OPERATIONAL_ROLLBACK_ID
      && rollbackDescriptor.automaticActivationAllowed === false
      && rollbackDescriptor.publicDuringNormalOperation === false
      && sourceBindingValid
      && exactScalarContract(
        rollbackDescriptor.rollbackModelBinding,
        candidateBinding,
      );
    const runtimePartIds = runtime?.parts
      && typeof runtime.parts === 'object'
      && !Array.isArray(runtime.parts)
      ? Object.keys(runtime.parts).sort() : [];
    const runtimeValid = descriptorValid
      && privateCandidateGRollbackRuntimeReady(runtime)
      && runtime.generatedAt === previous?.productionReferenceAt
      && runtime.expectedPartCount === expectedPartCount
      && exactScalarContract(runtime.modelBinding, candidateBinding)
      && scoreDigest(runtimePartIds) === scoreDigest(expectedPartIds);
    if (!runtimeValid) {
      throw new Error('Previous private Candidate G READY descriptor is invalid');
    }
    for (const partId of expectedPartIds) {
      const state = runtime.parts?.[partId]?.ravScoreModel?.currentState;
      assertPrivateCandidateGContinuation(
        state,
        { ...expectedParts[partId], partId },
        'Previous private Candidate G READY continuation',
      );
      if (state.transportMemoryReady !== true
        || state.transportMemoryStatus !== 'READY'
        || state.transportMemoryWindowHours !== 48
        || Math.abs(state.transportMemoryCoverageHours - 48) > 1e-6) {
        throw new Error('Previous private Candidate G READY state is not ready');
      }
    }
    return runtime;
  }

  const runtime = warmupDescriptor.runtime;
  const descriptorValid = exactObjectKeys(warmupDescriptor, [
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
    && warmupDescriptor.publicDuringNormalOperation === false
    && sourceBindingValid
    && exactScalarContract(warmupDescriptor.candidateModelBinding, candidateBinding);
  const runtimePartIds = runtime?.parts
    && typeof runtime.parts === 'object'
    && !Array.isArray(runtime.parts)
    ? Object.keys(runtime.parts).sort() : [];
  const runtimeValid = descriptorValid
    && exactObjectKeys(runtime, [
      'schemaVersion',
      'enabled',
      'status',
      'generatedAt',
      'modelBinding',
      'expectedPartCount',
      'measuredPartCount',
      'parts',
    ])
    && runtime.schemaVersion === 1
    && runtime.enabled === true
    && runtime.status === CANDIDATE_G_MEASURED_WARMUP_STATUS
    && runtime.generatedAt === previous?.productionReferenceAt
    && Number.isSafeInteger(runtime.expectedPartCount)
    && runtime.expectedPartCount === expectedPartCount
    && runtime.measuredPartCount === expectedPartCount
    && exactScalarContract(runtime.modelBinding, candidateBinding)
    && scoreDigest(runtimePartIds) === scoreDigest(expectedPartIds);
  if (!runtimeValid) {
    throw new Error('Previous private Candidate G warmup descriptor is invalid');
  }
  let readyPartCount = 0;
  for (const partId of expectedPartIds) {
    const wrapper = runtime.parts[partId];
    if (!exactObjectKeys(wrapper, ['ravScoreModel'])
      || !exactObjectKeys(wrapper.ravScoreModel, ['currentState'])) {
      throw new Error('Previous private Candidate G warmup part is invalid');
    }
    const state = wrapper.ravScoreModel.currentState;
    assertPrivateCandidateGContinuation(
      state,
      { ...expectedParts[partId], partId },
      'Previous private Candidate G warmup continuation',
    );
    if (state.transportMemoryReady === true
      && state.transportMemoryStatus === 'READY'
      && state.transportMemoryWindowHours === 48
      && Math.abs(state.transportMemoryCoverageHours - 48) <= 1e-6) {
      readyPartCount += 1;
    }
  }
  if (readyPartCount === expectedPartCount) {
    throw new Error('Previous Candidate G warmup may not contain an all-READY runtime');
  }
  return runtime;
}

// BEGIN normal PART native-original continuity
function assertDmiPartNativeProofBankDomain(bank, part) {
  if (bank === null) return;
  if (!Array.isArray(bank?.contexts) || !Array.isArray(bank?.nativeRows)
    || !Array.isArray(bank?.selections) || bank.selections.length > DMI_FORECAST_HOURS
    || bank.nativeRows.length > 2 * bank.selections.length
    || bank.contexts.length > bank.nativeRows.length
    || bank.contexts.some(row => row?.value?.partId !== part.partId)
    || bank.selections.some(row => row?.partId !== part.partId)) {
    throw new Error('DMI_PART_NATIVE_ORIGINAL_BANK_DOMAIN_INVALID');
  }
}
function selectedDirectDmiNativeRows(hourly) {
  return hourly.filter(row => row?.currentStateOnlyHold == null
    && row?.sources?.current?.provider === 'dmi'
    && row.sources.current.vectorSemanticsVersion === 3
    && ['currentUMps', 'currentVMps', 'currentSpeedMps', 'currentDirectionDeg']
      .some(key => ravScoreNumber(row[key]) !== null));
}
function buildSelectedDmiPartNativeProofBank(part, record, contexts, previousBank = null) {
  assertDmiPartNativeProofBankDomain(previousBank, part);
  if (!Array.isArray(record?.hourly) || record.hourly.length !== DMI_FORECAST_HOURS) {
    throw new Error('DMI_PART_NATIVE_ORIGINAL_RECORD_INVALID');
  }
  // One normal batch over the RAW selected record, before proxy/regional V4.
  // previousBank is actual saved native/context evidence, never a PASS marker.
  const selections = selectedDirectDmiNativeRows(record.hourly).map(row => ({ part, row }));
  const bank = buildProtectedDmiNativeCurrentProofs({ selections,
    contexts: contexts.filter(Boolean), previousBank });
  return selections.length ? bank : null;
}
function assertSelectedDmiNativeOriginalsBeforeScore({ part, publicHourly, publicBank,
  publicContexts, recoverySources, forwardStartAt, targetReferenceAt }) {
  const targetMs = Date.parse(targetReferenceAt), fromMs = Date.parse(forwardStartAt);
  if (!Number.isFinite(fromMs) || !Number.isFinite(targetMs) || fromMs > targetMs) {
    throw new Error('DMI_PART_NATIVE_ORIGINAL_FORWARD_WINDOW_INVALID');
  }
  const inspectRows = (rows, contexts, bank) => {
    assertDmiPartNativeProofBankDomain(bank, part);
    const inspector = createProtectedDmiNativeCurrentInspector({ contexts: contexts.filter(Boolean), previousBank: bank });
    let admittedTarget = null;
    for (const row of selectedDirectDmiNativeRows(rows)) {
      const proof = inspector.inspect({ part, row });
      if (!proof.ok) {
        const error = new Error('DMI_PART_NATIVE_ORIGINAL_BEFORE_SCORE_UNPROVED');
        error.nativeOriginalProofCode = /^DMI_NATIVE_PROOF_[A-Z_]{1,80}$/.test(proof.code)
          ? proof.code : 'DMI_NATIVE_PROOF_INVALID';
        throw error;
      }
      if (row.time === targetReferenceAt) admittedTarget = row;
    }
    return admittedTarget;
  };
  // Public rows are the exact <=118 input passed to production below, not raw
  // losers. Historical rows are the actual priority-projected forward window.
  const admittedTarget = inspectRows(publicHourly, publicContexts, publicBank);
  for (const source of recoverySources) {
    inspectRows(source.record.hourly.filter(row => Date.parse(row.time) > fromMs
      && Date.parse(row.time) < targetMs), source.nativeCurrentContexts ?? [],
    source.nativeCurrentOriginals?.bank ?? null);
  }
  // HOLD/V4/reserve admission stays with the unchanged normal pipeline. No
  // bank is made from these rows or used to upgrade unknown grid sampling.
  return admittedTarget;
}
// END normal PART native-original continuity

// Payload-free observation of one actual model input. This result neither
// selects the input nor replaces the normal native-current admission check.
function matchedDmiCurrentModelInput({ part, archiveRow, inputRow, scoreRow }) {
  const source = archiveRow?.sources?.current;
  const time = archiveRow?.time;
  const context = scoreRow?.ravScoreModel?.publicContext;
  if (typeof time !== 'string' || inputRow?.time !== time || scoreRow?.time !== time
    || source?.provider !== 'dmi' || source.vectorSemanticsVersion !== 3
    || archiveRow.currentStateOnlyHold != null || inputRow.currentStateOnlyHold != null
    || context?.currentVerified !== true || context.currentReferenceAt !== time
    || context.currentTransition === 'NATIVE_CADENCE_HOLD') return false;

  const { currentUMps, currentVMps } = archiveRow;
  if (!Number.isFinite(currentUMps) || !Number.isFinite(currentVMps)
    || currentUMps !== inputRow.currentUMps || currentVMps !== inputRow.currentVMps) return false;
  const coastNormal = coastNormalSpeedMpsFromUv(currentUMps, currentVMps, part?.onshoreDirectionDeg);
  if (coastNormal === null || coastNormal !== inputRow.currentCoastNormalSpeedMps
    || !isDeepStrictEqual(inputRow.currentProvenance, {
      ...source, status: 'verified', sourceClass: source.sourceClass ?? 'local-model-grid',
    })) return false;
  return true;
}

function archivedDirectDmiCurrentReachedModel({ part, archiveRow, inputRow, scoreRow, bank } = {}) {
  const source = archiveRow?.sources?.current;
  if (source?.temporalResolution !== 'native' || source.nativeSteps?.length !== 1
    || !matchedDmiCurrentModelInput({ part, archiveRow, inputRow, scoreRow })) return false;
  const identity = dmiExpectedIdentityForPart(part);
  return Boolean(identity)
    && inspectDmiForecastGridSampling(source, 'current', archiveRow.time, identity).status === 'coherent'
    && verifyProtectedDmiNativeCurrentProof(bank, { part, row: archiveRow }).ok;
}

function observedCurrentOriginalAtTarget({ part, admittedTarget, inputRow, scoreRow, targetReferenceAt }) {
  const context = scoreRow?.ravScoreModel?.publicContext;
  if (scoreRow?.time !== targetReferenceAt || !context) return 'unobserved';
  if (context.currentTransition === 'NATIVE_CADENCE_HOLD') return 'stateOnly';
  if (context.currentVerified !== true) return 'notVerified';
  const input = inputRow?.currentProvenance;
  const scored = context.currentReferenceProvenance;
  if (inputRow?.time !== targetReferenceAt || context.currentReferenceAt !== targetReferenceAt
    || input?.status !== 'verified' || !input.provider || inputRow.currentStateOnlyHold != null
    || !Number.isFinite(inputRow.currentUMps) || !Number.isFinite(inputRow.currentVMps)
    || scored?.status !== 'verified'
    || ['provider', 'modelRun', 'collection', 'vectorSemanticsVersion', 'temporalResolution']
      .some(key => scored[key] !== input[key])) return 'unresolved';
  if (input.provider !== 'dmi' || input.vectorSemanticsVersion !== 3) return 'otherVerified';
  if (!matchedDmiCurrentModelInput({ part, archiveRow: admittedTarget, inputRow, scoreRow })
    || admittedTarget.currentSpeedMps !== inputRow.currentSpeedMps
    || admittedTarget.currentDirectionDeg !== inputRow.currentDirectionDeg) return 'unresolved';
  if (input.temporalResolution === 'native' && input.nativeSteps?.length === 1) return 'nativeDmiOriginalMatched';
  if (input.temporalResolution === 'interpolated' && input.nativeSteps?.length === 2) {
    return 'interpolatedDmiOriginalsMatched';
  }
  return 'unresolved';
}

function scoreCoastalPartsRuntime(
  contract,
  parentFeatures,
  parentForecastStore,
  bulkCache,
  deployedBulkCache,
  liveCurrentPilot,
  generatedAt,
  previousCoastalParts = null,
  previousCandidateGRollbackRuntime = null,
  pointStateInjections = {},
  checkpointStates = {},
  checkpointCandidateGRollbackStates = {},
  componentInputs = {},
  historicalWaveInputTransition = null,
  waterSourceRoutingContext = null,
  persistedDmiPartRows = new Map(),
  historicalDmiBulkCache = null,
  previousCurrentSourceDomainTransitions = null,
  stateEpochView = null,
  establishedNativeCurrentOrigin = null,
  currentFamilyColdStart = null,
  archivedWeatherRestartView = null,
  protectedCompanionContexts = [],
  retainedOpenMeteoHistory = new Map(),
  previousOpenMeteoHistoryCalibration = null,
  previousReferenceAt = null,
) {
  const buildTimingMs = { nativePartRecord: 0, nativePartProof: 0, partHourlyRouting: 0 };
  if (!Array.isArray(protectedCompanionContexts) || protectedCompanionContexts.length > 2) {
    throw new Error('DMI_PART_NATIVE_ORIGINAL_COMPANION_BOUND');
  }
  // A separately authenticated, archived epoch omits OLD numerical state only
  // for this first calculation. The full original weather baseline remains
  // untouched in the caller and in the normal no-loss/persistence chain.
  // A flag or serialized PASS marker cannot authorize this input selection.
  if (stateEpochView !== null) {
    assertWeatherStateEpochInputViewForTarget(stateEpochView,
      { registry: contract, targetReferenceAt: generatedAt });
    previousCoastalParts = stateEpochView.scoringPreviousCoastalParts;
    previousCandidateGRollbackRuntime = stateEpochView.scoringCandidateRuntime;
    pointStateInjections = {};
    checkpointStates = stateEpochView.checkpointStates;
    checkpointCandidateGRollbackStates = stateEpochView.checkpointCandidateGRollbackStates;
    deployedBulkCache = stateEpochView.scoringDeployedBulkCache;
    historicalDmiBulkCache = stateEpochView.scoringHistoricalDmiBulkCache;
    persistedDmiPartRows = stateEpochView.scoringPersistedDmiPartRows;
    previousCurrentSourceDomainTransitions = null;
    if (historicalWaveInputTransition !== null) {
      throw new Error('WEATHER_STATE_EPOCH_TRANSITION_COLLISION');
    }
  }
  const archivedRestartInputs = archivedWeatherRestartView === null ? null
    : archivedWeatherRestartScoreInputs(archivedWeatherRestartView,
      { registry: contract, targetReferenceAt: generatedAt });
  if (archivedRestartInputs !== null && (currentFamilyColdStart !== null
    || stateEpochView !== null || historicalWaveInputTransition !== null)) {
    throw new Error('ARCHIVED_WEATHER_RESTART_TRANSITION_COLLISION');
  }
  const coldInputs = archivedRestartInputs ?? (currentFamilyColdStart === null ? null
    : currentFamilyColdStartScoreInputs(currentFamilyColdStart,
      { registry: contract, targetReferenceAt: generatedAt }));
  const openMeteoHistoryCalibration = coldInputs === null && stateEpochView === null
    ? createOpenMeteoHistoryCalibration({
      previousDocument: previousOpenMeteoHistoryCalibration,
      previousReferenceAt, targetReferenceAt: generatedAt,
    }) : null;
  let retainedOpenMeteoHistoryHourCount = 0;
  if (coldInputs !== null) {
    if (stateEpochView !== null || historicalWaveInputTransition !== null) {
      throw new Error('CURRENT_FAMILY_COLD_START_TRANSITION_COLLISION');
    }
    previousCoastalParts = coldInputs.previousCoastalParts;
    previousCandidateGRollbackRuntime = coldInputs.previousCandidateGRollbackRuntime;
    pointStateInjections = coldInputs.pointStateInjections;
    checkpointStates = coldInputs.checkpointStates;
    checkpointCandidateGRollbackStates = coldInputs.checkpointCandidateGRollbackStates;
    deployedBulkCache = coldInputs.deployedBulkCache;
    historicalDmiBulkCache = coldInputs.historicalDmiBulkCache;
    persistedDmiPartRows = coldInputs.persistedDmiPartRows;
    previousCurrentSourceDomainTransitions = coldInputs.previousCurrentSourceDomainTransitions;
    establishedNativeCurrentOrigin = coldInputs.establishedNativeCurrentOrigin;
  }
  // Original companions of OLD B never cross an isolated first-active view.
  if (stateEpochView !== null || coldInputs !== null) protectedCompanionContexts = [];
  const calculationBootstrapMode = coldInputs?.candidateGBootstrapMode ?? (stateEpochView !== null
    ? stateEpochView.candidateGBootstrapMode : RAVSCORE_EFFECTIVE_FIRST_CUTOVER_BOOTSTRAP_MODE);
  const calculationSourceValidated = coldInputs?.candidateGSourceValidated ?? (stateEpochView !== null
    ? stateEpochView.candidateGSourceValidated : RAVSCORE_EFFECTIVE_FIRST_CUTOVER_SOURCE_VALIDATED);
  // This NEW calculation, including its actual protected/progressive replay
  // inputs, may not borrow corrected lookup proof from a newly parsed loser.
  // Original readers/admission stay unchanged; unsupported originals are kept.
  componentInputs = { ...componentInputs, requireNativeGridSampling: true };
  const forceHistoricalWaveMeasuredColdReplay =
    historicalWaveInputTransition !== null;
  const previousEvidenceTrust = previousCoastalParts?.evidenceTrust ?? null;
  if (!forceHistoricalWaveMeasuredColdReplay
    && previousEvidenceTrust?.status === RECONSTRUCTED_TRANSPORT_EVIDENCE_TRUST_STATUS) {
    throw new Error('Integrated RavScore cutover refuses Candidate G source with active reconstructed evidence trust');
  }
  const parentById = new Map(parentFeatures.map(feature => [feature.properties?.id, feature]));
  const activePartIds = new Set(Object.values(contract?.zones ?? {})
    .flatMap(parts => Array.isArray(parts) ? parts.map(part => part?.partId).filter(Boolean) : []));
  const previousTransitionParts = readOwnerCurrentTransitionArchive(
    previousCurrentSourceDomainTransitions,
    Object.entries(contract?.zones ?? {}).flatMap(([zoneId, parts]) =>
      Array.isArray(parts) ? parts.map(part => ({ ...part, zoneId })) : []),
    { targetReferenceAt: generatedAt },
  );
  const unexpectedPointStateIds = Object.keys(pointStateInjections ?? {})
    .filter(partId => !activePartIds.has(partId));
  if (unexpectedPointStateIds.length) {
    throw new Error('Coastal-point activation-state injection contains a non-active part');
  }
  const expectedByZone = new Map();
  const savedCurrentForwardOriginalPlan = createSavedCurrentForwardOriginalPlan({
    establishedNativeCurrentOrigin, targetReferenceAt: generatedAt, expectedPartCount: Number(contract?.partCount),
  });
  const savedCurrentReplayDiagnostic = process.env.RAVRADAR_SAVED_CURRENT_REPLAY_DIAGNOSTIC === '39066350748-1'
    ? { firstError: null, observedParts: 0, gridUnknownParts: 0 } : null;
  try {
  const partRows = [];
  // Actual normal results stay private and retain their pipeline WeakMap
  // identity. The finalizer checks their exact H0 pairs against output.
  const establishedNativeCurrentPartResults = new Map();
  const selectedDmiPartRecords = new Map();
  const selectedDmiPartNativeProofs = new Map();
  const currentSourceDomainTransitions = {};
  let furWaterRoutingTrace = null;
  const sourceAgeRows = [];
  const currentInputTraceRows = [];
  const currentHistoryComparison = [];
  const balticCurrentSeries = createBalticCurrentSeriesObservation();
  const waterTemperatureEligibility = [];
  const lf7HistoryZones = RAVSCORE_CURRENT_TRACE_PATH
    ? Object.entries(contract?.zones ?? {}).filter(([zoneId]) => lf7WaterOnlyZone(zoneId))
    : [];
  const lf7HistoryIds = lf7HistoryZones.flatMap(([, parts]) =>
    Array.isArray(parts) ? parts.map(part => part?.partId) : []);
  const lf7ExpectedHistoryParts = new Set(lf7HistoryIds);
  const lf7HistoryScopeKnown = lf7HistoryZones.length === 7
    && lf7HistoryZones.every(([, parts]) => Array.isArray(parts) && parts.length > 0)
    && lf7HistoryIds.length === 17 && lf7ExpectedHistoryParts.size === 17
    && lf7HistoryIds.every(id => typeof id === 'string' && id.length > 0);
  const lf7ObservedHistoryParts = new Map();
  const protectedSameRunDmiRetentions = {
    current: { SAME_VALUES: 0, DIFFERENT_VALUES: 0 },
    wave: { SAME_VALUES: 0, DIFFERENT_VALUES: 0 },
  };
  const componentStageSummary = {
    partCount: 0,
    admittedDmiOriginalAtTargetCount: 0,
    currentOriginAtTarget: {
      nativeDmiOriginalMatched: 0,
      interpolatedDmiOriginalsMatched: 0,
      otherVerified: 0,
      stateOnly: 0,
      notVerified: 0,
      unresolved: 0,
      unobserved: 0,
    },
    rawDmi: {
      targetPrimaryWindTupleCount: 0,
      targetPrimaryWindAcceptedCount: 0,
      targetTailWindTupleCount: 0,
      targetTailWindAcceptedCount: 0,
      nearTargetPrimaryWindAcceptedPartCount: 0,
      nearTargetTailWindAcceptedPartCount: 0,
      forecastPrimaryWindAcceptedPartCount: 0,
      forecastTailWindAcceptedPartCount: 0,
    },
    record: {
      windTupleCount: 0,
      waveHeightPeriodCount: 0,
      waveDirectionCount: 0,
      currentVectorCount: 0,
      currentStateOnlyHoldCount: 0,
      waterLevelCount: 0,
    },
    sanitized: {
      windTupleCount: 0,
      waveHeightPeriodCount: 0,
      waveDirectionCount: 0,
      currentVectorCount: 0,
      currentStateOnlyHoldCount: 0,
      waterLevelCount: 0,
      waterLevelTrendCount: 0,
    },
    model: {
      currentVerifiedCount: 0,
      currentStateOnlyHoldCount: 0,
      currentDirectInputReadyCount: 0,
      stateOnlyHoldReferenceResolvableCount: 0,
      stateOnlyHoldReferenceInRecoveryCount: 0,
      stateOnlyHoldUnknownGapBeforeTargetCount: 0,
      wadersAvailableCount: 0,
      beachAvailableCount: 0,
      wadersReasons: {},
      beachReasons: {},
    },
  };
  const addSafeReason = (target, reason) => {
    const safeReason = typeof reason === 'string' && /^[A-Z][A-Z0-9_]{0,127}$/.test(reason)
      ? reason
      : 'NONE_OR_SANITIZED_UNKNOWN';
    target[safeReason] = (target[safeReason] ?? 0) + 1;
  };
  const partForecastStartAt = new Date(Math.floor(Date.parse(generatedAt) / 3600000) * 3600000).toISOString();
  const feggesundSourcesByTime = feggesundNeighborSourcesByTime(
    parentForecastStore,
    partForecastStartAt,
  );
  const feggesundWavePreflight = preflightFeggesundOperationalWaveReadiness({
    contract,
    parentById,
    bulkCache,
    deployedBulkCache,
    historicalBulkCache: historicalDmiBulkCache,
    persistedDmiPartRows,
    pointStateInjections,
    generatedAt,
    forecastStartAt: partForecastStartAt,
    sourcesByTime: feggesundSourcesByTime,
    componentInputs,
  });
  const feggesundWaveProofEntries = [];
  const nearestIndex = rows => rows.reduce((best, row, index) => Math.abs(Date.parse(row.time) - Date.parse(generatedAt)) < Math.abs(Date.parse(rows[best]?.time) - Date.parse(generatedAt)) ? index : best, 0);
  for (const [zoneId, parts] of Object.entries(contract?.zones ?? {})) {
    expectedByZone.set(zoneId, parts.length);
    const parent = parentById.get(zoneId);
    if (!parent) {
      throw new Error('COASTAL_PART_PARENT_DOMAIN_INVALID');
    }
    for (const part of parts) {
      const bulkId = `PART::${part.partId}`;
      const partDmiIdentity = dmiExpectedIdentityForPart({ ...part, zoneId }, bulkId);
      if (!partDmiIdentity) {
        throw new Error('Coastal part lacks an exact DMI sampling identity');
      }
      const existingPart = previousCoastalParts?.parts?.[part.partId] ?? null;
      const privateCandidateGContinuation = previousCandidateGRollbackRuntime
        ?.parts?.[part.partId]?.ravScoreModel?.currentState ?? null;
      const checkpointCandidateGContinuation =
        checkpointCandidateGRollbackStates?.[part.partId] ?? null;
      const publicCandidateGMigrationState = existingPart?.candidateG?.currentState ?? null;
      if (!forceHistoricalWaveMeasuredColdReplay) {
        for (const candidateState of [
          privateCandidateGContinuation,
          checkpointCandidateGContinuation,
          publicCandidateGMigrationState,
        ]) {
          if (!candidateState) continue;
          const transportEvidence = candidateState?.transport?.evidence;
          const reconstructedEvidenceCount = Array.isArray(transportEvidence)
            ? transportEvidence.filter(isReconstructedTransportEvidence).length
            : 0;
          if (candidateState.schemaVersion === CANDIDATE_G_RECONSTRUCTED_STATE_SCHEMA_VERSION
            || reconstructedEvidenceCount > 0) {
            throw new Error('Integrated RavScore cutover refuses Candidate G schema 2.1 or reconstructed transport samples');
          }
        }
      }
      // A READY exact-point activation is the only state allowed to outrank an
      // existing integrated continuation. General checkpoints remain below
      // an existing exact-context state and above the one-time legacy source.
      const pointActivationPair = pointStateInjections?.[part.partId] ?? null;
      const forcedHistoricalWaveInitialization =
        forceHistoricalWaveMeasuredColdReplay
          ? historicalWaveMeasuredColdPipelineInitialization(
            historicalWaveInputTransition,
          )
          : null;
      const initialSelection = forceHistoricalWaveMeasuredColdReplay
        ? forcedHistoricalWaveInitialization.initialSelection
        : selectRavScoreProductionInitialState({
          part,
          pointStateInjections: pointActivationPair
            ? { [part.partId]: pointActivationPair.integratedState }
            : {},
          existingPart,
          checkpointStates,
          targetReferenceAt: generatedAt,
          candidateGBootstrapMode: calculationBootstrapMode,
          candidateGSourceValidated: calculationSourceValidated,
        });
      let previousCandidateGContinuation =
        forcedHistoricalWaveInitialization?.previousCandidateGContinuation ?? null;
      let legacyCandidateGMigrationState =
        forcedHistoricalWaveInitialization?.legacyCandidateGMigrationState ?? null;
      let candidateGRollbackMeasuredColdStart =
        forcedHistoricalWaveInitialization?.candidateGRollbackMeasuredColdStart ?? false;
      let candidateGRollbackMeasuredWarmupContinuation =
        forcedHistoricalWaveInitialization
          ?.candidateGRollbackMeasuredWarmupContinuation ?? false;
      if (!forceHistoricalWaveMeasuredColdReplay
        && initialSelection.source === 'CANDIDATE_G_MIGRATION') {
        if (!publicCandidateGMigrationState
          || JSON.stringify(initialSelection.state)
            !== JSON.stringify(publicCandidateGMigrationState)) {
          throw new Error('First integrated cutover lacks its exact public Candidate G source');
        }
        legacyCandidateGMigrationState = publicCandidateGMigrationState;
      } else if (!forceHistoricalWaveMeasuredColdReplay &&
        initialSelection.source === 'COLD_START'
        && [
          RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES.genuineColdStart,
          RAVSCORE_FIRST_CUTOVER_BOOTSTRAP_MODES.integratedStateLessRecovery,
        ].includes(calculationBootstrapMode)
      ) {
        candidateGRollbackMeasuredColdStart = true;
      } else if (!forceHistoricalWaveMeasuredColdReplay) {
        const candidateGContinuationSelection =
          selectCoastalPointCandidateGRollbackContinuation({
          partId: part.partId,
          part,
          initialSelection,
          pointActivationStatePairs: pointStateInjections,
          privateCandidateGContinuation,
          checkpointCandidateGContinuation,
          targetReferenceAt: generatedAt,
          });
        previousCandidateGContinuation = candidateGContinuationSelection.state;
        // A validated previous companion may lose READY on a newer measured
        // gap. Permit its existing local unavailable projection prospectively;
        // this does not make the previous or newly derived state READY.
        candidateGRollbackMeasuredWarmupContinuation =
          ['PRIVATE_RUNTIME', 'CHECKPOINT_COMPANION', 'POINT_ACTIVATION_COMPANION']
            .includes(candidateGContinuationSelection.source);
      }
      const feature = {
        type: 'Feature', geometry: { type: 'Point', coordinates: part.waterPoint },
        properties: localPartRuntimeProperties(parent.properties, part, bulkId)
      };
      const persistedNativeOriginals = initialSelection.source === 'POINT_ACTIVATION'
        ? null : persistedDmiPartRows.get(part.partId)?.nativeCurrentOriginals ?? null;
      const nativeOriginalContexts = (initialSelection.source === 'POINT_ACTIVATION'
        ? [bulkCache] : [bulkCache, deployedBulkCache, historicalDmiBulkCache,
          ...protectedCompanionContexts]).filter(Boolean);
      const nativePartRecordStartedAt = Date.now();
      const dmiRecord = buildPartDmiForecastWithProtectedRetention(feature, bulkCache,
        initialSelection.source === 'POINT_ACTIVATION' ? null : deployedBulkCache,
        generatedAt, {
        startAt: partForecastStartAt,
        expectedIdentity: partDmiIdentity,
        currentDecoderTransitionPart: { ...part, zoneId },
        nativeCurrentOriginals: persistedNativeOriginals,
        protectedCompanionContexts: initialSelection.source === 'POINT_ACTIVATION'
          ? [] : protectedCompanionContexts,
        persistedHourly: initialSelection.source === 'POINT_ACTIVATION'
          ? [] : persistedDmiPartRows.get(part.partId)?.hourly ?? [],
        historicalBulkCache: initialSelection.source === 'POINT_ACTIVATION'
          ? null : historicalDmiBulkCache,
      });
      const nativePartRecordMs = Date.now() - nativePartRecordStartedAt;
      if (!dmiRecord) {
        throw new Error('COASTAL_PART_HORIZON_MATERIALIZATION_INVARIANT');
      }
      if (componentInputs.weatherStateEpochScalarPartRecords) {
        dmiRecord.hourly = weatherStateEpochScalarHourly(dmiRecord, part.partId,
          componentInputs, { generatedAt, startAt: partForecastStartAt,
            expectedIdentity: partDmiIdentity });
      }
      selectedDmiPartRecords.set(part.partId, dmiRecord);
      const nativePartProofStartedAt = Date.now();
      const selectedDmiPartNativeBank = buildSelectedDmiPartNativeProofBank(
        { ...part, zoneId }, dmiRecord, nativeOriginalContexts, persistedNativeOriginals?.bank ?? null,
      );
      const nativePartProofMs = Date.now() - nativePartProofStartedAt;
      selectedDmiPartNativeProofs.set(part.partId, selectedDmiPartNativeBank);
      const operationalDmiRecord = applyFeggesundOperationalWaveProxy(
        dmiRecord,
        { ...part, zoneId },
        feggesundSourcesByTime,
      );
      const record = mergeActiveNativeLiveCurrentPilotIntoRecord(operationalDmiRecord, { ...part, zoneId }, liveCurrentPilot, {
        activeBulk: bulkCache, bulkId, productionReferenceAt: generatedAt,
        primaryCurrentVerified: hour => Boolean(verifiedBulkCurrent(
          bulkCache,
          bulkCache?.zones?.[bulkId],
          part.waterPoint,
          hour?.sources?.current,
          hour?.time,
          partDmiIdentity,
        )),
      });
      const partHourlyRoutingStartedAt = Date.now();
      const verifiedHourly = verifiedIntegratedPartHourly(
        record, bulkCache, bulkId, { ...part, zoneId },
        { ...componentInputs, requireNativeGridSampling: false, liveCurrentPilot },
      );
      const routedWater = waterSourceRoutingContext
        ? applyVerifiedWaterSourceRoutingToPartHourly({
          part: { ...part, zoneId }, parentFeature: parent,
          hourly: verifiedHourly, ...waterSourceRoutingContext,
        }) : { hourly: verifiedHourly, diagnostic: null };
      const hourly = routedWater.hourly;
      const partHourlyRoutingMs = Date.now() - partHourlyRoutingStartedAt;
      // Only public current enters scoring here. Keep all T+3 scalar support
      // rows for trend/continuity; replay and native holds have their own gates.
      const publicCurrentStartMs = Date.parse(partForecastStartAt);
      assertDmiPartHourlyGridSamplingApplicable(hourly.filter(hour => Date.parse(hour.time) >= publicCurrentStartMs
        && Date.parse(hour.time) < publicCurrentStartMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3_600_000), bulkId,
        { ...part, zoneId }, { assertRoutedWaterLevelApplicable: routedWater.assertRoutedWaterLevelApplicable, liveCurrentPilot });
      if (routedWater.diagnostic) furWaterRoutingTrace = routedWater.diagnostic;
      if (componentInputs.componentSelectionHistory) {
        recordSelectedWeatherComponents(componentInputs.componentSelectionHistory, { ...part, zoneId }, hourly);
      }
      if (RAVSCORE_CURRENT_TRACE_PATH && WATER_TEMPERATURE_TRACE_PARTS.has(part.partId)) {
        try {
          const nativePartRows = cache => cache ? cache.zones?.[bulkId]?.hourly ?? {} : null;
          waterTemperatureEligibility.push(safeWaterTemperatureEligibility({
            part: { ...part, zoneId }, referenceAt: partForecastStartAt,
            sourceRows: record.hourly, finalRows: hourly, expectedDmiIdentity: partDmiIdentity, componentInputs,
            nativeRowsByScope: {
              active: nativePartRows(bulkCache),
              protected: initialSelection.source === 'POINT_ACTIVATION' ? null : nativePartRows(deployedBulkCache),
              historical: initialSelection.source === 'POINT_ACTIVATION' ? null : nativePartRows(historicalDmiBulkCache),
            },
          }));
        } catch { waterTemperatureEligibility.push({ partId: part.partId, unavailable: true }); }
      }
      const sourceAgeHour = hourly.find(hour => hour?.time === partForecastStartAt) ?? null;
      const traced = RAVSCORE_CURRENT_TRACE_PART_IDS.has(part.partId);
      const rawBulkRows = Array.isArray(bulkCache?.zones?.[bulkId]?.hourly)
        ? bulkCache.zones[bulkId].hourly
        : Object.values(bulkCache?.zones?.[bulkId]?.hourly ?? {});
      const rawBulkHour = RAVSCORE_CURRENT_TRACE_PATH
        ? rawBulkRows.find(hour => hour?.time === partForecastStartAt) ?? null
        : null;
      const rawWindTuple = (row, component = 'wind') => {
        const speedKey = component === 'windTail'
          ? 'wind-tail-speed-10m'
          : 'wind-speed-10m';
        const directionKey = component === 'windTail'
          ? 'wind-tail-dir-10m'
          : 'wind-dir-10m';
        return ravScoreNumber(row?.[speedKey]) !== null
          && ravScoreNumber(row?.[directionKey]) !== null;
      };
      const rawWindAccepted = (row, component) => rawWindTuple(
        row,
        component,
      ) && Boolean(verifiedDmiNativeComponentSource(
        row?.sources?.[component],
        row?.time,
        component,
        partDmiIdentity,
      ));
      const targetMs = Date.parse(partForecastStartAt);
      const nearTargetRows = RAVSCORE_CURRENT_TRACE_PATH
        ? rawBulkRows.filter(row => {
          const rowMs = Date.parse(row?.time ?? '');
          return Number.isFinite(rowMs) && Math.abs(rowMs - targetMs) <= 4 * 3600000;
        })
        : [];
      const forecastRows = RAVSCORE_CURRENT_TRACE_PATH
        ? rawBulkRows.filter(row => {
          const rowMs = Date.parse(row?.time ?? '');
          return Number.isFinite(rowMs)
            && rowMs >= targetMs
            && rowMs < targetMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3600000;
        })
        : [];
      const rawBulkCurrentSource = rawBulkHour?.sources?.current ?? null;
      const rawBulkCurrentAccepted = traced && ravScoreNumber(rawBulkHour?.['current-u']) !== null
        && ravScoreNumber(rawBulkHour?.['current-v']) !== null
        && Boolean(verifiedBulkCurrent(
          bulkCache,
          bulkCache?.zones?.[bulkId],
          part.waterPoint,
          rawBulkCurrentSource,
          partForecastStartAt,
          partDmiIdentity,
        ));
      const declaredSupplementalEntry = traced
        ? (liveCurrentPilot?.entries ?? []).find(entry =>
          entry?.partId === part.partId && entry?.validTime === partForecastStartAt) ?? null
        : null;
      const recordTraceHour = traced || RAVSCORE_CURRENT_TRACE_PATH
        ? record?.hourly?.find(hour => hour?.time === partForecastStartAt) ?? null
        : null;
      if (zoneId === FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID) {
        feggesundWaveProofEntries.push(...feggesundWaveProofEntriesForPart(
          hourly,
          part.partId,
          partForecastStartAt,
          { part: { ...part, zoneId }, componentInputs },
        ));
      }
      const nativeCadenceHoldHours = nativeCadenceHoldHoursForPart({ ...part, zoneId }, liveCurrentPilot);
      const zone = localPartRuntimeProperties(parent.properties, part, part.partId);
      // This opaque once-only restart begins active memory at target, not
      // at a reconstructed pre-target window. Original cache bytes survive.
      const replayStartAt = coldInputs !== null ? generatedAt
        : ravScoreOwnerCurrentHistoryStartAt(
          { ...part, zoneId }, initialSelection.state,
          ravScoreRecoverySourceStartAt(initialSelection.state, generatedAt),
          { requireNativeGridSampling: true },
        );
      let deployedRecoverySource = null;
      const protectedCurrentContexts = [deployedBulkCache, historicalDmiBulkCache, ...protectedCompanionContexts];
      // A promoted point has a deliberately new sampling context; old deployed
      // rows for the prior point must not enter its replay. Its private staged
      // DMI history has already been promoted into the progressive cache.
      if (initialSelection.source !== 'POINT_ACTIVATION'
        && (deployedBulkCache || historicalDmiBulkCache
          || persistedDmiPartRows.has(part.partId))) {
        const deployedDmiRecord = buildPrivateDmiRecoveryRecord(
          feature,
          deployedBulkCache,
          generatedAt,
          {
            startAt: replayStartAt, expectedIdentity: partDmiIdentity,
            persistedHourly: persistedDmiPartRows.get(part.partId)?.hourly ?? [],
            historicalBulkCache: historicalDmiBulkCache,
            protectPreviousDmi: true,
            nativeCurrentOriginals: persistedNativeOriginals, protectedCompanionContexts,
          },
        );
        if (deployedDmiRecord) {
          const deployedRecord = mergeProtectedLiveCurrentPilotIntoRecord(
            deployedDmiRecord,
            { ...part, zoneId },
            liveCurrentPilot,
            {
              currentContexts: protectedCurrentContexts, bulkId, productionReferenceAt: generatedAt,
              includePrivateNativeCadenceReferences: true,
              primaryCurrentVerified: hour => Boolean(originalContextForProtectedDmiCurrent(
                hour,
                protectedCurrentContexts,
                bulkId,
                { ...part, zoneId },
              )),
            },
          );
          deployedRecoverySource = {
            source: 'deployed-private-runtime',
            nativeCurrentContexts: protectedCurrentContexts,
            nativeCurrentOriginals: persistedNativeOriginals,
            record: {
              ...deployedRecord,
              hourly: verifiedProtectedDmiPartHourly(
                deployedRecord,
                protectedCurrentContexts,
                bulkId,
                { ...part, zoneId },
                { ...componentInputs, requireNativeGridSampling: false, liveCurrentPilot },
              ),
            },
          };
        }
      }
      const progressiveDmiRecord = buildPrivateDmiRecoveryRecord(
        feature,
        bulkCache,
        generatedAt,
        { startAt: replayStartAt, expectedIdentity: partDmiIdentity },
      );
      let progressiveRecoverySource = null;
      if (progressiveDmiRecord) {
        const progressiveRecord = mergeProtectedLiveCurrentPilotIntoRecord(
          progressiveDmiRecord,
          { ...part, zoneId },
          liveCurrentPilot,
          {
            currentContexts: [bulkCache], bulkId, productionReferenceAt: generatedAt,
            includePrivateNativeCadenceReferences: true,
            primaryCurrentVerified: hour => Boolean(verifiedBulkCurrent(
              bulkCache,
              bulkCache?.zones?.[bulkId],
              part.waterPoint,
              hour?.sources?.current,
              hour?.time,
              partDmiIdentity,
            )),
          },
        );
        // The original/proof context stays whole. Only this first active
        // input view omits earlier rows; ordinary followers never use it.
        const progressiveInputRecord = coldInputs === null ? progressiveRecord
          : { ...progressiveRecord, hourly: progressiveRecord.hourly
            .filter(hour => Date.parse(hour.time) >= Date.parse(generatedAt)) };
        progressiveRecoverySource = {
          source: 'progressive-private-dmi',
          nativeCurrentContexts: [bulkCache],
          record: {
            ...progressiveInputRecord,
            hourly: verifiedIntegratedPartHourly(
              progressiveInputRecord,
              bulkCache,
              bulkId,
              { ...part, zoneId },
              { ...componentInputs, requireNativeGridSampling: false, liveCurrentPilot },
            ),
          },
        };
      }
      const recoverySources = buildNewestValidRavScoreRecoverySources({
        fallbackSource: deployedRecoverySource,
        preferredSource: progressiveRecoverySource,
        // The source above uses only the installed authenticated production
        // generation and its admitted continuity donors, never the new run.
        protectedPreviousSource: deployedRecoverySource,
        productionReferenceAt: generatedAt,
        part: { ...part, zoneId },
        onProtectedSameRunDmiRetention: (component, valueClass) => {
          protectedSameRunDmiRetentions[component][valueClass] += 1;
        },
      });
      let productionSeries;
      const previousOpenMeteoRows = initialSelection.source === 'POINT_ACTIVATION'
        ? [] : retainedOpenMeteoHistory.get(part.partId) ?? [];
      const retainedOpenMeteoTimes = appendRetainedOpenMeteoCurrentHistory({
        recoverySources,
        rows: previousOpenMeteoRows,
        part: { ...part, zoneId },
        startAt: replayStartAt,
        targetReferenceAt: generatedAt,
      });
      retainedOpenMeteoHistoryHourCount += retainedOpenMeteoTimes.length;
      let admittedCurrentAtTarget;
      const traceLf7History = lf7HistoryScopeKnown && lf7ExpectedHistoryParts.has(part.partId);
      let lf7ReplayCollections = null;
      if (traceLf7History) {
        try {
          lf7ReplayCollections = observeLf7ReplayCurrentCollections(recoverySources, partForecastStartAt);
        } catch { /* Keep unavailable evidence unknown. */ }
      }
      savedCurrentForwardOriginalPlan?.observe({ part: { ...part, zoneId }, initialSelection,
        targetReferenceAt: generatedAt, recoverySources, liveCurrentPilot });
      try {
        if (savedCurrentReplayDiagnostic) savedCurrentReplayDiagnostic.observedParts++;
        admittedCurrentAtTarget = assertSelectedDmiNativeOriginalsBeforeScore({
          part: { ...part, zoneId }, publicBank: selectedDmiPartNativeBank,
          publicContexts: nativeOriginalContexts, recoverySources,
          forwardStartAt: initialSelection.state?.time ?? generatedAt,
          targetReferenceAt: generatedAt,
          publicHourly: hourly.filter(hour => Date.parse(hour.time) >= targetMs
            && Date.parse(hour.time) < targetMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3_600_000),
        });
        productionSeries = buildRavScoreProductionPartSeries({
          establishedNativeCurrentOrigin,
          requireNativeGridSampling: true,
          liveCurrentPilot,
          assertRoutedWaterLevelApplicable: routedWater.assertRoutedWaterLevelApplicable,
          part: { ...part, zoneId },
          zone,
          initialSelection,
          previousCandidateGContinuation,
          legacyCandidateGMigrationState,
          candidateGRollbackMeasuredColdStart,
          candidateGRollbackMeasuredWarmupContinuation,
          targetReferenceAt: generatedAt,
          recoverySources,
          // T+118..T+120 were needed to derive the last public trends above,
          // but must never extend the public score horizon or its state walk.
          publicHourly: hourly.filter(hour => Date.parse(hour.time) >= targetMs
            && Date.parse(hour.time) < targetMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3_600_000),
          nativeCadenceHoldHours,
          resolveNativeCadenceReferenceSample: (sourceValidTime, { expectedHold } = {}) =>
            latestVerifiedNativeCadenceSampleForPart(
              { ...part, zoneId },
              liveCurrentPilot,
              sourceValidTime,
              { requireNativeGridSampling: true, expectedHold },
            ),
          resolveCandidateGNativeCadenceReferenceSample: (sourceValidTime, { expectedHold } = {}) =>
            latestVerifiedNativeCadenceSampleForPart(
              { ...part, zoneId },
              liveCurrentPilot,
              sourceValidTime,
              { projection: 'candidate-g-legacy-quantized', requireNativeGridSampling: true, expectedHold },
            ),
        });
        savedCurrentForwardOriginalPlan?.passed(part.partId);
      } catch (error) {
        if (process.env.RAVRADAR_SAVED_CURRENT_REPLAY_DIAGNOSTIC === '39066350748-1'
          && error?.code === 'DMI_GRID_SAMPLING_APPLICABILITY_REQUIRED' && error.samplingStatus === 'unknown') {
          // Observation only of this ACTUAL normal call. Preserve first error,
          // every source/guard, the whole old H0 pair and all numeric output.
          if (!savedCurrentForwardOriginalPlan) {
          try {
            console.error('RAVSCORE_SAVED_CURRENT_REPLAY_AUDIT ' + JSON.stringify(summarizeSavedCurrentReplayGridFailure({
              error, part: { ...part, zoneId }, initialSelection, targetReferenceAt: generatedAt,
              recoverySources, establishedNativeCurrentOrigin,
              fallbackSource: deployedRecoverySource, preferredSource: progressiveRecoverySource,
              persistedHourly: persistedDmiPartRows.get(part.partId)?.hourly ?? [],
              publicHourly: hourly.filter(hour => Date.parse(hour.time) >= targetMs
                && Date.parse(hour.time) < targetMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3_600_000),
              replayCandidate: (sourceRecords, publicHourly) => buildRavScoreRecoveryReplay({
                part: { ...part, zoneId }, initialState: initialSelection.state,
                targetReferenceAt: generatedAt, sourceRecords, publicHourly,
                nativeCadenceHoldHours, requireNativeGridSampling: true, liveCurrentPilot,
              }),
            })));
          } catch { console.error('RAVSCORE_SAVED_CURRENT_REPLAY_AUDIT_UNAVAILABLE'); }
          }
          savedCurrentReplayDiagnostic.firstError ??= error;
          savedCurrentReplayDiagnostic.gridUnknownParts++;
          savedCurrentForwardOriginalPlan?.refused(part.partId, error);
          // Continue only this private diagnosis to the next normally built
          // PART input. There is no fabricated result, state or retry. The
          // SAME first error is rethrown before any output/finalizer below.
          continue;
        }
        if (error?.code === 'RAVSCORE_INITIAL_CURRENT_NEW_USE_NOT_READY') {
          // Diagnostic only: unchanged normal reconstruction and original throw.
          // No private values, points, source identities or timestamps leave it.
          try {
            const diagnosis = summarizeRavScoreInitialCurrentWindow({
              part: { ...part, zoneId }, zone, initialSelection,
              previousCandidateGContinuation, recoverySources,
              liveCurrentPilot, nativeCadenceHoldHours,
            });
            console.error('RAVSCORE_INITIAL_CURRENT_WINDOW_AUDIT ' + JSON.stringify(diagnosis));
          } catch {
            console.error('RAVSCORE_INITIAL_CURRENT_WINDOW_AUDIT_UNAVAILABLE');
          }
        }
        if (error?.code === 'RAVSCORE_RECOVERY_REPLAY_CONFLICT'
          && error?.message === 'RavScore recovery replay has a conflicting current component') {
          // A failing cache build may have two differently projected, valid
          // current histories. Diagnose with the unchanged replay validator,
          // but emit only fixed categories and aggregate counts. In particular
          // never log U/V, source IDs, points, hours or raw exception text.
          try {
            const diagnosis = summarizeRavScoreCurrentRecoveryConflicts({
              sourceRecords: recoverySources,
              startAt: replayStartAt,
              targetAt: generatedAt,
              replayCandidate: isolatedSources => buildRavScoreRecoveryReplay({
                requireNativeGridSampling: true,
                liveCurrentPilot,
                part: { ...part, zoneId },
                initialState: initialSelection.state,
                targetReferenceAt: generatedAt,
                sourceRecords: isolatedSources,
                publicHourly: hourly.filter(hour => Date.parse(hour.time) >= targetMs
                  && Date.parse(hour.time) < targetMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3_600_000),
                nativeCadenceHoldHours,
              }),
            });
            console.error(`RAVSCORE_RECOVERY_CURRENT_CONFLICT_PROOF ${JSON.stringify(diagnosis)}`);
          } catch {
            console.error('RAVSCORE_RECOVERY_CURRENT_CONFLICT_PROOF_UNAVAILABLE');
          }
        }
        if (error?.code === 'RAVSCORE_RECOVERY_REPLAY_CONFLICT'
          && error?.message === 'RavScore recovery replay has a conflicting wave component') {
          // Fixed categories and counts only: no private row, place, time,
          // source identifier, coordinate, wave value or raw exception text.
          try {
            const diagnosis = summarizeRavScoreWaveRecoveryConflictCandidates({
              sourceRecords: recoverySources,
              part: { ...part, zoneId },
              startAt: replayStartAt,
              targetAt: generatedAt,
            });
            console.error(`RAVSCORE_RECOVERY_WAVE_CONFLICT_CANDIDATES ${JSON.stringify(diagnosis)}`);
            const isolatedProof = summarizeIsolatedRavScoreWaveReplayConflicts({
              sourceRecords: recoverySources,
              startAt: replayStartAt,
              targetAt: generatedAt,
              replayCandidate: isolatedSources => buildRavScoreRecoveryReplay({
                requireNativeGridSampling: true,
                liveCurrentPilot,
                part: { ...part, zoneId },
                initialState: initialSelection.state,
                targetReferenceAt: generatedAt,
                sourceRecords: isolatedSources,
                publicHourly: hourly.filter(hour => Date.parse(hour.time) >= targetMs
                  && Date.parse(hour.time) < targetMs + RAVSCORE_PUBLIC_FORECAST_HOURS * 3_600_000),
                nativeCadenceHoldHours,
              }),
            });
            console.error(`RAVSCORE_RECOVERY_WAVE_ISOLATED_PROOFS ${JSON.stringify(isolatedProof)}`);
          } catch {
            console.error('RAVSCORE_RECOVERY_WAVE_CONFLICT_CANDIDATES_UNAVAILABLE');
          }
        }
        throw error;
      }
      if (establishedNativeCurrentOrigin !== null) {
        if (establishedNativeCurrentPartResults.has(part.partId)) {
          throw new Error('RAVSCORE_ESTABLISHED_NATIVE_CURRENT_RESULT_DUPLICATE');
        }
        establishedNativeCurrentPartResults.set(part.partId, productionSeries);
      }
      const {
        recovery,
        ravScoreState,
        scores,
        candidateGState,
        candidateGRollbackScores,
        currentSourceDomainTransition,
      } = productionSeries;
      if (openMeteoHistoryCalibration) {
        applyOpenMeteoHistoryCalibration({
          document: openMeteoHistoryCalibration,
          previousDocument: previousOpenMeteoHistoryCalibration,
          part: { ...part, zoneId }, scores,
          retainedTimes: retainedOpenMeteoTimes,
          previousPilotRows: previousOpenMeteoRows,
          reusePreviousState: initialSelection.source !== 'POINT_ACTIVATION',
        });
      }
      const retainedCurrentTransition = retainOwnerCurrentTransitionOriginal(
        currentSourceDomainTransition,
        previousTransitionParts[part.partId],
        { ...part, zoneId },
      );
      if (retainedCurrentTransition) currentSourceDomainTransitions[part.partId] = retainedCurrentTransition;
      if (RAVSCORE_CURRENT_TRACE_PATH && shouldCompareCurrentHistoryPart(zoneId, part.partId)) {
        try {
          currentHistoryComparison.push({
            partId: part.partId,
            windows: safeCurrentHistoryComparison({
              referenceAt: partForecastStartAt,
              stateRows: ravScoreState.rows,
              previousEvidence: initialSelection.state?.currentEvidence,
              recoverySources,
              recoveryHourly: recovery.hourly,
              selectedHourly: hourly,
            }),
          });
        } catch { /* Omit an invalid optional observation. */ }
      }
      if (traceLf7History) {
        let observation = null;
        try {
          observation = safeLf7CurrentHistoryPart({
            referenceAt: partForecastStartAt,
            productionSeries,
            priorSelection: initialSelection.source,
            hasOrigin: establishedNativeCurrentOrigin !== null,
            replayCollections: lf7ReplayCollections,
          });
        } catch { /* An optional observation does not control forecast delivery. */ }
        lf7ObservedHistoryParts.set(part.partId, observation);
      }
      const sanitizedTraceHour = RAVSCORE_CURRENT_TRACE_PATH
        ? hourly.find(hour => hour?.time === partForecastStartAt) ?? null
        : null;
      const scoreTraceHour = RAVSCORE_CURRENT_TRACE_PATH
        ? scores.find(score => score?.time === partForecastStartAt) ?? null
        : null;
      if (RAVSCORE_CURRENT_TRACE_PATH) {
        observeBalticCurrentSeries(balticCurrentSeries, { referenceAt: partForecastStartAt,
          hourly: recovery.hourly, scores, stateRows: ravScoreState.rows, recoverySources });
        const publicContext = scoreTraceHour?.ravScoreModel?.publicContext ?? null;
        const waders = scoreTraceHour?.ravScoreModel?.modes?.waders ?? null;
        const beach = scoreTraceHour?.ravScoreModel?.modes?.beach ?? null;
        const stateOnlyHold = sanitizedTraceHour?.currentStateOnlyHold ?? null;
        const stateOnlyHoldReference = stateOnlyHold
          ? latestVerifiedNativeCadenceSampleForPart(
            { ...part, zoneId },
            liveCurrentPilot,
            stateOnlyHold.sourceValidTime,
            { requireNativeGridSampling: true, expectedHold: stateOnlyHold },
          )
          : null;
        const stateOnlyHoldReferenceInRecovery = stateOnlyHoldReference !== null
          && recovery.hourly.some(hour => hour?.time === stateOnlyHold.sourceValidTime
            && hour?.currentProvenance?.status === 'verified');
        const stateOnlyHoldUnknownGapBeforeTarget = stateOnlyHoldReference !== null
          && recovery.hourly.some(hour => {
            const hourMs = Date.parse(hour?.time ?? '');
            return Number.isFinite(hourMs)
              && hourMs > Date.parse(stateOnlyHold.sourceValidTime)
              && hourMs < targetMs
              && hour?.currentProvenance?.status !== 'verified';
          });
        componentStageSummary.partCount += 1;
        const currentOrigin = observedCurrentOriginalAtTarget({
          part: { ...part, zoneId },
          admittedTarget: admittedCurrentAtTarget,
          inputRow: recovery.hourly.find(row => row.time === partForecastStartAt),
          scoreRow: scoreTraceHour,
          targetReferenceAt: partForecastStartAt,
        });
        componentStageSummary.admittedDmiOriginalAtTargetCount += Number(admittedCurrentAtTarget !== null);
        componentStageSummary.currentOriginAtTarget[currentOrigin] += 1;
        componentStageSummary.rawDmi.targetPrimaryWindTupleCount += Number(
          rawWindTuple(rawBulkHour),
        );
        componentStageSummary.rawDmi.targetPrimaryWindAcceptedCount += Number(
          rawWindAccepted(rawBulkHour, 'wind'),
        );
        componentStageSummary.rawDmi.targetTailWindTupleCount += Number(
          rawWindTuple(rawBulkHour, 'windTail'),
        );
        componentStageSummary.rawDmi.targetTailWindAcceptedCount += Number(
          rawWindAccepted(rawBulkHour, 'windTail'),
        );
        componentStageSummary.rawDmi.nearTargetPrimaryWindAcceptedPartCount += Number(
          nearTargetRows.some(row => rawWindAccepted(row, 'wind')),
        );
        componentStageSummary.rawDmi.nearTargetTailWindAcceptedPartCount += Number(
          nearTargetRows.some(row => rawWindAccepted(row, 'windTail')),
        );
        componentStageSummary.rawDmi.forecastPrimaryWindAcceptedPartCount += Number(
          forecastRows.some(row => rawWindAccepted(row, 'wind')),
        );
        componentStageSummary.rawDmi.forecastTailWindAcceptedPartCount += Number(
          forecastRows.some(row => rawWindAccepted(row, 'windTail')),
        );
        componentStageSummary.record.windTupleCount += Number(
          ravScoreNumber(recordTraceHour?.windSpeedMps) !== null
          && ravScoreNumber(recordTraceHour?.windDirectionDeg) !== null,
        );
        componentStageSummary.record.waveHeightPeriodCount += Number(
          ravScoreNumber(recordTraceHour?.waveHeightM) !== null
          && ravScoreNumber(recordTraceHour?.wavePeriodS) !== null,
        );
        componentStageSummary.record.waveDirectionCount += Number(
          ravScoreNumber(recordTraceHour?.waveDirectionDeg) !== null,
        );
        componentStageSummary.record.currentVectorCount += Number(
          ravScoreNumber(recordTraceHour?.currentUMps) !== null
          && ravScoreNumber(recordTraceHour?.currentVMps) !== null,
        );
        componentStageSummary.record.currentStateOnlyHoldCount += Number(
          recordTraceHour?.currentStateOnlyHold != null,
        );
        componentStageSummary.record.waterLevelCount += Number(
          ravScoreNumber(recordTraceHour?.waterLevelCm) !== null,
        );
        componentStageSummary.sanitized.windTupleCount += Number(
          ravScoreNumber(sanitizedTraceHour?.windSpeedMps) !== null
          && ravScoreNumber(sanitizedTraceHour?.windDirectionDeg) !== null,
        );
        componentStageSummary.sanitized.waveHeightPeriodCount += Number(
          ravScoreNumber(sanitizedTraceHour?.waveHeightM) !== null
          && ravScoreNumber(sanitizedTraceHour?.wavePeriodS) !== null,
        );
        componentStageSummary.sanitized.waveDirectionCount += Number(
          ravScoreNumber(sanitizedTraceHour?.waveDirectionDeg) !== null,
        );
        componentStageSummary.sanitized.currentVectorCount += Number(
          ravScoreNumber(sanitizedTraceHour?.currentSpeedMps) !== null
          && ravScoreNumber(sanitizedTraceHour?.currentDirectionDeg) !== null,
        );
        componentStageSummary.sanitized.currentStateOnlyHoldCount += Number(
          sanitizedTraceHour?.currentStateOnlyHold != null,
        );
        componentStageSummary.sanitized.waterLevelCount += Number(
          ravScoreNumber(sanitizedTraceHour?.waterLevelCm) !== null,
        );
        componentStageSummary.sanitized.waterLevelTrendCount += Number(
          ravScoreNumber(sanitizedTraceHour?.waterLevelTrendCm3h) !== null,
        );
        componentStageSummary.model.currentVerifiedCount += Number(publicContext?.currentVerified === true);
        componentStageSummary.model.currentStateOnlyHoldCount += Number(
          publicContext?.currentTransition === 'NATIVE_CADENCE_HOLD',
        );
        componentStageSummary.model.currentDirectInputReadyCount += Number(
          publicContext?.currentVerified === true
          || publicContext?.currentTransition === 'NATIVE_CADENCE_HOLD',
        );
        componentStageSummary.model.stateOnlyHoldReferenceResolvableCount += Number(
          stateOnlyHoldReference !== null,
        );
        componentStageSummary.model.stateOnlyHoldReferenceInRecoveryCount += Number(
          stateOnlyHoldReferenceInRecovery,
        );
        componentStageSummary.model.stateOnlyHoldUnknownGapBeforeTargetCount += Number(
          stateOnlyHoldUnknownGapBeforeTarget,
        );
        componentStageSummary.model.wadersAvailableCount += Number(waders?.available === true);
        componentStageSummary.model.beachAvailableCount += Number(beach?.available === true);
        addSafeReason(componentStageSummary.model.wadersReasons, waders?.reason);
        addSafeReason(componentStageSummary.model.beachReasons, beach?.reason);
      }
      if (traced) {
        const recordCurrentSource = recordTraceHour?.currentProvenance
          ?? recordTraceHour?.sources?.current
          ?? null;
        const sanitizedCurrentSource = sanitizedTraceHour?.currentProvenance ?? null;
        const publicContext = scoreTraceHour?.ravScoreModel?.publicContext ?? null;
        currentInputTraceRows.push({
          partId: part.partId,
          archiveModelInputMatch: archivedDirectDmiCurrentReachedModel({
            part: { ...part, zoneId },
            archiveRow: dmiRecord.hourly.find(row => row.time === partForecastStartAt),
            inputRow: recovery.hourly.find(row => row.time === partForecastStartAt),
            scoreRow: scoreTraceHour,
            bank: selectedDmiPartNativeBank,
          }),
          declaredSource: {
            classification: declaredSupplementalEntry?.classification
              ?? (rawBulkCurrentAccepted ? 'DMI_VERIFIED' : null),
            provider: declaredSupplementalEntry?.provider
              ?? (rawBulkCurrentAccepted ? 'dmi' : null),
            interpolation: declaredSupplementalEntry?.interpolation
              ?? (rawBulkCurrentAccepted ? false : null),
            stateOnly: declaredSupplementalEntry?.stateOnly === true,
          },
          rawDmi: {
            vectorTuplePresent: ravScoreNumber(rawBulkHour?.['current-u']) !== null
              && ravScoreNumber(rawBulkHour?.['current-v']) !== null,
            accepted: rawBulkCurrentAccepted,
            temporalResolution: rawBulkCurrentSource?.temporalResolution ?? null,
          },
          mergedRecord: {
            vectorTuplePresent: ravScoreNumber(recordTraceHour?.currentUMps) !== null
              && ravScoreNumber(recordTraceHour?.currentVMps) !== null,
            stateOnlyHoldPresent: recordTraceHour?.currentStateOnlyHold != null,
            provenanceStatus: recordCurrentSource?.status ?? null,
            classification: recordCurrentSource?.classification ?? null,
            provider: recordCurrentSource?.provider ?? null,
            temporalResolution: recordCurrentSource?.temporalResolution ?? null,
          },
          sanitized: {
            vectorProjectionPresent: ravScoreNumber(sanitizedTraceHour?.currentSpeedMps) !== null
              && ravScoreNumber(sanitizedTraceHour?.currentDirectionDeg) !== null,
            stateOnlyHoldPresent: sanitizedTraceHour?.currentStateOnlyHold != null,
            provenanceStatus: sanitizedCurrentSource?.status ?? null,
            reason: sanitizedCurrentSource?.reason ?? null,
          },
          model: {
            currentTransition: publicContext?.currentTransition ?? null,
            currentVerified: publicContext?.currentVerified === true,
            wadersAvailable: scoreTraceHour?.ravScoreModel?.modes?.waders?.available === true,
            wadersReason: scoreTraceHour?.ravScoreModel?.modes?.waders?.reason ?? null,
            beachAvailable: scoreTraceHour?.ravScoreModel?.modes?.beach?.available === true,
            beachReason: scoreTraceHour?.ravScoreModel?.modes?.beach?.reason ?? null,
          },
        });
      }
      if (scores.length) {
        if (!sourceAgeHour) {
          throw new Error('Integrated RavScore source-age proof lacks the exact selected H0 row');
        }
        sourceAgeRows.push({
          partId: part.partId,
          selectedReferenceAt: sourceAgeHour.time,
          windProvenance: sourceAgeHour.windProvenance ?? null,
          waveProvenance: sourceAgeHour.waveProvenance ?? null,
          currentProvenance: sourceAgeHour.currentProvenance ?? null,
          waterLevelProvenance: sourceAgeHour.waterLevelProvenance ?? null,
        });
        partRows.push({
          zoneId, partId: part.partId, name: part.name, marineCoverage: part.marineCoverage,
          landPoint: part.landPoint, waterPoint: part.waterPoint,
          onshoreDirectionDeg: part.onshoreDirectionDeg,
          onshoreDirectionSource: part.onshoreDirectionSource || 'Godkendt land-/havpunkt for kystdelen',
          ravScoreState,
          candidateGState,
          candidateGRollbackScores,
          record: { ...record, hourly },
          waterRoutingObservation: routedWater.waterRoutingObservation ?? null,
          romoWaterTrendObservation: routedWater.romoWaterTrendObservation ?? null,
          scores
        });
      }
      buildTimingMs.nativePartRecord += nativePartRecordMs;
      buildTimingMs.nativePartProof += nativePartProofMs;
      buildTimingMs.partHourlyRouting += partHourlyRoutingMs;
    }
  }

  if (savedCurrentForwardOriginalPlan && !savedCurrentReplayDiagnostic?.firstError) {
    throw new Error('SAVED_CURRENT_FORWARD_ORIGINAL_PLAN_NO_STOP');
  }
  if (savedCurrentReplayDiagnostic?.firstError)
    savedCurrentForwardOriginalPlan?.seal(savedCurrentReplayDiagnostic.firstError, savedCurrentReplayDiagnostic);
  if (savedCurrentReplayDiagnostic?.firstError) throw savedCurrentReplayDiagnostic.firstError;

  // Aggregate fixed component labels only; never log a private part, hour,
  // value or source identity when an unproved same-run refresh is retained.
  console.log(`RAVSCORE_PROTECTED_SAME_RUN_DMI_RETAINED ${JSON.stringify(protectedSameRunDmiRetentions)}`);
  console.log(`RAVSCORE_RETAINED_OPEN_METEO_HISTORY_HOURS ${retainedOpenMeteoHistoryHourCount}`);
  const referenceReadiness = integratedRavScoreReferenceReadiness(partRows, generatedAt);
  const profileReadiness = integratedRavScoreProfileReadiness(
    referenceReadiness,
    Number(contract?.partCount),
  );
  const modelCoverageReady = profileReadiness.modelCoverageReady;
  const modelMemoryReady = profileReadiness.modelMemoryReady;
  const modelMigrationReady = profileReadiness.modelMigrationReady
    || exactNationalOperationalColdReplayInitialization(
      partRows,
      Number(contract?.partCount),
    );
  const scoreProfile = resolvePublicRavScoreProfile({
    selection: RAVSCORE_PROFILE_CONFIGURATION.selection,
    evidence: RAVSCORE_PROFILE_CONFIGURATION.evidence,
    modelCoverageReady,
    modelMemoryReady,
    modelMigrationReady,
  });
  const selectedMode = (scoreRow, mode) => selectPublicRavScoreResult({
    profile: scoreProfile,
    modelResult: scoreRow?.ravScoreModel?.modes?.[mode] ?? null,
    modelState: scoreRow?.ravScoreModel ?? null,
    mode,
    context: scoreRow?.ravScoreModel?.publicContext ?? {},
  });

  const partRowsByZone = new Map();
  for (const row of partRows) (partRowsByZone.get(row.zoneId) ?? partRowsByZone.set(row.zoneId, []).get(row.zoneId)).push(row);
  const zones = {};
  const currentReferenceByZone = new Map();
  for (const [zoneId, expectedPartCount] of expectedByZone) {
    const rows = partRowsByZone.get(zoneId) ?? [];
    const hourly = buildIntegratedZoneHourlyProjection({
      rows,
      expectedPartCount,
      selectedMode,
      marginPoints: RAVSCORE_LOCAL_MARGIN_POINTS,
    });
    const currentRow = selectLatestLocalScoreRowAtOrBefore(hourly, generatedAt);
    currentReferenceByZone.set(zoneId, currentRow?.time ?? null);
    zones[zoneId] = { expectedPartCount, scoredPartCount: rows.length, currentReferenceAt: currentRow?.time ?? null, hourly };
  }
  const parts = Object.fromEntries(partRows.map(row => {
    const currentReferenceAt = currentReferenceByZone.get(row.zoneId);
    const score = (currentReferenceAt
      ? row.scores.find(candidate => Date.parse(candidate.time) === Date.parse(currentReferenceAt))
      : row.scores[nearestIndex(row.scores)]) ?? null;
    const flowPoints = flowPointsFromForecastRecord(
      row.record,
      row.waterPoint,
      score?.time ?? generatedAt,
      row,
      componentInputs,
    );
    return [row.partId, buildIntegratedPartPublicProjection({
      row,
      score,
      scoreProfile,
      selectedMode,
      flowPoints,
      flowPointsAt: time => flowPointsFromForecastRecord(row.record, row.waterPoint, time, row, componentInputs),
    })];
  }));
  const scoreAvailability = buildIntegratedPublicScoreAvailability({
    zones,
    referenceAt: generatedAt,
    zoneNames: new Map([...parentById].map(([zoneId, feature]) => [
      zoneId,
      feature?.properties?.name ?? zoneId,
    ])),
  });
  const feggesundWaveCoverage = buildFeggesundWaveCoverageProof({
    forecastStartAt: partForecastStartAt,
    forecastHours: RAVSCORE_PUBLIC_FORECAST_HOURS,
    partIds: (contract?.zones?.[FEGGESUND_WAVE_PROXY_TARGET_ZONE_ID] ?? [])
      .map(part => part?.partId)
      .filter(Boolean),
    entries: feggesundWaveProofEntries,
  });
  if (feggesundWaveCoverage.coverageSha256
    !== feggesundWavePreflight.coverageSha256) {
    throw new Error('FEGGESUND_WAVE_RUNTIME_PREFLIGHT_MISMATCH');
  }
  const weatherSourceAge = buildPublicWeatherSourceAge({
    productionReferenceAt: partForecastStartAt,
    partSourceRows: sourceAgeRows,
  });
  const integratedRuntime = {
    schemaVersion: 1, enabled: true, datasetVersion: contract.datasetVersion, sourceRunId: contract.sourceRunId,
    modelBinding: ravScoreModelBinding(),
    evidenceTrust: ravScoreVerifiedEvidenceTrust(),
    generatedAt, marginPoints: RAVSCORE_LOCAL_MARGIN_POINTS, expectedPartCount: contract.partCount, scoredPartCount: partRows.length,
    scoreProfile,
    currentPilotMode: liveCurrentPilot?.mode ?? 'unavailable',
    currentPilotEnabled: liveCurrentPilot?.mode === 'controlled-live' && liveCurrentPilot?.enabled === true,
    scoreAvailability,
    waveInputProofs: { feggesund: feggesundWaveCoverage },
    parts, zones
  };
  const candidateGRollbackRuntime = buildPrivateCandidateGRollbackRuntime({
    contract,
    parentById,
    expectedByZone,
    partRows,
    generatedAt,
    liveCurrentPilot,
  });
  const rollbackReady = privateCandidateGRollbackRuntimeReady(
    candidateGRollbackRuntime,
  );
  return {
    buildTimingMs,
    integratedRuntime,
    selectedDmiPartRecords,
    openMeteoHistoryCalibration,
    selectedDmiPartNativeProofs,
    establishedNativeCurrentPartResults,
    currentSourceDomainTransitions,
    furWaterRoutingTrace,
    waterRoutingAudit: summarizeLf7WaterRouting(partRows, contract, partForecastStartAt),
    romoWaterTrendAudit: summarizeRomoWaterT3(partRows, contract, partForecastStartAt),
    weatherSourceAge,
    currentInputTrace: RAVSCORE_CURRENT_TRACE_PART_IDS.size > 0 ? {
      schemaVersion: 1,
      kind: 'RAVSCORE_CURRENT_INPUT_STAGE_TRACE',
      productionReferenceAt: partForecastStartAt,
      requestedPartCount: RAVSCORE_CURRENT_TRACE_PART_IDS.size,
      tracedPartCount: currentInputTraceRows.length,
      rawVectorsIncluded: false,
      coordinatesIncluded: false,
      componentStageSummary,
      rows: currentInputTraceRows,
      currentHistoryComparison,
      balticCurrentSeries,
      waterTemperatureEligibility,
      sourceAgeComparison: safeWeatherSourceAgeComparison({ weatherSourceAge, partSourceRows: sourceAgeRows }),
      lf7CurrentHistory: summarizeLf7CurrentHistory(lf7ExpectedHistoryParts, lf7ObservedHistoryParts),
    } : null,
    candidateGRollbackRuntime: rollbackReady ? candidateGRollbackRuntime : null,
    candidateGWarmupRuntime: rollbackReady
      ? null
      : buildPrivateCandidateGWarmupRuntime(candidateGRollbackRuntime),
  };
  } catch (error) {
    if (savedCurrentReplayDiagnostic?.firstError) {
      console.error('RAVSCORE_SAVED_CURRENT_REPLAY_COLLECTION ' + JSON.stringify({
        schemaVersion: 1, kind: 'SAVED_CURRENT_REPLAY_COLLECTION',
        observedParts: savedCurrentReplayDiagnostic.observedParts,
        gridUnknownParts: savedCurrentReplayDiagnostic.gridUnknownParts,
        anotherGuardStoppedCollection: error !== savedCurrentReplayDiagnostic.firstError,
        scope: 'NORMAL_CALLS_REACHED_BEFORE_FIRST_OTHER_STOP',
        allPartsReached: savedCurrentReplayDiagnostic.observedParts === Number(contract?.partCount),
        allRowsActuallyConsumed: false, minimalNecessaryOriginalsProved: false,
        continuationIssued: false, publicationInvoked: false, productionAuthority: false,
      }));
      throw savedCurrentReplayDiagnostic.firstError;
    }
    throw error;
  }
}

// Shared recovery record: collections

async function dmiPosition(collection, point, parameters) {
  if (!collection) return [];
  const [longitude, latitude] = point;
  const query = new URLSearchParams({
    coords: `POINT(${longitude} ${latitude})`, crs: 'crs84',
    'parameter-name': parameters.join(','), f: 'GeoJSON'
  });
  const apiKey = process.env.DMI_API_KEY;
  if (apiKey) query.set('api-key', apiKey);
  const data = await fetchJson(`${DMI_ROOT}/${collection}/position?${query}`, {
    provider: 'DMI', retries: DMI_MAX_RETRIES, dmi: true, timeoutMs: DMI_OCEAN_REQUEST_TIMEOUT_MS
  });
  return (data.features ?? []).map(feature => feature.properties ?? {})
    .filter(item => item.step).sort((a, b) => Date.parse(a.step) - Date.parse(b.step));
}

function nearest(items, target) {
  return items.reduce((best, item) => {
    const distance = Math.abs(Date.parse(item.step ?? item.time) - target);
    return !best || distance < best.distance ? { item, distance } : best;
  }, null)?.item ?? null;
}

function atOrAfter(items, target) {
  return items.find(item => Date.parse(item.step ?? item.time) >= target) ?? items.at(-1) ?? null;
}

async function fromDmi(feature, generatedAt, { includeAtmosphere = false } = {}) {
  const point = zonePoint(feature);
  const collections = dmiCollections(feature.properties?.coastType);
  const now = Date.parse(generatedAt);
  const componentErrors = [];

  // Fase 1 prioriterer de havdata, ForecastEDR kan dokumentere sikkert her:
  // vandstand og overfladetemperatur. Vind og bølger hentes først, når zonerne har en
  // gyldig marin DMI-cache. Det holder DMI-forbruget nede under opvarmningen.
  let ocean = [];
  let oceanFailure = null;
  try {
    // ForecastEDR's position response does not document the exact shared U/V
    // water column and vertical layer required by the current contract. It may
    // still repair water level and surface temperature, but never current.
    const attempts = [
      ['sea-mean-deviation', 'water-temperature'],
      ['sea-mean-deviation']
    ];
    let lastOceanError = null;
    for (const parameters of attempts) {
      try {
        ocean = await dmiPosition(collections.ocean, point, parameters);
        if (ocean.length) break;
      } catch (error) {
        lastOceanError = error;
        const retryableSplit = error?.status === 400 || /timeout after/i.test(error?.message ?? '');
        if (!retryableSplit) throw error;
      }
    }
    if (!ocean.length && lastOceanError) throw lastOceanError;
  } catch (error) {
    componentErrors.push({ component: 'ocean', collection: collections.ocean, message: error instanceof Error ? error.message : String(error) });
    oceanFailure = error;
    ocean = [];
  }
  const oceanHasWaterLevel = ocean.some(item => num(item['sea-mean-deviation']) !== null);
  const oceanHasTemperature = ocean.some(item => num(item['water-temperature']) !== null);
  if (!oceanHasWaterLevel && !oceanHasTemperature) {
    const error = new Error('DMI-havdata gav ingen brugbare marine komponenter');
    error.code = 'DMI_NO_USABLE_COMPONENTS';
    if (oceanFailure === null) {
      oceanFailure = error;
      componentErrors.push({ component: 'ocean', collection: collections.ocean, message: error.message });
    }
  }

  let wind = [];
  let waves = [];
  if (includeAtmosphere) {
    try {
      wind = await dmiPosition('harmonie_dini_sf', point, ['wind-speed-10m', 'wind-dir-10m']);
    } catch (error) {
      componentErrors.push({ component: 'wind', collection: 'harmonie_dini_sf', message: error instanceof Error ? error.message : String(error) });
    }
    if (collections.wave) {
      try {
        waves = await dmiPosition(collections.wave, point, ['significant-wave-height', 'mean-wave-dir', 'dominant-wave-period']);
      } catch (error) {
        componentErrors.push({ component: 'wave', collection: collections.wave, message: error instanceof Error ? error.message : String(error) });
      }
    }
  }

  const windHasValues = wind.some(item => num(item['wind-speed-10m']) !== null
    && num(item['wind-dir-10m']) !== null);
  const waveHasValues = waves.some(item => num(item['significant-wave-height']) !== null
    && num(item['dominant-wave-period']) !== null);
  if (!oceanHasWaterLevel && !oceanHasTemperature
    && !windHasValues && !waveHasValues) {
    throw oceanFailure ?? Object.assign(
      new Error('DMI-reparation gav ingen brugbare komponenter'),
      { code: 'DMI_NO_USABLE_COMPONENTS' },
    );
  }

  const stationWaterLevel = null;
  const w = nearest(wind, now);
  const wa = nearest(waves, now);
  const o = nearest(ocean, now);
  const dmiForecast = buildDmiForecastHourly({ wind, waves, ocean, observedWaterLevel: stationWaterLevel, generatedAt, hours: DMI_FORECAST_HOURS });
  const zoneId = feature.properties?.id ?? 'Ukendt zone';
  const completeness = {
    phase: includeAtmosphere ? 'full-dmi' : 'marine-first',
    wind: windHasValues,
    wave: !collections.wave || waveHasValues,
    ocean: oceanHasWaterLevel,
    current: ocean.some(item => num(item['current-u']) !== null && num(item['current-v']) !== null),
    componentErrors
  };
  const forecastRecord = withoutCurrent(createDmiForecastRecord({
    zoneId, point, generatedAt, hourly: dmiForecast.hourly,
    waterLevelInterpolation: stationWaterLevel,
    model: { wind: completeness.wind ? 'harmonie_dini_sf' : null, wave: completeness.wave && collections.wave ? collections.wave : null, ocean: collections.ocean, completeness }
  }));
  const currentForecast = selectDmiForecastAt(forecastRecord, generatedAt) ?? dmiForecast.hourly[0];
  return {
    point, flowPoints: flowPointsFromForecastRecord(forecastRecord, zonePoint(feature), currentForecast?.time ?? generatedAt), provider: 'dmi', providerLabel: includeAtmosphere ? 'DMI Open Data' : 'DMI havdata + Open-Meteo fallback',
    modelSteps: { wind: w?.step ?? null, wave: wa?.step ?? null, ocean: o?.step ?? null },
    dmiCompleteness: completeness,
    current: {
      windSpeedMps: currentForecast.windSpeedMps, windDirectionDeg: currentForecast.windDirectionDeg,
      waveHeightM: currentForecast.waveHeightM, waveDirectionDeg: currentForecast.waveDirectionDeg,
      wavePeriodS: currentForecast.wavePeriodS, waterLevelCm: currentForecast.waterLevelCm,
      waterLevelSource: currentForecast.sources?.waterLevel?.provider ?? 'dmi',
      waterLevelTrendCm3h: currentForecast.waterLevelTrendCm3h, currentUMps: currentForecast.currentUMps ?? null, currentVMps: currentForecast.currentVMps ?? null,
      currentSpeedMps: currentForecast.currentSpeedMps, currentDirectionDeg: currentForecast.currentDirectionDeg, waterTemperatureC: currentForecast.waterTemperatureC
    },
    waterLevel: {
      source: 'dmi-model-authoritative',
      reference: 'DMI sea-mean-deviation',
      interpolation: null, modelBiasCm: dmiForecast.waterLevelBiasCm,
      diagnostic: waterLevelDiagnostic({ feature, point, collections, currentForecast, stationWaterLevel, forecastRecord, generatedAt })
    },
    dmiForecast: forecastRecord
  };
}

// Shared recovery record: selection

function componentSource(provider, zone, component, generatedAt, extra = {}) {
  const validTime = component === 'wind' ? zone?.modelSteps?.wind : component === 'wave' ? zone?.modelSteps?.wave : zone?.modelSteps?.ocean;
  return {
    provider,
    providerLabel: zone?.providerLabel ?? provider,
    collection: component === 'wind' ? zone?.dmiCompleteness?.collections?.wind ?? zone?.model?.wind ?? null : component === 'wave' ? zone?.dmiCompleteness?.collections?.wave ?? zone?.model?.wave ?? null : zone?.waterLevel?.diagnostic?.modelCollection ?? zone?.model?.ocean ?? null,
    modelRun: zone?.forecast?.generatedAt ?? zone?.dmiCache?.generatedAt ?? null,
    validTime: validTime ?? null,
    fetchedAt: generatedAt,
    cacheAgeHours: zone?.dmiCache?.cacheAgeHours ?? null,
    fallback: provider !== 'dmi',
    ...extra
  };
}

function componentHasValue(zone, component) {
  return componentRowHasValue(zone?.current, component);
}

function componentRowHasValue(row, component) {
  if (ATOMIC_COMPONENT_TUPLE_KEYS[component]) {
    return atomicComponentTupleValues(row, component) !== null;
  }
  const keys = component === 'wind' ? ['windSpeedMps','windDirectionDeg']
    : component === 'current' ? ['currentSpeedMps','currentDirectionDeg']
    : component === 'waterLevel' ? ['waterLevelCm']
    : ['waterTemperatureC'];
  return keys.every(key => row?.[key] !== null && row?.[key] !== undefined);
}

function sourceForComponent(zone, component, generatedAt) {
  if (!componentHasValue(zone, component)) {
    return componentSource('missing', zone, component, generatedAt, {
      providerLabel: 'Mangler data', fallback: false,
      fallbackReason: 'Ingen gyldig værdi fra DMI eller fallback'
    });
  }
  const p = zone?.provider ?? 'unknown';
  return componentSource(p, zone, component, generatedAt, {
    fallbackReason: zone?.fallback ? (zone?.attempts?.at(-1)?.message ?? 'Primær DMI-kilde var ikke komplet') : null
  });
}

function mergeDmiWithFallback(dmiResult, fallbackZone, generatedAt) {
  if (!fallbackZone) return dmiResult;
  const groups = {
    wind: ['windSpeedMps','windDirectionDeg'],
    wave: ['waveHeightM','waveDirectionDeg','wavePeriodS'],
    current: ['currentSpeedMps','currentDirectionDeg'],
    waterLevel: ['waterLevelCm','waterLevelTrendCm3h'],
    waterTemperature: ['waterTemperatureC']
  };
  const mergedCurrent = {};
  const sources = {};
  for (const [component, keys] of Object.entries(groups)) {
    const isAtomicComponent = Boolean(ATOMIC_COMPONENT_TUPLE_KEYS[component]);
    const atomicSelection = isAtomicComponent
      ? selectAtomicComponentTuple(
        dmiResult.current,
        component === 'waterLevel' ? null : fallbackZone.current,
        component,
      )
      : null;
    const dmiHas = isAtomicComponent
      ? atomicSelection?.retained === false
      : keys.every(key => dmiResult.current?.[key] !== null
        && dmiResult.current?.[key] !== undefined);
    const fallbackHas = isAtomicComponent
      ? atomicSelection?.retained === true
      : keys.every(key => fallbackZone.current?.[key] !== null
        && fallbackZone.current?.[key] !== undefined);
    for (const key of keys) {
      mergedCurrent[key] = isAtomicComponent
        ? (key === 'waterLevelTrendCm3h'
          ? ravScoreNumber(atomicSelection?.row?.waterLevelTrendCm3h)
          : atomicSelection?.values?.[key] ?? null)
        : dmiResult.current?.[key] ?? fallbackZone.current?.[key] ?? null;
    }
    if (component === 'current') {
      const currentU = ravScoreNumber(atomicSelection?.row?.currentUMps);
      const currentV = ravScoreNumber(atomicSelection?.row?.currentVMps);
      const vectorAvailable = currentU !== null && currentV !== null;
      mergedCurrent.currentUMps = vectorAvailable ? currentU : null;
      mergedCurrent.currentVMps = vectorAvailable ? currentV : null;
    }
    sources[component] = dmiHas
      ? componentSource('dmi', dmiResult, component, dmiResult.generatedAt ?? new Date().toISOString(), { fallback: false })
      : fallbackHas
        ? componentSource(fallbackZone.provider ?? 'fallback', fallbackZone, component, fallbackZone.generatedAt ?? new Date().toISOString(), { fallback: true, fallbackReason: 'DMI-komponenten manglede og blev udfyldt fra fallback' })
        : componentSource('missing', fallbackZone, component, fallbackZone.generatedAt ?? new Date().toISOString(), { fallback: false, providerLabel: 'Mangler data', fallbackReason: 'Ingen gyldig værdi fra DMI eller fallback' });
  }
  const dmiForecast = dmiResult.dmiForecast ?? dmiResult.forecast ?? null;
  if (dmiForecast) {
    dmiForecast.hourly = mergeHourlyPreferDmi(
      dmiForecast.hourly,
      fallbackZone.forecast?.hourly ?? [],
      { generatedAt },
    );
    dmiForecast.validFrom = dmiForecast.hourly[0]?.time ?? dmiForecast.validFrom;
    dmiForecast.validUntil = dmiForecast.hourly.at(-1)?.time ?? dmiForecast.validUntil;
    dmiForecast.horizonHours = dmiForecast.hourly.length;
  }
  const mergedForecast = dmiForecast ? { provider: 'mixed', providerLabel: 'DMI med komponentvis fallback', generatedAt: dmiForecast.generatedAt, validUntil: dmiForecast.validUntil, hourly: dmiForecast.hourly } : fallbackZone.forecast;
  mergedCurrent.waterLevelSource = sources.waterLevel.provider;
  return {
    ...fallbackZone,
    ...dmiResult,
    provider: 'mixed',
    providerLabel: 'Blandede datakilder',
    current: mergedCurrent,
    forecast: mergedForecast,
    sources,
    modelSteps: {
      wind: dmiResult.modelSteps?.wind ?? fallbackZone.modelSteps?.wind ?? null,
      wave: dmiResult.modelSteps?.wave ?? fallbackZone.modelSteps?.wave ?? null,
      ocean: dmiResult.modelSteps?.ocean ?? fallbackZone.modelSteps?.ocean ?? null
    }
  };
}

function componentForecastHorizonHours(record, generatedAt, keys) {
  const coverage = componentForecastGridCoverage(
    record,
    generatedAt,
    DMI_FORECAST_HOURS,
    row => keys.every(key => ravScoreNumber(row?.[key]) !== null),
  );
  return Math.max(0, coverage.contiguousHours - 1);
}

function atomicComponentForecastHorizonHours(record, generatedAt, component) {
  const coverage = componentForecastGridCoverage(
    record,
    generatedAt,
    DMI_FORECAST_HOURS,
    row => componentRowHasValue(row, component),
  );
  return Math.max(0, coverage.contiguousHours - 1);
}

function componentForecastGridCoverage(record, generatedAt, hours, predicate) {
  const startAt = canonicalForecastHour(generatedAt, { ceil: true });
  const startMs = Date.parse(startAt);
  const expectedHours = Math.max(0, Math.floor(Number(hours) || 0));
  if (!Number.isFinite(startMs) || expectedHours === 0) {
    return { expectedHours, validHours: 0, contiguousHours: 0 };
  }
  const rowsByTime = new Map(normalizeForecastHourly(record?.hourly ?? [], {
    limit: Number.MAX_SAFE_INTEGER,
  }).map(row => [row.time, row]));
  let validHours = 0;
  let contiguousHours = 0;
  let contiguous = true;
  for (let index = 0; index < expectedHours; index += 1) {
    const time = new Date(startMs + index * 3_600_000).toISOString();
    const valid = predicate(rowsByTime.get(time));
    if (valid) validHours += 1;
    if (contiguous && valid) contiguousHours += 1;
    else contiguous = false;
  }
  return { expectedHours, validHours, contiguousHours };
}

function recordHasMarine(record, generatedAt) {
  const coverage = dmiForecastCoverage(record, generatedAt);
  const completeness = record?.model?.completeness ?? {};
  return coverage.available && completeness.ocean === true
    && componentForecastHorizonHours(record, generatedAt, ['waterLevelCm','currentSpeedMps','currentDirectionDeg']) >= 24;
}

function recordNeedsEdrMarineRepair(record, generatedAt) {
  const coverage = dmiForecastCoverage(record, generatedAt);
  return !coverage.available
    || componentForecastHorizonHours(record, generatedAt, ['waterLevelCm']) < 24;
}

function recordHasAtmosphere(record, generatedAt) {
  const coverage = dmiForecastCoverage(record, generatedAt);
  const completeness = record?.model?.completeness ?? {};
  const windHours = componentForecastHorizonHours(record, generatedAt, ['windSpeedMps','windDirectionDeg']);
  const waveHours = atomicComponentForecastHorizonHours(record, generatedAt, 'wave');
  return coverage.available && completeness.wind === true && completeness.wave === true
    && windHours >= 96 && waveHours >= 24;
}

// Fallback providers are only needed when DMI's fallback-capable atmospheric
// components are actually incomplete. A valid DMI marine record may still
// have a locally missing water level/current (those fields are DMI-only in the
// public contract); that must not trigger a second Open-Meteo request for every
// zone. The provider chain has already handled exact residual acquisition.
function dmiRecordNeedsPublicFallback(record, generatedAt) {
  return !recordHasAtmosphere(record, generatedAt);
}

function waterLevelDiagnostic({ feature, point, collections, currentForecast, stationWaterLevel, forecastRecord, generatedAt, fromCache = false } = {}) {
  const modelCm = num(currentForecast?.waterLevelModelCm ?? currentForecast?.waterLevelCm);
  const observedCm = num(stationWaterLevel?.valueCm);
  return {
    zoneId: feature?.properties?.id ?? forecastRecord?.zoneId ?? null,
    zoneName: feature?.properties?.name ?? null,
    point,
    generatedAt,
    displayValueCm: num(currentForecast?.waterLevelCm),
    displaySource: num(currentForecast?.waterLevelCm) !== null ? (currentForecast?.waterLevelSource ?? (fromCache ? 'dmi-model-cache' : 'dmi-model-authoritative')) : 'missing',
    modelValueCm: modelCm,
    modelStep: currentForecast?.time ?? null,
    modelCollection: collections?.ocean ?? forecastRecord?.model?.ocean ?? null,
    observationInterpolatedCm: observedCm,
    modelObservationDifferenceCm: modelCm !== null && observedCm !== null ? round(observedCm - modelCm, 0) : null,
    observationMethod: stationWaterLevel?.method ?? null,
    observationStations: stationWaterLevel?.stations ?? [],
    observationUsedForDisplay: false,
    cache: fromCache ? { generatedAt: forecastRecord?.generatedAt ?? null, validUntil: forecastRecord?.validUntil ?? null } : null
  };
}

function currentFromHourly(data, variable, target = Date.now()) {
  const times = data?.hourly?.time ?? [];
  let best = -1;
  let distance = Infinity;
  for (let index = 0; index < times.length; index += 1) {
    const d = Math.abs(Date.parse(`${times[index]}Z`) - target);
    if (d < distance) { distance = d; best = index; }
  }
  return best >= 0 ? data.hourly?.[variable]?.[best] ?? null : null;
}

async function fromOpenMeteo(feature, generatedAt, suppliedForecast = null) {
  const [longitude, latitude] = zonePoint(feature);
  const forecast = suppliedForecast ?? await forecastFromOpenMeteo(feature, generatedAt);
  const time = canonicalForecastHour(generatedAt);
  const current = forecast.hourly.find(row => row.time === time);
  if (!current) throw new Error('Open-Meteo mangler den præcise produktionstime');
  return {
    point: [longitude, latitude], provider: 'open-meteo', providerLabel: 'Open-Meteo Marine',
    modelSteps: {
      wind: current.windSpeedMps === null ? null : time,
      wave: current.waveHeightM === null ? null : time,
      ocean: current.waterLevelCm === null && current.waterTemperatureC === null ? null : time,
    },
    current,
    forecast,
  };
}

async function fromMetNorway(feature) {
  const [longitude, latitude] = zonePoint(feature);
  const query = new URLSearchParams({ lat: String(latitude), lon: String(longitude) });
  const data = await fetchJson(`https://api.met.no/weatherapi/locationforecast/2.0/compact?${query}`, {
    provider: 'MET Norway', retries: 2
  });
  const instant = data?.properties?.timeseries?.[0]?.data?.instant?.details;
  if (!instant || num(instant.wind_speed) === null) throw new Error('MET Norway-vinddata mangler');
  return {
    point: [longitude, latitude], provider: 'met-norway', providerLabel: 'MET Norway',
    modelSteps: { wind: data.properties.timeseries[0].time, wave: null, ocean: null },
    current: {
      windSpeedMps: round(num(instant.wind_speed), 1), windDirectionDeg: round(num(instant.wind_from_direction), 0),
      waveHeightM: null, waveDirectionDeg: null, wavePeriodS: null,
      waterLevelCm: null, waterLevelTrendCm3h: null, currentSpeedMps: null, currentDirectionDeg: null,
      waterTemperatureC: null
    }
  };
}

function normalizeDeg(value) { const n = num(value); return n === null ? null : ((n % 360) + 360) % 360; }
function angularDifference(a, b) { const x = normalizeDeg(a), y = normalizeDeg(b); return x === null || y === null ? null : Math.abs(((x - y + 540) % 360) - 180); }
function directionAlignment(directionDeg, targetDeg) {
  const d = angularDifference(directionDeg, targetDeg);
  if (d === null) return null;
  if (d <= 25) return 1; if (d <= 55) return .65; if (d <= 90) return .2; if (d <= 130) return -.35; return -.8;
}
function effectiveCurrentAlignment(feature, directionDeg) {
  const p = feature?.properties ?? {};
  const anchors = Array.isArray(p.directionAnchors) && p.directionAnchors.length
    ? p.directionAnchors
    : [{ onshoreDirectionDeg: p.onshoreDirectionDeg, weight: 1 }];
  const rows = anchors.map(anchor => ({ alignment: directionAlignment(directionDeg, anchor?.onshoreDirectionDeg), weight: Math.max(.1, num(anchor?.weight) ?? 1) }))
    .filter(row => row.alignment !== null);
  if (!rows.length) return null;
  const best = Math.max(...rows.map(row => row.alignment));
  const positive = rows.filter(row => row.alignment > 0);
  if (!positive.length) return best;
  const weighted = positive.reduce((sum, row) => sum + row.alignment * row.weight, 0) / positive.reduce((sum, row) => sum + row.weight, 0);
  return Math.max(-.8, Math.min(1, best * .7 + weighted * .3));
}
function lastContiguousEvent(samples, predicate) {
  let end = -1;
  for (let i = samples.length - 1; i >= 0; i -= 1) { if (predicate(samples[i])) { end = i; break; } }
  if (end < 0) return null;
  let start = end;
  while (start > 0 && predicate(samples[start - 1]) && Date.parse(samples[start].at) - Date.parse(samples[start - 1].at) <= 2 * 3600000) start -= 1;
  const startAt = Date.parse(samples[start].at), endAt = Date.parse(samples[end].at);
  return { startAt: samples[start].at, endAt: samples[end].at, durationHours: round(Math.max(1, (endAt - startAt) / 3600000 + 1), 1) };
}
function withoutHistoricCurrent(samples = []) {
  return samples.map(sample => ({
    ...sample,
    currentSpeedMps: null,
    currentDirectionDeg: null,
    currentAlignment: null,
    currentVerified: false,
  }));
}
function historyFor(previous, zoneId, current, generatedAt, feature = null) {
  const currentAlignment = effectiveCurrentAlignment(feature, current.currentDirectionDeg);
  const sample = {
    at: generatedAt,
    windSpeedMps: current.windSpeedMps,
    windDirectionDeg: current.windDirectionDeg,
    waveHeightM: current.waveHeightM,
    waveDirectionDeg: current.waveDirectionDeg,
    wavePeriodS: current.wavePeriodS,
    currentSpeedMps: current.currentSpeedMps,
    currentDirectionDeg: current.currentDirectionDeg,
    currentAlignment,
    currentVerified: current.currentProvenance?.status === 'verified',
    waterLevelCm: current.waterLevelCm,
    waterLevelTrendCm3h: current.waterLevelTrendCm3h,
    waterLevelSource: current.waterLevelProvenance?.provider ?? current.sources?.waterLevel?.provider
      ?? current.waterLevelSource ?? null,
    waterTemperatureC: current.waterTemperatureC
  };
  const previousZone = previous?.zones?.[zoneId] ?? {};
  const currentSamplingPoint = feature ? zonePoint(feature) : null;
  const compatibleHistory = Number(previousZone.currentVectorSemanticsVersion) === CURRENT_VECTOR_SEMANTICS_VERSION
    && samePoint(previousZone.currentSamplingPoint, currentSamplingPoint);
  const historyInput = compatibleHistory ? previousZone : {
    ...previousZone,
    samples24h: withoutHistoricCurrent(previousZone.samples24h),
    samples72h: withoutHistoricCurrent(previousZone.samples72h),
  };
  const { samples24h: samples, samples72h } = retainWeatherHistory(historyInput, sample, generatedAt);
  const winds = samples.map(s => num(s.windSpeedMps)).filter(Number.isFinite);
  const waves = samples.map(s => num(s.waveHeightM)).filter(Number.isFinite);
  const high = samples.filter(s => (num(s.windSpeedMps) ?? 0) >= 9 || (num(s.waveHeightM) ?? 0) >= 1.2).at(-1);
  const strongEvent = lastContiguousEvent(samples, s => (num(s.windSpeedMps) ?? 0) >= 14 || (num(s.waveHeightM) ?? 0) >= 1.5);
  const strongHoursSinceEnd = strongEvent ? round((Date.parse(generatedAt) - Date.parse(strongEvent.endAt)) / 3600000, 1) : null;
  const mobilisationPotential = Math.max(0, Math.min(100,
    (winds.length ? Math.min(55, Math.max(...winds) / 14 * 55) : 0) +
    (waves.length ? Math.min(35, Math.max(...waves) / 1.5 * 35) : 0) +
    (strongEvent ? Math.min(10, strongEvent.durationHours * 2) : 0)));
  const baseHistory = {
    maxWind24hMps: winds.length ? round(Math.max(...winds), 1) : null,
    maxWave24hM: waves.length ? round(Math.max(...waves), 2) : null,
    hoursSinceHighEnergy: high ? round((Date.parse(generatedAt) - Date.parse(high.at)) / 3600000, 1) : null,
    strongEventDurationHours: strongEvent?.durationHours ?? null,
    hoursSinceStrongEventEnd: strongHoursSinceEnd,
    mobilisationPotential: round(mobilisationPotential, 1)
  };
  return {
    samples24h: samples,
    samples72h,
    history: applyCurrentTransportToHistory(baseHistory, samples),
    currentVectorSemanticsVersion: CURRENT_VECTOR_SEMANTICS_VERSION,
    currentSamplingPoint,
  };
}


async function forecastFromOpenMeteo(feature, generatedAt) {
  const [longitude, latitude] = zonePoint(feature);
  const referenceMs = Date.parse(generatedAt);
  if (!Number.isFinite(referenceMs) || referenceMs % 3_600_000 !== 0) {
    throw new Error('OPEN_METEO_LOCKED_REFERENCE_INVALID');
  }
  const startHour = new Date(referenceMs).toISOString().slice(0, 16);
  const endHour = new Date(referenceMs + (OPEN_METEO_FUTURE_HOURS - 1) * 3_600_000).toISOString().slice(0, 16);
  const componentErrors = [];
  const responses = await fetchOpenMeteoComponentResponses(Object.fromEntries(
    OPEN_METEO_PART_COMPONENTS.map(component => [component, async () => {
      const spatialPolicy = OPEN_METEO_NATIVE_NEAREST_POLICIES[component];
      const { endpoint, query } = openMeteoComponentRequestParts(component, {
        spatialPolicy, cellSelection: 'nearest',
      });
      const params = new URLSearchParams({ ...query,
        latitude: String(latitude), longitude: String(longitude),
        hourly: component === 'wind' ? `${query.hourly},temperature_2m` : query.hourly,
        start_hour: startHour, end_hour: endHour,
      });
      const response = await fetchJson(`${endpoint}?${params}`, { provider: `Open-Meteo ${component}`, retries: 2 });
      if (spatialPolicy
        && !openMeteoComponentGridMatches(component, [longitude, latitude], [response?.longitude, response?.latitude], spatialPolicy)) {
        throw new Error('OPEN_METEO_COMPONENT_RESPONSE_GRID_MISMATCH');
      }
      return response;
    }]),
  ), {
    onError: component => componentErrors.push(component), concurrency: 2,
  });
  assertWeatherTransportSettlement();
  const hourly = trimOpenMeteoForecast(buildOpenMeteoIndependentHourlyComponents(responses, {
    onInvalidField: (component, variable, code) => componentErrors.push(`${component}:${variable}:${code}`),
  }), generatedAt);
  if (!hourly.some(item => ['windSpeedMps', 'waveHeightM', 'waterTemperatureC']
    .some(key => item[key] !== null))) throw new Error('5-dages prognose mangler gyldige komponenter');
  return { provider: 'open-meteo', providerLabel: 'Open-Meteo 5-day forecast', hourly, componentErrors };
}

function newerDmiRecord(a, b, expectedIdentity = null) {
  if (!a && !b) return null;
  const aGenerated = Date.parse(a?.generatedAt ?? '');
  const bGenerated = Date.parse(b?.generatedAt ?? '');
  const primary = !a ? b : !b ? a
    : Number.isFinite(aGenerated) && Number.isFinite(bGenerated) && aGenerated !== bGenerated
    ? (bGenerated > aGenerated ? b : a)
    : Date.parse(b.validUntil ?? '') > Date.parse(a.validUntil ?? '') ? b : a;
  const donor = primary === a ? b : a;
  // File freshness chooses bookkeeping, not ownership of every component.
  // A new partial forecast must retain qualified values at the same point/time.
  const samePoint = primary.zoneId && primary.zoneId === donor?.zoneId
    && Array.isArray(primary.point) && Array.isArray(donor.point)
    && primary.point.length === 2 && donor.point.length === 2
    && primary.point.every((value, index) => ravScoreNumber(value) !== null
      && ravScoreNumber(donor.point[index]) !== null
      && Math.abs(value - donor.point[index]) <= 1e-7);
  if (!primary.zoneId
    || !Array.isArray(primary.point)
    || primary.point.length !== 2
    || primary.point.some(value => ravScoreNumber(value) === null)) return { ...primary, hourly: [] };
  const startMs = Date.parse(primary.validFrom ?? '');
  if (!Number.isFinite(startMs)) return { ...primary, hourly: [] };
  const identity = expectedIdentity ?? { entityId: primary.zoneId, parentZoneId: primary.zoneId,
    entityType: 'parent-zone', samplingContext: 'parent-zone-water-point', samplingPoint: primary.point };
  const sourceAt = (row, component) => component === 'wave'
    && !dmiWaveDirectionMatchesSource(row, row?.sources?.wave) ? null : verifiedDmiForecastComponentSource(
    row?.sources?.[component], row.time,
    component === 'wind' && row?.sources?.wind?.component === 'windTail' ? 'windTail' : component,
    identity,
  );
  const hourly = normalizeForecastHourly([...(primary.hourly ?? []), ...(samePoint ? donor.hourly ?? [] : [])]
    .filter(row => Date.parse(row?.time) >= startMs
      && Date.parse(row?.time) < startMs + DMI_FORECAST_HOURS * 3_600_000), {
    limit: DMI_FORECAST_HOURS,
    admitComponent: sourceAt,
    preferCompleteComponent: (oldRow, newRow, component) => {
      const candidate = sourceAt(newRow, component);
      if (!candidate) return false;
      const existing = sourceAt(oldRow, component);
      return !existing || preferQualifiedDmiComponentSource(existing, candidate, component);
    },
  });
  return hourly.length ? { ...primary, hourly, validFrom: hourly[0].time,
    validUntil: hourly.at(-1).time, horizonHours: hourly.length } : { ...primary, hourly: [] };
}

function mergeDmiStores(...stores) {
  const valid = stores.filter(store => store?.zones && typeof store.zones === 'object');
  const merged = { schemaVersion: 2, zones: {}, runtime: {} };
  for (const store of valid) {
    for (const [zoneId, record] of Object.entries(store.zones ?? {})) merged.zones[zoneId] = newerDmiRecord(merged.zones[zoneId], record);
    const candidateRuntime = store.runtime ?? {};
    const currentAttempt = Date.parse(merged.runtime.lastAttemptAt ?? '');
    const candidateAttempt = Date.parse(candidateRuntime.lastAttemptAt ?? '');
    if (!Number.isFinite(currentAttempt) || candidateAttempt > currentAttempt) merged.runtime = { ...merged.runtime, ...candidateRuntime };
  }
  // The installed, authenticated private generation is the sole authority
  // for per-PART continuity. A remote parent-zone cache cannot replace it.
  if (valid[0]?.partContinuity) merged.partContinuity = valid[0].partContinuity;
  return merged;
}

async function readDmiForecastStore() {
  let local = { schemaVersion: 1, zones: {} };
  try {
    const parsed = await readDmiForecastFile(DMI_FORECAST_STORE_PATH);
    if (parsed?.zones && typeof parsed.zones === 'object'
      && !Array.isArray(parsed.zones)) local = parsed;
    else if (process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE === 'true') {
      throw new Error('The installed DMI forecast store is structurally incomplete');
    }
  } catch (error) {
    if (process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE === 'true') {
      throw new Error('The installed DMI forecast store cannot be read', { cause: error });
    }
  }
  if (!DMI_DEPLOYED_CACHE_URL) return local;
  try {
    const remote = await fetchJson(DMI_DEPLOYED_CACHE_URL, { provider: 'Deployed DMI cache', retries: 1 });
    const merged = mergeDmiStores(local, remote);
    console.log(`DMI-cache sammenflettet: lokal=${Object.keys(local.zones ?? {}).length}, deployed=${Object.keys(remote.zones ?? {}).length}, resultat=${Object.keys(merged.zones).length}`);
    return merged;
  } catch (error) {
    console.warn(`Kun lokal DMI-cache bruges; deployed cache kunne ikke hentes: ${error instanceof Error ? error.message : String(error)}`);
    return local;
  }
}

function zoneFromDmiForecastCache(feature, record, generatedAt) {
  const point = zonePoint(feature);
  const zoneId = feature.properties?.id;
  const qualifiedRecord = newerDmiRecord(record, null, {
    entityId: zoneId, parentZoneId: zoneId, entityType: 'parent-zone',
    samplingContext: 'parent-zone-water-point', samplingPoint: point,
  });
  const safeRecord = withOnlyVerifiedCurrent(qualifiedRecord, point);
  const selected = selectDmiForecastAt(safeRecord, generatedAt);
  if (!selected) return null;
  const remaining = (safeRecord.hourly ?? []).filter(item => Date.parse(item.time) >= Date.parse(generatedAt) - 30 * 60000);
  return {
    point: zonePoint(feature),
    flowPoints: flowPointsFromForecastRecord(safeRecord, zonePoint(feature), selected.time),
    provider: 'dmi-cache',
    providerLabel: 'DMI 5-døgns prognosecache',
    modelSteps: { wind: selected.time, wave: selected.time, ocean: selected.time },
    current: {
      windSpeedMps: selected.windSpeedMps ?? null,
      windDirectionDeg: selected.windDirectionDeg ?? null,
      waveHeightM: selected.waveHeightM ?? null,
      waveDirectionDeg: selected.waveDirectionDeg ?? null,
      wavePeriodS: selected.wavePeriodS ?? null,
      waterLevelCm: selected.waterLevelCm ?? null,
      waterLevelTrendCm3h: selected.waterLevelTrendCm3h ?? null,
      waterLevelSource: selected.sources?.waterLevel?.provider ?? 'dmi',
      currentUMps: selected.currentUMps ?? null,
      currentVMps: selected.currentVMps ?? null,
      currentSpeedMps: selected.currentSpeedMps ?? null,
      currentDirectionDeg: selected.currentDirectionDeg ?? null,
      waterTemperatureC: selected.waterTemperatureC ?? null
    },
    waterLevel: {
      source: selected.waterLevelCm != null ? (selected.waterLevelSource ?? 'dmi-model-cache') : 'missing',
      reference: 'Cached DMI model forecast',
      interpolation: safeRecord.waterLevelInterpolation ?? null,
      modelBiasCm: selected.waterLevelBiasCm ?? null,
      diagnostic: waterLevelDiagnostic({ feature, point: zonePoint(feature), collections: { ocean: safeRecord?.model?.ocean }, currentForecast: selected, stationWaterLevel: safeRecord.waterLevelInterpolation ?? null, forecastRecord: safeRecord, generatedAt, fromCache: true })
    },
    forecast: {
      provider: 'dmi-cache',
      providerLabel: 'DMI cached 5-day forecast',
      generatedAt: safeRecord.generatedAt,
      validUntil: safeRecord.validUntil,
      hourly: remaining
    },
    dmiCache: { generatedAt: record.generatedAt, validUntil: record.validUntil, cacheAgeHours: selected.cacheAgeHours }
  };
}

let previousConditionsProof = null;
async function readPrevious() {
  try {
    const source = await fs.readFile(OUTPUT_PATH, 'utf8');
    const original = JSON.parse(source);
    previousConditionsProof = {
      sha256: crypto.createHash('sha256').update(source).digest('hex'),
      referenceAt: original.productionReferenceAt,
      calibration: structuredClone(original.openMeteoCurrentHistoryCalibration ?? null),
    };
    const previous = hydratePrivateConditionsHourly(original);
    if (process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE === 'true'
      && (!previous || typeof previous.zones !== 'object'
        || Array.isArray(previous.zones)
        || !previous.coastalParts?.parts
        || typeof previous.coastalParts.parts !== 'object'
        || Array.isArray(previous.coastalParts.parts))) {
      throw new Error('The installed private weather baseline is structurally incomplete');
    }
    previous.zones = Object.fromEntries(Object.entries(previous.zones ?? {})
      .map(([id, zone]) => [id, retainOnlyDmiZoneWaterLevel(zone)]));
    return previous;
  }
  catch (error) {
    if (process.env.RAVRADAR_REQUIRE_PRIVATE_WEATHER_BASELINE === 'true') {
      throw new Error('The installed private weather baseline cannot be read', { cause: error });
    }
    return { zones: {} };
  }
}

async function readCoastalPointStateInjections() {
  try {
    const document = JSON.parse(await fs.readFile(COASTAL_POINT_STATE_INJECTION_PATH, 'utf8'));
    return assertCoastalPointActivationStateInjection(document);
  } catch (error) {
    if (error?.code === 'ENOENT') return {};
    throw error;
  }
}

async function fallbackForZone(feature, generatedAt, previous, attempts) {
  assertWeatherTransportSettlement();
  // Fetch the useful horizon independently of any current-condition request.
  // Retain exact-time old components only where the fresh response has a hole.
  const oldForecast = previous?.zones?.[feature.properties?.id]?.forecast ?? null;
  let forecast = oldForecast;
  try {
    const fresh = await forecastFromOpenMeteo(feature, generatedAt);
    forecast = {
      ...fresh,
      hourly: trimOpenMeteoForecast(normalizeForecastHourly([
        ...fresh.hourly, ...(oldForecast?.hourly ?? []),
      ], { limit: Number.MAX_SAFE_INTEGER }), generatedAt),
    };
  } catch (error) {
    assertWeatherTransportSettlement();
    attempts.push({ provider: 'open-meteo-forecast', message: error instanceof Error ? error.message : String(error) });
  }
  for (const [name, provider] of [['open-meteo', fromOpenMeteo], ['met-norway', fromMetNorway]]) {
    assertWeatherTransportSettlement();
    try {
      if (name === 'open-meteo' && !forecast) continue;
      const result = withoutZoneCurrent(await provider(feature, generatedAt, forecast));
      assertWeatherTransportSettlement();
      return withoutZoneCurrent({ ...result, forecast, stale: false, fallback: true, attempts });
    } catch (error) {
      assertWeatherTransportSettlement();
      attempts.push({ provider: name, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return null;
}

async function resolveZone(feature, generatedAt, previous, dmiForecastStore, nextDmiForecastStore, { dmiOnly = false, allowLiveDmi = true } = {}) {
  const zoneId = feature.properties?.id ?? 'Ukendt zone';
  const attempts = [];

  const existingRecord = dmiForecastStore?.zones?.[zoneId];
  const existingCoverage = dmiForecastCoverage(existingRecord, generatedAt);
  const healthyCachedDmi = existingCoverage.available && existingCoverage.remainingHours > DMI_CACHE_REFRESH_BELOW_HOURS
    ? zoneFromDmiForecastCache(feature, existingRecord, generatedAt)
    : null;
  if (healthyCachedDmi) {
    nextDmiForecastStore.zones[zoneId] = { ...existingRecord, hourly: normalizeForecastHourly(existingRecord?.hourly ?? []) };
    if (dmiOnly) {
      const history = historyFor(previous, zoneId, healthyCachedDmi.current, generatedAt, feature);
      return { ...healthyCachedDmi, ...history, stale: false, fallback: false, attempts, acquisition: { mode: 'dmi-cache-only', remainingHours: existingCoverage.remainingHours } };
    }
    const fallback = dmiRecordNeedsPublicFallback(existingRecord, generatedAt)
      ? await fallbackForZone(feature, generatedAt, previous, attempts)
      : null;
    const merged = fallback
      ? mergeDmiWithFallback(healthyCachedDmi, fallback, generatedAt)
      : healthyCachedDmi;
    const history = historyFor(previous, zoneId, merged.current, generatedAt, feature);
    return { ...merged, ...history, stale: false, fallback: Boolean(fallback), attempts, acquisition: { mode: fallback ? 'cache-first-dmi-component-fill' : 'cache-first-dmi-only', remainingHours: existingCoverage.remainingHours } };
  }

  if (allowLiveDmi) try {
    const result = await fromDmi(feature, generatedAt);
    const history = historyFor(previous, zoneId, result.current, generatedAt, feature);
    nextDmiForecastStore.zones[zoneId] = result.dmiForecast;
    const forecast = {
      provider: 'dmi',
      providerLabel: 'DMI 5-day forecast',
      generatedAt: result.dmiForecast.generatedAt,
      validUntil: result.dmiForecast.validUntil,
      hourly: result.dmiForecast.hourly
    };
    const { dmiForecast, ...publicResult } = result;
    return { ...publicResult, ...history, forecast, stale: false, fallback: false, attempts };
  } catch (error) {
    attempts.push({ provider: 'dmi', message: error instanceof Error ? error.message : String(error) });
    console.warn(`${zoneId}: dmi fejlede: ${attempts.at(-1).message}`);
  } else {
    attempts.push({ provider: 'dmi', message: `Live DMI udsat til en senere rullende kørsel (op til ${DMI_LIVE_ZONE_BUDGET} zoner pr. kørsel)` });
  }

  const cachedDmi = zoneFromDmiForecastCache(feature, dmiForecastStore?.zones?.[zoneId], generatedAt);
  if (cachedDmi) {
    nextDmiForecastStore.zones[zoneId] = { ...dmiForecastStore.zones[zoneId], hourly: normalizeForecastHourly(dmiForecastStore.zones[zoneId]?.hourly ?? []) };
    const fallback = dmiOnly || !dmiRecordNeedsPublicFallback(dmiForecastStore?.zones?.[zoneId], generatedAt)
      ? null
      : await fallbackForZone(feature, generatedAt, previous, attempts);
    const merged = fallback
      ? mergeDmiWithFallback(cachedDmi, fallback, generatedAt)
      : cachedDmi;
    const history = historyFor(previous, zoneId, merged.current, generatedAt, feature);
    return { ...merged, ...history, stale: false, fallback: Boolean(fallback), attempts };
  }
  attempts.push({ provider: 'dmi-cache', message: 'Ingen gyldig DMI-prognose i 120-timers cache' });
  if (dmiOnly) throw new Error(`${zoneId}: DMI live og DMI cache fejlede`);

  const fallback = await fallbackForZone(feature, generatedAt, previous, attempts);
  if (fallback) {
    const history = historyFor(previous, zoneId, fallback.current, generatedAt, feature);
    return { ...fallback, ...history };
  }
  const cached = previous?.zones?.[zoneId];
  if (cached?.current) {
    const safeCached = withoutZoneCurrent(cached);
    const history = historyFor(previous, zoneId, safeCached.current, generatedAt, feature);
    return { ...safeCached, ...history, stale: true, fallback: true, provider: 'cache', providerLabel: 'Seneste cache', attempts };
  }
  throw new Error(`${zoneId}: alle vejrkilder fejlede, og ingen cache findes`);
}


async function readHealth() {
  try { return JSON.parse(await fs.readFile(HEALTH_PATH, 'utf8')); }
  catch { return { alertHistory: [], consecutiveFailureSince: null, lastSuccessfulDmiAt: null }; }
}

function buildWeatherHealth(previousHealth, output, nowIso) {
  const now = Date.parse(nowIso);
  const total = Object.keys(output.zones ?? {}).length;
  const cache = output.weatherEngine?.dmiForecastCache ?? {};
  const complete = cache.completeZones ?? 0;
  const actualComplete = Object.values(output.zones ?? {}).filter(zone =>
    componentHasValue(zone, 'wind') && componentHasValue(zone, 'wave') &&
    componentHasValue(zone, 'current') && componentHasValue(zone, 'waterLevel')).length;
  const userDataHealthy = total > 0 && actualComplete / total >= 0.95;
  const dmiCompletePercent = total ? round(complete / total * 100, 1) : 0;
  const conversionHealthy = output.weatherEngine?.acquisition?.bulkModelDownloads?.conversionHealthy !== false;
  const dmiHealthy = total > 0 && dmiCompletePercent >= 80 && !dmiTransientFailure && conversionHealthy;
  const degraded = !dmiHealthy || !userDataHealthy;
  const failureSince = dmiTransientFailure ? (previousHealth.dmi?.consecutiveFailureSince ?? nowIso) : null;
  const failureMinutes = failureSince ? Math.max(0, Math.round((now - Date.parse(failureSince)) / 60000)) : 0;
  const recentAlerts = (previousHealth.alertHistory ?? []).filter(item => now - Date.parse(item.sentAt) < 24 * 3600000);
  const alertEligible = dmiTransientFailure && failureMinutes >= ALERT_FAILURE_MINUTES && recentAlerts.length < ALERT_MAX_PER_24H;
  const alertHistory = alertEligible ? [...recentAlerts, { sentAt: nowIso, reason: 'Brugerdata har været utilstrækkelige i længere tid', dmiZones: complete, totalZones: total }] : recentAlerts;
  return {
    generatedAt: nowIso,
    status: userDataHealthy ? (degraded ? 'degraded' : 'ok') : (actualComplete / Math.max(1,total) >= 0.9 ? 'degraded' : (failureMinutes >= ALERT_FAILURE_MINUTES ? 'alarm' : 'warning')),
    serviceStatus: actualComplete / Math.max(1,total) >= 0.9 ? 'degraded' : 'alarm',
    userForecastStatus: userDataHealthy ? 'ok' : (actualComplete / Math.max(1,total) >= 0.9 ? 'warning' : 'alarm'),
    dmiCoverageStatus: dmiHealthy ? 'ok' : 'alarm',
    apiConnectivityStatus: dmiHttp429Count > 0 ? 'rate-limited' : 'ok',
    userData: { healthy: userDataHealthy, completeZones: actualComplete, totalZones: total, coveragePercent: total ? round(actualComplete / total * 100, 1) : 0 },
    dmi: {
      healthy: dmiHealthy, zonesFromDmi: cache.availableZones ?? cache.zones ?? 0, totalZones: total,
      coveragePercent: dmiCompletePercent, completeZones: complete,
      componentCoverage: {
        wind: cache.windZones ?? 0, wave: cache.waveZones ?? 0,
        current: cache.currentZones ?? 0, waterLevel: cache.waterLevelZones ?? 0
      },
      consecutiveFailureSince: failureSince, failureMinutes,
      lastSuccessfulAt: (cache.availableZones ?? 0) > 0 ? nowIso : (previousHealth.dmi?.lastSuccessfulAt ?? null),
      lastApiSuccessAt: output.weatherEngine?.providers?.DMI?.lastSuccessAt ?? previousHealth.dmi?.lastApiSuccessAt ?? null,
      lastObservationSuccessAt: output.weatherEngine?.providers?.['DMI oceanObs water level']?.lastSuccessAt ?? previousHealth.dmi?.lastObservationSuccessAt ?? null,
      lastCoverageImprovementAt: complete > (previousHealth.dmi?.completeZones ?? 0) ? nowIso : (previousHealth.dmi?.lastCoverageImprovementAt ?? null),
      pipeline: {
        acquisition: { status: dmiTransientFailure ? 'degraded' : 'healthy' },
        conversion: { status: conversionHealthy ? 'healthy' : 'degraded' },
        horizon: { status: (cache.minimumRemainingHours ?? 0) >= 110 ? 'healthy' : 'critical', minimumRemainingHours: cache.minimumRemainingHours ?? null },
        observations: { status: output.dataQuality?.observations?.currentRun?.attempted === false ? 'cached' : ((output.dataQuality?.observations?.stationsFetched ?? 0)>0 ? 'healthy' : 'degraded') },
        acquisitionHealthy: !dmiTransientFailure,
        conversionHealthy,
        bulkMarineCandidateZones: output.weatherEngine?.acquisition?.bulkModelDownloads?.bulkMarineCandidateZones ?? 0,
        conversionLossZones: output.weatherEngine?.acquisition?.bulkModelDownloads?.conversionLossZones ?? [],
        conversionLossPercent: output.weatherEngine?.acquisition?.bulkModelDownloads?.conversionLossPercent ?? 0
      }
    },
    alerts: { maxPer24Hours: ALERT_MAX_PER_24H, sentLast24Hours: alertHistory.length, shouldNotifyAdministrator: alertEligible, nextAllowedAfter: alertHistory.length >= ALERT_MAX_PER_24H ? alertHistory[0].sentAt : null },
    providers: output.weatherEngine?.providers ?? {},
    dmiForecastCache: cache,
    alertHistory
  };
}

const weatherBuildStartedAt = Date.now();
let weatherBuildPreviousStageAt = weatherBuildStartedAt;
function reportWeatherBuildStage(stage, details = {}) {
  const now = Date.now();
  const memory = process.memoryUsage();
  console.log(JSON.stringify({
    kind: 'weather-build-stage',
    stage,
    stageSeconds: round((now - weatherBuildPreviousStageAt) / 1000, 3),
    totalSeconds: round((now - weatherBuildStartedAt) / 1000, 3),
    memoryBytes: {
      rss: memory.rss, heapTotal: memory.heapTotal, heapUsed: memory.heapUsed,
      external: memory.external, arrayBuffers: memory.arrayBuffers,
    },
    ...details,
  }));
  weatherBuildPreviousStageAt = now;
}

const zonesFile = JSON.parse(await fs.readFile(ZONES_PATH, 'utf8'));
const features = Array.isArray(zonesFile.features) ? zonesFile.features : [];
if (!features.length) throw new Error(`${ZONES_PATH} indeholder ingen zoner`);
await fs.access(COASTAL_PARTS_SOURCE_PATH);
const coastalPartsContract = await buildPublicCoastalParts();
if (coastalPartsContract.enabled && (coastalPartsContract.partCount < 1 || coastalPartsContract.zoneCount < 1)) throw new Error('Den aktive nationale kystdelskontrakt er ikke komplet');
// Only locator presence selects this route; the real loader reauthenticates
// archived B/S, physical originals, current source, registry and newer target.
// Keep the ordinary clock/read order byte-for-byte on the default route.
const archivedRestartBuildGeneratedAt = archivedRestartRequested ? new Date().toISOString() : null;
const archivedRestartTarget = archivedRestartRequested
  ? resolveProductionReferenceTime(process.env.RAVRADAR_PRODUCTION_TARGET_HOUR,
    new Date(archivedRestartBuildGeneratedAt)) : null;
const archivedWeatherRestartView = archivedRestartRequested
  ? await loadArchivedWeatherRestartInputViewForTarget({ registry: coastalPartsContract,
    targetReferenceAt: archivedRestartTarget }) : null;
if (archivedRestartRequested && (!coastalPartsContract.enabled || archivedWeatherRestartView === null)) {
  throw new Error('ARCHIVED_WEATHER_RESTART_VIEW_REQUIRED');
}
const archivedRestartInputs = archivedWeatherRestartView === null ? null
  : archivedWeatherRestartScoreInputs(archivedWeatherRestartView,
    { registry: coastalPartsContract, targetReferenceAt: archivedRestartTarget });
const coastCorridors = buildCoastCorridors(features);
const previous = await readPrevious();
const dmiForecastStore = await readDmiForecastStore();
const dmiBulkCache = await readDmiBulkCache();
const deployedDmiBulkCache = archivedRestartInputs !== null
  ? archivedRestartInputs.deployedBulkCache : await readDmiBulkCache(DEPLOYED_DMI_BULK_CACHE_PATH);
let historicalDmiBulkCache = archivedRestartInputs !== null ? archivedRestartInputs.historicalDmiBulkCache
  : process.env.DMI_PART_CONTINUITY_DONOR_PATH
  ? await readDmiBulkCache(process.env.DMI_PART_CONTINUITY_DONOR_PATH)
  : null;
if (process.env.DMI_PART_CONTINUITY_DONOR_PATH && !historicalDmiBulkCache) {
  throw new Error('DMI_PART_CONTINUITY_DONOR_INVALID');
}
const liveCurrentPilot = await readLiveCurrentPilot(coastalPartsContract);
const buildGeneratedAt = archivedRestartBuildGeneratedAt ?? new Date().toISOString();
const generatedAt = archivedRestartTarget
  ?? resolveProductionReferenceTime(process.env.RAVRADAR_PRODUCTION_TARGET_HOUR, new Date(buildGeneratedAt));
if (!['true', 'false'].includes(process.env.RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP ?? 'false')) {
  throw new Error('WEATHER_STATE_EPOCH_MODE_INVALID');
}
const currentFamilyColdStart = coldRequested
  ? await loadCurrentFamilyColdStartForTarget({ contextPath: coldPath,
    contextSha256: coldSha256, targetReferenceAt: generatedAt }) : null;
const coldInputs = archivedRestartInputs ?? (currentFamilyColdStart === null ? null
  : currentFamilyColdStartScoreInputs(currentFamilyColdStart,
    { registry: coastalPartsContract, targetReferenceAt: generatedAt }));
if (currentFamilyColdStart !== null && path.resolve(DMI_BULK_CACHE_PATH)
  !== currentFamilyColdStartAcquisitionChoices(currentFamilyColdStart).outputPath) {
  throw new Error('CURRENT_FAMILY_COLD_START_ACQUISITION_OUTPUT_PATH');
}
// The authenticated cold capability isolates only OLD numerical current
// samples. Scalar/storm history and the genuine B/S baseline stay unchanged.
if (currentFamilyColdStart !== null) {
  for (const zone of Object.values(previous.zones ?? {})) {
    for (const key of ['samples24h', 'samples72h']) {
      if (Array.isArray(zone?.[key])) zone[key] = withoutHistoricCurrent(zone[key]);
    }
  }
}
const stateEpochView = process.env.RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP === 'true'
  ? await (await import('./weather-state-epoch.mjs')).loadInstalledWeatherStateEpochInputView({
    targetReferenceAt: generatedAt, registry: coastalPartsContract,
  }) : null;
// Pending/previous point staging remains archived and is not promoted into a
// deliberately new numerical epoch. Ordinary point activation is unchanged.
const coastalPointStateInjections = coldInputs !== null ? coldInputs.pointStateInjections
  : stateEpochView !== null ? {}
  : await readCoastalPointStateInjections();
const activeParts = Object.entries(coastalPartsContract.zones ?? {}).flatMap(([zoneId, zoneParts]) =>
  zoneParts.map(part => ({ ...part, zoneId })));
if (process.env.RAVRADAR_DMI_LEGACY_CURRENT_EXPECTATION) {
  if (stateEpochView !== null) throw new Error('WEATHER_STATE_EPOCH_TRANSITION_COLLISION');
  const expectedLegacy = JSON.parse(process.env.RAVRADAR_DMI_LEGACY_CURRENT_EXPECTATION);
  assertRavScoreModelBinding(expectedLegacy.modelBinding, 'Legacy current reconstruction binding');
  const unchangedFileSha256 = async file => `sha256:${crypto.createHash('sha256')
    .update(await fs.readFile(file)).digest('hex')}`;
  // The separate pre-producer handshake, never a hash self-derived from the
  // new donor. Candidate/active legitimately changed during DMI, whereas the
  // original registry, deployed donor and persisted forecast must not have.
  if (expectedLegacy.productionReferenceAt !== generatedAt
    || expectedLegacy.historyDemandSha256 !== await unchangedFileSha256('.cache/ravscore-current-history-demand.json')
    || expectedLegacy.registrySha256 !== await unchangedFileSha256('data/live/coastal-parts-v2.json')
    || expectedLegacy.sourceHashes?.zones !== await unchangedFileSha256('data/zones.geojson')
    || expectedLegacy.sourceHashes?.deployedBulk !== await unchangedFileSha256(DEPLOYED_DMI_BULK_CACHE_PATH)
    || expectedLegacy.sourceHashes?.forecast !== await unchangedFileSha256('data/live/dmi-forecast-cache.json')) {
    throw new Error('DMI_LEGACY_CURRENT_EXPECTED_INPUT_MISMATCH');
  }
  const reconstructed = await readDmiLegacyCurrentOriginals({ repositoryRoot: process.cwd(),
    parts: activeParts, expected: expectedLegacy, required: true });
  if (reconstructed && historicalDmiBulkCache) throw new Error('DMI_LEGACY_CURRENT_DONOR_COLLISION');
  if (reconstructed) historicalDmiBulkCache = reconstructed;
}
let persistedDmiPartRows = archivedRestartInputs !== null ? archivedRestartInputs.persistedDmiPartRows
  : await unpackDmiPartContinuity(
    dmiForecastStore.partContinuity, activeParts, generatedAt,
  );
// The archived OLD checkpoint is preserved but never reattested/selected as
// NEW state. Ordinary followers have no epoch flag and load their real NEW S.
const ravScoreCheckpoint = coldInputs !== null ? {
  loaded: false, continuationAvailable: false, states: coldInputs.checkpointStates,
  candidateGRollbackStates: coldInputs.checkpointCandidateGRollbackStates,
} : stateEpochView !== null ? {
  loaded: false, continuationAvailable: false, states: stateEpochView.checkpointStates,
  candidateGRollbackStates: stateEpochView.checkpointCandidateGRollbackStates,
} : await loadRavScoreContinuationCheckpointForTarget({
  checkpointPath: RAVSCORE_CONTINUATION_CHECKPOINT_PATH,
  targetReference: generatedAt,
});
const activeZoneIds = features.map(feature => feature.properties?.id).filter(Boolean);
const nextDmiForecastStore = createPersistentDmiStore(dmiForecastStore, activeZoneIds, DMI_FORECAST_HOURS);
const dmiBulkMergeStats = mergeBulkCacheIntoForecastStore(features, dmiBulkCache, nextDmiForecastStore, generatedAt);
reportWeatherBuildStage('inputs-and-dmi-bulk-ready', {
  zoneCount: features.length,
  coastalPartCount: coastalPartsContract.partCount,
  dmiZonesMerged: dmiBulkMergeStats.zonesMerged,
  currentPilotProofStatus: controlledLiveCurrentProofStatus(liveCurrentPilot),
});
dmiPersistentRuntime = nextDmiForecastStore.runtime;
// 4.0.10: Forecast EDR is controlled only by its channel-specific cooldown.
// The legacy global cooldown is deleted so old state cannot block healthy EDR calls.
const persistedCooldown = Date.parse(dmiPersistentRuntime.rateLimits?.forecastEdr?.rateLimitedUntil ?? '');
if (Number.isFinite(persistedCooldown) && persistedCooldown > Date.now()) dmiRateLimitedUntil = persistedCooldown;
else dmiPersistentRuntime.rateLimits.forecastEdr.rateLimitedUntil = null;
delete dmiPersistentRuntime.rateLimitedUntil;
let dmiStoreWriteChain = Promise.resolve();
async function writeDmiForecastStoreCheckpoint() {
  // Every caller awaits this checkpoint before mutating the store again.
  // Serialize bounded chunks, not a pretty-printed national JSON string.
  dmiStoreWriteChain = dmiStoreWriteChain.then(() =>
    writeDmiForecastFileAtomic(DMI_FORECAST_STORE_PATH, nextDmiForecastStore));
  return dmiStoreWriteChain;
}
const output = {
  schemaVersion: 4, generatedAt: buildGeneratedAt, productionReferenceAt: generatedAt,
  source: 'Central RavRadar weather service',
  providerPriority: ['dmi', 'dmi-cache', 'open-meteo', 'met-norway', 'cache'],
  directionConventions: { windDirectionDeg: 'from', currentDirectionDeg: 'toward', waveDirectionDeg: 'from' },
  zones: {}, errors: [], retry: { dmiRetriedAfterMinutes: 0, completedAt: null }
};

async function mapWithConcurrency(items, concurrency, worker) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (item) await worker(item);
    }
  });
  await Promise.all(workers);
}

const { stable: stableFeatures } = prioritizeDmiFeatures(
  features,
  nextDmiForecastStore,
  generatedAt,
  dmiForecastCoverage,
  dmiPersistentRuntime.nextZoneCursor
);

// Først bygges en komplet og robust Open-Meteo/fallback-visning for alle zoner.
// DMI-køen nedenfor erstatter derefter de felter, der lykkes, uden at en DMI-fejl
// kan efterlade en zone uden vind eller bølger.
await mapWithConcurrency(features, WEATHER_CONCURRENCY, async feature => {
  const zoneId = feature.properties?.id ?? 'Ukendt zone';
  try {
    output.zones[zoneId] = await resolveZone(feature, generatedAt, previous, nextDmiForecastStore, nextDmiForecastStore, { allowLiveDmi: false });
    console.log(`OK: ${zoneId} via ${output.zones[zoneId].provider}`);
  } catch (error) {
    output.errors.push({ zoneId, message: error instanceof Error ? error.message : String(error) });
  }
});
assertWeatherTransportSettlement();
reportWeatherBuildStage('public-zone-forecast-ready', {
  resolvedZoneCount: Object.keys(output.zones).length,
  errorCount: output.errors.length,
});

const marineCacheCompleteAtStart = activeZoneIds.every(zoneId => !recordNeedsEdrMarineRepair(nextDmiForecastStore.zones?.[zoneId], generatedAt));
const atmosphereCacheCompleteAtStart = activeZoneIds.every(zoneId => recordHasAtmosphere(nextDmiForecastStore.zones?.[zoneId], generatedAt));
const acquisitionPhase = !atmosphereCacheCompleteAtStart ? 'dmi-atmosphere-repair' : !marineCacheCompleteAtStart ? 'dmi-marine-repair' : 'dmi-component-refresh';
const cursorStart = Math.max(0, Number(dmiPersistentRuntime.nextZoneCursor) || 0) % Math.max(1, stableFeatures.length);
const rotatedStable = [...stableFeatures.slice(cursorStart), ...stableFeatures.slice(0, cursorStart)];
const eligibleFeatures = rotatedStable.filter(feature => {
  const zoneId = feature.properties?.id;
  const repairState = dmiPersistentRuntime.zoneRepairState?.[zoneId];
  const nextEligibleAt = Date.parse(repairState?.nextEligibleAt ?? '');
  return !(Number.isFinite(nextEligibleAt) && nextEligibleAt > Date.now());
});
// Vind og marine repareres uafhængigt. Atmosfæremangler prioriteres, fordi en
// ufuldstændig marinezone aldrig må blokere DMI-vind for resten af Danmark.
const targetFeatures = eligibleFeatures
  .filter(feature => {
    const record = nextDmiForecastStore.zones?.[feature.properties?.id];
    return !recordHasAtmosphere(record, generatedAt) || recordNeedsEdrMarineRepair(record, generatedAt);
  })
  .sort((a, b) => {
    const aMissingWind = !recordHasAtmosphere(nextDmiForecastStore.zones?.[a.properties?.id], generatedAt);
    const bMissingWind = !recordHasAtmosphere(nextDmiForecastStore.zones?.[b.properties?.id], generatedAt);
    return Number(bMissingWind) - Number(aMissingWind);
  });

const edrState = dmiPersistentRuntime.rateLimits?.forecastEdr ?? {};
const edrSuccessStreak = Math.max(0, Number(edrState.successStreak) || 0);
const adaptiveLiveBudget = edrSuccessStreak < 3 ? 1 : edrSuccessStreak < 6 ? Math.min(2, DMI_LIVE_ZONE_BUDGET) : DMI_LIVE_ZONE_BUDGET;
let liveDmiAssigned = 0;
for (const feature of targetFeatures) {
  if (liveDmiAssigned >= adaptiveLiveBudget || dmiRequestBudgetUsed >= DMI_REQUEST_BUDGET) break;
  if (dmiRateLimitTriggered || Date.now() < dmiRateLimitedUntil) break;
  const zoneId = feature.properties?.id ?? 'Ukendt zone';
  liveDmiAssigned += 1;
  dmiAcquisitionStats.assignedZoneIds.push(zoneId);
  dmiAcquisitionStats.attemptedZoneIds.push(zoneId);
  dmiPersistentRuntime.lastAttemptedZoneId = zoneId;
  dmiPersistentRuntime.lastAttemptAt = new Date().toISOString();
  try {
    const existingRecord = nextDmiForecastStore.zones?.[zoneId];
    const includeAtmosphere = !recordHasAtmosphere(existingRecord, generatedAt);
    const dmiResult = await fromDmi(feature, generatedAt, { includeAtmosphere });
    const merged = mergeDmiWithFallback(dmiResult, output.zones[zoneId], generatedAt);
    nextDmiForecastStore.zones[zoneId] = merged.dmiForecast;
    const forecast = {
      provider: 'dmi', providerLabel: merged.providerLabel,
      generatedAt: merged.dmiForecast.generatedAt,
      validUntil: merged.dmiForecast.validUntil,
      hourly: merged.dmiForecast.hourly
    };
    const { dmiForecast, ...publicResult } = merged;
    const history = historyFor(previous, zoneId, publicResult.current, generatedAt, feature);
    output.zones[zoneId] = { ...publicResult, ...history, forecast, stale: false, fallback: !recordHasAtmosphere(merged.dmiForecast, generatedAt) || !recordHasMarine(merged.dmiForecast, generatedAt), attempts: output.zones[zoneId]?.attempts ?? [], acquisition: { mode: acquisitionPhase } };
    const stableIndex = stableFeatures.findIndex(item => item.properties?.id === zoneId);
    dmiPersistentRuntime.nextZoneCursor = stableFeatures.length ? (stableIndex + 1) % stableFeatures.length : 0;
    dmiAcquisitionStats.cursorAdvancedForZoneIds.push(zoneId);
    dmiPersistentRuntime.lastSuccessfulZoneId = zoneId;
    dmiPersistentRuntime.lastSuccessAt = new Date().toISOString();
    dmiAcquisitionStats.successfulZoneIds.push(zoneId);
    dmiPersistentRuntime.rateLimits ??= {};
    dmiPersistentRuntime.rateLimits.forecastEdr = { ...(dmiPersistentRuntime.rateLimits.forecastEdr ?? {}), rateLimitedUntil: null, successStreak: edrSuccessStreak + dmiAcquisitionStats.successfulZoneIds.length, lastSuccessAt: new Date().toISOString() };
    await writeDmiForecastStoreCheckpoint();
    console.log(`DMI succes: ${zoneId} (${acquisitionPhase})`);
  } catch (error) {
    // A live/uncertain checkpoint is not a provider miss. Preserve the actual
    // writer refusal before any later zone, component, history or public write.
    if (isDmiForecastCheckpointStopUnproved(error)) throw error;
    const message = error instanceof Error ? error.message : String(error);
    output.zones[zoneId].attempts = [...(output.zones[zoneId]?.attempts ?? []), { provider: 'dmi', message }];
    console.warn(`${zoneId}: DMI-kø fejlede: ${message}`);
    if (error?.status === 429 || dmiRateLimitTriggered) {
      dmiAcquisitionStats.stoppedZoneIds.push(zoneId);
      break;
    }
    const terminalNoProgress = ['DMI_NO_USABLE_COMPONENTS'].includes(error?.code) || /mangler vandstand og strøm|ingen brugbare marine komponenter/i.test(message);
    if (terminalNoProgress) {
      const stableIndex = stableFeatures.findIndex(item => item.properties?.id === zoneId);
      dmiPersistentRuntime.nextZoneCursor = stableFeatures.length ? (stableIndex + 1) % stableFeatures.length : 0;
      dmiAcquisitionStats.cursorAdvancedForZoneIds.push(zoneId);
      dmiPersistentRuntime.zoneRepairState ??= {};
      dmiPersistentRuntime.zoneRepairState[zoneId] = { lastAttemptAt: new Date().toISOString(), result: 'no-new-marine-components', nextEligibleAt: new Date(Date.now() + 12 * 3600000).toISOString() };
      continue;
    }
    // Netværksfejl uden 429 prøves igen senere.
    break;
  }
}


// DMI oceanObs hentes højst én gang pr. datatype og deles af alle zoner.
// ForecastEDR og OceanObs har uafhængig fejlhåndtering; en forecast-429 må ikke
// blokere vandstandsobservationer fra den separate OceanObs-tjeneste.
const lastObservationSuccessMs = Date.parse(dmiPersistentRuntime.observations?.lastSuccessfulAt ?? '');
const lastObservationMs = Date.parse(dmiPersistentRuntime.lastObservationAt ?? '');
const observationDue = !Number.isFinite(lastObservationSuccessMs) || !Number.isFinite(lastObservationMs) || Date.now() - lastObservationMs >= DMI_OBSERVATION_INTERVAL_MINUTES * 60000;
if (!observationDue) {
  dmiObservationSkipReason = 'skipped-until-hourly-observation-window';
} else {
  await mapWithConcurrency(features, WEATHER_CONCURRENCY, async feature => {
    const zoneId = feature.properties?.id;
    const observation = await observedDmiWaterLevel(feature, coastCorridors);
    assertWeatherTransportSettlement();
    if (zoneId && output.zones[zoneId]) applyObservedWaterLevel(output.zones[zoneId], feature, observation, generatedAt);
  });
  assertWeatherTransportSettlement();
  dmiPersistentRuntime.lastObservationAt = generatedAt;
  dmiPersistentRuntime.observations ??= {};
  dmiPersistentRuntime.observations.lastAttemptAt = generatedAt;
  if (dmiSeaLevelObservationRun.succeeded && dmiSeaLevelObservationRun.validLevelCount > 0) {
    dmiPersistentRuntime.observations.lastSuccessfulAt = generatedAt;
  }
}


function enrichZoneSources(zone, generatedAt) {
  const existing = zone.sources ?? {};
  const groups = ['wind','wave','current','waterLevel','waterTemperature'];
  zone.sources = Object.fromEntries(groups.map(component => [component, existing[component] ?? sourceForComponent(zone, component, generatedAt)]));
  zone.sourceSummary = Object.fromEntries(groups.map(component => [component, zone.sources[component]?.provider ?? 'unknown']));
  return zone;
}

function buildRuntimeDiagnostics(output, health, lf7WaterRouting = null) {
  const zones = Object.entries(output.zones ?? {});
  const components = ['wind','wave','current','waterLevel','waterTemperature'];
  const componentCoverage = Object.fromEntries(components.map(component => {
    const providers = {};
    let missing = 0;
    for (const [, zone] of zones) {
      const provider = zone.sources?.[component]?.provider ?? 'unknown';
      providers[provider] = (providers[provider] ?? 0) + 1;
      const keys = component === 'wind' ? ['windSpeedMps','windDirectionDeg'] : component === 'wave' ? ['waveHeightM'] : component === 'current' ? ['currentSpeedMps','currentDirectionDeg'] : component === 'waterLevel' ? ['waterLevelCm'] : ['waterTemperatureC'];
      if (!keys.every(k => zone.current?.[k] !== null && zone.current?.[k] !== undefined)) missing += 1;
    }
    return [component, { totalZones: zones.length, providers, missing }];
  }));
  return {
    schemaVersion: 1,
    generatedAt: output.generatedAt,
    version: APP_VERSION,
    health,
    componentCoverage,
    datasetId: output.datasetId,
    productionReferenceAt: output.productionReferenceAt,
    lf7WaterRouting,
    forecastCompleteness: (() => {
      const horizons = [6, 24, 48, ACCEPTED_FORECAST_HOURS];
      const rows = Object.fromEntries(horizons.map(hours => {
        let completeZones = 0, completeHours = 0, totalHours = 0;
        for (const [, zone] of zones) {
          const coverage = componentForecastGridCoverage(
            zone.forecast,
            output.generatedAt,
            hours,
            row => componentRowHasValue(row, 'wind')
              && componentRowHasValue(row, 'wave')
              && componentRowHasValue(row, 'current')
              && ravScoreNumber(row?.waterLevelCm) !== null,
          );
          completeHours += coverage.validHours;
          totalHours += coverage.expectedHours;
          if (coverage.validHours === coverage.expectedHours) completeZones += 1;
        }
        return [String(hours), { completeZones, totalZones: zones.length, completeHours, totalHours, completeHoursPercent: totalHours ? round(completeHours / totalHours * 100, 1) : 0 }];
      }));
      return rows;
    })(),
    componentHorizonCoverage: Object.fromEntries(components.map(component => {
      const keys = component === 'wind' ? ['windSpeedMps','windDirectionDeg'] : component === 'current' ? ['currentSpeedMps','currentDirectionDeg'] : component === 'waterLevel' ? ['waterLevelCm'] : ['waterTemperatureC'];
      const horizons=[6,24,48,ACCEPTED_FORECAST_HOURS]; const summary={};
      for(const hours of horizons){let zonesComplete=0,validHours=0,totalHours=0;for(const [,zone] of zones){const coverage=componentForecastGridCoverage(zone.forecast,output.generatedAt,hours,row=>component==='wave'?componentRowHasValue(row,'wave'):keys.every(key=>ravScoreNumber(row?.[key])!==null));validHours+=coverage.validHours;totalHours+=coverage.expectedHours;if(coverage.validHours===coverage.expectedHours)zonesComplete++;}summary[hours]={zonesComplete,totalZones:zones.length,validHours,totalHours,percent:totalHours?round(validHours/totalHours*100,1):0};}
      return [component,summary];
    })),
    freshness: {
      conditionsGeneratedAt: output.generatedAt,
      minimumRemainingHours: output.weatherEngine?.dmiForecastCache?.minimumRemainingHours ?? null,
      maximumRemainingHours: output.weatherEngine?.dmiForecastCache?.maximumRemainingHours ?? null
    },
    duplicateTimes: { zones: output.weatherEngine?.dmiForecastCache?.duplicateTimestampZones ?? 0 },
    rateLimits: {
      http429Count: output.weatherEngine?.acquisition?.http429Count ?? 0,
      stoppedByHttp429: output.weatherEngine?.acquisition?.stoppedByHttp429 ?? false,
      rateLimitedUntil: output.weatherEngine?.acquisition?.persistentRateLimitedUntil ?? null
    },
    observations: output.dataQuality?.observations ?? {},
    acquisition: output.weatherEngine?.acquisition ?? {},
    dataQuality: output.dataQuality ?? {},
    zoneSamples: Object.fromEntries(zones.slice(0, 25))
  };
}

function summarizeDmiComponentCoverage(records, generatedAt) {
  const rows = Object.values(records ?? {}).filter(record => dmiForecastCoverage(record, generatedAt).available);
  const has = (record, predicate) => normalizeForecastHourly(record?.hourly ?? []).some(predicate);
  const horizonStats = (keys, component = null) => {
    const values = rows.map(record => component
      ? atomicComponentForecastHorizonHours(record, generatedAt, component)
      : componentForecastHorizonHours(record, generatedAt, keys));
    return {
      zonesWithAnyData: values.filter(value => value > 0).length,
      zonesWith24Hours: values.filter(value => value >= 24).length,
      zonesWith96Hours: values.filter(value => value >= 96).length,
      averageHours: values.length ? round(values.reduce((sum, value) => sum + value, 0) / values.length, 1) : 0,
      minimumHours: values.length ? round(Math.min(...values), 1) : 0,
      maximumHours: values.length ? round(Math.max(...values), 1) : 0
    };
  };
  const summary = {
    availableZones: rows.length,
    windZones: rows.filter(record => has(record, item => componentRowHasValue(item, 'wind'))).length,
    waveZones: rows.filter(record => has(record, item => componentRowHasValue(item, 'wave'))).length,
    currentZones: rows.filter(record => has(record, item => componentRowHasValue(item, 'current'))).length,
    waterLevelZones: rows.filter(record => has(record, item => componentRowHasValue(item, 'waterLevel'))).length,
    componentHorizonCoverage: {
      wind: horizonStats(['windSpeedMps','windDirectionDeg']),
      wave: horizonStats(null, 'wave'),
      current: horizonStats(['currentSpeedMps','currentDirectionDeg']),
      waterLevel: horizonStats(['waterLevelCm'])
    },
    completeZones: rows.filter(record => componentForecastHorizonHours(record, generatedAt, ['windSpeedMps','windDirectionDeg']) >= 96
      && atomicComponentForecastHorizonHours(record, generatedAt, 'wave') >= 24
      && componentForecastHorizonHours(record, generatedAt, ['currentSpeedMps','currentDirectionDeg']) >= 24
      && componentForecastHorizonHours(record, generatedAt, ['waterLevelCm']) >= 24).length,
    duplicateTimestampZones: rows.filter(record => {
      const raw = (record?.hourly ?? []).filter(item => Number.isFinite(Date.parse(item?.time)));
      return new Set(raw.map(item => new Date(Date.parse(item.time)).toISOString())).size !== raw.length;
    }).length
  };
  return summary;
}

output.weatherEngine = {
  version: '2.18.0',
  concurrency: WEATHER_CONCURRENCY,
  dmiRequestConcurrency: DMI_REQUEST_CONCURRENCY,
  dmiRequestGapMs: REQUEST_GAP_MS,
  dmiRequestTimeoutMs: REQUEST_TIMEOUT_MS,
  providerPriority: output.providerPriority,
  acquisition: (() => { const pending = targetFeatures.length; return { strategy: 'bulk-stac-grib-first-with-sequential-edr-repair', bulkModelDownloads: { ...dmiBulkMergeStats, cacheGeneratedAt: dmiBulkCache?.generatedAt ?? null, method: dmiBulkCache?.method ?? null, runs: dmiBulkCache?.runs ?? {}, diagnostics: dmiBulkCache?.diagnostics ?? null }, phase: acquisitionPhase, marineCacheCompleteAtStart, atmosphereCacheCompleteAtStart, liveZoneBudget: DMI_LIVE_ZONE_BUDGET, adaptiveLiveZoneBudget: adaptiveLiveBudget, liveZonesAssigned: liveDmiAssigned, assignedZoneIds: dmiAcquisitionStats.assignedZoneIds, attemptedZones: dmiAcquisitionStats.attemptedZoneIds.length, attemptedZoneIds: dmiAcquisitionStats.attemptedZoneIds, successfulZones: dmiAcquisitionStats.successfulZoneIds.length, successfulZoneIds: dmiAcquisitionStats.successfulZoneIds, stoppedAfterRateLimitZones: dmiAcquisitionStats.stoppedZoneIds.length, stoppedZoneIds: dmiAcquisitionStats.stoppedZoneIds, requestBudget: DMI_REQUEST_BUDGET, requestsUsed: dmiRequestBudgetUsed, http429Count: dmiHttp429Count, stoppedByHttp429: dmiRateLimitTriggered, persistentRateLimitedUntil: dmiPersistentRuntime.rateLimits?.forecastEdr?.rateLimitedUntil ?? null, rateLimits: dmiPersistentRuntime.rateLimits ?? {}, nextZoneCursor: dmiPersistentRuntime.nextZoneCursor, cursorAdvancedForZoneIds: dmiAcquisitionStats.cursorAdvancedForZoneIds, cacheRefreshBelowHours: DMI_CACHE_REFRESH_BELOW_HOURS, cacheRetention: 'until-forecast-expiry', observationAcquisition: dmiObservationSkipReason ?? 'attempted-once-and-shared', fallbackPolicy: 'DMI is authoritative. Short DMI gaps are interpolated from DMI; fallback is only used as continuous bias-adjusted blocks when DMI is absent.', prioritizedMissingOrExpiringZones: pending, scheduleIntervalMinutes: DMI_SCHEDULE_INTERVAL_MINUTES, observationIntervalMinutes: DMI_OBSERVATION_INTERVAL_MINUTES, estimatedRunsAtCurrentBudget: Math.ceil(pending / Math.max(1, DMI_LIVE_ZONE_BUDGET)), optimisticMinutesToFullCache: Math.ceil(pending / Math.max(1, DMI_LIVE_ZONE_BUDGET)) * DMI_SCHEDULE_INTERVAL_MINUTES }; })(),
  providers: Object.fromEntries([...providerRuntime.entries()].map(([name, state]) => [name, {
    ...state,
    circuitOpen: providerCircuitOpen(name),
    averageLatencyMs: state.requests ? round(state.latencyTotalMs / state.requests, 0) : null
  }]))
};

for (const record of Object.values(nextDmiForecastStore.zones ?? {})) {
  record.hourly = normalizeForecastHourly(record.hourly ?? []);
}
for (const zone of Object.values(output.zones ?? {})) {
  const forecast = zone.forecast ?? {};
  const hourly = materializeExactPublicWeatherHorizon(
    forecast.hourly ?? [],
    generatedAt,
  );
  zone.forecast = {
    ...forecast,
    provider: forecast.provider ?? 'missing',
    providerLabel: forecast.providerLabel ?? 'Mangler prognosedata',
    generatedAt: forecast.generatedAt ?? generatedAt,
    validFrom: hourly[0]?.time ?? null,
    validUntil: hourly.at(-1)?.time ?? null,
    horizonHours: hourly.length,
    hourly,
  };
}

nextDmiForecastStore.generatedAt = generatedAt;
nextDmiForecastStore.runtime = { ...dmiPersistentRuntime };
delete nextDmiForecastStore.runtime.rateLimitedUntil;
nextDmiForecastStore.coverage = summarizeAvailableCoverage(nextDmiForecastStore.zones, generatedAt, dmiForecastCoverage, round);
nextDmiForecastStore.dataQuality = summarizeDmiComponentCoverage(nextDmiForecastStore.zones, generatedAt);
output.weatherEngine.dmiForecastCache = { ...nextDmiForecastStore.coverage, ...nextDmiForecastStore.dataQuality };
const rawStationRegistry = await dmiWaterStations().catch(error => {
  if (isWeatherTransportStopUnproved(error)) throw error;
  assertWeatherTransportSettlement();
  return readCachedWaterStations();
});
const retainedWaterSourceIndex = await unpackWaterSourceForecastContinuity(
  dmiForecastStore.waterSourceContinuity, canonicalForecastHour(generatedAt),
);
const waterSourceForecastIndex = buildWaterSourceForecastIndex(rawStationRegistry, dmiBulkCache, generatedAt, {
  protectedBulkCache: deployedDmiBulkCache,
  historicalBulkCache: historicalDmiBulkCache,
  retainedSourceIndex: retainedWaterSourceIndex,
});
// Persist independently qualified SOURCE rows before routing them into zones
// or PARTs. Existing originals and the direct PART continuity stay unchanged.
nextDmiForecastStore.waterSourceContinuity = await packWaterSourceForecastContinuity(
  waterSourceForecastIndex, canonicalForecastHour(generatedAt),
);
const forecastAwareRegistry = applyWaterSourceForecastStatus(rawStationRegistry, waterSourceForecastIndex, generatedAt, { minimumHours: 96 });
const qualityLevels = dmiObservationSkipReason ? await cachedStationLevels(generatedAt) : await dmiLatestSeaLevels().catch(error => {
  if (isWeatherTransportStopUnproved(error)) throw error;
  assertWeatherTransportSettlement();
  return new Map();
});
const observationResultUsable = !dmiObservationSkipReason && dmiSeaLevelObservationRun.succeeded && dmiSeaLevelObservationRun.validLevelCount > 0;
let stationLifecycle = await updateStationObservationLifecycle(forecastAwareRegistry, qualityLevels, generatedAt, { observationAttempted: observationResultUsable, forecastStore: nextDmiForecastStore });
let stationRegistry = stationLifecycle.stations;
const activeWaterRouting = await waterStationRouting();
const waterSourceApplication = applyWaterSourceRouting({ features, output, forecastStore: nextDmiForecastStore, sources: stationRegistry, index: waterSourceForecastIndex, routing: activeWaterRouting, haversineKm, generatedAt });
const stationRoutingAudit = await writeWaterStationRoutingAudit(features, stationRegistry.filter(station => station.routingEligible || station.overallUsabilityStatus !== 'unavailable'), generatedAt);
const routingAlerts = buildEffectiveRoutingCacheAlerts({ document: stationLifecycle.document, features, routing: activeWaterRouting, audit: stationRoutingAudit, output, generatedAt });
stationLifecycle = { ...stationLifecycle, document: routingAlerts.document, stations: routingAlerts.document.stations, notifications: routingAlerts.document.notifications };
stationRegistry = stationLifecycle.stations;
await fs.writeFile(WATER_STATION_INVENTORY_PATH, `${JSON.stringify(stationLifecycle.document, null, 2)}\n`);
await fs.writeFile(WATER_STATION_NOTIFICATIONS_PATH, `${JSON.stringify({ schemaVersion: 1, generatedAt, alertSettings: stationLifecycle.document.alertSettings, notifications: stationLifecycle.document.notifications, newNotifications: routingAlerts.newNotifications }, null, 2)}\n`);
const qualityStations = stationRegistry;
for (const zone of Object.values(output.zones)) enrichZoneSources(zone, generatedAt);
const freshObservationCount = [...qualityLevels.values()].filter(level => !level?.cacheSource).length;
output.dataQuality = buildDataQuality(output, { stationsFetched: qualityStations.length, stationsWithFreshLevel: freshObservationCount });
output.dataQuality.stationRouting = { ...stationRoutingAudit.counts, productionApplication: waterSourceApplication.audit };
output.dataQuality.stationLifecycle = stationLifecycle.document.summary;
output.dataQuality.stationNotifications = stationLifecycle.notifications;
const waterSourceAudit = {
  schemaVersion: 1,
  generatedAt,
  summary: {
    total: stationRegistry.length,
    observationStations: stationRegistry.filter(source => source.sourceType === 'observation-station').length,
    forecastPoints: stationRegistry.filter(source => source.sourceType === 'forecast-point').length,
    receivingForecast: stationRegistry.filter(source => source.sourceForecastStatus === 'receiving').length,
    routingEligible: stationRegistry.filter(source => source.routingEligible).length
  },
  sources: stationRegistry.map(source => ({
    sourceKey: source.sourceKey ?? null,
    stationId: String(source.stationId ?? ''),
    name: source.name ?? null,
    sourceType: source.sourceType ?? 'observation-station',
    registryStatus: source.registryStatus ?? null,
    point: source.point ?? null,
    observationStatus: source.deliveryStatus ?? 'unknown',
    forecastStatus: source.sourceForecastStatus ?? 'not-receiving',
    forecastHours: Number(source.sourceForecastHours ?? 0),
    forecastGeneratedAt: source.sourceForecastGeneratedAt ?? null,
    forecastValidUntil: source.sourceForecastValidUntil ?? null,
    routingEligible: Boolean(source.routingEligible)
  }))
};
await fs.mkdir('data/diagnostics', { recursive: true });
await fs.writeFile('data/diagnostics/water-source-audit.json', `${JSON.stringify(waterSourceAudit, null, 2)}\n`);
dmiPersistentRuntime.observations ??= {};
const currentObservationSummary = output.dataQuality?.observations ?? {};
if (observationResultUsable && (currentObservationSummary.stationsWithFreshLevel ?? 0) > 0) {
  dmiPersistentRuntime.observations.lastSuccessfulAt = generatedAt;
  dmiPersistentRuntime.observations.lastSuccessfulInventory = currentObservationSummary;
}
output.dataQuality.observations = {
  ...currentObservationSummary,
  currentRun: { attempted: !dmiObservationSkipReason, succeeded: observationResultUsable, skipReason: dmiObservationSkipReason, validLevelCount: dmiSeaLevelObservationRun.validLevelCount, featureCount: dmiSeaLevelObservationRun.featureCount, parameters: dmiSeaLevelObservationRun.parameters, error: dmiSeaLevelObservationRun.error },
  lastSuccessfulAt: dmiPersistentRuntime.observations.lastSuccessfulAt ?? null,
  lastSuccessfulInventory: dmiPersistentRuntime.observations.lastSuccessfulInventory ?? null
};
await fs.mkdir('data/live', { recursive: true });
await writeDmiForecastStoreCheckpoint();

const fallbackZoneIds = Object.entries(output.zones)
  .filter(([, zone]) => zone.provider !== 'dmi')
  .map(([zoneId]) => zoneId);

if (dmiTransientFailure && fallbackZoneIds.length) {
  output.retry = {
    dmiRetriedAfterMinutes: null,
    completedAt: null,
    nextCentralAttemptMinutes: null,
    reason: 'DMI transient failure; fallback cache published immediately; next attempt follows workflow schedule and persisted cooldown'
  };
  console.log('DMI fejlede midlertidigt. Fallback-data er gemt; næste planlagte centrale kørsel forsøger igen, når DMI-cooldown er udløbet.');
}

// Alle filer fra samme kørsel får samme dataset-id. Frontenden må ikke blande filer fra forskellige kørsler.
output.datasetId = `rr-${buildGeneratedAt.replace(/[^0-9]/g,'').slice(0,14)}-${Object.keys(output.zones).length}`;
output.controlledLiveCurrentPilot = {
  mode: liveCurrentPilot?.mode ?? 'unavailable',
  enabled: liveCurrentPilot?.mode === 'controlled-live' && liveCurrentPilot?.enabled === true,
  historyPath: './current-pilot-history.json',
  credentialsIncluded: false,
  generatedAt: liveCurrentPilot?.generatedAt ?? null,
};
const historicalWaveInputTransition = archivedWeatherRestartView !== null ? null
  : await loadHistoricalWaveInputTransition({
  transitionPath: RAVSCORE_HISTORICAL_WAVE_TRANSITION_PATH,
  currentContract: coastalPartsContract,
  previousConditions: previous,
  targetReferenceAt: generatedAt,
  currentBinding: ravScoreModelBinding(),
});
if ((stateEpochView !== null || currentFamilyColdStart !== null || archivedWeatherRestartView !== null)
  && historicalWaveInputTransition !== null) {
  throw new Error('WEATHER_STATE_EPOCH_TRANSITION_COLLISION');
}
const previousPrivateCandidateGRuntime = coldInputs !== null || stateEpochView !== null || historicalWaveInputTransition
  ? null
  : selectPreviousPrivateCandidateGRuntime(previous);
const waterSourceRoutingContext = {
  sources: stationRegistry,
  index: waterSourceForecastIndex,
  routing: activeWaterRouting,
  haversineKm,
  previousRoutingDiagnostic: previous?.furWaterRoutingDiagnostic ?? null,
  diagnosticReferenceAt: generatedAt,
};
let weatherComponents = null;
if (coastalPartsContract.enabled) {
  const parts = Object.entries(coastalPartsContract.zones).flatMap(([zoneId, zoneParts]) =>
    zoneParts.map(part => ({ ...part, zoneId })));
  const parentById = new Map(features.map(feature => [feature.properties?.id, feature]));
  const sourcesByTime = feggesundNeighborSourcesByTime(nextDmiForecastStore, generatedAt);
  const planningRecords = new Map();
  const partPlanningStartedAt = Date.now();
  for (const part of parts) {
    const parent = parentById.get(part.zoneId);
    if (!parent) throw new Error('COASTAL_PART_PARENT_DOMAIN_INVALID');
    const bulkId = `PART::${part.partId}`;
    const expectedIdentity = dmiExpectedIdentityForPart(part, bulkId);
    const feature = { type: 'Feature', geometry: { type: 'Point', coordinates: part.waterPoint },
      properties: localPartRuntimeProperties(parent.properties, part, bulkId) };
    const dmiRecord = buildPartDmiForecastWithProtectedRetention(feature, dmiBulkCache,
      coastalPointStateInjections?.[part.partId] ? null : deployedDmiBulkCache,
      generatedAt, { startAt: generatedAt, expectedIdentity,
        persistedHourly: coastalPointStateInjections?.[part.partId]
          ? [] : persistedDmiPartRows.get(part.partId)?.hourly ?? [],
        historicalBulkCache: coastalPointStateInjections?.[part.partId]
          ? null : historicalDmiBulkCache });
    // Plan from the same DMI/proxy/component adapter as scoring. Current is
    // handled by its existing independently verified closure, not this plan.
    planningRecords.set(part.partId, applyFeggesundOperationalWaveProxy(dmiRecord, part, sourcesByTime));
  }
  reportWeatherBuildStage('part-planning-records-ready', {
    workSeconds: { partPlanningRecords: (Date.now() - partPlanningStartedAt) / 1000 },
  });
  weatherComponents = await prepareWeatherComponentRuntime({
    privateCacheRoot: path.resolve('.cache'), parts, productionReferenceAt: generatedAt,
    retentionStartAt: new Date(Date.parse(generatedAt) - RESEARCH_HISTORY_HOURS * 3_600_000).toISOString(),
    retentionEndAt: new Date(Date.parse(generatedAt) + (OPEN_METEO_FUTURE_HOURS - 1) * 3_600_000).toISOString(),
    openMeteoSpatialPolicies: OPEN_METEO_NATIVE_NEAREST_POLICIES,
    copernicusBudgetMs: COMPONENT_COPERNICUS_BUDGET_MS,
    openMeteoBudgetMs: COMPONENT_OPEN_METEO_BUDGET_MS,
    readVerifiedHourly: (part, inputs) => verifiedPartScalarPlanningHourly({
      part, parentFeature: parentById.get(part.zoneId),
      record: planningRecords.get(part.partId), dmiBulkCache,
      inputs, liveCurrentPilot, waterSourceRoutingContext,
    }),
  });
  if (stateEpochView !== null || currentFamilyColdStart !== null) {
    weatherComponents.inputs.weatherStateEpochScalarPartRecords = new Map(
      [...planningRecords].map(([partId, record]) => {
        const scalar = currentFamilyColdStart !== null
          ? currentFamilyColdStartScalarRecord(currentFamilyColdStart, record) : withoutCurrent(record);
        for (const hour of scalar.hourly) {
          delete hour.currentStateOnlyHold;
          delete hour.currentCoastNormalSpeedMps;
        }
        return [partId, scalar];
      }),
    );
  }
  planningRecords.clear();
  output.weatherEngine.componentFallback = weatherComponents.summary;
  // Acquisition evidence must survive a later score/replay failure. This
  // projection contains fixed counters/codes, never private weather payloads.
  console.log(JSON.stringify(safeWeatherComponentSummary(weatherComponents.summary)));
  reportWeatherBuildStage('component-runtime-ready', {
    remainingNeedCount: weatherComponents.summary?.remainingNeedCount ?? null,
    workSeconds: Object.fromEntries(Object.entries(weatherComponents.buildTimingMs ?? {})
      .map(([key, value]) => [key, value === null ? null : Math.round(value) / 1000])),
  });
}
// Authenticate the installed immutable B/S and its working H0 pair before
// scoring. This never derives origin from a caller flag, model hash or new
// provider record, and does not rewrite the old conditions/GCM baseline.
const establishedNativeCurrentOrigin = coldInputs !== null
  ? coldInputs.establishedNativeCurrentOrigin : coastalPartsContract.enabled
    ? await readEstablishedNativeCurrentOrigin(coastalPartsContract) : null;
if (process.env.RAVRADAR_SAVED_CURRENT_REPLAY_DIAGNOSTIC === '39066350748-1'
  && establishedNativeCurrentOrigin === null) throw new Error('SAVED_CURRENT_REPLAY_ORIGIN_REQUIRED');
// OLD B native documents never cross an isolated first-active numeric view.
// POINT_ACTIVATION also rejects them per PART inside scoreCoastalPartsRuntime.
// Ordinary missing/changed B is an error, not a mutable working-file fallback.
// Finish the optional old-pilot read before unpacking the two large native companions.
let retainedOpenMeteoInput = {history: new Map(), previousCalibration: null, previousReferenceAt: null};
if (coastalPartsContract.enabled && coldInputs === null && stateEpochView === null) {
  try {
    retainedOpenMeteoInput = await readRetainedOpenMeteoCurrentHistory({
      registry: coastalPartsContract, targetReferenceAt: generatedAt, previousConditionsProof,
    });
  } catch {
    // Historical fallback is additive. If its own evidence cannot be read,
    // keep the normal native/current path and conservative calibration ceiling.
    console.warn('RAVSCORE_RETAINED_OPEN_METEO_HISTORY_UNAVAILABLE');
  }
}
const protectedNativeCurrentCompanionContexts = coastalPartsContract.enabled
  && coldInputs === null && stateEpochView === null
  ? await readCurrentPrivateRuntimeCompanions(generatedAt) : [];
reportWeatherBuildStage('native-current-contexts-ready');
let coastalPartScoreBuild;
try {
coastalPartScoreBuild = coastalPartsContract.enabled
  ? scoreCoastalPartsRuntime(
    coastalPartsContract,
    features,
    nextDmiForecastStore,
    dmiBulkCache,
    deployedDmiBulkCache,
    liveCurrentPilot,
    generatedAt,
    previous?.coastalParts ?? null,
    previousPrivateCandidateGRuntime,
    coastalPointStateInjections,
    ravScoreCheckpoint.loaded && ravScoreCheckpoint.continuationAvailable
      ? ravScoreCheckpoint.states
      : {},
    ravScoreCheckpoint.loaded ? ravScoreCheckpoint.candidateGRollbackStates : {},
    weatherComponents?.inputs ?? {},
    historicalWaveInputTransition,
    waterSourceRoutingContext,
    persistedDmiPartRows,
    historicalDmiBulkCache,
    previous?.ravScoreCurrentSourceDomainTransitions ?? null,
    stateEpochView,
    establishedNativeCurrentOrigin,
    currentFamilyColdStart,
    archivedWeatherRestartView,
    protectedNativeCurrentCompanionContexts,
    retainedOpenMeteoInput.history,
    retainedOpenMeteoInput.previousCalibration,
    retainedOpenMeteoInput.previousReferenceAt,
  )
  : null;
} catch (error) {
  if (process.env.RAVRADAR_SAVED_CURRENT_FORWARD_ORIGINAL_PLAN) {
    try { await persistSavedCurrentForwardOriginalPlan(error); }
    catch { console.error('SAVED_CURRENT_FORWARD_ORIGINAL_PLAN_UNAVAILABLE'); }
  }
  throw error;
}
reportWeatherBuildStage('coastal-score-computed', {
  workSeconds: Object.fromEntries(Object.entries(coastalPartScoreBuild?.buildTimingMs ?? {})
    .map(([key, value]) => [key, Math.round(value) / 1000])),
});
if (coastalPartScoreBuild) {
  nextDmiForecastStore.partContinuity = await packDmiPartContinuity(
    coastalPartScoreBuild.selectedDmiPartRecords,
    activeParts,
    generatedAt,
    { nativeCurrentProofsByPart: coastalPartScoreBuild.selectedDmiPartNativeProofs },
  );
  // The complete, hash-bound continuity pack now owns the persisted bytes.
  // Retire only this caller's finished working references before finalization
  // and public projection; never clear shared maps or mutate original rows.
  coastalPartScoreBuild.selectedDmiPartRecords = null;
  coastalPartScoreBuild.selectedDmiPartNativeProofs = null;
  persistedDmiPartRows = null;
}
reportWeatherBuildStage('coastal-score-runtime-ready', {
  scoredPartCount: coastalPartScoreBuild?.integratedRuntime?.scoredPartCount ?? 0,
});
if (RAVSCORE_CURRENT_TRACE_PATH) {
  if (!coastalPartScoreBuild?.currentInputTrace
    || coastalPartScoreBuild.currentInputTrace.tracedPartCount
      !== coastalPartScoreBuild.currentInputTrace.requestedPartCount) {
    throw new Error('RavScore current input trace did not cover every requested part');
  }
  await fs.writeFile(
    RAVSCORE_CURRENT_TRACE_PATH,
    `${JSON.stringify({ ...coastalPartScoreBuild.currentInputTrace, datasetId: output.datasetId }, null, 2)}\n`,
  );
}
output.coastalParts = coastalPartScoreBuild?.integratedRuntime
  ?? { schemaVersion: 1, enabled: false, datasetVersion: coastalPartsContract.datasetVersion, sourceRunId: coastalPartsContract.sourceRunId, generatedAt, marginPoints: 7, expectedPartCount: coastalPartsContract.partCount, scoredPartCount: 0, parts: {}, zones: {} };
const furWaterRoutingDiagnostic = buildFurWaterRoutingDiagnostic(
  coastalPartScoreBuild?.furWaterRoutingTrace ?? null, output);
if (furWaterRoutingDiagnostic) output.furWaterRoutingDiagnostic = furWaterRoutingDiagnostic;
if (!coastalPartScoreBuild?.weatherSourceAge) {
  throw new Error('Det offentlige RavScore-artifact mangler sin samlede kildealderbinding.');
}
output.weatherSourceAge = coastalPartScoreBuild.weatherSourceAge;
if (coastalPartScoreBuild.openMeteoHistoryCalibration) {
  // Bounded source eligibility metadata remains in the same encrypted
  // private conditions as the state. Public projections omit this field.
  output.openMeteoCurrentHistoryCalibration = coastalPartScoreBuild.openMeteoHistoryCalibration;
}
if (Object.keys(coastalPartScoreBuild.currentSourceDomainTransitions ?? {}).length) {
  // Kept inside the existing encrypted/private conditions transaction only.
  // Public projections whitelist their fields and do not expose this archive.
  output.ravScoreCurrentSourceDomainTransitions = {
    schemaVersion: 1,
    kind: 'PRIVATE_OWNER_CURRENT_SOURCE_TRANSITION_ARCHIVE',
    privacyClass: 'PRIVATE_PRODUCTION_RUNTIME',
    parts: coastalPartScoreBuild.currentSourceDomainTransitions,
  };
}
if (coastalPartScoreBuild?.candidateGRollbackRuntime) {
  output.ravScoreCandidateGRollback = {
    schemaVersion: '1.0.0',
    kind: 'PRIVATE_CANDIDATE_G_OPERATIONAL_ROLLBACK_RUNTIME',
    privacyClass: 'PRIVATE_PRODUCTION_RUNTIME',
    sourceModelBinding: ravScoreModelBinding(),
    rollbackModelBinding: candidateGRollbackModelBinding(),
    rollbackId: CANDIDATE_G_OPERATIONAL_ROLLBACK_ID,
    automaticActivationAllowed: false,
    publicDuringNormalOperation: false,
    runtime: coastalPartScoreBuild.candidateGRollbackRuntime,
  };
} else if (coastalPartScoreBuild?.candidateGWarmupRuntime) {
  output.ravScoreCandidateGWarmup = {
    schemaVersion: '1.0.0',
    kind: 'PRIVATE_CANDIDATE_G_MEASURED_WARMUP_RUNTIME',
    privacyClass: 'PRIVATE_PRODUCTION_RUNTIME',
    status: CANDIDATE_G_MEASURED_WARMUP_STATUS,
    evidencePolicy: CANDIDATE_G_MEASURED_WARMUP_EVIDENCE_POLICY,
    syntheticHistoryAllowed: false,
    sourceModelBinding: ravScoreModelBinding(),
    candidateModelBinding: candidateGRollbackModelBinding(),
    automaticActivationAllowed: false,
    publicDuringNormalOperation: false,
    runtime: coastalPartScoreBuild.candidateGWarmupRuntime,
  };
}
if (weatherComponents) {
  output.weatherComponentInputs = await persistWeatherComponentSelections(weatherComponents);
  // The selected-input snapshot is durable; retire only this finished owner.
  weatherComponents = null;
}
const currentProvenanceEnrichment = enrichCurrentProvenanceDocuments({
  conditions: output,
  bulk: dmiBulkCache,
  forecast: nextDmiForecastStore,
});
if (currentProvenanceEnrichment.skipped) {
  throw new Error('Current provenance enrichment could not run before public-hour sealing');
}
await writeDmiForecastStoreCheckpoint();
console.log(`Berigede strømproveniens før forsegling: ${currentProvenanceEnrichment.zones} zoner, ${currentProvenanceEnrichment.verifiedHours} verificerede timer og ${currentProvenanceEnrichment.unverifiedHours} ikke-verificerbare timer.`);
if (establishedNativeCurrentOrigin !== null) {
  // Reissue explicitly from ALL actual successful normal part results and
  // the final projected H0 pairs. Never copy/spread an old attestation or use
  // the terminal forecast continuation in place of the current target pair.
  output.privateEstablishedNativeCurrentOrigin =
    await buildEstablishedNativeCurrentOriginAttestation(establishedNativeCurrentOrigin, {
      centralContract: coastalPartsContract,
      conditions: output,
      partResults: coastalPartScoreBuild?.establishedNativeCurrentPartResults,
    });
}
// Retained output projections and the completed attestation no longer need
// the full per-part production/recovery working owner.
const lf7WaterRoutingAudit = coastalPartScoreBuild?.waterRoutingAudit ?? null;
const romoWaterTrendAudit = coastalPartScoreBuild?.romoWaterTrendAudit ?? null;
coastalPartScoreBuild = null;
reportWeatherBuildStage('current-origin-ready');
// Byg først de offentlige, begrænsede timefiler fra den komplette beregning i
// hukommelsen. Gem derefter en komprimeret og hashbundet genstartspakke og fjern
// de 673 x 118 afledte timer fra den monolitiske private conditions-fil. Den
// næste vejrberegning behøver delens aktuelle tilstand, ikke en ekstra kopi af
// alle allerede offentliggjorte fremtidstimer.
const privateWriteId = `${process.pid}-${crypto.randomUUID()}`;
const stagedConditionsPath = `${OUTPUT_PATH}.stage-${privateWriteId}`;
const publicHourPackPath = PRIVATE_PUBLIC_HOUR_DELIVERY_PACK_FILE.relativePath;
const stagedPublicHourPackPath = `${publicHourPackPath}.stage-${privateWriteId}`;
let publicHourPack;
let conditionsWrite;
let privateHourlyMetrics;
let privatePairInstalled = false;
try {
  const publicRuntime = await writePublicRuntimeFromFull(output);
  if (romoWaterTrendAudit) console.log('ROMO_H0_T3_SELECTION_OBSERVATION ' + JSON.stringify({
    ...romoWaterTrendAudit, datasetId: publicRuntime.manifest.datasetId,
    generatedAt: publicRuntime.manifest.generatedAt,
    productionReferenceAt: publicRuntime.manifest.productionReferenceAt,
  }));
  reportWeatherBuildStage('public-runtime-ready');
  publicHourPack = await buildPrivatePublicHourDeliveryPack({
    liveDirectory: path.dirname('data/live/manifest.json'),
    publicManifest: publicRuntime.manifest,
    startupNationalForecast: publicRuntime.publicDocument.nationalForecast,
    outputPath: stagedPublicHourPackPath,
  });
  const privateOutput = packPrivateConditionsHourly(
    compactPrivateConditionsForPersistence(output, publicHourPack.marker),
  );
  privateHourlyMetrics = privateOutput.privateZoneHourly;
  conditionsWrite = await writeBoundedJsonAtomic(stagedConditionsPath, privateOutput);
  await installPrivateConditionsAndHourPack({
    stagedConditionsPath,
    conditionsPath: OUTPUT_PATH,
    stagedPackPath: stagedPublicHourPackPath,
    packPath: publicHourPackPath,
  });
  privatePairInstalled = true;
} finally {
  if (!privatePairInstalled) {
    await Promise.all([
      fs.rm(stagedConditionsPath, { force: true }).catch(() => {}),
      fs.rm(stagedPublicHourPackPath, { force: true }).catch(() => {}),
    ]);
  }
}
console.log(`Skrev privat conditions atomisk: ${conditionsWrite.bytes} byte. Største topfelter: ${JSON.stringify(Object.entries(conditionsWrite.topLevelBytes).sort((left, right) => right[1] - left[1]).slice(0, 5))}`);
console.log(`Pakkede private zonetimer tabsfrit: ${privateHourlyMetrics.zoneCount} zoner, ${privateHourlyMetrics.rawBytes} rå byte til ${privateHourlyMetrics.gzipBytes} gzip-byte; conditions-grænse ${conditionsWrite.maximumBytes} byte.`);
console.log(`Skrev privat offentlig-timepakke: ${publicHourPack.marker.packBytes} byte for ${publicHourPack.marker.rawBytes} offentlige byte.`);
const previousHealth = await readHealth();
const weatherHealth = buildWeatherHealth(previousHealth, output, buildGeneratedAt);
await fs.writeFile(HEALTH_PATH, `${JSON.stringify(weatherHealth, null, 2)}\n`);
await fs.writeFile(RUNTIME_DIAGNOSTICS_PATH, `${JSON.stringify(buildRuntimeDiagnostics(output, weatherHealth, lf7WaterRoutingAudit), null, 2)}\n`);
reportWeatherBuildStage('public-artifacts-written', {
  zoneCount: Object.keys(output.zones).length,
});

const counts = Object.values(output.zones).reduce((acc, zone) => {
  acc[zone.provider] = (acc[zone.provider] ?? 0) + 1; return acc;
}, {});
console.log(`Skrev ${OUTPUT_PATH}. Kilder: ${JSON.stringify(counts)}. Fejl: ${output.errors.length}.`);
if (!Object.keys(output.zones).length) process.exitCode = 1;
