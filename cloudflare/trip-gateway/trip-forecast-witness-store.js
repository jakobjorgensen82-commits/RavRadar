import {
  assertStoredExternalTripContract, canonicalJson, sha256Hex,
} from '../../supabase/functions/_shared/trip-storage.js';
import { TRIP_FORECAST_ID } from '../../supabase/functions/_shared/trip-forecast-witness-contract.js';

const HASH = /^[a-f0-9]{64}$/;
const USER = /^usr_v1_[A-Za-z0-9_-]{43}$/;
const MAX_CANDIDATE_AGE_SECONDS = 120;
const FORECAST_FIELDS = Object.freeze([
  'schema_version', 'observation_origin', 'hunt_mode', 'actual_zone_id', 'actual_coastal_part_id',
  'forecast_zone_id', 'forecast_coastal_part_id', 'forecast_snapshot_id', 'forecast_issued_at',
  'forecast_valid_at', 'forecast_captured_at', 'data_quality_flags', 'rav_score', 'calibration_features',
]);

function validIdentity(body) {
  return [body.client_observation_id, body.trip_id, body.owner_subject].every(value => typeof value === 'string')
    && TRIP_FORECAST_ID.test(body.client_observation_id) && TRIP_FORECAST_ID.test(body.trip_id)
    && USER.test(body.owner_subject);
}

export function assertTripForecastWitnessLookup(body) {
  if (Object.keys(body).length !== 3 || !validIdentity(body)) {
    throw new Error('TRIP_FORECAST_WITNESS_INVALID');
  }
}

export function assertTripForecastWitnessRequest(body) {
  if (Object.keys(body).length !== 5 || !validIdentity(body)
    || typeof body.payload_sha256 !== 'string'
    || !HASH.test(body.payload_sha256)) throw new Error('TRIP_FORECAST_WITNESS_INVALID');

  const witness = body.witness;
  if (!witness || typeof witness !== 'object' || Array.isArray(witness)
    || Object.keys(witness).length !== 3 || witness.schemaVersion !== 1
    || typeof witness.manifestSha256 !== 'string' || typeof witness.hourSha256 !== 'string'
    || !HASH.test(witness.manifestSha256 ?? '') || !HASH.test(witness.hourSha256 ?? '')) {
    throw new Error('TRIP_FORECAST_WITNESS_INVALID');
  }
}

const FRESH_LIVE_TRIP = `client_observation_id = ? and trip_id = ? and owner_subject = ?
       and owner_kind = 'user' and source = 'live' and forecast_witness is null
       and created_at between strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${MAX_CANDIDATE_AGE_SECONDS} seconds')
                          and strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       and json_extract(payload_json, '$.schema_version') = 3
       and json_extract(payload_json, '$.observation_origin') = 'self-reported'
       and not exists (select 1 from trip_owner_erasure_tombstones where owner_subject = ?)`;

export async function readTripForecastCandidate(database, { client_observation_id, trip_id, owner_subject }) {
  const reply = await database.prepare(
    `select payload_json, payload_sha256, submitted_at from trip_observations where ${FRESH_LIVE_TRIP}`,
  ).bind(client_observation_id, trip_id, owner_subject, owner_subject).all();
  if (reply?.success !== true || !Array.isArray(reply.results) || reply.results.length > 1) {
    throw new Error('TRIP_FORECAST_WITNESS_READ_FAILED');
  }
  const [row] = reply.results;
  if (!row) return null;
  const payload = JSON.parse(row.payload_json);
  assertStoredExternalTripContract(payload);
  const { submitted_at, ...hashed } = payload;
  if (payload.client_observation_id !== client_observation_id || payload.trip_id !== trip_id
    || payload.actual_zone_id !== payload.forecast_zone_id
    || payload.actual_coastal_part_id !== payload.forecast_coastal_part_id
    || typeof submitted_at !== 'string' || !Number.isFinite(Date.parse(submitted_at))
    || submitted_at !== row.submitted_at || await sha256Hex(canonicalJson(hashed)) !== row.payload_sha256) return null;
  const forecast = Object.fromEntries(FORECAST_FIELDS
    .filter(key => Object.hasOwn(payload, key)).map(key => [key, payload[key]]));
  return { payload: forecast, payload_sha256: row.payload_sha256 };
}

export async function storeTripForecastWitness(database, {
  client_observation_id, trip_id, owner_subject, payload_sha256, witness,
}) {
  // This only updates the exact live row admitted by the normal trip writer.
  // Expected zero-row outcomes include deletion and an already bound receipt.
  const result = await database.prepare(
    `update trip_observations
       set forecast_witness = json_object(
         'schemaVersion', 1, 'manifestSha256', ?, 'hourSha256', ?,
         'verifiedAt', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       )
     where ${FRESH_LIVE_TRIP} and payload_sha256 = ?`
  ).bind(witness.manifestSha256, witness.hourSha256, client_observation_id, trip_id,
    owner_subject, owner_subject, payload_sha256).run();
  if (result?.success !== true || ![0, 1].includes(result.meta?.changes)) {
    throw new Error('TRIP_FORECAST_WITNESS_WRITE_FAILED');
  }
  return result.meta.changes === 1;
}
