import { assertNoSensitiveTripData, CALIBRATION_FEATURE_FIELD_NAMES } from './calibration-eligibility.js?v=4.0.603';
import { LEGACY_TRIP_EVIDENCE_SCHEMA_VERSION, TRIP_EVIDENCE_SCHEMA_VERSION } from './trip-evidence-contract.js?v=4.0.603';

const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const MAX_EXPORT_BYTES = 20 * 1024 * 1024;
const COMPLETED_EVIDENCE_FIELDS = [
  'schemaVersion', 'tripId', 'tripStartedAt', 'tripEndedAt', 'observedAt',
  'searchMinutes', 'searchCoverage', 'mode', 'zoneId', 'coastalPartId',
  'forecastZoneId', 'forecastCoastalPartId', 'calibrationEligible', 'dataQualityFlags',
  'found', 'grams', 'forecastSnapshotId', 'forecastIssuedAt', 'forecastValidAt',
  'forecastCapturedAt', 'observationOrigin',
];
const TEXT_LIST_FIELDS = new Set(['dataQualityFlags', 'historyReasonCodes', 'reasonCodes']);

function exportFields(source, names) {
  const entries = [];
  for (const name of names) {
    if (!Object.hasOwn(source, name)) continue;
    const value = source[name];
    const valid = TEXT_LIST_FIELDS.has(name)
      ? Array.isArray(value) && value.every(item => typeof item === 'string')
      : value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);
    if (!valid) throw new Error('TRIP_EXPORT_LOCAL_INVALID');
    entries.push([name, value]);
  }
  return Object.fromEntries(entries);
}

function exportCompletedEvidence(queued) {
  const started = Date.parse(queued.tripStartedAt), ended = Date.parse(queued.tripEndedAt);
  if (typeof queued.tripId !== 'string' || !UUID.test(queued.tripId)
    || ![LEGACY_TRIP_EVIDENCE_SCHEMA_VERSION, TRIP_EVIDENCE_SCHEMA_VERSION].includes(queued.schemaVersion)
    || !Number.isFinite(started) || !Number.isFinite(ended) || ended <= started
    || typeof queued.found !== 'boolean'
    || !queued.calibrationFeatures || Array.isArray(queued.calibrationFeatures)
    || typeof queued.calibrationFeatures !== 'object') throw new Error('TRIP_EXPORT_LOCAL_INVALID');
  // Keep the historical values as saved. Upload's current-model eligibility
  // checks do not determine whether an older completed trip belongs in a file.
  const evidence = {
    ...exportFields(queued, COMPLETED_EVIDENCE_FIELDS),
    calibrationFeatures: exportFields(queued.calibrationFeatures, CALIBRATION_FEATURE_FIELD_NAMES),
  };
  assertNoSensitiveTripData(evidence);
  return structuredClone(evidence);
}

// Uses the normal authenticated service seam. No network, identity lookup,
// storage write, deletion or download occurs inside this collector.
export async function collectOwnTripExport({
  userId, assertOwner, readPage, readLocal, readPending, readQueuedEvidence = () => [], now = () => new Date(),
}) {
  if (!userId || typeof assertOwner !== 'function') throw new Error('TRIP_EXPORT_OWNER_REQUIRED');
  const rows = [], identities = new Set(), cursors = new Set();
  const encoder = new TextEncoder();
  let cursor = null, snapshotAt = null, bytes = 0, complete = false;
  for (let page = 0; page < 1000; page += 1) {
    await assertOwner();
    const result = await readPage(cursor);
    await assertOwner();
    if (!result || Object.keys(result).sort().join(',') !== 'next_cursor,rows,snapshot_at'
      || !Array.isArray(result.rows) || result.rows.length > 200
      || typeof result.snapshot_at !== 'string' || !Number.isFinite(Date.parse(result.snapshot_at))
      || new Date(result.snapshot_at).toISOString() !== result.snapshot_at
      || !(result.next_cursor === null || (typeof result.next_cursor === 'string' && result.next_cursor.length <= 512))
      || (result.next_cursor !== null && result.rows.length !== 200)) throw new Error('TRIP_EXPORT_INVALID');
    snapshotAt ??= result.snapshot_at;
    if (snapshotAt !== result.snapshot_at) throw new Error('TRIP_EXPORT_SNAPSHOT_CHANGED');
    for (const row of result.rows) {
      const id = row?.client_observation_id;
      if (!UUID.test(String(id || '')) || identities.has(id)
        || (rows.length && rows.at(-1).client_observation_id >= id)
        || Object.hasOwn(row, 'user_id') || Object.hasOwn(row, 'anonymous_id') || Object.hasOwn(row, 'owner_subject')) {
        throw new Error('TRIP_EXPORT_INVALID');
      }
      bytes += encoder.encode(JSON.stringify(row)).byteLength;
      if (bytes > MAX_EXPORT_BYTES) throw new Error('TRIP_EXPORT_TOO_LARGE');
      identities.add(id);
      rows.push(structuredClone(row));
    }
    if (result.next_cursor === null) { complete = true; break; }
    if (cursors.has(result.next_cursor)) throw new Error('TRIP_EXPORT_CURSOR_REPEATED');
    cursors.add(result.next_cursor);
    cursor = result.next_cursor;
  }
  // Limits always fail: never save a truncated file with a success label.
  if (!complete) throw new Error('TRIP_EXPORT_TOO_LARGE');
  await assertOwner();
  // An uploader persists the observation before clearing the completion queue.
  // Read the queue first so a different tab cannot move a trip past both reads.
  const queuedEvidence = readQueuedEvidence();
  const deviceRows = readLocal(), pendingRows = readPending();
  if (![queuedEvidence, deviceRows, pendingRows].every(Array.isArray)) throw new Error('TRIP_EXPORT_LOCAL_INVALID');
  const own = list => structuredClone(list.filter(row => row?.user_id === userId));
  const deviceTrips = own(deviceRows);
  const pendingTrips = own(pendingRows);
  const representedTrips = new Set([rows, deviceTrips, pendingTrips]
    .flatMap(list => list.map(row => row.trip_id || row.client_observation_id || row.id)));
  const additionalEvidence = new Map();
  for (const queued of queuedEvidence) {
    if (queued?.localDraftOwnerId !== userId || !Object.hasOwn(queued, 'localDraftOwnerId')
      || representedTrips.has(queued.tripId)) continue;
    const evidence = exportCompletedEvidence(queued);
    const previous = additionalEvidence.get(evidence.tripId);
    if (previous && JSON.stringify(previous) !== JSON.stringify(evidence)) throw new Error('TRIP_EXPORT_LOCAL_INVALID');
    additionalEvidence.set(evidence.tripId, evidence);
  }
  const result = {
    format: 'ravradar-own-trips-v1', exported_at: now().toISOString(), snapshot_at: snapshotAt,
    scope: 'stored-trip-payloads-and-this-device',
    stored_trips: rows, device_trips: deviceTrips, pending_trips: pendingTrips,
    pending_trip_evidence: [...additionalEvidence.values()],
  };
  if (encoder.encode(JSON.stringify(result)).byteLength > MAX_EXPORT_BYTES) throw new Error('TRIP_EXPORT_TOO_LARGE');
  await assertOwner();
  return result;
}
