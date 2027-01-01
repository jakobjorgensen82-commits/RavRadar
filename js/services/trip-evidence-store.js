import {
  LEGACY_TRIP_EVIDENCE_SCHEMA_VERSION,
  TRIP_EVIDENCE_SCHEMA_VERSION,
  completeTripEvidence,
  createTripStartRecord,
  migrateLegacyUnattestedTripEvidence,
  migrateLegacyUnattestedTripStart,
  toObservationTripColumns
} from './trip-evidence-contract.js?v=4.0.606';

// ISO timestamps have millisecond resolution. Keep the exact original draft
// in local storage and use the nearest representable interval for transport.
// This also recovers pre-existing drafts that could never reach the server.
export function tripEvidenceObservationColumns(evidence) {
  if (evidence?.schemaVersion === TRIP_EVIDENCE_SCHEMA_VERSION) {
    const start = Date.parse(evidence.tripStartedAt);
    const end = Date.parse(evidence.tripEndedAt);
    const duration = end - start;
    if (Number.isSafeInteger(duration) && duration > 0 && duration < 24 * 60 * 60_000
      && duration % 2 === 1
      && evidence.tripStartedAt === new Date(start).toISOString()
      && evidence.tripEndedAt === new Date(end).toISOString()
      && evidence.observedAt === new Date(start + duration / 2).toISOString()
      && evidence.searchMinutes === Math.max(1, Math.round(duration / 60_000))) {
      // Normal browser dates are positive. Choose the adjacent even interval
      // whose midpoint is already recorded; a 1 ms trip needs the next end.
      const adjustedEnd = 2 * Date.parse(evidence.observedAt) - start;
      const transportEnd = adjustedEnd > start ? adjustedEnd : start + 2;
      return toObservationTripColumns({
        ...evidence,
        tripEndedAt: new Date(transportEnd).toISOString(),
        observedAt: new Date(start + (transportEnd - start) / 2).toISOString()
      });
    }
  }
  return toObservationTripColumns(evidence);
}

// An already open older page still reads and writes the v2 keys.
const ACTIVE_KEY = 'ravradar-trip-evidence-v3-active';
const PENDING_KEY = 'ravradar-trip-evidence-v3-pending';
const PRIOR_PENDING_KEY = 'ravradar-trip-evidence-v2-pending';

function resolveStorage(storage) {
  const resolved = storage || globalThis.localStorage;
  if (!resolved?.getItem || !resolved?.setItem || !resolved?.removeItem) {
    throw new Error('Lokal lagring er ikke tilgængelig.');
  }
  return resolved;
}

function readJson(storage, key, fallback) {
  const raw = storage.getItem(key);
  if (raw == null || raw === '') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Lokale turdata i ${key} kan ikke læses sikkert.`);
  }
}

export function loadActiveTripEvidence(storage = null, expectedOwnerId) {
  const target = resolveStorage(storage);
  const active = readJson(target, ACTIVE_KEY, null);
  if (active == null || (expectedOwnerId !== undefined && active.localDraftOwnerId !== expectedOwnerId)) return null;
  if (![LEGACY_TRIP_EVIDENCE_SCHEMA_VERSION, TRIP_EVIDENCE_SCHEMA_VERSION]
    .includes(active.schemaVersion)) {
    throw new Error('Den aktive tur bruger en ukendt dataversion.');
  }
  const migrated = migrateLegacyUnattestedTripStart(active);
  if (migrated !== active) target.setItem(ACTIVE_KEY, JSON.stringify(migrated));
  return migrated;
}

export function listPendingTripEvidence(storage = null) {
  const target = resolveStorage(storage);
  const pending = readJson(target, PENDING_KEY, []);
  if (!Array.isArray(pending)) throw new Error('Den lokale turkø har ugyldigt format.');
  const migrated = pending.map(migrateLegacyUnattestedTripEvidence);
  if (migrated.some((record, index) => record !== pending[index])) {
    target.setItem(PENDING_KEY, JSON.stringify(migrated));
  }
  return migrated;
}

export function readPriorPendingTripEvidence(storage = null) {
  try {
    const pending = readJson(resolveStorage(storage), PRIOR_PENDING_KEY, []);
    return Array.isArray(pending) ? pending : [];
  } catch { return []; }
}

export function readTripEvidenceStartConflict(storage, ownerId) {
  const active = readJson(resolveStorage(storage), ACTIVE_KEY, null);
  if (!active || active.localDraftOwnerId === ownerId) return null;
  if (active.localDraftOwnerId === null) return 'anonymous-draft';
  if (typeof active.localDraftOwnerId === 'string' && active.localDraftOwnerId) return 'other-account-draft';
  return 'unknown-owner-draft';
}

export function beginTripEvidence(input, storage = null, ownerId) {
  const target = resolveStorage(storage);
  const active = readJson(target, ACTIVE_KEY, null);
  const start = createTripStartRecord(input);
  const record = ownerId === undefined ? start : { ...start, localDraftOwnerId: ownerId };
  if (active) throw new Error('Der er allerede en aktiv eller uafsluttet ravtur på enheden.');
  target.setItem(ACTIVE_KEY, JSON.stringify(record));
  return record;
}

export function markTripEvidenceStopped(endedAt, storage = null, expectedOwnerId) {
  const target = resolveStorage(storage);
  const active = loadActiveTripEvidence(target, expectedOwnerId);
  if (!active) throw new Error('Der er ingen aktiv ravtur at stoppe.');
  const startedTime = Date.parse(active.startedAt);
  const endedTime = Date.parse(String(endedAt || ''));
  if (!Number.isFinite(endedTime) || endedTime <= startedTime) throw new Error('Sluttid skal ligge efter starttid.');
  if (endedTime - startedTime > 24 * 60 * 60000) throw new Error('En søgetur kan højst vare 24 timer.');
  const stopped = { ...active, stoppedAt: new Date(endedTime).toISOString() };
  target.setItem(ACTIVE_KEY, JSON.stringify(stopped));
  return stopped;
}

function sameTripEvidenceValue(left, right) {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object'
    || Array.isArray(left) !== Array.isArray(right)) return false;
  if (Array.isArray(left) && left.length !== right.length) return false;
  const fields = Object.keys(left);
  return fields.length === Object.keys(right).length
    && fields.every(key => Object.hasOwn(right, key) && sameTripEvidenceValue(left[key], right[key]));
}

export function finishTripEvidence(completion, storage = null, expectedOwnerId) {
  const target = resolveStorage(storage);
  const active = loadActiveTripEvidence(target, expectedOwnerId);
  if (!active) throw new Error('Der er ingen aktiv ravtur at afslutte.');
  const completed = completeTripEvidence(active, {
    ...completion,
    endedAt: active.stoppedAt || completion?.endedAt
  });
  const evidence = Object.hasOwn(active, 'localDraftOwnerId')
    ? { ...completed, localDraftOwnerId: active.localDraftOwnerId }
    : completed;
  const pending = listPendingTripEvidence(target);
  const existing = pending.filter(item => item?.tripId === evidence.tripId);
  if (existing.length) {
    if (!existing.every(item => sameTripEvidenceValue(item, evidence))) {
      throw new Error('Den gemte tur er ændret og kan ikke afsluttes som samme tur.');
    }
    // Completion was already saved before an interrupted active cleanup.
    // Keep the original queue bytes and retry only that remaining cleanup.
    target.setItem(ACTIVE_KEY, 'null');
    return existing[0];
  }
  const next = [...pending, evidence];

  // Skriv først den komplette tur. Hvis browserens lager er fuldt, bevares
  // den aktive tur, så brugerens data ikke forsvinder ved en halv operation.
  target.setItem(PENDING_KEY, JSON.stringify(next));
  target.setItem(ACTIVE_KEY, 'null');
  return evidence;
}

export function discardActiveTripEvidence(storage = null, expectedOwnerId) {
  const target = resolveStorage(storage);
  const active = loadActiveTripEvidence(target, expectedOwnerId);
  if (!active) throw new Error('Der er ingen aktiv ravtur at afslutte.');
  // Keep an explicit empty value: an absent key admits an older backup on startup.
  target.setItem(ACTIVE_KEY, 'null');
  return { tripId: active.tripId };
}

export function markTripEvidenceSubmitted(tripId, storage = null, expectedEvidence = null) {
  const target = resolveStorage(storage);
  const normalized = String(tripId || '').trim();
  if (!normalized) throw new Error('Tur-id mangler.');
  const pending = listPendingTripEvidence(target);
  if (expectedEvidence && (expectedEvidence.tripId !== normalized
    || pending.some(item => item?.tripId === normalized && !sameTripEvidenceValue(item, expectedEvidence)))) {
    throw new Error('Den gemte tur er ændret og kan ikke markeres som sendt.');
  }
  const next = pending.filter(item => item?.tripId !== normalized);
  if (next.length === pending.length) return false;
  target.setItem(PENDING_KEY, JSON.stringify(next));
  return true;
}

export const tripEvidenceStorageKeys = Object.freeze({ active: ACTIVE_KEY, pending: PENDING_KEY });
