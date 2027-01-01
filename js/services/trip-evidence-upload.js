import { assertTripEvidencePrivacy } from './trip-evidence-contract.js?v=4.0.606';
import { listPendingTripEvidence, loadActiveTripEvidence, markTripEvidenceSubmitted, readPriorPendingTripEvidence, tripEvidenceObservationColumns } from './trip-evidence-store.js?v=4.0.606&trip-owner=20261129&trip-midpoint=20270101';

import { assertAuthIdentitySettled, authIdentityEpoch, currentSession, requireFreshSession } from './auth-service.js?v=4.0.606&auth-tabs=20261129';
import { getLocalObservations, getTripsMissingOutbox, reserveTripEvidenceUpload, submitTripEvidenceObservation } from './observation-service.js?v=4.0.606&trip-owner=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101';

function sameUploadedTripValue(left, right) {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object'
    || Array.isArray(left) !== Array.isArray(right)) return false;
  if (Array.isArray(left) && left.length !== right.length) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length
    && keys.every(key => Object.hasOwn(right, key) && sameUploadedTripValue(left[key], right[key]));
}

function exactRemoteTripReceipt(receipt, payload, ownerId) {
  const row = receipt?.row;
  return receipt?.stored === 'remote' && row && typeof row === 'object' && !Array.isArray(row)
    && typeof row.id === 'string' && row.id.length > 0
    && (row.user_id || null) === ownerId
    && Object.keys(payload).every(key => Object.hasOwn(row, key) && sameUploadedTripValue(row[key], payload[key]));
}

export function currentTripDraftIdentity() {
  assertAuthIdentitySettled();
  const session = currentSession();
  const ownerId = session?.user?.id || null;
  if (session?.access_token && ownerId === null) {
    throw new Error('Kontoen er ikke klar endnu. Prøv igen, når kontoen er indlæst.');
  }
  return { ownerId, epoch: authIdentityEpoch() };
}

export function requireSameTripDraftIdentity(expected) {
  const actual = currentTripDraftIdentity();
  if (expected.ownerId !== actual.ownerId || expected.epoch !== actual.epoch) {
    throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
  }
  return actual;
}

export async function uploadPendingTripEvidence({ persist, storage = null } = {}) {
  if (typeof persist !== 'function') throw new Error('Databasefunktionen mangler.');
  assertAuthIdentitySettled();
  const epoch = authIdentityEpoch();
  const queued = listPendingTripEvidence(storage);
  // An older queue entry can only retry a previously attributed observation.
  // Presence alone is insufficient: the observation service checks the full payload.
  const existingOwners = queued.some(evidence => evidence && !Object.hasOwn(evidence, 'localDraftOwnerId'))
    && persist === submitTripEvidenceObservation
    ? new Map(getLocalObservations().map(row => [row.trip_id, row.user_id ?? null]))
    : new Map();
  const candidates = queued.filter(evidence => evidence?.tripId
    && (Object.hasOwn(evidence, 'localDraftOwnerId') || existingOwners.has(evidence.tripId)));

  // The old blind reader can still use its v2 bytes. The new page only
  // retries a previously saved, explicitly owned row whose outbox write failed.
  const priorQueue = persist === submitTripEvidenceObservation ? readPriorPendingTripEvidence(storage) : [];
  const priorOwners = priorQueue.length
    ? new Map(getTripsMissingOutbox().map(row => [row.trip_id, row.user_id]))
    : new Map();
  const queuedIds = new Set(queued.map(evidence => evidence?.tripId));
  const priorCandidates = new Map();
  for (const evidence of priorQueue) {
    const id = evidence?.tripId;
    if (id && priorOwners.has(id) && !queuedIds.has(id)) {
      priorCandidates.set(id, priorCandidates.has(id) ? null : evidence);
    }
  }
  const priorRetries = new Set([...priorCandidates.values()].filter(Boolean));
  candidates.push(...priorRetries);
  const result = { attempted: 0, submitted: 0, failed: 0, failures: [], confirmedTripIds: [] };
  if (!candidates.length) return result;

  const session = currentSession();
  const ownerUnknown = Boolean(session?.access_token && !session?.user?.id);
  const matchesOwner = (evidence, ownerId) => priorRetries.has(evidence)
    ? priorOwners.get(evidence.tripId) === ownerId
    : evidence.localDraftOwnerId === ownerId
      || (!Object.hasOwn(evidence, 'localDraftOwnerId') && existingOwners.get(evidence.tripId) === ownerId);
  const reserved = ownerUnknown ? candidates : candidates.filter(evidence => matchesOwner(evidence, session?.user?.id ?? null));
  const release = reserveTripEvidenceUpload(reserved);
  try {
    if (ownerUnknown) await requireFreshSession();
    const identity = currentTripDraftIdentity();
    if (identity.epoch !== epoch) throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
    const activeTripId = loadActiveTripEvidence(storage, identity.ownerId)?.tripId;
    const pending = reserved.filter(evidence => evidence.tripId !== activeTripId && matchesOwner(evidence, identity.ownerId));
    result.attempted = pending.length;
    for (const evidence of pending) {
      const tripId = String(evidence?.tripId || 'unknown');
      try {
        const payload = tripEvidenceObservationColumns(evidence);
        assertTripEvidencePrivacy(payload);
        requireSameTripDraftIdentity(identity);
        const prior = priorRetries.has(evidence);
        const receipt = await persist(payload, {
          conflictTarget: 'trip_id',
          expectedOwnerId: identity.ownerId,
          requireExistingOwner: prior || !Object.hasOwn(evidence, 'localDraftOwnerId')
        });
        if (receipt?.stored === 'pending' || receipt?.stored === 'local') {
          throw new Error('Turen er gemt på enheden og afventer afsendelse.');
        }
        requireSameTripDraftIdentity(identity);
        const confirmed = exactRemoteTripReceipt(receipt, payload, identity.ownerId);
        if ((prior || !markTripEvidenceSubmitted(tripId, storage, evidence))
          && !(persist === submitTripEvidenceObservation && confirmed)) {
          throw new Error('Den bekræftede tur fandtes ikke længere i den lokale kø.');
        }
        result.submitted += 1;
        if (confirmed) result.confirmedTripIds.push(tripId);
      } catch (error) {
        result.failed += 1;
        result.failures.push({ tripId, message: String(error?.message || error) });
      }
    }

    return result;
  } finally { release(); }
}
