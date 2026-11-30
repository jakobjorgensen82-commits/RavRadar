import { assertRavScoreVerifiedEvidenceTrust } from '../../../js/core/ravscore-evidence-trust-contract.js';
import { assertPublicDeliveryDocument } from '../../../js/core/public-delivery-contract.js';
import {
  RAVSCORE_PUBLIC_RUNTIME_MODE_EMERGENCY,
  sameRavScoreModelBinding,
  selectPublicRuntimeAvailability,
} from '../../../js/core/ravscore-public-runtime-contract.js';
import {
  deliverySourceSha256,
  inspectPublicDeliveryTransport,
  publicDeliveryTransportEntries,
} from '../../../js/services/public-delivery-transport-binding.js';
import { calibrationFeatureBinding, sameCalibrationModelBinding } from '../../../js/services/calibration-eligibility.js';
import { decodePublicJsonTransport } from '../../../js/services/public-json-transport.js';
import { PUBLIC_EMERGENCY_LAST_COMPLETE_QUALITY_FLAG } from '../../../js/services/trip-evidence-contract.js';

const PUBLIC_ROOT = new URL('https://ravradar.dk/data/live/');
const MAX_MANIFEST_BYTES = 512 * 1024;
const LOOKUP_TIMEOUT_MS = 8_000;

async function sha256(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function readPublicJson(fetchImpl, path, signal, maximumBytes) {
  const response = await fetchImpl(new URL(path, PUBLIC_ROOT), { signal, redirect: 'error' });
  if (!response.ok || !response.body) throw new Error('TRIP_FORECAST_READ_FAILED');

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBytes) throw new Error('TRIP_FORECAST_BYTES_INVALID');
      chunks.push(value);
    }
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function parseJson(bytes) {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

function matchesForecast(payload, document, availability) {
  const part = document.coastalParts.parts[payload.forecast_coastal_part_id];
  if (part?.zoneId !== payload.forecast_zone_id || part.current?.time !== availability.selectedReferenceAt) {
    return false;
  }

  assertRavScoreVerifiedEvidenceTrust(part.ravScoreEvidenceTrust, 'Trip forecast coastal part');
  const score = part.current[payload.hunt_mode];
  const weather = part.current.weather;
  const reported = payload.calibration_features;
  if (!weather || !score || !reported
    || !sameRavScoreModelBinding(score.modelBinding, availability.modelBinding)
    || !sameCalibrationModelBinding(calibrationFeatureBinding(reported), availability.modelBinding)
    || !Number.isFinite(score.score)
    || score.score !== payload.rav_score
    || score.score !== reported.totalScore
    || score.scoreQuality !== reported.scoreQuality
    || score.scoreSemantics !== reported.scoreSemantics
    || score.historyCoverageHours !== reported.historyCoverageHours
    || score.calibrationEligible !== reported.scoreCalibrationEligible
    || score.conservativeTailResetApplied !== reported.conservativeTailResetApplied) return false;

  // Bind the four fields used by the anonymous report to the published local
  // forecast in the same units as the normal public trip adapter.
  return [
    [reported.windSpeedMs, weather.windSpeedMps],
    [reported.waveHeightM, weather.waveHeightM],
    [reported.currentSpeedMs, weather.currentSpeedMps],
    [reported.waterLevelTrendM3h, weather.waterLevelTrendCm3h * 0.01],
  ].every(([value, expected]) => Number.isFinite(value) && value === expected)
    && Number.isFinite(weather.waterLevelTrendCm3h);
}

// The caller supplies a previously admitted, authenticated trip. A match
// binds its reported weather to an exact published dataset; it says nothing
// about where the user went, the result of the trip or its statistical eligibility.
export async function readTripForecastWitness(payload, { fetchImpl = fetch } = {}) {
  if (payload.schema_version !== 3 || payload.observation_origin !== 'self-reported'
    || !['waders', 'beach'].includes(payload.hunt_mode)
    || !Array.isArray(payload.data_quality_flags)
    || !payload.forecast_zone_id || !payload.forecast_coastal_part_id
    || payload.forecast_zone_id !== payload.actual_zone_id
    || payload.forecast_coastal_part_id !== payload.actual_coastal_part_id) return null;

  const captured = Date.parse(payload.forecast_captured_at);
  const issued = Date.parse(payload.forecast_issued_at);
  const valid = Date.parse(payload.forecast_valid_at);
  if (![captured, issued, valid].every(Number.isFinite) || captured > Date.now()) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const manifestBytes = await readPublicJson(fetchImpl, 'manifest.json', controller.signal, MAX_MANIFEST_BYTES);
    const manifest = parseJson(manifestBytes);
    if (manifest?.schemaVersion !== 4 || manifest.datasetId !== payload.forecast_snapshot_id
      || Date.parse(manifest.productionReferenceAt) !== issued
      || Date.parse(manifest.generatedAt) > captured) return null;

    const availability = selectPublicRuntimeAvailability(manifest, { now: captured });
    if (Date.parse(availability.selectedReferenceAt) !== valid
      || payload.data_quality_flags.includes(PUBLIC_EMERGENCY_LAST_COMPLETE_QUALITY_FLAG)
        !== (availability.mode === RAVSCORE_PUBLIC_RUNTIME_MODE_EMERGENCY)) return null;
    const entry = publicDeliveryTransportEntries(manifest)
      .find(item => item.kind === 'hour' && item.key === availability.selectedReferenceAt);
    if (!entry) return null;

    const bytes = await readPublicJson(fetchImpl, entry.path, controller.signal, entry.bytes);
    if (bytes.byteLength !== entry.bytes || await sha256(bytes) !== entry.sha256) {
      throw new Error('TRIP_FORECAST_FILE_BINDING_INVALID');
    }
    const outer = parseJson(bytes);
    inspectPublicDeliveryTransport(outer, entry, true);
    const { value: document } = await decodePublicJsonTransport(outer, {
      maxDecodedBytes: entry.rawBytes ?? entry.bytes,
      maxCompressedBytes: entry.bytes,
    });
    assertPublicDeliveryDocument(document, manifest, entry);
    assertRavScoreVerifiedEvidenceTrust(document.ravScoreEvidenceTrust, 'Trip forecast hour');
    assertRavScoreVerifiedEvidenceTrust(document.coastalParts.evidenceTrust, 'Trip forecast parts');
    controller.signal.throwIfAborted();
    if (!matchesForecast(payload, document, availability)) return null;
    const manifestSha256 = await sha256(manifestBytes);
    controller.signal.throwIfAborted();
    return Object.freeze({
      schemaVersion: 1,
      manifestSha256,
      hourSha256: deliverySourceSha256(entry),
    });
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}
