// Offline audit only. The authorized reader supplies the authentic saved
// forecast and checkpoint boundary in its own scratch checkout.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { inspectDmiForecastGridSampling } from './dmi-forecast-store.mjs';
import { coherentOriginalScopeLimits, SAVED_121_PROOF_ROLE } from './coherent-original-source-views.mjs';
import { nativeCurrentOriginalBankForPart } from './ravscore-recovery-source-priority.mjs';
import { canonicalSavedDmiOriginalCapture } from './saved-dmi-original-capture.mjs';
import { dmiExpectedIdentityForPart } from './ravscore-production-adapters.mjs';
import { createProtectedDmiNativeCurrentInspector, PROTECTED_DMI_NATIVE_PROOF_LIMITS as LIMIT }
  from './protected-dmi-native-current-proofs.mjs';
import { validatedCommittedCoherentCurrentOriginals } from './reproject-coherent-current-originals.mjs';
import { decodeCommittedCoherentOriginalRequests } from './prove-cached-coherent-current-originals.mjs';
import { inspectDmiForecastFile, readDmiForecastRecord } from './dmi-forecast-file.mjs';
import { unpackDmiPartContinuity } from './dmi-part-continuity.mjs';

const refuse = code => { throw new Error('ACCEPTED_DIRECT_CURRENT_AUDIT_' + code); };
// Match the existing bootstrap's source/tuple hash framing.
function hash(value, maximumBytes = LIMIT.recordBytes) {
  const encoded = JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
  if (typeof encoded !== 'string' || Buffer.byteLength(encoded) > maximumBytes) refuse('RECORD_BOUND');
  return createHash('sha256').update(encoded).digest('hex');
}

const SHA256 = /^[a-f0-9]{64}$/;
const canonicalHour = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;

function directSelection(part, row) {
  const identity = dmiExpectedIdentityForPart(part);
  const source = row?.sources?.current;
  if (!identity || row?.currentStateOnlyHold != null || !canonicalHour(row?.time)
    || source?.temporalResolution !== 'native' || source.nativeSteps?.length !== 1
    || ![row.currentUMps, row.currentVMps].every(Number.isFinite)
    || inspectDmiForecastGridSampling(source, 'current', row.time, identity).status !== 'coherent') refuse('AUDIT_DIRECT_SELECTION');
  return { identity, source, nativeStep: source.nativeSteps[0], reference: { rowTime: row.time,
    sourceSha256: hash(source), tupleSha256: hash([row.currentUMps, row.currentVMps]) } };
}

function boundDirectSelectionRequest({ part, row, metadata }) {
  const requests = metadata?.privateRequests;
  if (!Array.isArray(requests) || requests.length !== 1) refuse('AUDIT_DIRECT_SELECTION');
  const { identity, nativeStep, reference } = directSelection(part, row);
  const [request] = requests;
  if (request?.partId !== part.partId || !equal(request.identity, identity)
    || !equal(request.selectionReferences, [reference]) || !equal(request.nativeStep, nativeStep)) {
    refuse('AUDIT_SELECTION_BINDING');
  }
  return request;
}

// The authorized B/S reader authenticates the bundle, verifies its checkpoint
// against that bundle, and passes a record from the normal continuity unpacker.
export function prepareAcceptedDirectCurrentAudit({ part, record, checkpoint, boundary, rowTime } = {}) {
  const committedAt = boundary?.productionReferenceAt;
  const state = checkpoint?.states?.[part?.partId];
  if (!canonicalHour(committedAt) || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(boundary.datasetId ?? '')
    || checkpoint?.datasetId !== boundary.datasetId || checkpoint.productionReferenceAt !== committedAt
    || state?.time !== committedAt || checkpoint.generationSha256 !== boundary.checkpointGenerationSha256
    || ![boundary.bundleContentSha256, boundary.conditionsSha256, boundary.checkpointGenerationSha256]
      .every(value => typeof value === 'string' && SHA256.test(value))) refuse('AUDIT_B_S_BINDING');

  const start = Date.parse(committedAt);
  if (!equal(record?.point, part?.waterPoint) || !Array.isArray(record?.hourly)
    || record.hourly.length !== LIMIT.hoursPerPart || record.hourly.some((entry, index) =>
      entry?.time !== new Date(start + index * 3_600_000).toISOString())) refuse('AUDIT_SAVED_DOMAIN');
  if (!canonicalHour(rowTime)) refuse('AUDIT_SAVED_DOMAIN');
  const index = (Date.parse(rowTime) - start) / 3_600_000;
  const row = record.hourly[index];
  if (!row || row.time !== rowTime) refuse('AUDIT_SAVED_DOMAIN');
  const { identity, source, nativeStep, reference } = directSelection(part, row);
  const bank = nativeCurrentOriginalBankForPart(record, part);
  const coverage = record.nativeCurrentOriginals?.coverage[index];
  if (!bank || coverage?.time !== rowTime || coverage.status !== 'DMI_ORIGINAL_PROVED'
    || coverage.sampling !== 'coherent') refuse('AUDIT_SAVED_ORIGINAL');
  // The old bank is used exclusively to find the authenticated endpoint metadata.
  const proof = createProtectedDmiNativeCurrentInspector({ previousBank: bank }).inspectOriginals({ part, row });
  if (!proof.ok || proof.nativeRows.length !== 1) refuse('AUDIT_SAVED_ORIGINAL');
  const capture = canonicalSavedDmiOriginalCapture(proof.nativeRows[0].source);
  if (!capture || !equal(capture, canonicalSavedDmiOriginalCapture(source))
    || Date.parse(capture.validTime) !== Date.parse(nativeStep.nativeValidTime)
    || !['itemId', 'assetIdentitySha256', 'acquiredAt', 'itemCreatedAt', 'itemUpdatedAt']
      .every(key => capture[key] === (nativeStep[key] ?? null))) refuse('AUDIT_ORIGINAL_CAPTURE');

  const fields = { partId: part.partId, sourceRole: SAVED_121_PROOF_ROLE, initialStateAt: state.time,
    initialStateSha256: hash(state, LIMIT.candidateBytesPerPart), identity,
    nativeValidTime: nativeStep.nativeValidTime, nativeStep, capture };
  const metadata = {
    summary: { schemaVersion: 1, kind: 'COHERENT_ORIGINAL_BOOTSTRAP_METADATA', status: 'METADATA_BOUND',
      scope: coherentOriginalScopeLimits({ includeSavedForecast121: true }).metadataScope,
      purpose: 'VERIFY_ALREADY_ACCEPTED_DIRECT_CURRENT', requestCount: 1, rawAvailability: 'NOT_PROBED',
      rawReadPerformed: false, decoderExecuted: false, nativeAdmissionPerformed: false },
    privateBinding: { datasetId: boundary.datasetId, committedReferenceAt: committedAt, targetReferenceAt: committedAt,
      bundleContentSha256: boundary.bundleContentSha256, conditionsSha256: boundary.conditionsSha256,
      checkpointGenerationSha256: boundary.checkpointGenerationSha256 },
    privateRequests: [{ requestId: hash(fields), ...fields,
      captureOrigin: { kind: 'OWN_SAVED_BANK_NATIVE_ENDPOINT_METADATA', rowTime }, selectionReferences: [reference] }],
  };
  return structuredClone({ part, row, metadata });
}

// Choose one record from the authenticated forecast in its canonical order.
// The RAW manifest selects the candidate. Only the decoder can prove the file.
export async function prepareAcceptedDirectCurrentAuditFromForecast({
  forecastPath, parts, checkpoint, boundary, hasCachedCapture, modelInputParts = null,
  onCaptureMetadataMissing,
} = {}) {
  if (!(parts instanceof Map) || parts.size < 1 || parts.size > LIMIT.parts
    || typeof hasCachedCapture !== 'function'
    || onCaptureMetadataMissing !== undefined && typeof onCaptureMetadataMissing !== 'function'
    || modelInputParts !== null && !(modelInputParts instanceof Set)) refuse('AUDIT_FORECAST_DOMAIN');
  const forecast = await inspectDmiForecastFile(forecastPath);
  const continuity = forecast.continuity;
  if (continuity?.metadata.schemaVersion !== 2 || continuity.metadata.partCount !== parts.size
    || continuity.entries.length !== parts.size
    || continuity.metadata.productionReferenceAt !== boundary?.productionReferenceAt) refuse('AUDIT_FORECAST_DOMAIN');

  let selected = null;
  let lastPartId = null;
  let rawBytes = 0;
  let compressedBytes = 0;
  for (const descriptor of continuity.entries) {
    const entry = await readDmiForecastRecord(forecast, descriptor);
    const part = parts.get(entry.partId);
    if (!part || lastPartId !== null && entry.partId.localeCompare(lastPartId) <= 0
      || !Number.isSafeInteger(entry.rawBytes) || entry.rawBytes < 2
      || !Number.isSafeInteger(entry.compressedBytes) || entry.compressedBytes < 2) refuse('AUDIT_FORECAST_DOMAIN');
    lastPartId = entry.partId;
    rawBytes += entry.rawBytes;
    compressedBytes += entry.compressedBytes;
    if (selected || modelInputParts && !modelInputParts.has(entry.partId)) continue;

    const records = await unpackDmiPartContinuity({ ...continuity.metadata, partCount: 1, rawBytes: entry.rawBytes,
      compressedBytes: entry.compressedBytes, entries: [entry] }, [part], boundary.productionReferenceAt);
    const record = records.get(entry.partId);
    if (!record) refuse('AUDIT_FORECAST_PART');
    const coverage = record.nativeCurrentOriginals?.coverage;
    if (!coverage) continue;
    for (const [index, row] of record.hourly.entries()) {
      if (modelInputParts && row.time !== boundary.productionReferenceAt) continue;
      const original = coverage[index];
      const source = row.sources?.current;
      if (original?.status !== 'DMI_ORIGINAL_PROVED' || original.sampling !== 'coherent'
        || original.time !== row.time || row.currentStateOnlyHold != null
        || source?.temporalResolution !== 'native' || source.nativeSteps?.length !== 1) continue;
      const capture = canonicalSavedDmiOriginalCapture(source);
      if (!capture) {
        onCaptureMetadataMissing?.();
        continue;
      }
      if (hasCachedCapture(capture) !== true) continue;
      selected = prepareAcceptedDirectCurrentAudit({ part, record, checkpoint, boundary, rowTime: row.time });
      break;
    }
  }
  if (rawBytes !== continuity.metadata.rawBytes || compressedBytes !== continuity.metadata.compressedBytes)
    refuse('AUDIT_FORECAST_DOMAIN');
  return selected;
}

// The caller owns the authenticated saved selection and the physically closed
// decoder result. Audit compares exactly one direct native endpoint without donors.
export function verifyDecodedAcceptedDirectCurrent({ part, row, metadata, requestSha256,
  decodedEnvelope, captureMode = null } = {}) {
  const request = boundDirectSelectionRequest({ part, row, metadata });
  const originals = validatedCommittedCoherentCurrentOriginals({ metadata, requestSha256, decodedEnvelope, captureMode });
  const original = originals.get(request.requestId);
  const context = { ...original.header, zones: {
    [original.identity.entityId]: { ...original.identity, hourly: { [original.row.time]: original.row } },
  } };
  const proof = createProtectedDmiNativeCurrentInspector({ contexts: [context], previousBank: null }).inspect({ part, row });
  if (!proof.ok || proof.nativeEndpointCount !== 1) refuse('AUDIT_PROJECTION_MISMATCH');
  return { schemaVersion: 1, kind: 'ACCEPTED_DIRECT_CURRENT_ORIGINAL_AUDIT', status: 'EXACT_MATCH',
    selectionsCompared: 1, nativeEndpointsCompared: 1, nativeAdmissionPerformed: false, privatePayloadIncluded: false };
}

// Read one existing authenticated ORIGINAL in the caller-owned private scratch.
// Availability in a general cache receipt is insufficient; the decoder binds the actual bytes.
export async function auditCachedAcceptedDirectCurrent({ part, row, metadata, pythonExecutable, captureMode = null } = {}) {
  boundDirectSelectionRequest({ part, row, metadata });
  const target = structuredClone({ part, row, metadata });
  const decoded = await decodeCommittedCoherentOriginalRequests({ metadata: target.metadata, pythonExecutable, captureMode });
  if (decoded.decoderReceipt?.requestCount !== 1 || decoded.decoderReceipt?.captureCount !== 1) refuse('WORKER_RECEIPT');
  const proof = verifyDecodedAcceptedDirectCurrent({ ...target, ...decoded });
  const nativeBitmaps = decoded.decoderReceipt.nativeBitmaps;
  const validStatus = status => ['ABSENT', 'PRESENT_VALUE', 'PRESENT_MISSING', 'UNRESOLVED'].includes(status);
  if (!nativeBitmaps || Object.keys(nativeBitmaps).length !== 2
    || !validStatus(nativeBitmaps['current-u']) || !validStatus(nativeBitmaps['current-v'])) refuse('WORKER_RECEIPT');
  return { ...proof, nativeBitmaps };
}
