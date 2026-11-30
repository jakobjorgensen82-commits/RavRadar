import { canonicalJson, sha256Hex, assertStoredExternalTripContract }
  from '../../supabase/functions/_shared/trip-storage.js';
import {
  CALIBRATION_INELIGIBLE_REASON_PUBLIC_EMERGENCY,
  calibrationFeatureBinding,
  expectedCalibrationEligibility,
  observationOrigin,
  sameCalibrationModelBinding,
  tripEvidenceIntegrityIssues,
} from '../../js/services/calibration-eligibility.js';
import { AGGREGATE_LIMITS, aggregateFail }
  from '../../supabase/functions/_shared/trip-aggregate-contract.js';

const encoder = new TextEncoder();
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const SHA = /^[a-f0-9]{64}$/;
const REQUIRED_REPORT_METRICS = Object.freeze([
  'windSpeedMs', 'waveHeightM', 'currentSpeedMs', 'waterLevelTrendM3h',
]);

function hasTimelyForecastWitness(row, cutoff) {
  if (row.forecast_witness === null) return false;
  const fail = () => aggregateFail('AGGREGATE_STORED_INTEGRITY_INVALID');
  if (typeof row.forecast_witness !== 'string' || row.forecast_witness.length > 256
    || row.source !== 'live' || row.trip_id === null) fail();
  let witness;
  try { witness = JSON.parse(row.forecast_witness); }
  catch { fail(); }
  if (!witness || Object.keys(witness).sort().join(',') !== 'hourSha256,manifestSha256,schemaVersion,verifiedAt'
    || witness.schemaVersion !== 1 || typeof witness.manifestSha256 !== 'string' || !SHA.test(witness.manifestSha256)
    || typeof witness.hourSha256 !== 'string' || !SHA.test(witness.hourSha256)
    || typeof witness.verifiedAt !== 'string') fail();
  const verifiedAt = Date.parse(witness.verifiedAt);
  if (!Number.isFinite(verifiedAt) || new Date(verifiedAt).toISOString() !== witness.verifiedAt
    || verifiedAt < Date.parse(row.created_at)) fail();
  return verifiedAt < Date.parse(cutoff);
}

// A national age or warm-up warning does not describe this exact coastal part.
// Admit its displayed forecast to the private comparison only after the
// stored trip, local score quality and forecast witness agree. Keep the
// original warnings and never derive a calibration-eligible trip here.
function eligibleForForecastComparison(row, binding) {
  const features = row.calibration_features;
  return tripEvidenceIntegrityIssues(row).length === 0
    && row.data_quality_flags.every(flag => flag === CALIBRATION_INELIGIBLE_REASON_PUBLIC_EMERGENCY)
    && features.scoreQuality === 'FULL_HISTORY' && features.scoreCalibrationEligible === true
    && row.actual_zone_id === row.forecast_zone_id
    && row.actual_coastal_part_id === row.forecast_coastal_part_id
    && sameCalibrationModelBinding(calibrationFeatureBinding(features), binding);
}

// Server-internal row qualification, not candidate/contributor attestation.
// The normal caller owns validated request/binding, cumulative state and sets.
// This does not deserialize or authorize a resumable job or a report.
export async function qualifyTripWeatherAggregateRow(row, {
  request, binding, state, seen, tripIds, erased, allowed, exclusions, requiresForecastWitness = false,
}) {
  if (++state.rowsRead > AGGREGATE_LIMITS.rows) aggregateFail('AGGREGATE_CAPACITY_EXCEEDED');
  const id = row.client_observation_id;
  if (!UUID.test(id) || id <= state.after || seen.has(id)
      || row.storage_schema_version !== 1 || row.owner_kind !== 'user'
      || !/^usr_v1_[A-Za-z0-9_-]{43}$/.test(row.owner_subject)
      || typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at))
      || Date.parse(row.created_at) >= Date.parse(request.preferenceSnapshot.snapshotAt)
      || typeof row.observed_at !== 'string' || row.observed_at < request.period.start
      || row.observed_at >= request.period.end) aggregateFail('AGGREGATE_STORED_INTEGRITY_INVALID');
  seen.add(id); state.after = id;
  if (erased.has(row.owner_subject)) { exclusions.erased++; return null; }
  if (!allowed.has(row.owner_subject)) { exclusions.preference++; return null; }
  if (typeof row.payload_json !== 'string'
      || (state.payloadBytes += encoder.encode(row.payload_json).byteLength) > AGGREGATE_LIMITS.payloadBytes) aggregateFail('AGGREGATE_CAPACITY_EXCEEDED');
  let payload;
  try { payload = JSON.parse(row.payload_json); }
  catch { aggregateFail('AGGREGATE_STORED_INTEGRITY_INVALID'); }
  const digest = { ...payload }; delete digest.submitted_at;
  if (await sha256Hex(canonicalJson(digest)) !== row.payload_sha256
      || payload.client_observation_id !== id || (payload.trip_id ?? null) !== row.trip_id
      || payload.observed_at !== row.observed_at || payload.submitted_at !== row.submitted_at) aggregateFail('AGGREGATE_STORED_INTEGRITY_INVALID');
  if (row.trip_id !== null) {
    if (!UUID.test(row.trip_id) || tripIds.has(row.trip_id)) aggregateFail('AGGREGATE_STORED_INTEGRITY_INVALID');
    tripIds.add(row.trip_id);
  }
  if (Number(payload.schema_version ?? 1) !== 3) { exclusions.ineligible++; return null; }
  try { assertStoredExternalTripContract(payload); }
  catch { aggregateFail('AGGREGATE_STORED_INTEGRITY_INVALID'); }
  if (observationOrigin(payload) === 'synthetic-test') { exclusions.synthetic++; return null; }
  // A declared submission kind, never proof that a trip or its weather is genuine.
  // Old/missing origin is not silently promoted into the future reported cohort.
  if (observationOrigin(payload) !== 'self-reported') { exclusions.ineligible++; return null; }
  // The existing normal D1 producer deliberately persists schema3 with
  // calibration_eligible=false. NEVER flip it or relabel the source as
  // calibrated. Only a distinct, unreleased SELF-REPORTED association
  // candidate is prepared from compatible reported snapshot fields.
  // Normal storage omits nulls; grams:null is a null-only read view,
  // not an invented measurement or a mutation of the stored payload.
  const reportedView = Object.hasOwn(payload, 'grams') ? payload : { ...payload, grams: null };
  // Historic jobs retain their original predicate. Both paths still need a
  // finite value in every bin and neither changes real calibration eligibility.
  const eligible = requiresForecastWitness
    ? eligibleForForecastComparison(reportedView, binding)
      && hasTimelyForecastWitness(row, request.preferenceSnapshot.snapshotAt)
    : expectedCalibrationEligibility(reportedView, binding);
  if (!eligible || !REQUIRED_REPORT_METRICS.every(metric => Number.isFinite(payload.calibration_features[metric]))) {
    exclusions.ineligible++;
    return null;
  }
  // Only this hash/schema/origin/binding-qualified original may supply these
  // existing reported fields. This is internal input, not a new report policy,
  // effort band, observed trip-quality claim or persistent winner format.
  const reportedTrip = Object.freeze({ result: payload.result, huntMode: payload.hunt_mode,
    searchMinutes: payload.search_minutes, searchCoverage: payload.search_coverage });
  return { payload, id, reportedTrip };
}
