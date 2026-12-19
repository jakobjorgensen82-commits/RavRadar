import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { privateRuntimeBundleContentSha256 } from '../private-production-runtime-bundle.mjs';
import {
  mergeLiveCurrentPilotIntoRecord,
  operationalLiveCurrentClosureEnabled,
} from './live-current-pilot.mjs';
import { verifiedIntegratedPartHourly } from './ravscore-production-adapters.mjs';
import { ravScoreSamplingContextKey } from './ravscore-sampling-context.mjs';

const HOUR_MS = 3_600_000;
const HISTORY_HOURS = 48;
const PILOT_PATH = 'data/live/current-pilot-history.json';
const PILOT_MAX_BYTES = 768 * 1024 * 1024;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

async function readBoundedRegularFile(file, maxBytes) {
  const stat = await fs.lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxBytes
    || await fs.realpath(file) !== file) {
    throw new Error('RETAINED_OPEN_METEO_HISTORY_FILE_INVALID');
  }
  const bytes = await fs.readFile(file);
  if (bytes.length !== stat.size) throw new Error('RETAINED_OPEN_METEO_HISTORY_FILE_CHANGED');
  return bytes;
}

// Called after the ordinary updater has authenticated the predecessor B/S.
// Recheck the immutable manifest against the restored pointer's descriptor,
// then authenticate the one payload needed here. Never use the overwritten
// working current pilot, an unsealed donor, or a new provider request.
export async function readRetainedOpenMeteoCurrentHistory({
  targetReferenceAt, registry, previousConditionsProof,
  privateRoot = process.env.RAVRADAR_PRIVATE_RUNTIME_ROOT,
  bundlePath = process.env.RAVRADAR_PRIVATE_RUNTIME_BUNDLE,
  runnerTemp = process.env.RUNNER_TEMP,
}) {
  if (!path.isAbsolute(privateRoot ?? '') || !path.isAbsolute(bundlePath ?? '')
    || path.dirname(bundlePath) !== privateRoot || !path.isAbsolute(runnerTemp ?? '')) {
    throw new Error('RETAINED_OPEN_METEO_HISTORY_BUNDLE_PATH_INVALID');
  }
  const descriptorPath = path.join(runnerTemp, 'private-runtime-current-source.json');
  const manifestPath = path.join(bundlePath, 'manifest.json');
  const descriptorBytes = await readBoundedRegularFile(descriptorPath, 2 * 1024 * 1024);
  const manifestBytes = await readBoundedRegularFile(manifestPath, 2 * 1024 * 1024);
  const descriptor = JSON.parse(descriptorBytes);
  const manifest = JSON.parse(manifestBytes);
  if (privateRuntimeBundleContentSha256(manifest) !== descriptor.bundleContentSha256
    || manifest.bundleContentSha256 !== descriptor.bundleContentSha256
    || manifest.productionReferenceAt !== descriptor.productionReferenceAt
    || manifest.datasetId !== descriptor.datasetId) {
    throw new Error('RETAINED_OPEN_METEO_HISTORY_BUNDLE_INVALID');
  }
  const previousReferenceAt = manifest.productionReferenceAt;
  const conditions = manifest.files.filter(row => row.id === 'full-conditions'
    && row.relativePath === 'data/live/conditions.json');
  // The working baseline was read once before provider I/O. Only use its
  // captured calibration metadata if its exact original bytes match B.
  const authenticated = conditions.length === 1
    && conditions[0].sha256 === previousConditionsProof?.sha256
    && previousConditionsProof.referenceAt === previousReferenceAt;
  const priorCalibration = authenticated ? previousConditionsProof.calibration : null;
  const result = {
    history: new Map(), previousReferenceAt,
    previousCalibration: priorCalibration == null ? null
      : assertOpenMeteoHistoryCalibration(priorCalibration, previousReferenceAt),
  };
  if (Date.parse(previousReferenceAt) >= Date.parse(targetReferenceAt)) return result;
  const files = manifest.files.filter(row => row.id === 'current-pilot-history'
    && row.relativePath === PILOT_PATH);
  if (files.length === 0) return result; // Older B may have no admitted pilot.
  if (files.length !== 1) throw new Error('RETAINED_OPEN_METEO_HISTORY_FILE_DESCRIPTOR_INVALID');
  const bytes = await readBoundedRegularFile(
    path.join(bundlePath, 'payload', ...PILOT_PATH.split('/')), PILOT_MAX_BYTES,
  );
  if (files[0].bytes !== bytes.length || files[0].sha256 !== sha256(bytes)
    || !(await readBoundedRegularFile(descriptorPath, 2 * 1024 * 1024)).equals(descriptorBytes)
    || !(await readBoundedRegularFile(manifestPath, 2 * 1024 * 1024)).equals(manifestBytes)) {
    throw new Error('RETAINED_OPEN_METEO_HISTORY_FILE_CHANGED');
  }
  result.history = retainedOpenMeteoCurrentHistory({
    previousPilot: JSON.parse(bytes), previousReferenceAt,
    targetReferenceAt, registry,
  });
  return result;
}

// The original operational proof belongs to its original target. Only elapsed
// exact timestamps are reusable; the current closure still owns H0..H117.
export function retainedOpenMeteoCurrentHistory({
  previousPilot, previousReferenceAt, targetReferenceAt, registry,
}) {
  const result = new Map();
  const targetMs = Date.parse(targetReferenceAt);
  const previousMs = Date.parse(previousReferenceAt);
  if (!Number.isFinite(targetMs) || targetMs % HOUR_MS !== 0
    || !Number.isFinite(previousMs) || previousMs >= targetMs
    || Date.parse(previousPilot?.operationalClosure?.productionReferenceAt) !== previousMs
    || !Array.isArray(previousPilot.entries)) return result;

  const timesByPart = new Map();
  for (const entry of previousPilot.entries) {
    const timeMs = Date.parse(entry.validTime);
    if (entry.classification !== 'OPEN_METEO_COMBINED_CURRENT'
      || timeMs < Math.max(previousMs, targetMs - HISTORY_HOURS * HOUR_MS)
      || timeMs >= targetMs) continue;
    const times = timesByPart.get(entry.partId) ?? new Set();
    times.add(new Date(timeMs).toISOString());
    timesByPart.set(entry.partId, times);
  }
  // If the elapsed window contains no candidates, no old proof/index is needed.
  if (!timesByPart.size || !operationalLiveCurrentClosureEnabled(previousPilot)) return result;
  for (const [zoneId, parts] of Object.entries(registry.zones)) {
    for (const registeredPart of parts) {
      const times = timesByPart.get(registeredPart.partId);
      if (!times) continue;
      const part = { ...registeredPart, zoneId };
      const record = {
        point: part.waterPoint,
        hourly: [...times].sort().map(time => ({ time })),
      };
      const merged = mergeLiveCurrentPilotIntoRecord(record, part, previousPilot);
      const rows = verifiedIntegratedPartHourly(
        merged, null, `PART::${part.partId}`, part,
      ).filter(row => row.currentProvenance?.status === 'verified'
        && row.currentProvenance.provider === 'open-meteo'
        && row.currentProvenance.calibrationEligible === false);
      if (rows.length) result.set(part.partId, rows);
    }
  }
  return result;
}

// Native DMI, Copernicus, regional current and already verified state-only
// holds continue to win. Add the previous exact Open-Meteo vector only when
// both existing priority-projected records leave the historical hour empty.
export function appendRetainedOpenMeteoCurrentHistory({
  recoverySources, rows = [], part, startAt, targetReferenceAt,
}) {
  const occupiedTimes = new Set();
  for (const source of recoverySources) {
    for (const row of source.record?.hourly ?? []) {
      if (row.currentProvenance?.status === 'verified' || row.currentStateOnlyHold) {
        occupiedTimes.add(Date.parse(row.time));
      }
      if (row.currentStateOnlyHold?.sourceValidTime) {
        occupiedTimes.add(Date.parse(row.currentStateOnlyHold.sourceValidTime));
      }
    }
  }
  const retainedRows = rows.filter(row => Date.parse(row.time) >= Date.parse(startAt)
    && Date.parse(row.time) < Date.parse(targetReferenceAt)
    && !occupiedTimes.has(Date.parse(row.time)));
  if (retainedRows.length) {
    recoverySources.push({
      source: 'retained-open-meteo-current-history',
      record: { point: part.waterPoint, hourly: retainedRows },
    });
  }
  return retainedRows.map(row => row.time);
}

const HISTORY_MS = HISTORY_HOURS * HOUR_MS;
const CALIBRATION_HISTORY_KIND = 'PRIVATE_OPEN_METEO_CURRENT_HISTORY_CALIBRATION';
const canonicalHour = value => typeof value === 'string'
  && Number.isFinite(Date.parse(value)) && Date.parse(value) % HOUR_MS === 0
  && new Date(Date.parse(value)).toISOString() === value;

export function assertOpenMeteoHistoryCalibration(document, referenceAt) {
  if (document?.schemaVersion !== 1 || document.kind !== CALIBRATION_HISTORY_KIND
    || document.referenceAt !== new Date(Date.parse(referenceAt)).toISOString()
    || !canonicalHour(document.referenceAt)
    || (document.legacyUnknownUntil !== null && (!canonicalHour(document.legacyUnknownUntil)
      || Date.parse(document.legacyUnknownUntil) > Date.parse(document.referenceAt) + HISTORY_MS))
    || !document.parts || typeof document.parts !== 'object' || Array.isArray(document.parts)) {
    throw new Error('OPEN_METEO_HISTORY_CALIBRATION_DOCUMENT_INVALID');
  }
  for (const entry of Object.values(document.parts)) {
    if (typeof entry?.samplingContextKey !== 'string'
      || !canonicalHour(entry.lastOpenMeteoAt)
      || Date.parse(entry.lastOpenMeteoAt) > Date.parse(document.referenceAt)
      || Date.parse(entry.lastOpenMeteoAt) <= Date.parse(document.referenceAt) - HISTORY_MS) {
      throw new Error('OPEN_METEO_HISTORY_CALIBRATION_ENTRY_INVALID');
    }
  }
  return document;
}

// Until the first legacy 48-hour window has rolled off, older numeric
// continuation evidence lacks a source identity. Keep calibration closed on
// that unknown interval, while ordinary forecast scoring remains available.
export function createOpenMeteoHistoryCalibration({
  previousDocument, previousReferenceAt, targetReferenceAt,
}) {
  const referenceAt = new Date(Date.parse(targetReferenceAt)).toISOString();
  const previous = previousDocument == null ? null
    : assertOpenMeteoHistoryCalibration(previousDocument, previousReferenceAt);
  const legacyUntil = previous === null
    ? Date.parse(previousReferenceAt ?? targetReferenceAt) + HISTORY_MS
    : Date.parse(previous.legacyUnknownUntil);
  return {
    schemaVersion: 1, kind: CALIBRATION_HISTORY_KIND, referenceAt,
    legacyUnknownUntil: legacyUntil > Date.parse(referenceAt)
      ? new Date(legacyUntil).toISOString() : null,
    parts: {},
  };
}

function isOpenMeteoCurrent(weather) {
  return weather?.currentProvenance?.status === 'verified'
    && weather.currentProvenance.provider === 'open-meteo'
    && weather.currentProvenance.calibrationEligible === false;
}

export function openMeteoHistoryCalibrationLocked(document, part, time) {
  if (!document) return false; // Existing sealed, pre-policy artifacts remain readable.
  const selectedAt = Date.parse(time);
  const entry = document.parts[part.partId];
  if (entry && entry.samplingContextKey !== ravScoreSamplingContextKey(part)) {
    throw new Error('OPEN_METEO_HISTORY_CALIBRATION_SAMPLING_MISMATCH');
  }
  return selectedAt < Date.parse(document.legacyUnknownUntil)
    || (entry && selectedAt >= Date.parse(entry.lastOpenMeteoAt)
      && selectedAt < Date.parse(entry.lastOpenMeteoAt) + HISTORY_MS) === true;
}

// Eligibility is an additional ceiling on the existing scores, never a
// change of any numeric state or weight. Persist only the latest elapsed
// Open-Meteo hour per sampling context inside the protected conditions.
export function applyOpenMeteoHistoryCalibration({
  document, previousDocument, part, scores, retainedTimes = [],
  previousPilotRows = [], reusePreviousState = true,
}) {
  const partId = part.partId;
  const contextKey = ravScoreSamplingContextKey(part);
  const prior = reusePreviousState ? previousDocument?.parts?.[partId] : null;
  const priorAt = prior?.samplingContextKey === contextKey
    ? Date.parse(prior.lastOpenMeteoAt) : Number.NEGATIVE_INFINITY;
  const targetMs = Date.parse(document.referenceAt);
  const previousRef = Date.parse(previousDocument?.referenceAt);
  const oldH0 = reusePreviousState && previousPilotRows.some(row => Date.parse(row.time) === previousRef)
    ? previousRef : Number.NEGATIVE_INFINITY;
  let latest = Math.max(priorAt, oldH0,
    ...retainedTimes.map(time => Date.parse(time)));

  for (const score of scores) {
    const timeMs = Date.parse(score.time);
    if (isOpenMeteoCurrent(score.weather)) latest = timeMs;
    if (timeMs === targetMs && latest > targetMs - HISTORY_MS && latest <= targetMs) {
      document.parts[partId] = {
        samplingContextKey: contextKey, lastOpenMeteoAt: new Date(latest).toISOString(),
      };
    }
    if (timeMs < Date.parse(document.legacyUnknownUntil)
      || (latest <= timeMs && timeMs < latest + HISTORY_MS)) {
      for (const mode of Object.values(score.ravScoreModel.modes)) {
        mode.calibrationEligible = false;
      }
    }
  }
}
