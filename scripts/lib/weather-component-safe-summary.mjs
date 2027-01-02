import { buildCurrentSupplyScoreBounds } from '../../js/core/ravscore-current-supply-memory.js';
import { RAVSCORE_PUBLIC_FORECAST_HOURS } from '../../js/core/ravscore-model-contract.js';
import {
  buildPublicWeatherSourceAge, RAVSCORE_PUBLIC_WEATHER_SOURCE_COMPONENTS,
} from '../../js/core/ravscore-public-weather-source-age.js';
import { normalizeForecastHourly } from './dmi-forecast-store.mjs';
import { eligibleDmiForecastComponentSource, verifiedDmiNativeComponentSource } from './ravscore-production-adapters.mjs';
import { qualifiedWeatherReserveCandidates } from './weather-reserve-admission.mjs';

// Log-only projection. Never copy runtime objects, provider messages, keys,
// coordinates, cursor identities, hashes or provenance into a public log.
// Missing evidence stays null, not an invented zero. This describes the four
// scalar/component fallback families; the separate current producer is absent.
const FAMILIES = ['wind', 'wave', 'waterLevel', 'waterTemperature'];
const COVERAGE_COUNTS = ['required', 'valid', 'missing', 'trendMissing', 'dmi', 'reserve', 'agedDmiChallenges'];
const CP_COUNTS = ['admittedCandidates', 'privateSupportCandidates', 'remainingNeeds', 'recordFailures',
  'attempts', 'retryableAttempts', 'remainingUpgradeNeeds', 'invalidOriginalRecordsReleasedForRetry'];
const CP_STATUSES = ['IN_PROGRESS', 'CANDIDATES_READY'];
const CP_OUTCOMES = ['COMPLETED', 'FAILED', 'RECOVERED_AFTER_TRANSPORT_FAILURE'];
const CP_TRANSPORT_FAILURES = ['CP_COMPONENT_PRODUCER_FAILED_OR_TIMED_OUT', 'CP_COMPONENT_REFRESH_FAILED'];
const CP_RETRY_CODES = [
  'CP_COMPONENT_REQUEST_RETRYABLE_ERROR', 'CP_COMPONENT_TRANSPORT_BUDGET_REACHED',
  'CP_COMPONENT_DOWNLOAD_BYTE_BUDGET_REACHED', 'CP_COMPONENT_SUBSET_TIMEOUT',
  'CP_COMPONENT_SUBSET_FAILED', 'CP_COMPONENT_DATASET_UPDATING',
  'CP_COMPONENT_STATIC_EVIDENCE_UNAVAILABLE', 'CP_COMPONENT_STATIC_CELL_INELIGIBLE',
  'CP_COMPONENT_STATIC_GRID_REFRESH_UNAVAILABLE',
  'CP_COMPONENT_STATIC_FIELD_SEMANTICS_INVALID', 'CP_COMPONENT_STATIC_FIELD_UNIT_INVALID',
  'CP_COMPONENT_STATIC_FIELD_DIMENSIONS_INVALID', 'CP_COMPONENT_STATIC_FIELD_VALUE_MISSING',
  'CP_COMPONENT_STATIC_MASK_SURFACE_INVALID', 'CP_COMPONENT_STATIC_MASK_SURFACE_MISSING',
  'CP_COMPONENT_STATIC_REQUEST_RECEIPT_INVALID', 'CP_COMPONENT_STATIC_SIZE_LIMIT',
  'CP_COMPONENT_STATIC_PAYLOAD_INVALID', 'CP_COMPONENT_STATIC_DECODED_SIZE_LIMIT',
  'CP_COMPONENT_STATIC_DECODE_FAILED', 'CP_COMPONENT_STATIC_DATASET_IDENTITY_CONFLICT',
  'CP_COMPONENT_STATIC_COORDINATE_INVALID', 'CP_COMPONENT_STATIC_GRID_DIMENSIONS_INVALID',
  'CP_COMPONENT_STATIC_NATIVE_CELL_OUTSIDE_BOUND', 'CP_COMPONENT_STATIC_MASK_OR_DEPTH_INVALID',
  'CP_COMPONENT_COORDINATE_MISSING_OR_AMBIGUOUS', 'CP_COMPONENT_COORDINATE_SEMANTICS_INVALID',
];
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
// JSON summaries have data properties. An accessor or inherited property is
// not acquisition evidence and must not execute during logging.
const field = (value, key) => record(value)
  ? Object.getOwnPropertyDescriptor(value, key)?.value : undefined;
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const counts = (value, keys) => Object.fromEntries(keys.map(key => [key, count(field(value, key))]));
const choice = (value, options) => options.includes(value) ? value : null;
const boolean = value => typeof value === 'boolean' ? value : null;
const length = value => Array.isArray(value) ? value.length : null;
const coverage = value => Object.fromEntries(FAMILIES.map(family =>
  [family, counts(field(value, family), COVERAGE_COUNTS)]));

function copernicusRetryEvidence(value, { attempts, retryableAttempts }) {
  const reasons = field(value, 'retryableReasons');
  const hasReasons = record(reasons);
  const retryableReasons = {};
  // Runtime reasons are a sparse histogram. Only an existing reason map can
  // establish zero known entries; missing/invalid evidence remains unknown.
  let knownReasonReportedAttempts = hasReasons ? 0 : null;
  for (const code of CP_RETRY_CODES) {
    const descriptor = hasReasons ? Object.getOwnPropertyDescriptor(reasons, code) : undefined;
    const amount = count(descriptor?.value);
    retryableReasons[code] = amount;
    if (!descriptor || knownReasonReportedAttempts === null) continue;
    if (amount === null || amount > Number.MAX_SAFE_INTEGER - knownReasonReportedAttempts) {
      knownReasonReportedAttempts = null;
    } else knownReasonReportedAttempts += amount;
  }
  const exceeds = (left, right) => left !== null && right !== null && left > right;
  const inconsistent = exceeds(knownReasonReportedAttempts, retryableAttempts)
    || exceeds(retryableAttempts, attempts) || exceeds(knownReasonReportedAttempts, attempts);
  const available = [knownReasonReportedAttempts, retryableAttempts, attempts]
    .every(value => value !== null);
  const reportedCountsConsistent = inconsistent ? false : available ? true : null;
  // No arbitrary reason keys/values are inspected. The remainder is arithmetic
  // over REPORTED attempts, not an attribution or a complete transport history.
  // attemptCountsComplete remains a separate statement from the producer.
  return { retryableReasons, retryableReasonAccounting: {
    knownReasonReportedAttempts,
    unaccountedReasonReportedAttempts: reportedCountsConsistent === true
      ? retryableAttempts - knownReasonReportedAttempts : null,
    reportedCountsConsistent,
  } };
}

function copernicusPass(value) {
  if (!record(value)) return null;
  const totals = counts(value, ['requestedNeeds', 'budgetMs', 'attempts', 'retryableAttempts', 'remainingNeeds', 'deferred']);
  return { ...totals,
    status: choice(field(value, 'status'), CP_STATUSES),
    outcome: choice(field(value, 'outcome'), CP_OUTCOMES),
    ...copernicusRetryEvidence(value, totals),
    transportFailure: choice(field(value, 'transportFailure'), CP_TRANSPORT_FAILURES),
    attemptCountsComplete: boolean(field(value, 'attemptCountsComplete')) };
}

export function safeWeatherComponentSummary(summary) {
  const cp = field(summary, 'copernicus');
  const cpTotals = counts(cp, CP_COUNTS);
  const passes = field(cp, 'passes');
  const om = field(summary, 'openMeteo');
  return { kind: 'weather-component-coverage',
    before: coverage(field(summary, 'before')),
    afterCopernicus: coverage(field(summary, 'afterCopernicus')),
    after: coverage(field(summary, 'after')),
    failureCount: length(field(summary, 'failures')),
    pendingCopernicusUpgrades: count(field(summary, 'pendingCopernicusUpgrades')),
    copernicus: { ...cpTotals,
      status: choice(field(cp, 'status'), CP_STATUSES),
      ...copernicusRetryEvidence(cp, cpTotals),
      transportFailure: choice(field(cp, 'transportFailure'), CP_TRANSPORT_FAILURES),
      attemptCountsComplete: boolean(field(cp, 'attemptCountsComplete')),
      // Existing summaries do not report deferred counts in every CP pass.
      // Keep null rather than mislabelling remaining needs as deferrals.
      passes: { critical: copernicusPass(field(passes, 'critical')),
        upgrade: copernicusPass(field(passes, 'upgrade')) } },
    openMeteo: { ...counts(om, ['requests', 'deferred', 'records', 'componentsNotAdmitted']),
      requestsByComponent: counts(field(om, 'requestsByComponent'), ['wind', 'wave', 'waterTemperature']),
      deferredByComponent: counts(field(om, 'deferredByComponent'), ['wind', 'wave', 'waterTemperature']),
      failureCount: length(field(om, 'failures')),
      transport: { ...counts(field(om, 'transport'), ['httpAttempts', 'retries', 'timeouts', 'responseBytes',
        'httpAttemptLimit', 'pacingMinimumIntervalMs', 'httpAttemptLimitReached', 'budgetReached',
        'pacingWaits', 'pacingWaitMs', 'checkpointCount', 'checkpointElapsedMs',
        'firstHttpStartAfterMs', 'totalElapsedMs']),
      httpAttemptsByComponent: counts(field(field(om, 'transport'), 'httpAttemptsByComponent'),
        ['wind', 'wave', 'waterTemperature']) } } };
}


const SOURCE_AGE_PROVIDERS = ['dmi', 'copernicus', 'open-meteo'];
function sourceAgeProvider(provenance) {
  if (!record(provenance)) return 'missing';
  const provider = field(provenance, 'provider');
  if (provider === 'ravradar-derived' && field(provenance, 'upstreamProvider') === 'dmi') {
    return 'dmi-derived';
  }
  return choice(provider, SOURCE_AGE_PROVIDERS) ?? 'other';
}

// Use the public age comparison on each group before provider proof is removed.
// Diagnostics return only counts and a marker for the already-public oldest age.
export function safeWeatherSourceAgeComparison({ weatherSourceAge, partSourceRows }) {
  try {
    const { productionReferenceAt, oldestKnownSourceReferenceAt } = weatherSourceAge;
    const identities = partSourceRows.map(({ partId, selectedReferenceAt }) =>
      ({ partId, selectedReferenceAt }));
    const groups = [];
    for (const component of RAVSCORE_PUBLIC_WEATHER_SOURCE_COMPONENTS) {
      const byProvider = new Map();
      for (const [index, row] of partSourceRows.entries()) {
        const provider = sourceAgeProvider(row[component]);
        if (!byProvider.has(provider)) byProvider.set(provider, new Map());
        byProvider.get(provider).set(index, row[component]);
      }
      for (const [provider, selected] of byProvider) {
        const partRows = identities.map((identity, index) => selected.has(index)
          ? { ...identity, [component]: selected.get(index) } : identity);
        const { knownCount, oldestKnownSourceReferenceAt: oldest } = buildPublicWeatherSourceAge({
          productionReferenceAt, partSourceRows: partRows,
        });
        groups.push({
          component: component.slice(0, -'Provenance'.length),
          provider,
          knownCount,
          unknownComparableAgeCount: selected.size - knownCount,
          includesOldestKnown: oldest !== null && oldest === oldestKnownSourceReferenceAt,
          oldestKnownAgeHours: oldest === null ? null : (Date.parse(productionReferenceAt) - Date.parse(oldest)) / 3600000,
        });
      }
    }
    for (const key of ['knownCount', 'unknownComparableAgeCount']) {
      if (groups.reduce((total, group) => total + group[key], 0) !== weatherSourceAge[key]) return null;
    }
    if (groups.some(group => group.includesOldestKnown) !== (oldestKnownSourceReferenceAt !== null)) {
      return null;
    }
    return groups;
  } catch {
    return null;
  }
}

// Use the model's interval calculation and project only its evidence status.
// Each slot ends on the next hour after windowStartAt. V = verified, U = unknown,
// H = authorised native hold, D/C/O = DMI/Copernicus/Open-Meteo, - = no input row.
// M in recoveryInputs means that multiple candidate categories were present.
const HOUR_MS = 3600000;
const CURRENT_HISTORY_COMPARISON_PARTS = new Set([
  'dk-b03-04-national-part-01',
  'dk-b03-04-national-part-02',
  'dk-b03-04-national-part-03',
  'dk-b03-04-national-part-04',
  'dk-b03-07-national-part-02',
  'dk-b10-21-national-part-01',
  'dk-b10-21-national-part-02',
  'dk-b10-21-national-part-03',
]);

export function shouldCompareCurrentHistoryPart(zoneId, partId) {
  return zoneId === 'DK-B05-17' || CURRENT_HISTORY_COMPARISON_PARTS.has(partId);
}

function selectedCurrentInput(row) {
  if (!row) return '-';
  if (row.currentStateOnlyHold?.status === 'verified-derived-state-only') return 'H';
  const provenance = row.currentProvenance ?? row.sources?.current;
  if (provenance?.status !== 'verified') return 'U';
  return provenance.provider === 'dmi' ? 'D'
    : provenance.provider === 'copernicus' ? 'C'
      : provenance.provider === 'open-meteo' ? 'O' : 'V';
}

const BALTIC_CURRENT = 'copernicus-baltic-nemo';
const seriesCounts = () => ({ series202611: 0, series202411: 0, other: 0, unattributed: 0 });

export function createBalticCurrentSeriesObservation() {
  return { parts: 0, partsWithH0Continuation: 0, forecast: seriesCounts(),
    replayInH0History: seriesCounts(), carriedH0HoursWithoutOriginalAttribution: 0 };
}

function currentSeries(source) {
  if (source?.status !== 'verified' || !source.source || !source.provider) return 'unattributed';
  if (source.source !== BALTIC_CURRENT) return 'other';
  if (source.provider === 'copernicus' && source.datasetId === 'cmems_mod_bal_phy_anfc_PT1H-i'
    && (source.datasetVersion === '202611' || source.datasetVersion === '202411')) {
    return 'series' + source.datasetVersion;
  }
  return 'unattributed';
}

// Observe the normal scored input. Replay intentionally compacts the source, so only
// a time with the same attribution across all contributing originals can name a series.
export function observeBalticCurrentSeries(summary, { referenceAt, hourly, scores, stateRows, recoverySources }) {
  const referenceMs = Date.parse(referenceAt);
  if (!Number.isFinite(referenceMs)) return;
  const start = new Date(referenceMs - 48 * HOUR_MS).toISOString();
  const end = new Date(referenceMs + RAVSCORE_PUBLIC_FORECAST_HOURS * HOUR_MS).toISOString();
  const scoreByTime = new Map(scores.map(score => [score.time, score.ravScoreModel?.publicContext]));
  const continuation = stateRows.find(row => row.time === referenceAt)?.continuationState;
  const history = new Set((continuation?.currentEvidence ?? [])
    .filter(row => row.time > start && row.time < referenceAt && Number.isFinite(row.strength)).map(row => row.time));
  const replay = new Set();
  summary.parts += 1;
  summary.partsWithH0Continuation += Number(Boolean(continuation));
  for (const row of hourly) {
    if (row.time < referenceAt) {
      if (history.has(row.time) && row.currentProvenance?.status === 'verified') replay.add(row.time);
      continue;
    }
    if (row.time >= end || row.currentStateOnlyHold) continue;
    const source = row.currentProvenance;
    const context = scoreByTime.get(row.time);
    const selected = context?.currentReferenceProvenance;
    if (source?.status === 'verified' && context?.currentVerified === true
      && context.currentReferenceAt === row.time && selected?.status === 'verified'
      && source.provider === selected.provider && source.source === selected.source) {
      summary.forecast[currentSeries(source)] += 1;
    }
  }
  summary.carriedH0HoursWithoutOriginalAttribution += history.size - replay.size;
  if (!replay.size) return;
  const candidates = new Map();
  for (const entry of recoverySources) {
    const rows = entry?.record?.hourly;
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (!replay.has(row.time) || ![row.currentUMps, row.currentVMps, row.currentSpeedMps, row.currentDirectionDeg]
        .some(Number.isFinite)) continue;
      const source = row.currentProvenance?.status === 'verified' ? row.currentProvenance : row.sources?.current;
      const series = currentSeries(source);
      const existing = candidates.get(row.time);
      candidates.set(row.time, !existing || existing === series ? series : 'unattributed');
    }
  }
  for (const time of replay) summary.replayInH0History[candidates.get(time) ?? 'unattributed'] += 1;
}

export function safeCurrentHistoryComparison({
  referenceAt, stateRows, previousEvidence, recoverySources, recoveryHourly, selectedHourly,
}) {
  const referenceMs = Date.parse(referenceAt);
  if (!Number.isFinite(referenceMs)) return [];
  const rows = value => Array.isArray(value) ? value : [];
  const previous = new Map(rows(previousEvidence).map(row => [
    row?.time, Number.isFinite(row?.strength) ? 'V' : 'U',
  ]));
  const recovery = new Map(rows(recoveryHourly).map(row => [row?.time, row]));
  const selected = new Map(rows(selectedHourly).map(row => [row?.time, row]));
  const recoveryInputs = new Map();
  for (const source of rows(recoverySources)) {
    for (const row of rows(source?.record?.hourly)) {
      if (!recovery.has(row?.time)) continue;
      const label = selectedCurrentInput(row);
      const old = recoveryInputs.get(row.time);
      recoveryInputs.set(row.time, old && old !== label ? 'M' : label);
    }
  }
  return [0, 4].map(offset => {
    const validAt = new Date(referenceMs + offset * HOUR_MS).toISOString();
    const unobserved = { validAt, status: 'UNOBSERVED' };
    const row = rows(stateRows).find(item => item?.time === validAt);
    const state = row?.continuationState;
    if (!state || row.historyScoreView?.available !== true) return unobserved;

    try {
      const nativeHold = state.currentReferenceAt !== validAt
        && state.currentNativeHoldAuthorization != null;
      const bounds = buildCurrentSupplyScoreBounds(state.currentEvidence, {
        referenceTime: validAt,
        nativeHold,
        nativeHoldIntervalEnds: state.currentNativeHoldIntervalEnds,
        nativeHoldReferenceTime: nativeHold ? state.currentReferenceAt : null,
      });
      const start = Date.parse(bounds.boundaryTime);
      const slots = Array(48).fill('-');
      if (!bounds.available || bounds.windowHours !== slots.length || !Number.isFinite(start)
        || bounds.coverageHours !== row.historyScoreView.coverageHours) return unobserved;
      for (const interval of bounds.intervals) {
        const from = (Date.parse(interval.intervalStart) - start) / HOUR_MS;
        const to = (Date.parse(interval.intervalEnd) - start) / HOUR_MS;
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= to
          || to > slots.length) return unobserved;
        const label = interval.evidenceStatus === 'VERIFIED'
          ? interval.nativeHoldAttested ? 'H' : 'V'
          : 'U';
        for (let index = from; index < to; index++) {
          if (slots[index] !== '-') return unobserved;
          slots[index] = label;
        }
      }
      if (slots.includes('-') || slots.filter(label => label !== 'U').length !== bounds.coverageHours) {
        return unobserved;
      }
      const times = slots.map((_, index) => new Date(start + (index + 1) * HOUR_MS).toISOString());
      return {
        validAt,
        status: 'OBSERVED',
        windowStartAt: new Date(start).toISOString(),
        coverageHours: bounds.coverageHours,
        evidence: slots.join(''),
        previous: times.map(time => previous.get(time) ?? '-').join(''),
        recovery: times.map(time => selectedCurrentInput(recovery.get(time))).join(''),
        // Historical replay may compact its provider. Candidate categories
        // cannot prove which source was ultimately admitted.
        recoveryInputs: times.map(time => recoveryInputs.get(time) ?? '-').join(''),
        selected: times.map(time => selectedCurrentInput(selected.get(time))).join(''),
      };
    } catch {
      return unobserved;
    }
  });
}


function lf7InitializationPath(productionSeries, priorSelection, hasOrigin) {
  if (hasOrigin && ['EXISTING_INTEGRATED', 'INTEGRATED_CHECKPOINT'].includes(priorSelection)) {
    return 'establishedPairAccepted';
  }
  if (productionSeries.currentSourceDomainTransition?.kind === 'PRIVATE_OWNER_CURRENT_SOURCE_TRANSITION') {
    return 'ownerHistoryRebuilt';
  }
  if (priorSelection === 'POINT_ACTIVATION') return 'pointActivation';
  if (priorSelection === 'COLD_START' && productionSeries.recovery.coldStartHistoryLineage) {
    return 'coldReplayRecorded';
  }
  return 'unclassifiedInitialization';
}

const UNKNOWN_REPLAY_COLLECTION = 'replayedUnresolvedCollectionReferences';
const FORBIDDEN_REPLAY_COLLECTION = 'replayedForbiddenCollectionReferences';
const OTHER_REPLAY_COLLECTION = 'replayedNamedOtherCollectionReferences';

function lf7ReplayCollectionCounter(collection) {
  if (collection === 'dkss_lf') return FORBIDDEN_REPLAY_COLLECTION;
  return typeof collection === 'string' && collection.length > 0
    ? OTHER_REPLAY_COLLECTION : UNKNOWN_REPLAY_COLLECTION;
}

// Observe the exact inputs remaining after normal priority and before replay
// compacts their provenance. A category is safe only when every possible
// vector for that hour agrees. The completed replay determines which hours
// actually contained verified vectors.
export function observeLf7ReplayCurrentCollections(recoverySources, referenceAt) {
  const scoreAt = Date.parse(referenceAt);
  const collections = new Map();
  if (!Number.isFinite(scoreAt)) return collections;
  for (const source of recoverySources) {
    for (const row of source.record.hourly) {
      if (typeof row.time !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(row.time)) continue;
      const time = Date.parse(row.time);
      if (!Number.isFinite(time) || time % HOUR_MS !== 0 || time >= scoreAt
        || ![row.currentSpeedMps, row.currentDirectionDeg, row.currentUMps, row.currentVMps].every(Number.isFinite)
        || row.currentSpeedMps < 0) continue;
      const current = row.currentProvenance?.status === 'verified' ? row.currentProvenance : row.sources?.current;
      const counter = current?.status === 'verified'
        ? lf7ReplayCollectionCounter(current.collection) : UNKNOWN_REPLAY_COLLECTION;
      const previous = collections.get(time);
      collections.set(time, previous === undefined || previous === counter ? counter : UNKNOWN_REPLAY_COLLECTION);
    }
  }
  return collections;
}

// The scorer has already checked the owner source policy. Only its verified
// replay rows may use the categories from the same invocation's inputs.
export function safeLf7CurrentHistoryPart({ referenceAt, productionSeries, priorSelection, hasOrigin,
  replayCollections = null }) {
  const counts = { [lf7InitializationPath(productionSeries, priorSelection, hasOrigin)]: 1 };
  const [window] = safeCurrentHistoryComparison({ referenceAt, stateRows: productionSeries.ravScoreState.rows });
  if (window?.status !== 'OBSERVED') return { ...counts, unobservedHistoryParts: 1 };
  counts.observedHistoryParts = 1;
  counts.verifiedHistoryHours = window.coverageHours;
  counts.nativeHoldHistoryHours = [...window.evidence].filter(slot => slot === 'H').length;
  counts.unknownHistoryHours = window.evidence.length - window.coverageHours;
  const windowStart = Date.parse(window.windowStartAt);
  const windowEnd = windowStart + window.evidence.length * HOUR_MS;
  const scoreAt = Date.parse(referenceAt);
  for (const row of productionSeries.recovery.hourly) {
    const time = Date.parse(row.time);
    if (!Number.isFinite(time) || time <= windowStart || time > windowEnd || time >= scoreAt) continue;
    const hold = row.currentStateOnlyHold?.status === 'verified-derived-state-only'
      ? row.currentStateOnlyHold : null;
    const verified = row.currentProvenance?.status === 'verified' ? row.currentProvenance : null;
    const kind = hold ? 'replayedHoldRows' : verified ? 'replayedVerifiedRows' : 'replayedUnverifiedRows';
    counts[kind] = (counts[kind] ?? 0) + 1;
    for (const source of [verified, hold].filter(Boolean)) {
      const compactCounter = lf7ReplayCollectionCounter(source.collection);
      const observedCounter = source === verified && compactCounter === UNKNOWN_REPLAY_COLLECTION
        ? replayCollections?.get(time) : null;
      const counter = observedCounter === FORBIDDEN_REPLAY_COLLECTION || observedCounter === OTHER_REPLAY_COLLECTION
        ? observedCounter : compactCounter;
      counts[counter] = (counts[counter] ?? 0) + 1;
    }
  }
  return counts;
}

export function summarizeLf7CurrentHistory(expectedParts, observedParts) {
  if (!expectedParts.size || observedParts.size !== expectedParts.size
    || [...expectedParts].some(id => !observedParts.get(id))) return null;
  const counts = {
    establishedPairAccepted: 0, ownerHistoryRebuilt: 0, pointActivation: 0,
    coldReplayRecorded: 0, unclassifiedInitialization: 0, observedHistoryParts: 0,
    unobservedHistoryParts: 0, verifiedHistoryHours: 0, nativeHoldHistoryHours: 0,
    unknownHistoryHours: 0, replayedHoldRows: 0, replayedVerifiedRows: 0,
    replayedUnverifiedRows: 0, replayedForbiddenCollectionReferences: 0,
    replayedNamedOtherCollectionReferences: 0, replayedUnresolvedCollectionReferences: 0,
  };
  for (const values of observedParts.values()) {
    for (const key of Object.keys(counts)) counts[key] += values[key] ?? 0;
  }
  return { partCount: expectedParts.size, requiredHistoryHours: expectedParts.size * 48,
    replayCountsOnlyForObservedHistory: true, ...counts };
}

export function safeWaterTemperatureEligibility({
  part, referenceAt, sourceRows, finalRows, expectedDmiIdentity, componentInputs, nativeRowsByScope,
}) {
  const component = 'waterTemperature';
  const forecastHours = RAVSCORE_PUBLIC_FORECAST_HOURS - 4;
  const referenceMs = Date.parse(referenceAt);
  const endMs = referenceMs + forecastHours * 3_600_000;
  const dmiNativeEndpoints = {};
  for (const scope of ['active', 'protected', 'historical']) {
    const rows = nativeRowsByScope?.[scope];
    if (!rows) {
      dmiNativeEndpoints[scope] = null;
      continue;
    }
    const counts = { stored: 0, verified: 0 };
    for (const row of Object.values(rows)) {
      const rowMs = Date.parse(row?.time);
      if (!(rowMs >= referenceMs && rowMs < endMs) || !Number.isFinite(row['water-temperature'])) continue;
      counts.stored++;
      if (verifiedDmiNativeComponentSource(row.sources?.waterTemperature, row.time, component, expectedDmiIdentity)) {
        counts.verified++;
      }
    }
    dmiNativeEndpoints[scope] = counts;
  }
  const dmiMaterialization = { materializedHours: 0, eligibleBracketHours: 0, unobservedHours: 0 };
  const dmiByTime = new Map(normalizeForecastHourly(sourceRows, { limit: Number.MAX_SAFE_INTEGER })
    .map(row => [row.time, row]));
  const finalByTime = new Map(finalRows.map(row => [row.time, row]));
  const selected = { dmi: 0, copernicus: 0, 'open-meteo': 0, unknownSource: 0, missing: 0, unobserved: 0 };
  const reserveCounts = () => ({ eligible: 0, noEligibleCandidate: 0, indexUnavailable: 0 });
  const missingInputEvidence = {
    dmi: { eligible: 0, notEligible: 0, noSavedValue: 0, unobserved: 0 },
    copernicus: reserveCounts(), 'open-meteo': reserveCounts(),
  };
  for (let hour = 0; hour < forecastHours; hour++) {
    const time = new Date(referenceMs + hour * 3_600_000).toISOString();
    const dmi = dmiByTime.get(time);
    const materialized = Number.isFinite(dmi?.waterTemperatureC);
    const eligibleBracket = materialized
      && eligibleDmiForecastComponentSource(dmi.sources?.waterTemperature, time, component, expectedDmiIdentity);
    if (!dmi) dmiMaterialization.unobservedHours++;
    if (materialized) dmiMaterialization.materializedHours++;
    if (eligibleBracket) dmiMaterialization.eligibleBracketHours++;
    const final = finalByTime.get(time);
    if (!final) { selected.unobserved++; continue; }
    if (Number.isFinite(final.waterTemperatureC)) {
      const { provider, status } = final.waterTemperatureProvenance ?? {};
      const source = status === 'verified' && ['dmi', 'copernicus', 'open-meteo'].includes(provider)
        ? provider : 'unknownSource';
      selected[source]++;
      continue;
    }
    selected.missing++;
    if (!dmi) missingInputEvidence.dmi.unobserved++;
    else if (!materialized) missingInputEvidence.dmi.noSavedValue++;
    else missingInputEvidence.dmi[eligibleBracket ? 'eligible' : 'notEligible']++;
    const candidates = qualifiedWeatherReserveCandidates(componentInputs, { part, validTime: time, component });
    for (const [provider, index] of [['copernicus', componentInputs.copernicusComponentIndex],
      ['open-meteo', componentInputs.openMeteoComponentIndex]]) {
      const counts = missingInputEvidence[provider];
      if (!index) counts.indexUnavailable++;
      else if (candidates.some(candidate => candidate.source.provider === provider)) counts.eligible++;
      else counts.noEligibleCandidate++;
    }
  }
  return { partId: part.partId, forecastHours, selected, missingInputEvidence, dmiNativeEndpoints, dmiMaterialization };
}
