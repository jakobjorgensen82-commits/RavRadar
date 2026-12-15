import { displayNationalRankingScore } from '../core/zone-ranking.js?v=4.0.606';
import { forecastDateKeyInTimeZone } from '../core/forecast-calendar.js?v=4.0.606';
import { arrowInputs, assertMapHour, landingKind, plainMapHourEntries, readMapHour } from './plain-map-hour.js?v=4.0.606&map=plain-map-v3-20261104';
import { scoreRating } from '../core/score-presentation.js?v=4.0.606';
import { assertPublicDeliveryTransportIdentity, inspectPublicDeliveryTransport, publicDeliveryTransportEntries }
  from './public-delivery-transport-binding.js?v=4.0.606&map=plain-map-v3-20261104';
import { PUBLIC_JSON_ENVELOPE_KIND, decodePublicJsonTransport } from './public-json-transport.js?v=4.0.606&transport=public-json-bridge-20261103';
import { assertForecastShareDescriptor, assertForecastShareZoneProjection, forecastShareZoneProjectionSelection,
  FORECAST_SHARE_DESCRIPTOR_PATH, FORECAST_SHARE_INDEX_MAX_BYTES, FORECAST_SHARE_ZONE_MAX_BYTES,
  assertForecastShareTrustedZone } from './forecast-share-projection.js?v=4.0.606';
import {FORECAST_SHARE_TRUST_PATH, assertForecastShareTrustIndex} from './forecast-share-trust-index.js?v=4.0.606';
import { normalizeZoneRegistry } from './zone-registry.js?v=4.0.606';
import { exactForecastShareSelection } from './forecast-share-contract.js?v=4.0.606&ui=forecast-share-20261024&share=custom-domain-20261102';
import { exactMapZoneScore } from './map-forecast-view.js?v=4.0.606';
import { publicDeliveryEntries, assertPublicDeliveryDocument, publicDeliveryGeneration,
  reuseVerifiedPublicHour, refreshVerifiedPublicGeneration, createBoundedPublicMemory } from '../core/public-delivery-contract.js?v=4.0.606';
import {
  RAVSCORE_CALIBRATION_ELIGIBLE,
  RAVSCORE_CURRENT_SUPPLY_POLICY,
  assertRavScoreModelBinding,
  ravScoreModelBinding,
} from '../core/ravscore-model-contract.js?v=4.0.606';
import {
  RAVSCORE_PUBLIC_COASTAL_PART_COUNT,
  RAVSCORE_PUBLIC_DETAILS_KIND,
  RAVSCORE_PUBLIC_FORECAST_HOURS,
  RAVSCORE_PUBLIC_RUNTIME_MODE_EMERGENCY,
  RAVSCORE_PUBLIC_STARTUP_KIND,
  RAVSCORE_PUBLIC_ZONE_COUNT,
  assertIntegratedPublicScoreAvailability,
  assertIntegratedPublicScoreResult,
  assertPublicScoreAvailability,
  buildPublicScoreAvailability,
  buildIntegratedPublicScoreAvailability,
  assertPublicRuntimeEnvelope,
  assertPublicRuntimeManifest,
  canonicalPublicRuntimeJson,
  publicRuntimeDocumentBody,
  ravScorePublicHorizonValidUntil,
  selectPublicRuntimeAvailability,
  sameRavScoreModelBinding,
} from '../core/ravscore-public-runtime-contract.js?v=4.0.606';
import {
  assertExactPublicRavScoreProfile,
} from '../core/ravscore-public-profile-contract.js?v=4.0.606';
import {
  assertRavScoreVerifiedEvidenceTrust,
} from '../core/ravscore-evidence-trust-contract.js?v=4.0.606';
import {
  assertPublicWeatherSourceAge,
} from '../core/ravscore-public-weather-source-age.js?v=4.0.606';

export { createForecastSnapshotReference } from './trip-evidence-contract.js?v=4.0.606';

const DEFAULT_PUBLIC_CONDITIONS_URL = './data/live/public-conditions.json';
const DEFAULT_PUBLIC_DETAILS_URL = './data/live/public-condition-details.json';
const MANIFEST_URL = './data/live/manifest.json';
// Store detail rows out of the critical mobile startup path. A monolithic
// emergency payload above this limit can make iOS Safari terminate the page
// before the verified map shell becomes usable.
const MAX_EMERGENCY_STARTUP_DETAILS_BYTES = 8 * 1024 * 1024;
const SHA256_PATTERN = /^[a-f0-9]{64}$/i;
const SCORE_QUALITIES = Object.freeze(['FULL_HISTORY', 'HISTORY_INCOMPLETE', 'UNAVAILABLE']);
const HISTORY_REASON_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,127}$/;
const HISTORY_COVERAGE_HOURS = RAVSCORE_CURRENT_SUPPLY_POLICY.windowHours;
const SCORE_BOUND_FIELDS = Object.freeze([
  'lower','upper','modelUncertaintyPoints','rawLower','rawUpper',
]);
const memory = createBoundedPublicMemory();
const inFlight = new Map();
let initialManifestRequest;
let initialZonesRequest;

const sha256Text = text => sha256Bytes(new TextEncoder().encode(text));
async function sha256Bytes(bytes) {
  if (!globalThis.crypto?.subtle) throw new Error('Browseren kan ikke kontrollere runtime-pakkens SHA-256-hash.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function utf8Bytes(text) {
  return new TextEncoder().encode(text).byteLength;
}

async function decodeVerifiedPublicJson(value, integrityRequired, deliveryKind = null) {
  if (value?.kind === PUBLIC_JSON_ENVELOPE_KIND && !integrityRequired) {
    throw new Error('PUBLIC_JSON_TRANSPORT_REQUIRES_OUTER_INTEGRITY');
  }
  if (value?.kind === PUBLIC_JSON_ENVELOPE_KIND && deliveryKind !== 'hour' && deliveryKind !== 'zone') {
    throw new Error('PUBLIC_JSON_TRANSPORT_REQUIRES_DELIVERY_ENTRY');
  }
  return decodePublicJsonTransport(value);
}

async function fetchJson(url, {
  ttlMs = 0,
  cache = 'default',
  expectedSha256 = null,
  expectedBytes = null,
  timeoutMs = 0,
  publicDeliveryKind = null,
  publicDeliveryEntry = null,
  strictPlainDelivery = false,
} = {}) {
  const deliveryKind = publicDeliveryKind === 'hour' || publicDeliveryKind === 'zone' ? publicDeliveryKind : null;
  const integrityRequired = expectedSha256 !== null || expectedBytes !== null;
  const expected = integrityRequired ? String(expectedSha256).toLowerCase() : null;
  if (integrityRequired) {
    if (!SHA256_PATTERN.test(expected)) throw new Error(`${url}: manifestet mangler en gyldig SHA-256-hash.`);
    if (!Number.isSafeInteger(expectedBytes) || expectedBytes < 1) {
      throw new Error(`${url}: manifestet mangler et gyldigt byteantal.`);
    }
  }
  const cached = memory.get(url);
  if (cached && Date.now() - cached.at < ttlMs) {
    if (integrityRequired && (cached.sha256 !== expected || (cached.transportBytes ?? cached.bytes) !== expectedBytes)) {
      throw new Error(`${url}: den cachede fil matcher ikke det aktuelle manifest.`);
    }
    if (cached.transportKind) {
      if (!integrityRequired) throw new Error('PUBLIC_JSON_TRANSPORT_REQUIRES_OUTER_INTEGRITY');
      if (cached.transportKind !== deliveryKind) throw new Error('PUBLIC_JSON_TRANSPORT_REQUIRES_DELIVERY_ENTRY');
    }
    if (publicDeliveryEntry) assertPublicDeliveryTransportIdentity(cached.transportIdentity, publicDeliveryEntry, strictPlainDelivery);
    return cached.value;
  }
  const rawIdentity = publicDeliveryEntry?.rawSha256 ? `${publicDeliveryEntry.rawSha256}|${publicDeliveryEntry.rawBytes}` : '';
  const requestKey = `${url}|${expected}|${expectedBytes}|${deliveryKind ?? 'PLAIN'}|${rawIdentity}|${strictPlainDelivery}`;
  if (inFlight.has(requestKey)) return inFlight.get(requestKey);
  const pending = (async () => {
  const controller = timeoutMs > 0 ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
  const response = await fetch(url, { cache, ...(controller ? { signal: controller.signal } : {}) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  let value;
  let actualSha256 = null;
  let actualBytes = null;
  if (integrityRequired) {
    const outer = publicDeliveryEntry?.rawSha256
      ? await readExactDeliveryResponse(response, expectedBytes, 'PUBLIC_COLD_HOURS') : null;
    if (!outer && typeof response.text !== 'function') throw new Error(`${url}: svaret kan ikke hashkontrolleres.`);
    const text = outer ? new TextDecoder('utf-8', { fatal: true }).decode(outer) : await response.text();
    actualBytes = outer?.byteLength ?? utf8Bytes(text);
    if (actualBytes !== expectedBytes) throw new Error(`${url}: byteantallet matcher ikke manifestet.`);
    actualSha256 = outer ? await sha256Bytes(outer) : await sha256Text(text);
    if (actualSha256 !== expected) throw new Error(`${url}: indholdets SHA-256-hash matcher ikke manifestet.`);
    try { value = JSON.parse(text); }
    catch { throw new Error(`${url}: ugyldig JSON.`); }
  } else if (typeof response.text === 'function') {
    const text = await response.text();
    actualBytes = utf8Bytes(text);
    try { value = JSON.parse(text); }
    catch { throw new Error(`${url}: ugyldig JSON.`); }
  } else {
    value = await response.json();
  }
  // The manifest authenticates transport bytes; memory eviction charges the
  // decoded JSON bytes. Preserve both so verified cached envelopes stay valid.
  const integrityTransportBytes = actualBytes;
  const transportIdentity = publicDeliveryEntry ? inspectPublicDeliveryTransport(value, publicDeliveryEntry, strictPlainDelivery) : null;
  const decoded = await decodeVerifiedPublicJson(value, integrityRequired, deliveryKind);
  value = decoded.value;
  actualBytes = decoded.decodedBytes ?? actualBytes;
  if (ttlMs > 0) memory.remember(url, { at: Date.now(), value, sha256: actualSha256,
    bytes: actualBytes, transportBytes: integrityTransportBytes, transportKind: decoded.encoded ? deliveryKind : null, transportIdentity });
  return value;
  } finally { if (timer !== null) clearTimeout(timer); }
  })();
  inFlight.set(requestKey, pending);
  try { return await pending; } finally { if (inFlight.get(requestKey) === pending) inFlight.delete(requestKey); }
}

async function readExactDeliveryResponse(response, bytes, errorPrefix) {
  if (!response.body?.getReader) throw new Error(errorPrefix + '_RESPONSE');
  const reader = response.body.getReader();
  const payload = new Uint8Array(bytes);
  let offset = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array) || value.byteLength > bytes - offset) {
        await reader.cancel();
        throw new Error(errorPrefix + '_RESPONSE_SIZE');
      }
      payload.set(value, offset);
      offset += value.byteLength;
    }
  } finally { reader.releaseLock(); }
  if (offset !== bytes) throw new Error(errorPrefix + '_RESPONSE_SIZE');
  return payload;
}

function contentAddressedUrl(base, datasetId, sha256) {
  if (!datasetId) return base;
  const params = new URLSearchParams({ dataset: String(datasetId) });
  if (SHA256_PATTERN.test(String(sha256 || ''))) params.set('sha', String(sha256).toLowerCase());
  return `${base}?${params}`;
}

function publicConditionsUrl(manifest) {
  const path = String(manifest?.conditionsPath || DEFAULT_PUBLIC_CONDITIONS_URL)
    .replace(/^\.\//, './data/live/').replace('./data/live/data/live/', './data/live/');
  const base = path.startsWith('./data/') ? path : `./data/live/${path.replace(/^\.\//, '')}`;
  return contentAddressedUrl(base, manifest?.datasetId, manifest?.publicConditionsSha256);
}

function publicDetailsUrl(manifest) {
  const path = String(manifest?.conditionDetailsPath || DEFAULT_PUBLIC_DETAILS_URL)
    .replace(/^\.\//, './data/live/').replace('./data/live/data/live/', './data/live/');
  const base = path.startsWith('./data/') ? path : `./data/live/${path.replace(/^\.\//, '')}`;
  return contentAddressedUrl(base, manifest?.datasetId, manifest?.publicConditionDetailsSha256);
}

function coastalPartsUrl(manifest) {
  const path = String(manifest?.coastalPartsPath || '')
    .replace(/^\.\//, './data/live/').replace('./data/live/data/live/', './data/live/');
  const base = path.startsWith('./data/') ? path : `./data/live/${path.replace(/^\.\//, '')}`;
  // Both registries can stay identical while the forecast generation changes.
  // The actual manifest still supplies and checks the byte count and hash.
  return `${base}?registry-sha=${manifest.coastalPartsSha256.toLowerCase()}`;
}

function zoneRegistryUrl(manifest) {
  return `./data/zones.geojson?registry-sha=${manifest.zoneRegistrySha256.toLowerCase()}`;
}

function contentAddressedCache(url) {
  return /[?&]dataset=[^&]+/.test(url) && /[?&]sha=[a-f0-9]{64}(?:&|$)/i.test(url) ? 'force-cache' : 'no-store';
}

// Only this normal, privately owned frozen tuple is immutable by construction.
// Caller objects, frozen Proxies and accessors never select this identity.
const SHARE_LOCAL_MODEL_BINDING = ravScoreModelBinding();
function assertNestedModelBindings(value, expected, path = 'payload') {
  if (expected === SHARE_LOCAL_MODEL_BINDING) return assertShareNestedModelBindings(value, expected, path);
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNestedModelBindings(item, expected, `${path}[${index}]`));
    return true;
  }
  if (!value || typeof value !== 'object') return true;
  for (const [key, nested] of Object.entries(value)) {
    const nestedPath = `${path}.${key}`;
    if (key === 'modelBinding' || key === 'ravScoreModelBinding') {
      assertRavScoreModelBinding(nested, nestedPath);
      if (!sameRavScoreModelBinding(nested, expected)) {
        throw new Error(`${nestedPath} tilhører en anden RavScore-model eller bundle.`);
      }
    }
    assertNestedModelBindings(nested, expected, nestedPath);
  }
  return true;
}

function assertShareNestedModelBindings(value, expected, path = 'payload') {
  const localExpected = expected === SHARE_LOCAL_MODEL_BINDING;
  let localExpectedCompared = false;
  function visitNestedModelBindings(value, path) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      if (item && typeof item === 'object') visitNestedModelBindings(item, `${path}[${index}]`);
    });
    return true;
  }
  if (!value || typeof value !== 'object') return true;
  for (const key of Object.keys(value)) {
    const nested = value[key];
    const binding = key === 'modelBinding' || key === 'ravScoreModelBinding';
    const branch = nested && typeof nested === 'object';
    if (!binding && !branch) continue; // The original primitive arm returned without validation.
    const nestedPath = `${path}.${key}`;
    if (binding) {
      assertRavScoreModelBinding(nested, nestedPath);
      if (!localExpected || !localExpectedCompared) {
        if (!sameRavScoreModelBinding(nested, expected)) {
          throw new Error(`${nestedPath} tilhører en anden RavScore-model eller bundle.`);
        }
        localExpectedCompared = true;
      }
    }
    if (branch) visitNestedModelBindings(nested, nestedPath);
  }
  return true;
  }
  return visitNestedModelBindings(value, path);
}

function assertPublicVerifiedEvidenceTrust(document, label) {
  const root = assertRavScoreVerifiedEvidenceTrust(
    document?.ravScoreEvidenceTrust,
    `${label}.ravScoreEvidenceTrust`,
  );
  assertRavScoreVerifiedEvidenceTrust(
    document?.coastalParts?.evidenceTrust,
    `${label}.coastalParts.evidenceTrust`,
  );
  const parts = document?.coastalParts?.parts;
  if (!parts || typeof parts !== 'object' || Array.isArray(parts)) {
    throw new Error(`${label} mangler sin trust-bundne kystdelssamling.`);
  }
  for (const [partId, part] of Object.entries(parts)) {
    assertRavScoreVerifiedEvidenceTrust(
      part?.ravScoreEvidenceTrust,
      `${label}.coastalParts.parts.${partId}.ravScoreEvidenceTrust`,
    );
  }
  return root;
}

function assertManifestMetadata(manifest, deliveryManifest = null) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('Datamanifestet mangler.');
  if (manifest.schemaVersion !== 4 || manifest.complete !== true || !manifest.datasetId) {
    throw new Error('Datamanifestet har ikke den atomiske runtimekontrakt.');
  }
  let expectedValidUntil = null;
  try { expectedValidUntil = ravScorePublicHorizonValidUntil(manifest.productionReferenceAt); }
  catch { throw new Error('Datamanifestet mangler den eksakte fælles RavScore-horisont.'); }
  if (manifest.conditionsPath !== './public-conditions.json'
    || manifest.conditionDetailsPath !== './public-condition-details.json'
    || manifest.coastalPartsPath !== './coastal-parts-v2.json'
    || manifest.zoneRegistryPath !== './data/zones.geojson'
    || !SHA256_PATTERN.test(String(manifest.publicConditionsSha256 ?? ''))
    || !SHA256_PATTERN.test(String(manifest.publicConditionDetailsSha256 ?? ''))
    || !SHA256_PATTERN.test(String(manifest.coastalPartsSha256 ?? ''))
    || !SHA256_PATTERN.test(String(manifest.zoneRegistrySha256 ?? ''))
    || !Number.isSafeInteger(manifest.publicConditionsBytes)
    || manifest.publicConditionsBytes < 1
    || !Number.isSafeInteger(manifest.publicConditionDetailsBytes)
    || manifest.publicConditionDetailsBytes < 1
    || !Number.isSafeInteger(manifest.coastalPartsBytes)
    || manifest.coastalPartsBytes < 1
    || !Number.isSafeInteger(manifest.zoneRegistryBytes)
    || manifest.zoneRegistryBytes < 1
    || !Number.isSafeInteger(manifest.zoneRegistryFeatureCount)
    || manifest.zoneRegistryFeatureCount < manifest.zoneCount
    || !Number.isSafeInteger(manifest.zoneRegistryActiveCount)
    || manifest.zoneRegistryActiveCount < manifest.zoneCount
    || manifest.zoneRegistryActiveCount > manifest.zoneRegistryFeatureCount
    || manifest.zoneCount !== RAVSCORE_PUBLIC_ZONE_COUNT
    || manifest.coastalPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || manifest.validUntil !== expectedValidUntil
    || 'fullConditionsPath' in manifest
    || 'currentPilotHistoryPath' in manifest
    || 'recoveryFallback' in manifest
    || 'emergencyFallback' in manifest) {
    throw new Error('Datamanifestet indeholder en usikker eller ufuldstændig offentlig filkontrakt.');
  }
  assertRavScoreModelBinding(manifest.ravScoreModelBinding, 'manifestets RavScore-modelbinding');
  assertRavScoreVerifiedEvidenceTrust(
    manifest.ravScoreEvidenceTrust,
    'manifestets RavScore-evidenstillid',
  );
  assertPublicWeatherSourceAge(manifest.weatherSourceAge, {
    productionReferenceAt: manifest.productionReferenceAt,
  });
  assertExactPublicRavScoreProfile(manifest.ravScoreProfile,
    manifest.ravScoreModelBinding, 'manifestets RavScore-scoreprofil');
  assertPublicScoreAvailability(manifest.ravScoreAvailability, {
    label: 'Manifestets scoretilgængelighed',
  });
  if (manifest.ravScoreAvailability.totalZoneCount !== manifest.zoneCount) {
    throw new Error('Manifestets scoretilgængelighed dækker ikke de samme 210 zoner.');
  }
  const runtime = manifest.ravScoreRuntime;
  if (deliveryManifest !== null) plainMapHourEntries(deliveryManifest, publicDeliveryTransportEntries(deliveryManifest));
  assertPublicRuntimeManifest(runtime, {
    modelBinding: manifest.ravScoreModelBinding,
    startup: {
      fileSha256: manifest.publicConditionsSha256,
      bytes: manifest.publicConditionsBytes,
    },
    details: {
      fileSha256: manifest.publicConditionDetailsSha256,
      bytes: manifest.publicConditionDetailsBytes,
    },
    label: 'Manifestets runtimebinding',
  });
  return manifest;
}

function assertManifest(manifest) { return assertManifestMetadata(manifest, manifest); }
// Full, unprojected source admission for the independent artifact producer and
// reader. It includes the ordinary transport/map inventories, not a flag.
export function assertPublicForecastShareSourceManifest(manifest) { return assertManifest(manifest); }

function assertZoneRegistryDocument(document, manifest) {
  const registry = normalizeZoneRegistry(document);
  if (document?.type !== 'FeatureCollection'
    || !registry.counts.registered
    || registry.duplicates.length
    || registry.all.some(feature => typeof feature?.properties?.id !== 'string'
      || !feature.properties.id)
    || registry.counts.registered !== manifest.zoneRegistryFeatureCount
    || registry.counts.active !== manifest.zoneRegistryActiveCount) {
    throw new Error('Zoneregisteret har en ugyldig eller ufuldstændig manifestbundet kontrakt.');
  }
  return registry;
}

function assertCoastalPartsDocument(document, manifest, zones) {
  if (!document || typeof document !== 'object' || Array.isArray(document)
    || document.schemaVersion !== 2
    || document.enabled !== true
    || !document.zones
    || typeof document.zones !== 'object'
    || Array.isArray(document.zones)) {
    throw new Error('Kystdelspakken har ikke den forventede offentlige kontrakt.');
  }
  if ('datasetId' in document && document.datasetId !== manifest.datasetId) {
    throw new Error('Kystdelspakken tilhører et andet datasæt end manifestet.');
  }
  if ('modelBinding' in document) {
    assertRavScoreModelBinding(document.modelBinding, 'kystdelspakkens RavScore-modelbinding');
    if (!sameRavScoreModelBinding(document.modelBinding, manifest.ravScoreModelBinding)) {
      throw new Error('Kystdelspakken tilhører en anden RavScore-model eller bundle.');
    }
  }
  assertNestedModelBindings(document, manifest.ravScoreModelBinding, 'Kystdelspakken');

  const activeZoneIds = (zones?.features || []).map(feature => feature?.properties?.id).filter(Boolean);
  const coastalZoneIds = Object.keys(document.zones);
  const rows = coastalZoneIds.flatMap(zoneId => {
    const value = document.zones[zoneId];
    if (!Array.isArray(value) || value.length < 1) {
      throw new Error(`Kystdelspakken har ingen gyldige dele for ${zoneId}.`);
    }
    return value.map(part => ({ zoneId, part }));
  });
  const partIds = rows.map(({ zoneId, part }) => {
    if (!part || typeof part !== 'object' || Array.isArray(part)
      || typeof part.partId !== 'string' || !part.partId
      || part.sourceZoneId !== zoneId) {
      throw new Error(`Kystdelspakken har en ugyldig del i ${zoneId}.`);
    }
    return part.partId;
  });
  if (new Set(activeZoneIds).size !== activeZoneIds.length
    || new Set(coastalZoneIds).size !== coastalZoneIds.length
    || new Set(partIds).size !== partIds.length) {
    throw new Error('Kystdelspakken eller zoneregisteret indeholder dublerede identiteter.');
  }
  if (activeZoneIds.length !== manifest.zoneCount
    || coastalZoneIds.length !== manifest.zoneCount
    || document.zoneCount !== manifest.zoneCount
    || rows.length !== manifest.coastalPartCount
    || document.partCount !== manifest.coastalPartCount
    || activeZoneIds.some(zoneId => !Object.hasOwn(document.zones, zoneId))
    || coastalZoneIds.some(zoneId => !activeZoneIds.includes(zoneId))) {
    throw new Error('Kystdelspakken, manifestet og det aktive zoneregister dækker ikke samme 210/673-datasæt.');
  }
  return document;
}

async function assertLoadedPayload(document, {
  kind,
  descriptor,
  datasetId,
  productionReferenceAt,
  weatherSourceAge,
  modelBinding,
  label,
}) {
  assertPublicRuntimeEnvelope(document, {
    kind,
    datasetId,
    productionReferenceAt,
    payloadBodySha256: descriptor.payloadBodySha256,
    modelBinding,
    label,
  });
  const actualBodySha256 = await sha256Text(canonicalPublicRuntimeJson(publicRuntimeDocumentBody(document)));
  if (actualBodySha256 !== document.ravScoreRuntime.payloadBodySha256) {
    throw new Error(`${label} har en ugyldig intern body-hash.`);
  }
  assertPublicWeatherSourceAge(document.weatherSourceAge, { productionReferenceAt });
  assertPublicWeatherSourceAge(weatherSourceAge, { productionReferenceAt });
  if (canonicalPublicRuntimeJson(document.weatherSourceAge)
      !== canonicalPublicRuntimeJson(weatherSourceAge)) {
    throw new Error(`${label} har en anden samlet kildealderbinding end manifestet.`);
  }
  assertNestedModelBindings(document, modelBinding, label);
  assertPublicVerifiedEvidenceTrust(document, label);
  const profile = document.coastalParts?.scoreProfile ?? null;
  if (profile) assertExactPublicRavScoreProfile(profile, modelBinding,
    `${label} coastalParts.scoreProfile`);
  const nestedBindings = [
    ['coastalParts.modelBinding', document.coastalParts?.modelBinding],
    ['nationalForecast.modelBinding', document.nationalForecast?.modelBinding],
  ];
  for (const [path, binding] of nestedBindings) {
    if (binding && !sameRavScoreModelBinding(binding, modelBinding)) {
      throw new Error(`${label} har en afvigende RavScore-modelbinding i ${path}.`);
    }
  }
  return true;
}

function exactPublicHorizonTimes(manifest) {
  const referenceMs = Date.parse(manifest.productionReferenceAt);
  return Array.from({ length: RAVSCORE_PUBLIC_FORECAST_HOURS }, (_, index) =>
    new Date(referenceMs + index * 3_600_000).toISOString());
}

function assertPublicScoreQuality(value, label, { ranked = false } = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || !SCORE_QUALITIES.includes(value.scoreQuality)
    || typeof value.calibrationEligible !== 'boolean') {
    throw new Error(label + ' mangler en gyldig maskinlæsbar scorekvalitet.');
  }
  if (ranked && value.scoreQuality === 'UNAVAILABLE') {
    throw new Error(label + ' kan ikke rangere en utilgængelig score.');
  }
  if (!ranked) {
    if (value.available !== true && value.available !== false) {
      throw new Error(label + ' mangler en eksplicit availability-status.');
    }
    if (value.available === true && value.scoreQuality === 'UNAVAILABLE') {
      throw new Error(label + ' markerer en tilgængelig score som utilgængelig.');
    }
    if (value.available === false && value.scoreQuality !== 'UNAVAILABLE') {
      throw new Error(label + ' mangler UNAVAILABLE-kvalitet.');
    }
  }
  if (value.scoreQuality === 'FULL_HISTORY') {
    if (RAVSCORE_CALIBRATION_ELIGIBLE !== true
      && value.calibrationEligible !== false) {
      throw new Error(label + ' har en forkert kalibreringsstatus for den aktive model.');
    }
  } else if (value.calibrationEligible !== false) {
    throw new Error(label + ' må ikke være kalibreringsberettiget.');
  }
  if (!Array.isArray(value.historyReasonCodes)
    || value.historyReasonCodes.some(code => typeof code !== 'string'
      || !HISTORY_REASON_CODE_PATTERN.test(code))
    || new Set(value.historyReasonCodes).size !== value.historyReasonCodes.length) {
    throw new Error(label + ' har ugyldige historikårsagskoder.');
  }
  if (value.scoreQuality === 'UNAVAILABLE') {
    if (ranked
      || value.historyCoverageHours !== null
      || value.historyReasonCodes.length !== 0
      || value.scoreSemantics !== null
      || value.conservativeTailResetApplied !== false
      || value.scoreBounds !== null) {
      throw new Error(label + ' må ikke kopiere historik eller scoresemantik uden en score.');
    }
    return true;
  }
  if (!Number.isFinite(value.historyCoverageHours)
    || value.historyCoverageHours < 0
    || value.historyCoverageHours > HISTORY_COVERAGE_HOURS) {
    throw new Error(label + ' mangler et gyldigt antal dækkede historiktimer.');
  }
  if (value.scoreQuality === 'HISTORY_INCOMPLETE' && value.historyReasonCodes.length === 0) {
    throw new Error(label + ' forklarer ikke den ufuldstændige historik.');
  }
  if (value.scoreQuality === 'HISTORY_INCOMPLETE'
    && RAVSCORE_CALIBRATION_ELIGIBLE !== true) {
    throw new Error(label + ' må ikke bruge den integrerede historikintervaltilstand i rollbackmodellen.');
  }
  if (value.scoreQuality === 'FULL_HISTORY'
    && (value.historyCoverageHours !== HISTORY_COVERAGE_HOURS
      || value.historyReasonCodes.length !== 0)) {
    throw new Error(label + ' har ikke et eksakt komplet historikvindue.');
  }
  if (value.scoreQuality === 'FULL_HISTORY'
    && (!['EXACT_POINT_SCORE', 'CONSERVATIVE_TAIL_RESET_POINT_SCORE']
      .includes(value.scoreSemantics)
      || typeof value.conservativeTailResetApplied !== 'boolean'
      || value.conservativeTailResetApplied
        !== (value.scoreSemantics === 'CONSERVATIVE_TAIL_RESET_POINT_SCORE'))) {
    throw new Error(label + ' har ugyldig point-score-semantik.');
  }
  if (value.scoreQuality === 'HISTORY_INCOMPLETE'
    && (value.scoreSemantics !== 'CONSERVATIVE_ENCLOSING_LOWER_BOUND'
      || typeof value.conservativeTailResetApplied !== 'boolean')) {
    throw new Error(label + ' har ugyldig konservativ intervalsemantik.');
  }
  const bounds=value.scoreBounds;
  if (!bounds || typeof bounds !== 'object' || Array.isArray(bounds)
    || JSON.stringify(Object.keys(bounds).sort())!==JSON.stringify([...SCORE_BOUND_FIELDS].sort())
    || !SCORE_BOUND_FIELDS.every(field=>Number.isFinite(bounds[field]))
    || bounds.lower<0||bounds.upper>100||bounds.lower>bounds.upper
    || bounds.rawLower<0||bounds.rawUpper>100||bounds.rawLower>bounds.rawUpper
    || Math.abs(bounds.modelUncertaintyPoints-(bounds.upper-bounds.lower))>1e-9
    || value.score!==bounds.lower) {
    throw new Error(label + ' har et ugyldigt RavScore-interval.');
  }
  if(value.scoreQuality==='FULL_HISTORY'
    &&(bounds.lower!==bounds.upper||bounds.rawLower!==bounds.rawUpper)) {
    throw new Error(label + ' har et ikke-sammenfaldende FULL_HISTORY-interval.');
  }
  if (!ranked && value.status === 'partial-zone'
    && (!Number.isSafeInteger(value.validPartCount) || value.validPartCount < 1
      || !Number.isSafeInteger(value.expectedPartCount)
      || value.validPartCount >= value.expectedPartCount
      || value.comparisonPartCount !== value.validPartCount
      || value.calibrationEligible !== false
      || value.winningPartUncertain !== true)) {
    throw new Error(label + ' har ugyldige metadata for delvis lokal dækning.');
  }
  if (!ranked) {
    if (typeof value.winningPartUncertain !== 'boolean'
      || !Number.isSafeInteger(value.possibleWinningPartCount)
      || value.possibleWinningPartCount < 1
      || !Array.isArray(value.possibleWinningParts)
      || value.possibleWinningParts.length !== value.possibleWinningPartCount) {
      throw new Error(label + ' har en ugyldig mulig-vinder-kontrakt.');
    }
    const ids=[];
    for (const part of value.possibleWinningParts) {
      const partBounds=part?.scoreBounds;
      if (!part || typeof part !== 'object' || Array.isArray(part)
        || JSON.stringify(Object.keys(part).sort())
          !== JSON.stringify(['name','partId','score','scoreBounds'].sort())
        || typeof part.partId !== 'string' || !part.partId
        || typeof part.name !== 'string' || !part.name
        || !Number.isFinite(part.score)
        || !partBounds || typeof partBounds !== 'object' || Array.isArray(partBounds)
        || JSON.stringify(Object.keys(partBounds).sort())
          !== JSON.stringify([...SCORE_BOUND_FIELDS].sort())
        || !SCORE_BOUND_FIELDS.every(field=>Number.isFinite(partBounds[field]))
        || part.score !== partBounds.lower
        || partBounds.lower < 0 || partBounds.upper > 100
        || partBounds.lower > partBounds.upper
        || partBounds.rawLower < 0 || partBounds.rawUpper > 100
        || partBounds.rawLower > partBounds.rawUpper
        || Math.abs(partBounds.modelUncertaintyPoints
          - (partBounds.upper-partBounds.lower)) > 1e-9
        || partBounds.upper < value.score) {
        throw new Error(label + ' har en ugyldig mulig-vinder-række.');
      }
      ids.push(part.partId);
    }
    if(new Set(ids).size!==ids.length
      || JSON.stringify(ids)!==JSON.stringify([...ids].sort())
      || !value.possibleWinningParts.some(part=>part.partId===value.winningPartId
        && part.score===value.score)
      || value.winningPartUncertain !== (value.status==='partial-zone'
        || (value.scoreQuality==='HISTORY_INCOMPLETE'
          && ids.some(partId=>partId!==value.winningPartId)))) {
      throw new Error(label + ' har en inkonsistent mulig-vinder-rækkefølge.');
    }
  }
  return true;
}

function assertScoreAvailabilityQuality(value, label) {
  return assertPublicScoreAvailability(value, { label });
}

function assertExactPublicRows(rows, expectedTimes, label, validateRow = null) {
  if (!Array.isArray(rows) || rows.length !== expectedTimes.length) {
    throw new Error(`${label} dækker ikke den eksakte RavScore-prognosehorisont.`);
  }
  rows.forEach((row, index) => {
    if (!row || row.time !== expectedTimes[index]) {
      throw new Error(`${label} har et hul, en dublet eller en forskudt RavScore-time.`);
    }
    if (validateRow) validateRow(row);
  });
}

function assertStartupCoverage(document, manifest) {
  const weatherZoneIds = Object.keys(document?.zones ?? {});
  const scoreZoneIds = Object.keys(document?.coastalParts?.zones ?? {});
  if (weatherZoneIds.length !== RAVSCORE_PUBLIC_ZONE_COUNT
    || scoreZoneIds.length !== RAVSCORE_PUBLIC_ZONE_COUNT
    || document?.coastalParts?.expectedPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || document?.coastalParts?.scoredPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || weatherZoneIds.some(zoneId => !Object.hasOwn(document.coastalParts.zones, zoneId))) {
    throw new Error('Startpakken er ikke den komplette manifestbundne 210/673-pakke.');
  }
  assertScoreAvailabilityQuality(
    document.coastalParts.scoreAvailability,
    'Startpakkens scoretilgængelighed',
  );
  assertPublicScoreAvailability(document.coastalParts.scoreAvailability, {
    zoneIds: scoreZoneIds,
    label: 'Startpakkens scoretilgængelighed',
  });
  if (canonicalPublicRuntimeJson(document.coastalParts.scoreAvailability)
      !== canonicalPublicRuntimeJson(manifest.ravScoreAvailability)) {
    throw new Error('Startpakken og manifestet har forskellig scoretilgængelighed.');
  }
  for (const zoneId of scoreZoneIds) {
    const rows = document.coastalParts.zones[zoneId]?.hourly;
    if (!Array.isArray(rows) || rows.length !== 1) {
      throw new Error('Startpakkens scorezone mangler sin aktuelle scoretime.');
    }
    for (const mode of ['waders', 'beach']) {
      const score = rows[0]?.[mode];
      if (document.coastalParts.scoreAvailability?.policy
          === 'integrated-model-local-fail-closed') {
        if (!score || (score.available === true
          ? typeof score.score !== 'number' || !Number.isFinite(score.score)
          : score.available !== false || score.score !== null)) {
          throw new Error('Startpakkens aktuelle score har ikke en gyldig lokal availability-status.');
        }
      } else if (score?.available !== true
        || typeof score.score !== 'number' || !Number.isFinite(score.score)) {
        throw new Error('Startpakkens aktuelle score er ikke numerisk tilgængelig.');
      }
      assertPublicScoreQuality(score, 'Startpakkens aktuelle score');
    }
  }
  for (const mode of ['waders', 'beach']) {
    const days = document?.nationalForecast?.modes?.[mode];
    if (!Array.isArray(days)) {
      throw new Error('Startpakkens nationale femdøgnsvisning mangler.');
    }
    for (const day of days) {
      for (const row of day?.rows ?? []) {
        if (typeof row?.score !== 'number' || !Number.isFinite(row.score)) {
          throw new Error('Startpakkens nationale rangliste indeholder en ikke-numerisk score.');
        }
        assertPublicScoreQuality(row, 'Startpakkens nationale ranglistescore', { ranked: true });
      }
    }
  }
  assertNestedModelBindings(document, manifest.ravScoreModelBinding, 'Startpakken');
  return true;
}

function assertDetailedCoverage(document, manifest) {
  const expectedTimes = exactPublicHorizonTimes(manifest);
  const weatherZones = document?.zones;
  const coastalParts = document?.coastalParts;
  const scoreZones = coastalParts?.zones;
  const weatherZoneIds = weatherZones && typeof weatherZones === 'object'
    && !Array.isArray(weatherZones) ? Object.keys(weatherZones) : [];
  const scoreZoneIds = scoreZones && typeof scoreZones === 'object'
    && !Array.isArray(scoreZones) ? Object.keys(scoreZones) : [];
  const partIds = coastalParts?.parts && typeof coastalParts.parts === 'object'
    && !Array.isArray(coastalParts.parts) ? Object.keys(coastalParts.parts) : [];
  if (weatherZoneIds.length !== RAVSCORE_PUBLIC_ZONE_COUNT
    || scoreZoneIds.length !== RAVSCORE_PUBLIC_ZONE_COUNT
    || partIds.length !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || coastalParts?.expectedPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || coastalParts?.scoredPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || weatherZoneIds.some(zoneId => !Object.hasOwn(scoreZones, zoneId))) {
    throw new Error('Detaljepakken er ikke den komplette manifestbundne 210/673-pakke.');
  }
  assertScoreAvailabilityQuality(
    coastalParts.scoreAvailability,
    'Detaljepakkens scoretilgængelighed',
  );
  assertPublicScoreAvailability(coastalParts.scoreAvailability, {
    zoneIds: scoreZoneIds,
    zones: scoreZones,
    label: 'Detaljepakkens scoretilgængelighed',
  });
  if (canonicalPublicRuntimeJson(coastalParts.scoreAvailability)
      !== canonicalPublicRuntimeJson(manifest.ravScoreAvailability)) {
    throw new Error('Detaljepakken og manifestet har forskellig scoretilgængelighed.');
  }
  let expectedPartCount = 0;
  let scoredPartCount = 0;
  for (const zoneId of weatherZoneIds) {
    assertExactPublicRows(
      weatherZones[zoneId]?.forecast?.hourly,
      expectedTimes,
      `Detaljepakkens vejrzone ${zoneId}`,
    );
    const scoreZone = scoreZones[zoneId];
    if (!Number.isSafeInteger(scoreZone?.expectedPartCount)
      || scoreZone.expectedPartCount < 1
      || scoreZone.scoredPartCount !== scoreZone.expectedPartCount) {
      throw new Error(`Detaljepakkens scorezone ${zoneId} har ufuldstændig kystdelsdækning.`);
    }
    expectedPartCount += scoreZone.expectedPartCount;
    scoredPartCount += scoreZone.scoredPartCount;
    assertExactPublicRows(scoreZone.hourly, expectedTimes,
      `Detaljepakkens scorezone ${zoneId}`, row => {
        for (const mode of ['waders', 'beach']) {
          assertPublicScoreQuality(row[mode], 'Detaljepakkens timebaserede score');
          if (coastalParts.scoreAvailability?.policy
              === 'integrated-model-local-fail-closed') {
            assertIntegratedPublicScoreResult(
              row[mode],
              `Detaljepakkens ${mode}-score`,
            );
          }
          if ((coastalParts.scoreAvailability?.policy
              !== 'integrated-model-local-fail-closed'
            && (row[mode]?.available !== true
              || typeof row[mode].score !== 'number'
              || !Number.isFinite(row[mode].score)))
            || !sameRavScoreModelBinding(row[mode]?.modelBinding, manifest.ravScoreModelBinding)) {
            throw new Error(`Detaljepakkens ${mode}-score mangler eller har forkert modelbinding.`);
          }
        }
      });
  }
  if (expectedPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT
    || scoredPartCount !== RAVSCORE_PUBLIC_COASTAL_PART_COUNT) {
    throw new Error('Detaljepakkens scorezoner lukker ikke den samlede 673-delskontrakt.');
  }
  return true;
}

function emergencyWeatherCurrent(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) {
    throw new Error('Nødpakken mangler den valgte vejrrække.');
  }
  const { time: _time, airTemperatureC: _airTemperatureC, ...current } = row;
  return current;
}

function projectCurrentHourConditions(startup, details, availability, manifest) {
  assertRavScoreVerifiedEvidenceTrust(
    manifest?.ravScoreEvidenceTrust,
    'Nøddriftsmanifestets RavScore-evidenstillid',
  );
  assertPublicVerifiedEvidenceTrust(startup, 'Nøddriftens startpakke');
  assertPublicVerifiedEvidenceTrust(details, 'Nøddriftens detaljepakke');
  const selectedReferenceAt = availability?.selectedReferenceAt;
  const expectedTimes = exactPublicHorizonTimes(manifest);
  const selectedIndex = expectedTimes.indexOf(selectedReferenceAt);
  if (selectedIndex < 0) {
    throw new Error('Nøddriftens valgte tidspunkt ligger ikke på den forseglede RavScore-akse.');
  }

  const zones = {};
  const scoreZones = {};
  const projectedParts = Object.fromEntries(Object.entries(details.coastalParts.parts).map(([partId, part]) => {
    const { current: _staleCurrent, flowPoints: _stalePoints, ...metadata } = part;
    if (part.current?.time === selectedReferenceAt) return [partId, part];
    return [partId, {
      ...metadata,
      current: {
        time: selectedReferenceAt,
        weather: null,
        waders: {
          available: false,
          score: null,
          scoreQuality: 'UNAVAILABLE',
          scoreBounds: null,
          calibrationEligible: false,
          scoreSemantics: null,
          conservativeTailResetApplied: false,
          historyCoverageHours: null,
          historyReasonCodes: [],
          emergencyUnavailable: true,
        },
        beach: {
          available: false,
          score: null,
          scoreQuality: 'UNAVAILABLE',
          scoreBounds: null,
          calibrationEligible: false,
          scoreSemantics: null,
          conservativeTailResetApplied: false,
          historyCoverageHours: null,
          historyReasonCodes: [],
          emergencyUnavailable: true,
        },
      },
    }];
  }));

  for (const zoneId of Object.keys(details.zones)) {
    const weatherRow = details.zones[zoneId].forecast.hourly[selectedIndex];
    const scoreZone = details.coastalParts.zones[zoneId];
    const scoreRow = scoreZone.hourly[selectedIndex];
    if (weatherRow?.time !== selectedReferenceAt || scoreRow?.time !== selectedReferenceAt) {
      throw new Error(`Nøddriftens vejr og RavScore er ikke samtidige for ${zoneId}.`);
    }
    zones[zoneId] = {
      ...startup.zones[zoneId],
      currentReferenceAt: selectedReferenceAt,
      current: emergencyWeatherCurrent(weatherRow),
      forecast: {
        ...details.zones[zoneId].forecast,
        hourly: details.zones[zoneId].forecast.hourly.slice(selectedIndex),
      },
    };
    scoreZones[zoneId] = {
      ...scoreZone,
      currentReferenceAt: selectedReferenceAt,
      hourly: scoreZone.hourly.slice(selectedIndex),
    };

    for (const mode of ['waders', 'beach']) {
      const score = scoreRow[mode];
      assertPublicScoreQuality(score, `Nøddriftens ${mode}-score`);
      if (score?.available === false) {
        assertIntegratedPublicScoreResult(score, `Nøddriftens ${mode}-score`);
        continue;
      }
      const winnerId = score?.winningPartId;
      if (typeof winnerId !== 'string' || !winnerId || !Object.hasOwn(projectedParts, winnerId)) {
        throw new Error(`Nøddriftens ${mode}-vinder mangler i den samme 673-dels-pakke.`);
      }
      if (!score.weather || typeof score.weather !== 'object' || Array.isArray(score.weather)) {
        throw new Error(`Nøddriftens ${mode}-vinder mangler sit eksakte lokale vejr.`);
      }
      const current = projectedParts[winnerId].current;
      const exactWeather = { ...score.weather, time: selectedReferenceAt };
      if (current.time !== selectedReferenceAt) {
        throw new Error('Nøddriften forsøgte at blande snapshots fra forskellige timer.');
      }
      if (current.weather !== null
        && canonicalPublicRuntimeJson(current.weather) !== canonicalPublicRuntimeJson(exactWeather)) {
        throw new Error('Nøddriftens to jagtformer peger ikke på samme lokale vejr for vinderdelen.');
      }
      projectedParts[winnerId] = {
        ...projectedParts[winnerId],
        current: {
          ...current,
          weather: exactWeather,
          [mode]: score,
        },
      };
    }
  }

  const projectedScoreAvailability = buildPublicScoreAvailability({
    policy: manifest.ravScoreAvailability.policy,
    zones: scoreZones,
    referenceAt: selectedReferenceAt,
    zoneNames: Object.fromEntries(Object.keys(scoreZones).map(zoneId => [
      zoneId,
      details.zones?.[zoneId]?.name ?? startup.zones?.[zoneId]?.name ?? zoneId,
    ])),
  });

  return {
    ...startup,
    available: true,
    // The startup top-five was ranked at build time. Emergency derives every
    // ranking from the verified detail rows and the user's current clock.
    nationalForecast: null,
    zones,
    coastalParts: {
      ...details.coastalParts,
      scoreAvailability: projectedScoreAvailability,
      zones: scoreZones,
      parts: projectedParts,
    },
    detailsAvailable: true,
    publicRuntimeAvailability: availability,
  };
}

async function loadManifestBoundStartup(manifest) {
  const url = publicConditionsUrl(manifest);
  const data = await fetchJson(url, {
    ttlMs: 2 * 60 * 1000,
    cache: contentAddressedCache(url),
    expectedSha256: manifest.publicConditionsSha256,
    expectedBytes: manifest.publicConditionsBytes,
  });
  await assertLoadedPayload(data, {
    kind: RAVSCORE_PUBLIC_STARTUP_KIND,
    descriptor: manifest.ravScoreRuntime.startup,
    datasetId: manifest.datasetId,
    productionReferenceAt: manifest.productionReferenceAt ?? null,
    weatherSourceAge: manifest.weatherSourceAge,
    modelBinding: manifest.ravScoreModelBinding,
    label: 'Startpakken',
  });
  assertStartupCoverage(data, manifest);
  return data;
}

export async function loadPublicStartupSnapshot({ manifest = null } = {}) {
  assertManifest(manifest);
  if (!sameRavScoreModelBinding(manifest.ravScoreModelBinding, ravScoreModelBinding())) {
    throw new Error('Appen og datamanifestet bruger forskellige RavScore-modelbundles.');
  }
  return loadManifestBoundStartup(manifest);
}

function requiresCurrentHourProjection(availability, manifest) {
  return availability.mode === RAVSCORE_PUBLIC_RUNTIME_MODE_EMERGENCY
    || availability.selectedReferenceAt !== manifest.productionReferenceAt;
}

function shouldDeferEmergencyDetails(manifest, availability) {
  return typeof globalThis.document !== 'undefined'
    && !manifest.detailDelivery
    && requiresCurrentHourProjection(availability, manifest)
    && manifest.publicConditionDetailsBytes > MAX_EMERGENCY_STARTUP_DETAILS_BYTES;
}

function deferOversizedEmergencyDetails(startup, availability) {
  const conditions = {
    ...startup,
    available: true,
    detailsAvailable: false,
    publicRuntimeAvailability: availability,
  };
  // Keep this browser-only state outside the signed/canonical payload body.
  // It prevents stale values from being rendered without weakening the
  // manifest, body-hash or model-binding verification.
  Object.defineProperty(conditions, 'emergencyDetailsDeferred', {
    value: true,
    enumerable: false,
  });
  return conditions;
}

export async function loadZones({ manifest = null } = {}) {
  if (initialZonesRequest?.manifest === manifest) {
    const { request } = initialZonesRequest;
    initialZonesRequest = undefined;
    return request;
  }
  assertManifest(manifest);
  const canonicalBinding = ravScoreModelBinding();
  if (!sameRavScoreModelBinding(manifest.ravScoreModelBinding, canonicalBinding)) {
    throw new Error('Appen og datamanifestet bruger forskellige RavScore-modelbundles.');
  }
  const coastalUrl = coastalPartsUrl(manifest);
  const zonesUrl = zoneRegistryUrl(manifest);
  const readZoneRegistry = cache => fetchJson(zonesUrl, {
    ttlMs: 2 * 60 * 1000,
    cache,
    expectedSha256: manifest.zoneRegistrySha256,
    expectedBytes: manifest.zoneRegistryBytes,
  });
  const readCoastalParts = cache => fetchJson(coastalUrl, {
    ttlMs: 2 * 60 * 1000,
    cache,
    expectedSha256: manifest.coastalPartsSha256,
    expectedBytes: manifest.coastalPartsBytes,
  });
  const [zoneRegistryDocument, coastalParts] = await Promise.all([
    readZoneRegistry('force-cache').catch(() => readZoneRegistry('reload')),
    readCoastalParts('force-cache').catch(() => readCoastalParts('reload')),
  ]);
  const registry = assertZoneRegistryDocument(zoneRegistryDocument, manifest);
  const modelZoneIds = new Set(Object.keys(coastalParts?.zones ?? {}));
  const zones = {
    ...registry.collection,
    features: registry.active.filter(feature => modelZoneIds.has(feature.properties.id)),
  };
  assertCoastalPartsDocument(coastalParts, manifest, zones);
  return { ...zones, coastalParts };
}

export async function loadDataManifest() {
  try {
    const manifest = await fetchJson(MANIFEST_URL, { cache: 'no-store' });
    return assertManifest(manifest);
  } catch (error) {
    console.warn('Datamanifest kunne ikke hentes eller valideres', error);
    return null;
  }
}

export function prepareInitialDataManifest() {
  if (initialManifestRequest) return;
  initialManifestRequest = loadDataManifest();
  void initialManifestRequest.then(manifest => {
    if (manifest?.detailDelivery?.mapHoursLandingSchema !== 1) return;
    // Fetch the verified registers while the rest of the app loads. The normal
    // caller takes over this same request only for this exact manifest object.
    const request = loadZones({ manifest });
    initialZonesRequest = { manifest, request };
    void request.catch(() => {});
  });
}

export async function loadInitialDataManifest() {
  const prepared = await initialManifestRequest;
  initialManifestRequest = undefined;
  return prepared ?? loadDataManifest();
}

export async function loadConditions({ manifest = null, now = Date.now() } = {}) {
  try {
    assertManifest(manifest);
    const canonicalBinding = ravScoreModelBinding();
    if (!sameRavScoreModelBinding(manifest.ravScoreModelBinding, canonicalBinding)) {
      throw new Error('Appen og datamanifestet bruger forskellige RavScore-modelbundles.');
    }
    const data = await loadManifestBoundStartup(manifest);
    const publicRuntimeAvailability = selectPublicRuntimeAvailability(manifest, {
      now,
      modelBinding: ravScoreModelBinding(),
    });
    const requiresProjection = requiresCurrentHourProjection(publicRuntimeAvailability, manifest);
    if (manifest.detailDelivery) {
      return projectDeliveryHour(data, await loadDelivery(manifest, 'hour', publicRuntimeAvailability.selectedReferenceAt), publicRuntimeAvailability, manifest);
    }
    if (shouldDeferEmergencyDetails(manifest, publicRuntimeAvailability)) {
      return deferOversizedEmergencyDetails(data, publicRuntimeAvailability);
    }
    if (requiresProjection) {
      // A later current hour is projected only from this manifest's exact
      // four-file package. No second model, partial fallback or past forecast
      // row is exposed as if it were still current.
      const [_zones, details] = await Promise.all([
        loadZones({ manifest }),
        loadConditionDetails({ manifest, conditions: data }),
      ]);
      return projectCurrentHourConditions(data, details, publicRuntimeAvailability, manifest);
    }
    return { ...data, available: true, publicRuntimeAvailability };
  } catch (error) {
    console.warn('Aktuelle forhold kunne ikke indlæses', error);
    return { available: false, generatedAt: null, zones: {} };
  }
}

export async function loadConditionDetails({ manifest = null, conditions = null, zoneId = null } = {}) {
  assertManifest(manifest);
  if (manifest.detailDelivery) {
    return loadDelivery(manifest, zoneId ? 'zone' : 'hour', zoneId ?? conditions?.publicRuntimeAvailability?.selectedReferenceAt ?? manifest.productionReferenceAt);
  }
  const url = publicDetailsUrl(manifest);
  if (!url) throw new Error('Detaljedata mangler en gyldig sti.');
  const data = await fetchJson(url, {
    ttlMs: 2 * 60 * 1000,
    cache: contentAddressedCache(url),
    expectedSha256: manifest.publicConditionDetailsSha256,
    expectedBytes: manifest.publicConditionDetailsBytes,
  });
  await assertLoadedPayload(data, {
    kind: RAVSCORE_PUBLIC_DETAILS_KIND,
    descriptor: manifest.ravScoreRuntime.details,
    datasetId: manifest.datasetId,
    productionReferenceAt: manifest.productionReferenceAt ?? null,
    weatherSourceAge: manifest.weatherSourceAge,
    modelBinding: manifest.ravScoreModelBinding,
    label: 'Detaljepakken',
  });
  if (conditions) assertPublicVerifiedEvidenceTrust(conditions, 'Den indlæste startpakke');
  if (!sameRavScoreModelBinding(data.ravScoreRuntime.modelBinding, conditions?.ravScoreRuntime?.modelBinding)) {
    throw new Error('Detaljedata og startdata bruger ikke samme RavScore-modelbundle.');
  }
  assertDetailedCoverage(data, manifest);
  return data;
}

export async function reevaluatePublicConditions({
  manifest = null,
  conditions = null,
  now = Date.now(),
} = {}) {
  try {
    assertManifest(manifest);
    if (!conditions || conditions.available !== true) return loadConditions({ manifest, now });
    assertPublicRuntimeEnvelope(conditions, {
      kind: RAVSCORE_PUBLIC_STARTUP_KIND,
      datasetId: manifest.datasetId,
      productionReferenceAt: manifest.productionReferenceAt ?? null,
      payloadBodySha256: manifest.ravScoreRuntime.startup.payloadBodySha256,
      modelBinding: manifest.ravScoreModelBinding,
      label: 'Den indlæste startpakke',
    });
    assertPublicVerifiedEvidenceTrust(conditions, 'Den indlæste startpakke');
    const availability = selectPublicRuntimeAvailability(manifest, {
      now,
      modelBinding: ravScoreModelBinding(),
    });
    // This exact hour is already verified in memory. Refreshing the manifest
    // must not erase it merely because a redundant network request fails.
    const retained = reuseVerifiedPublicHour(conditions, manifest, availability);
    if (retained) return retained;
    const startup = await loadManifestBoundStartup(manifest);
    if (manifest.detailDelivery) return projectDeliveryHour(startup,
      await loadDelivery(manifest, 'hour', availability.selectedReferenceAt), availability, manifest);
    const requiresProjection = requiresCurrentHourProjection(availability, manifest);
    if (!requiresProjection) {
      return { ...startup, available: true, publicRuntimeAvailability: availability };
    }
    if (shouldDeferEmergencyDetails(manifest, availability)) {
      return deferOversizedEmergencyDetails(startup, availability);
    }
    const [_zones, details] = await Promise.all([
      loadZones({ manifest }),
      loadConditionDetails({ manifest, conditions: startup }),
    ]);
    return projectCurrentHourConditions(startup, details, availability, manifest);
  } catch (error) {
    console.warn('Den offentlige RavScore-runtime er udløbet eller kunne ikke genvalideres', error);
    return {
      available: false,
      generatedAt: conditions?.generatedAt ?? null,
      zones: {},
    };
  }
}

export function mergeConditionDetails(conditions, details) {
  if (details?.delivery) return mergeDeliveryZone(conditions, details);
  assertPublicRuntimeEnvelope(conditions, { kind: RAVSCORE_PUBLIC_STARTUP_KIND, label: 'Startpakken' });
  assertPublicRuntimeEnvelope(details, { kind: RAVSCORE_PUBLIC_DETAILS_KIND, label: 'Detaljepakken' });
  assertPublicVerifiedEvidenceTrust(conditions, 'Startpakken');
  assertPublicVerifiedEvidenceTrust(details, 'Detaljepakken');
  if (conditions.datasetId !== details.datasetId) throw new Error('Vejrdetaljer kan ikke blandes mellem datasæt.');
  if ((conditions.productionReferenceAt ?? null) !== (details.productionReferenceAt ?? null)) {
    throw new Error('Vejrdetaljer og startdata bruger ikke samme produktionstidspunkt.');
  }
  if (conditions.generatedAt !== details.generatedAt) throw new Error('Vejrdetaljer og startdata er ikke bygget samtidigt.');
  assertPublicWeatherSourceAge(conditions.weatherSourceAge, {
    productionReferenceAt: conditions.productionReferenceAt,
  });
  assertPublicWeatherSourceAge(details.weatherSourceAge, {
    productionReferenceAt: details.productionReferenceAt,
  });
  if (canonicalPublicRuntimeJson(conditions.weatherSourceAge)
      !== canonicalPublicRuntimeJson(details.weatherSourceAge)) {
    throw new Error('Vejrdetaljer og startdata bruger ikke samme samlede kildealderbinding.');
  }
  if (!sameRavScoreModelBinding(conditions.ravScoreRuntime.modelBinding, details.ravScoreRuntime.modelBinding)) {
    throw new Error('Vejrdetaljer og startdata bruger ikke samme RavScore-modelbundle.');
  }
  const zones = Object.fromEntries(Object.entries(conditions.zones || {}).map(([zoneId, zone]) => [zoneId, {
    ...zone,
    forecast: details.zones?.[zoneId]?.forecast || zone.forecast,
  }]));
  return {
    ...conditions,
    productionReferenceAt: details.productionReferenceAt ?? conditions.productionReferenceAt ?? null,
    zones,
    coastalParts: details.coastalParts || conditions.coastalParts,
    detailsAvailable: true,
  };
}

export function clearDataMemoryCache() { memory.clear(); }

export async function refreshPublicRuntimeGeneration({ manifest, conditions, now = Date.now() }) {
  return refreshVerifiedPublicGeneration({ manifest, conditions, now }, {
    readManifest: loadDataManifest, loadConditions, loadZones, reevaluate: reevaluatePublicConditions,
  });
}

const verifiedTripDeliveryHours = new WeakMap();

async function loadDelivery(manifest, kind, key, { timeoutMs = 0 } = {}) {
  const entry = publicDeliveryEntries(manifest).find(entry => entry.kind === kind && entry.key === key);
  if (!entry) throw new Error('Den valgte time eller zone findes ikke i denne generation.');
  const url = contentAddressedUrl(`./data/live/${entry.path.slice(2)}`, manifest.datasetId, entry.sha256);
  const data = await fetchJson(url, { ttlMs: 120000, cache: 'force-cache', expectedSha256: entry.sha256,
    expectedBytes: entry.bytes, timeoutMs, publicDeliveryKind: entry.kind,
    publicDeliveryEntry: entry, strictPlainDelivery: manifest.detailDelivery.coldHoursSchema === 1 });
  assertPublicDeliveryDocument(data, manifest, entry);
  assertPublicVerifiedEvidenceTrust(data, 'Den opdelte offentlige pakke');
  assertNestedModelBindings(data, manifest.ravScoreModelBinding);
  if (entry.kind === 'hour') {
    verifiedTripDeliveryHours.set(data.coastalParts.parts, {
      datasetId: data.datasetId,
      sourceDetailsSha256: data.delivery.sourceDetailsSha256,
      time: entry.key,
      sha256: entry.sha256,
    });
  }
  return data;
}

export function publicTripHourEvidence({ manifest, conditions, coastalPartId, mode }) {
  const parts = conditions?.coastalParts?.parts;
  const coastalPart = parts?.[coastalPartId];
  const availability = conditions?.publicRuntimeAvailability;
  if (availability?.mode !== RAVSCORE_PUBLIC_RUNTIME_MODE_EMERGENCY || !manifest?.detailDelivery) {
    return { conditions, coastalPart };
  }

  const proof = verifiedTripDeliveryHours.get(parts);
  const time = availability.selectedReferenceAt;
  const current = coastalPart?.current;
  const weather = current?.weather;
  if (!proof || proof.datasetId !== manifest.datasetId
    || proof.sourceDetailsSha256 !== manifest.publicConditionDetailsSha256
    || proof.time !== time || proof.sha256 !== manifest.detailDelivery.hours?.[time]?.sha256
    || coastalPart?.id !== coastalPartId || current?.time !== time
    || !weather || typeof weather !== 'object' || Array.isArray(weather)
    || (weather.time !== undefined && weather.time !== time)) {
    throw new Error('Nøddriftens turgrundlag mangler det verificerede lokale vejr for den valgte time.');
  }

  // The hash-bound hour carries one shared weather row per part. Give the
  // unchanged trip adapter its legacy per-mode view only for that exact part.
  const localWeather = { ...weather, time };
  const modeState = current[mode];
  return {
    conditions: { ...conditions, detailsAvailable: true },
    coastalPart: { ...coastalPart, current: {
      ...current,
      weather: localWeather,
      [mode]: modeState && { ...modeState, weather: modeState.weather ?? localWeather },
    } },
  };
}

function projectDeliveryHour(startup, details, availability, manifest, selectedReferenceAt = availability.selectedReferenceAt) {
  const zones = Object.fromEntries(Object.entries(details.zones).map(([id, zone]) => [id, {
    ...startup.zones[id], currentReferenceAt: selectedReferenceAt,
    // A startup source point belongs to H0, not every later forecast hour.
    flowPoints: selectedReferenceAt === manifest.productionReferenceAt ? startup.zones[id].flowPoints : null,
    current: emergencyWeatherCurrent(zone.forecast.hourly[0]), forecast: zone.forecast,
  }]));
  const scoreAvailability = buildPublicScoreAvailability({ policy: manifest.ravScoreAvailability.policy,
    zones: details.coastalParts.zones, referenceAt: selectedReferenceAt,
    zoneNames: Object.fromEntries(Object.keys(zones).map(id => [id, zones[id].name ?? id])) });
  return { ...startup, available: true, zones, nationalForecast: details.nationalForecast,
    coastalParts: { ...details.coastalParts, scoreAvailability },
    detailsAvailable: false, localPartsAvailable: true, loadedDetailZones: [],
    publicRuntimeAvailability: availability,
    deliveryGeneration: `${manifest.datasetId}|${manifest.publicConditionDetailsSha256}`,
    deliveryManifestIdentity: publicDeliveryGeneration(manifest) };
}

// Public, display-only seam around the unchanged manifest-bound hour reader.
// Never fake the real runtime clock to obtain a forecast, and never install the
// returned projection as current conditions/trip/assistant state.
export function mapForecastTimeline({ manifest, conditions } = {}) {
  assertManifest(manifest);
  if (!manifest.detailDelivery || conditions?.available !== true
      || conditions.datasetId !== manifest.datasetId) throw new Error('MAP_FORECAST_UNAVAILABLE');
  const availability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
  const times = publicDeliveryEntries(manifest).filter(row => row.kind === 'hour' && row.key >= availability.selectedReferenceAt).map(row => row.key);
  return { generation: publicDeliveryGeneration(manifest), times, liveTime: availability.selectedReferenceAt };
}


async function fetchCompactMapHourBytes(url, bytes) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { cache: 'force-cache', signal: controller.signal });
    if (!response.ok) throw new Error('MAP_HOUR_RESPONSE');
    return await readExactDeliveryResponse(response, bytes, 'MAP_HOUR');
  } finally { clearTimeout(timeout); }
}

async function readCompactMapHour(manifest, descriptor, entry, parts) {
  const url = contentAddressedUrl('./data/live/' + descriptor.path.slice(2), manifest.datasetId, descriptor.sha256);
  const key = url + '|map-hour-plain-v2';
  const bind = registry => {
    const partZones = Object.fromEntries(Object.entries(registry ?? {}).map(([id, part]) => [id, part.zoneId]));
    if (Object.keys(partZones).length !== manifest.coastalPartCount) throw new Error('MAP_HOUR_PART_REGISTRY');
    const scope = { zoneIds: Object.keys(manifest.detailDelivery.zones), partZones,
      sameModelBinding: sameRavScoreModelBinding, scoreRating };
    return { descriptor, manifest, entry, scope };
  };
  // The landing caller may still be verifying its registry. Start reading the
  // exact manifest-bound bytes now, then parse only with a verified registry.
  const binding = parts instanceof Promise ? parts.then(bind) : bind(parts);
  const cached = memory.get(key);
  if (cached) return assertMapHour(cached.value, await binding);
  let request = inFlight.get(key);
  if (!request) {
    request = { bytes: fetchCompactMapHourBytes(url, descriptor.bytes), users: 0, parsed: null };
    inFlight.set(key, request);
  }
  request.users++;
  try {
    const [verifiedBinding, bytes] = await Promise.all([binding, request.bytes]);
    request.parsed ??= readMapHour(bytes, verifiedBinding).then(value => {
      memory.remember(key, { bytes: bytes.length, value });
      return value;
    });
    return assertMapHour(await request.parsed, verifiedBinding);
  } finally {
    request.users--;
    if (request.users === 0) {
      // A caller whose registry failed must not remove a still-active GET.
      const remove = () => { if (!request.users && inFlight.get(key) === request) inFlight.delete(key); };
      void request.bytes.then(remove, remove);
    }
  }
}


const verifiedLandingViews = new WeakSet();
const rankingModes = ['waders', 'beach'];
const compactKeys = (value, names) => value !== null && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
const sameCompactValue = (a, b) => canonicalPublicRuntimeJson(a) === canonicalPublicRuntimeJson(b);

export function assertCompactLandingRankings(frame, manifest) {
  if (frame.kind !== landingKind) throw new Error('MAP_HOUR_LANDING_VERSION');
  const { currentRankings, nationalForecast } = frame.landing;
  const validDates = [...new Set(Object.keys(manifest.detailDelivery.hours)
    .filter(time => time >= frame.time).map(time => forecastDateKeyInTimeZone(time)))].slice(0, 5);
  if (!compactKeys(currentRankings, rankingModes)
    || !compactKeys(nationalForecast, ['schemaVersion', 'modelBinding', 'dates', 'modes'])
    || nationalForecast.schemaVersion !== 2
    || !sameRavScoreModelBinding(nationalForecast.modelBinding, manifest.ravScoreModelBinding)
    || !sameCompactValue(nationalForecast.dates, validDates)
    || !compactKeys(nationalForecast.modes, rankingModes)) throw new Error('MAP_HOUR_LANDING_RANKINGS');
  for (const mode of rankingModes) {
    const rows = currentRankings[mode];
    const days = nationalForecast.modes[mode];
    if (!Array.isArray(rows) || rows.length > 5 || !Array.isArray(days) || days.length !== validDates.length) {
      throw new Error('MAP_HOUR_LANDING_RANKINGS');
    }
    const zoneIds = new Set();
    for (const row of rows) {
      const score = frame.zones[row?.zoneId]?.[mode];
      if (!compactKeys(row, ['zoneId', 'score', 'scoreQuality', 'scoreBounds', 'rankingScore', 'rankingDisplayScore'])
        || !score?.available || score.score !== row.score || score.scoreQuality !== row.scoreQuality
        || !sameCompactValue(score.scoreBounds, row.scoreBounds) || zoneIds.has(row.zoneId)
        || !Number.isFinite(row.rankingScore) || row.rankingScore > row.score
        || displayNationalRankingScore(row.rankingScore) !== row.rankingDisplayScore) {
        throw new Error('MAP_HOUR_LANDING_CURRENT_RANK');
      }
      zoneIds.add(row.zoneId);
    }
    for (const [index, day] of days.entries()) {
      if (!compactKeys(day, ['date', 'rows']) || day.date !== validDates[index]
        || !Array.isArray(day.rows) || day.rows.length > 20) throw new Error('MAP_HOUR_LANDING_DATE');
      const seen = new Set();
      for (const row of day.rows) {
        if (!compactKeys(row, ['zoneId', 'time', 'score', 'scoreBounds', 'rankingScore', 'rankingDisplayScore',
          'scoreQuality', 'calibrationEligible', 'scoreSemantics', 'conservativeTailResetApplied',
          'historyCoverageHours', 'historyReasonCodes'])
          || !Object.hasOwn(frame.zones, row.zoneId) || seen.has(row.zoneId)
          || !Object.hasOwn(manifest.detailDelivery.hours, row.time) || row.time < frame.time
          || forecastDateKeyInTimeZone(row.time) !== day.date
          || !Number.isFinite(row.score) || row.score < 0 || row.score > 100
          || !Number.isFinite(row.rankingScore) || row.rankingScore > row.score
          || displayNationalRankingScore(row.rankingScore) !== row.rankingDisplayScore) {
          throw new Error('MAP_HOUR_LANDING_NATIONAL_RANK');
        }
        assertPublicScoreQuality(row, 'Det lille offentlige korts nationale ranglistescore', { ranked: true });
        seen.add(row.zoneId);
      }
    }
  }
}

function verifiedLandingView(value) {
  Object.freeze(value);
  verifiedLandingViews.add(value);
  return value;
}

// Display and actual evidence are different return contracts. Do not assign this
// view to state.conditions, and do not pass it to trip or assistant runtime.
export async function loadPublicLandingView({ manifest = null, now } = {}) {
  assertManifest(manifest);
  if (manifest.detailDelivery?.mapHoursLandingSchema !== 1) return null;
  const availability = selectPublicRuntimeAvailability(manifest, { now: now === undefined ? Date.now() : now, modelBinding: ravScoreModelBinding() });
  const time = availability.selectedReferenceAt;
  const startupRequest = loadManifestBoundStartup(manifest);
  const zonesRequest = loadZones({ manifest });
  const partsRequest = zonesRequest.then(landingParts);
  const entry = { ...manifest.detailDelivery.hours[time], kind: 'hour', key: time };
  const descriptor = manifest.detailDelivery.mapHours[time];
  const [startup, zones, parts, compact] = await Promise.all([
    startupRequest, zonesRequest, partsRequest, readCompactMapHour(manifest, descriptor, entry, partsRequest),
  ]);
  assertCompactLandingRankings(compact, manifest);
  const latest = selectPublicRuntimeAvailability(manifest, { now: now === undefined ? Date.now() : now, modelBinding: ravScoreModelBinding() });
  if (latest.selectedReferenceAt !== time) throw new Error("MAP_HOUR_LANDING_EXPIRED");
  const partZones = Object.fromEntries(Object.entries(parts).map(([id, part]) => [id, part.zoneId]));
  const arrows = arrowInputs(compact, partZones);
  for (const zone of Object.values(arrows.zones)) zone.currentReferenceAt = time;
  const arrowZones = Object.fromEntries(Object.entries(startup.zones).map(([id, zone]) => [id, {
    currentSource: zone.currentSource,
    flowPoints: time === manifest.productionReferenceAt ? zone.flowPoints : null,
    current: compact.landing.parentArrows[id],
  }]));
  return verifiedLandingView({
    kind: 'ravradar-public-landing-view-v1', datasetId: manifest.datasetId, generatedAt: manifest.generatedAt,
    generation: publicDeliveryGeneration(manifest), time, availability: latest, zones, compact,
    arrows, arrowZones,
    zoneHistory: Object.fromEntries(Object.entries(startup.zones).map(([id, zone]) => [id, zone.history])),
    currentRankings: compact.landing.currentRankings,
    nationalForecast: compact.landing.nationalForecast,
  });
}

export async function reevaluatePublicLandingView({ manifest = null, view = null, now } = {}) {
  assertManifest(manifest);
  if (manifest.detailDelivery?.mapHoursLandingSchema !== 1) return null;
  const availability = selectPublicRuntimeAvailability(manifest, { now: now === undefined ? Date.now() : now, modelBinding: ravScoreModelBinding() });
  if (verifiedLandingViews.has(view) && view.generation === publicDeliveryGeneration(manifest)
    && view.time === availability.selectedReferenceAt) {
    return verifiedLandingView({ ...view, availability });
  }
  return loadPublicLandingView({ manifest, now });
}

function landingParts(zones) {
  return Object.fromEntries(Object.entries(zones.coastalParts.zones).flatMap(([zoneId, rows]) =>
    rows.map(part => [part.partId, { zoneId }])));
}

export function publicLandingTimeline({ manifest, view } = {}) {
  if (!verifiedLandingViews.has(view) || view.generation !== publicDeliveryGeneration(manifest)) {
    throw new Error('MAP_HOUR_LANDING_GENERATION');
  }
  const availability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
  if (view.time !== availability.selectedReferenceAt) throw new Error('MAP_HOUR_LANDING_EXPIRED');
  return { generation: view.generation, liveTime: view.time,
    times: Object.keys(manifest.detailDelivery.hours).filter(time => time >= view.time) };
}

export async function loadPublicLandingForecastHour({ manifest, view, time } = {}) {
  const timeline = publicLandingTimeline({ manifest, view });
  if (!timeline.times.includes(time)) throw new Error('MAP_FORECAST_EXACT_HOUR_UNAVAILABLE');
  if (time === view.time) return { generation: view.generation, time };
  const parts = landingParts(view.zones);
  const entry = { ...manifest.detailDelivery.hours[time], key: time, kind: 'hour' };
  const compact = await readCompactMapHour(manifest, manifest.detailDelivery.mapHours[time], entry, parts);
  publicLandingTimeline({ manifest, view });
  return { generation: view.generation, time, compact,
    conditions: { coastalParts: arrowInputs(compact, Object.fromEntries(Object.entries(parts).map(([id, part]) => [id, part.zoneId]))),
      mapForecastTime: time } };
}

export async function refreshPublicLandingRuntime({ manifest, view, conditions, now } = {}) {
  let fresh;
  try { fresh = await loadDataManifest(); } catch { /* The previously verified manifest remains eligible. */ }
  const oldReference = Date.parse(manifest.productionReferenceAt);
  const freshReference = Date.parse(fresh?.productionReferenceAt);
  const newer = fresh && (freshReference > oldReference || (freshReference === oldReference
    && Date.parse(fresh.generatedAt) >= Date.parse(manifest.generatedAt)));
  if (newer && publicDeliveryGeneration(fresh) !== publicDeliveryGeneration(manifest)) {
    try {
      if (fresh.detailDelivery?.mapHoursLandingSchema === 1) {
        const landing = await loadPublicLandingView({ manifest: fresh, now });
        return { manifest: fresh, landing, zones: landing.zones, changed: true };
      }
      const [conditions, zones] = await Promise.all([loadConditions({ manifest: fresh, now }), loadZones({ manifest: fresh })]);
      if (conditions.available) return { manifest: fresh, conditions, landing: null, zones, changed: true };
    } catch { /* Never replace a usable view with an incomplete generation. */ }
  }
  if (manifest.detailDelivery?.mapHoursLandingSchema !== 1) {
    return { manifest, conditions: await reevaluatePublicConditions({ manifest, conditions, now }), zones: null, changed: false };
  }
  let availability;
  try { availability = selectPublicRuntimeAvailability(manifest, { now: now ?? Date.now(), modelBinding: ravScoreModelBinding() }); }
  catch { return { manifest, landing: null, changed: false }; }
  try { return { manifest, landing: await reevaluatePublicLandingView({ manifest, view, now }), changed: false }; }
  catch {
    return { manifest, landing: view?.time === availability.selectedReferenceAt ? view : null, changed: false };
  }
}

export async function loadMapForecastHour({ manifest, conditions, time } = {}) {
  const timeline = mapForecastTimeline({ manifest, conditions });
  if (!timeline.times.includes(time)) throw new Error('MAP_FORECAST_EXACT_HOUR_UNAVAILABLE');
  const availability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
  assertPublicVerifiedEvidenceTrust(conditions, 'Kortets verificerede startpakke');
  if (conditions.generatedAt !== manifest.generatedAt || conditions.productionReferenceAt !== manifest.productionReferenceAt
      || conditions.deliveryManifestIdentity !== timeline.generation) throw new Error('MAP_FORECAST_GENERATION_MISMATCH');
  const retained = time === availability.selectedReferenceAt ? reuseVerifiedPublicHour(conditions, manifest, availability) : null;
  if (retained) return { generation: timeline.generation, time, conditions: retained };
  const compactDescriptor = manifest.detailDelivery.mapHours?.[time];
  if (compactDescriptor) {
    const originalEntry = { ...manifest.detailDelivery.hours[time], key: time, kind: 'hour' };
    const compact = await readCompactMapHour(manifest, compactDescriptor, originalEntry, conditions.coastalParts?.parts);
    const currentAvailability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
    if (time < currentAvailability.selectedReferenceAt) throw new Error('MAP_FORECAST_EXACT_HOUR_EXPIRED');
    const partZones = Object.fromEntries(Object.entries(conditions.coastalParts.parts).map(([id, part]) => [id, part.zoneId]));
    return { generation: timeline.generation, time, compact,
      conditions: { coastalParts: arrowInputs(compact, partZones), mapForecastTime: time } };
  }
  const details = await loadDelivery(manifest, 'hour', time, { timeoutMs: 15000 });
  const currentAvailability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
  if (time < currentAvailability.selectedReferenceAt) throw new Error('MAP_FORECAST_EXACT_HOUR_EXPIRED');
  const view = projectDeliveryHour(conditions, details, currentAvailability, manifest, time);
  return { generation: timeline.generation, time, conditions: { ...view, mapForecastTime: time } };
}

function mergeDeliveryZone(conditions, details) {
  if (details.delivery.kind === 'hour') return conditions;
  if (conditions.datasetId !== details.datasetId || conditions.generatedAt !== details.generatedAt
    || conditions.productionReferenceAt !== details.productionReferenceAt
    || conditions.deliveryGeneration !== `${details.datasetId}|${details.delivery.sourceDetailsSha256}`) {
    throw new Error('En gammel zonepakke må ikke blandes med den nye generation.');
  }
  const zoneId = details.delivery.key;
  const selectedAt = conditions.publicRuntimeAvailability.selectedReferenceAt;
  const loaded = [...(conditions.loadedDetailZones ?? []).filter(id => id !== zoneId), zoneId].slice(-4);
  const keepRows = (rows, id) => loaded.includes(id) ? rows.filter(row => row.time >= selectedAt) : rows.filter(row => row.time === selectedAt);
  const zones = Object.fromEntries(Object.entries(conditions.zones).map(([id, zone]) => [id, {
    ...zone, forecast: { ...zone.forecast, hourly: keepRows(details.zones[id]?.forecast.hourly ?? zone.forecast.hourly, id) },
  }]));
  const scoreZones = Object.fromEntries(Object.entries(conditions.coastalParts.zones).map(([id, zone]) => [id, {
    ...zone, hourly: keepRows(details.coastalParts.zones[id]?.hourly ?? zone.hourly, id),
  }]));
  // Never replace all local parts (current exact-hour evidence) with a single
  // zone's metadata, and never overwrite current data with the legacy H0 row.
  return { ...conditions, zones, coastalParts: { ...conditions.coastalParts, zones: scoreZones },
    loadedDetailZones: loaded, detailsAvailable: false };
}

// Demand-only public sharing reader. No URL score, private cache, source fetch,
// score calculation, current-clock replacement or per-hour production work.
// The host owns fetchPublic and fixes its public origin; no host is activated here.
export async function loadPublicForecastShareSelection(input, { fetchPublic } = {}) {
  const selection = exactForecastShareSelection(input);
  if (!selection || typeof fetchPublic !== 'function') throw new Error('FORECAST_SHARE_READER_INVALID');
  async function read(path, { bytes = null, sha256 = null, deliveryKind = null, deliveryEntry = null, strictPlain = false } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const limit = bytes ?? 512 * 1024;
    try {
      const response = await fetchPublic(path, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok || !response.body?.getReader) throw new Error('FORECAST_SHARE_READ_FAILED');
      const reader = response.body.getReader(), chunks = [];
      let size = 0;
      try {
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          size += chunk.value.byteLength;
          if (size > limit) { await reader.cancel(); throw new Error('FORECAST_SHARE_BYTES_INVALID'); }
          chunks.push(chunk.value);
        }
      } finally { reader.releaseLock(); }
      const body = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
      const text = new TextDecoder('utf-8', { fatal: true }).decode(body);
      if (bytes !== null && (size !== bytes || await sha256Text(text) !== sha256)) {
        throw new Error('FORECAST_SHARE_BINDING_INVALID');
      }
      const outer = JSON.parse(text);
      if (deliveryEntry) inspectPublicDeliveryTransport(outer, deliveryEntry, strictPlain);
      return (await decodeVerifiedPublicJson(outer, bytes !== null, deliveryKind)).value;
    } finally { clearTimeout(timer); }
  }
  const manifest = assertManifest(await read('./data/live/manifest.json'));
  const availability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
  const entry = publicDeliveryEntries(manifest).find(item => item.kind === 'zone' && item.key === selection.zoneId);
  if (!entry || selection.time < availability.selectedReferenceAt
      || !Object.hasOwn(manifest.detailDelivery.hours, selection.time)) return null;
  const [document, zoneDocument] = await Promise.all([
    read('./data/live/' + entry.path.slice(2), { bytes: entry.bytes, sha256: entry.sha256, deliveryKind: entry.kind,
      deliveryEntry: entry, strictPlain: manifest.detailDelivery.coldHoursSchema === 1 }),
    read('./data/zones.geojson', { bytes: manifest.zoneRegistryBytes, sha256: manifest.zoneRegistrySha256 }),
  ]);
  assertPublicDeliveryDocument(document, manifest, entry);
  assertPublicVerifiedEvidenceTrust(document, 'Den delte offentlige zonepakke');
  // assertManifest already proved its complete tuple equals this same local
  // model. Reuse only the source-owned immutable expected value, never payload
  // validation results. Every nested tuple still gets its full original assert.
  assertNestedModelBindings(document, SHARE_LOCAL_MODEL_BINDING);
  const registry = assertZoneRegistryDocument(zoneDocument, manifest);
  const zone = registry.active.find(feature => feature.properties.id === selection.zoneId)?.properties;
  if (!zone || typeof zone.name !== 'string' || !zone.name.trim()) return null;
  // Recheck real time after I/O, exactly as the normal map-hour reader does.
  const fresh = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
  if (selection.time < fresh.selectedReferenceAt) return null;
  const result = exactMapZoneScore({ conditions: { coastalParts: document.coastalParts, mapForecastTime: selection.time },
    time: selection.time, zoneId: selection.zoneId, mode: selection.mode });
  if (result?.time !== selection.time) return null;
  return Object.freeze({
    selection, zoneName: zone.name, datasetId: manifest.datasetId, generatedAt: manifest.generatedAt,
    // Detached presentation fields only; no weather vectors, geometry or private inputs.
    result: Object.freeze({
      time: result.time, available: result.available === true, score: result.available === true ? result.score : null,
      scoreQuality: result.scoreQuality,
      localCoverage: Object.freeze({ status: result.localCoverage?.status ?? null }),
    }),
  });
}

// Compact demand-only sharing; normal map/timeline loading remains unchanged.
export function loadCompactPublicForecastShareSelection(input, options = {}) {
  return loadBoundedForecastShareSelection(input, options, true);
}
const FORECAST_SHARE_MISSING_BUNDLE = Symbol();
export function loadSingleZonePublicForecastShareSelection(input, options = {}) {
  return loadBoundedForecastShareSelection(input, options, true, true);
}
export function loadLegacyCompactPublicForecastShareSelection(input, options = {}) {
  return loadBoundedForecastShareSelection(input, options, false);
}
async function loadBoundedForecastShareSelection(input, { fetchPublic } = {}, trustIndex, singleZone = false) {
  const selection = exactForecastShareSelection(input);
  if (!selection || typeof fetchPublic !== 'function') throw new Error('FORECAST_SHARE_READER_INVALID');
  // One deadline from manifest start, not a fresh15 seconds per fetch. This also
  // covers stream reads, decoding, hashing and every validation between reads.
  const deadline = performance.now() + 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const budget = () => {
    if (controller.signal.aborted || performance.now() >= deadline) {
      controller.abort(); throw new Error('FORECAST_SHARE_DEADLINE_EXCEEDED');
    }
  };
  async function read(path, { bytes = null, sha256 = null, limit = bytes ?? 512 * 1024,
    withText = false, allowMissing = false } = {}) {
    budget();
    const response = await fetchPublic(path, { signal: controller.signal, cache: 'no-store' });
    budget();
    if (allowMissing && response.status === 404) {
      await response.body?.cancel().catch(() => {});
      return FORECAST_SHARE_MISSING_BUNDLE;
    }
    if (!response.ok || !response.body?.getReader) throw new Error('FORECAST_SHARE_READ_FAILED');
    const reader = response.body.getReader(), chunks = [];
    let size = 0;
    try {
      for (;;) {
        budget();
        const chunk = await reader.read();
        budget();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > limit) { await reader.cancel(); throw new Error('FORECAST_SHARE_BYTES_INVALID'); }
        chunks.push(chunk.value);
      }
    } catch (error) { await reader.cancel().catch(() => {}); throw error; }
    finally { reader.releaseLock(); }
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(body);
    if (bytes !== null && (size !== bytes || await sha256Text(text) !== sha256)) {
      throw new Error('FORECAST_SHARE_BINDING_INVALID');
    }
    budget();
    const decoded = await decodeVerifiedPublicJson(JSON.parse(text), bytes !== null);
    budget();
    return withText ? { document: decoded.value, text } : decoded.value;
  }
  try {
    if (singleZone) {
      const { assertForecastShareZoneBundle, forecastShareZoneBundlePath, FORECAST_SHARE_ZONE_BUNDLE_MAX_BYTES } =
        await import('./forecast-share-zone-bundle.js?v=4.0.606');
      const path = './data/live/' + forecastShareZoneBundlePath(selection.zoneId);
      const document = await read(path, {limit: FORECAST_SHARE_ZONE_BUNDLE_MAX_BYTES, allowMissing: true});
      // A genuinely older, compatible Pages generation has no bundle. Use
      // its established trusted reader only on an explicit 404.
      if (document !== FORECAST_SHARE_MISSING_BUNDLE) {
        const { index, projectionText } = assertForecastShareZoneBundle(document, selection.zoneId);
        const [entry] = index.zones;
        const metadata = assertManifestMetadata(index.publicMetadata);
        const availability = selectPublicRuntimeAvailability(metadata, {modelBinding: ravScoreModelBinding()});
        const hour = (Date.parse(selection.time) - Date.parse(index.axis.firstHour)) / index.axis.stepMs;
        if (selection.time < availability.selectedReferenceAt
          || !Number.isInteger(hour) || hour < 0 || hour >= index.axis.count) return null;
        if (utf8Bytes(projectionText) !== entry.bytes || await sha256Text(projectionText) !== entry.sha256) {
          throw new Error('FORECAST_SHARE_BINDING_INVALID');
        }
        budget();
        const projection = assertForecastShareTrustedZone(JSON.parse(projectionText), index, entry);
        const fresh = selectPublicRuntimeAvailability(metadata, {modelBinding: ravScoreModelBinding()});
        if (selection.time < fresh.selectedReferenceAt) return null;
        return forecastShareZoneProjectionSelection(projection, selection);
      }
    }
    if (trustIndex) {
      const index = assertForecastShareTrustIndex(await read(FORECAST_SHARE_TRUST_PATH, {limit: FORECAST_SHARE_INDEX_MAX_BYTES}));
      const metadata = assertManifestMetadata(index.publicMetadata);
      const availability = selectPublicRuntimeAvailability(metadata, {modelBinding: ravScoreModelBinding()});
      const entry = index.zones.find(item => item.id === selection.zoneId);
      const hour = (Date.parse(selection.time) - Date.parse(index.axis.firstHour)) / index.axis.stepMs;
      if (!entry || selection.time < availability.selectedReferenceAt
        || !Number.isInteger(hour) || hour < 0 || hour >= index.axis.count) return null;
      const projection = await read('./data/live/' + entry.path.slice(2), {
        bytes: entry.bytes, sha256: entry.sha256, limit: FORECAST_SHARE_ZONE_MAX_BYTES,
      });
      assertForecastShareTrustedZone(projection, index, entry);
      budget();
      const fresh = selectPublicRuntimeAvailability(metadata, {modelBinding: ravScoreModelBinding()});
      if (selection.time < fresh.selectedReferenceAt) return null;
      return forecastShareZoneProjectionSelection(projection, selection);
    }
    const loaded = await read('./data/live/manifest.json', { withText: true });
    const manifest = assertManifest(loaded.document);
    const availability = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
    if (!Object.hasOwn(manifest.detailDelivery?.zones ?? {}, selection.zoneId)
      || selection.time < availability.selectedReferenceAt
      || !Object.hasOwn(manifest.detailDelivery?.hours ?? {}, selection.time)) return null;
    const descriptor = assertForecastShareDescriptor(await read(FORECAST_SHARE_DESCRIPTOR_PATH, { limit: FORECAST_SHARE_INDEX_MAX_BYTES }),
      manifest, await sha256Text(loaded.text));
    const entry = descriptor.zones.find(item => item.id === selection.zoneId);
    const projection = await read('./data/live/' + entry.path.slice(2), {
      bytes: entry.bytes, sha256: entry.sha256, limit: FORECAST_SHARE_ZONE_MAX_BYTES,
    });
    assertForecastShareZoneProjection(projection, descriptor, manifest, entry);
    budget();
    const fresh = selectPublicRuntimeAvailability(manifest, { modelBinding: ravScoreModelBinding() });
    if (selection.time < fresh.selectedReferenceAt) return null;
    return forecastShareZoneProjectionSelection(projection, selection);
  } finally { clearTimeout(timer); }
}
