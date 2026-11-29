import { openTripEvidenceDialog } from '../ui/trip-evidence-dialog.js?v=4.0.603&trip-test=20261125&trip-hour=20261129';
import { t } from '../i18n.js?v=4.0.603';
import {
  beginTripEvidence,
  discardActiveTripEvidence,
  finishTripEvidence,
  loadActiveTripEvidence,
  listPendingTripEvidence,
  markTripEvidenceStopped
} from './trip-evidence-store.js?v=4.0.603&trip-owner=20261129';
import { currentTripDraftIdentity, requireSameTripDraftIdentity, uploadPendingTripEvidence } from './trip-evidence-upload.js?v=4.0.603&trip-owner=20261129';

export function createTripEvidenceController({ storage = null, openDialog = openTripEvidenceDialog, persist = null } = {}) {
  if (typeof openDialog !== 'function') throw new Error('Turformularen mangler.');

  let flushPromise;
  const flush = () => {
    if (typeof persist !== 'function') throw new Error('Databasefunktionen mangler.');
    flushPromise ??= uploadPendingTripEvidence({ persist, storage }).finally(() => { flushPromise = null; });
    return flushPromise;
  };

  const showCompletion = async ({ zones, coastalParts } = {}) => {
    const identity = currentTripDraftIdentity();
    const active = loadActiveTripEvidence(storage, identity.ownerId);
    if (!active?.stoppedAt) throw new Error('Turen skal stoppes, før den kan besvares.');
    const activeSnapshot = JSON.stringify(active);
    const searchMinutes = Math.max(1, Math.round((Date.parse(active.stoppedAt) - Date.parse(active.startedAt)) / 60000));
    const answer = await openDialog({
      searchMinutes,
      mode: active.mode,
      forecastZoneId: active.forecastZoneId,
      forecastCoastalPartId: active.forecastCoastalPartId,
      zones,
      coastalParts
    });
    requireSameTripDraftIdentity(identity);
    if (!answer) return { status: 'deferred', tripId: active.tripId };
    if (JSON.stringify(loadActiveTripEvidence(storage, identity.ownerId)) !== activeSnapshot) {
      throw new Error(t('trip.status.failed'));
    }
    if (answer.action === 'discard') {
      discardActiveTripEvidence(storage, identity.ownerId);
      return { status: 'discarded', tripId: active.tripId };
    }

    const evidence = finishTripEvidence(answer, storage, identity.ownerId);
    if (typeof persist !== 'function') {
      return { status: 'queued', tripId: evidence.tripId, calibrationEligible: evidence.calibrationEligible, answer: { found: evidence.found, grams: evidence.grams, zoneId: evidence.zoneId, observedDate: evidence.observedAt.slice(0, 10) } };
    }
    if (flushPromise) await flushPromise;
    const sameIdentity = () => {
      try { requireSameTripDraftIdentity(identity); return true; } catch { return false; }
    };
    const upload = sameIdentity() ? await flush() : { submitted: 0, failed: 0, failures: [] };
    const submitted = sameIdentity()
      && !upload.failures.some(item => item.tripId === evidence.tripId)
      && !listPendingTripEvidence(storage).some(trip => trip.tripId === evidence.tripId);
    return {
      status: submitted ? 'submitted' : 'queued',
      tripId: evidence.tripId,
      calibrationEligible: evidence.calibrationEligible,
      answer: { found: evidence.found, grams: evidence.grams, zoneId: evidence.zoneId, observedDate: evidence.observedAt.slice(0, 10) },
      submitted: upload.submitted,
      failed: upload.failed
    };
  };

  return Object.freeze({
    captureIdentity: currentTripDraftIdentity,
    start(input, identity = currentTripDraftIdentity()) {
      requireSameTripDraftIdentity(identity);
      return beginTripEvidence(input, storage, identity.ownerId);
    },
    async stop({ endedAt, zones, coastalParts } = {}) {
      const { ownerId } = currentTripDraftIdentity();
      markTripEvidenceStopped(endedAt, storage, ownerId);
      return showCompletion({ zones, coastalParts });
    },
    resume(options = {}) {
      return showCompletion(options);
    },
    flush,
    active() {
      let identity;
      try { identity = currentTripDraftIdentity(); } catch { return null; }
      return loadActiveTripEvidence(storage, identity.ownerId);
    }
  });
}
