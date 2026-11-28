// Offline audit only. The authorized reader supplies the authentic saved
// selection and request in its own scratch checkout. No production admission.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { inspectDmiForecastGridSampling } from './dmi-forecast-store.mjs';
import { dmiExpectedIdentityForPart } from './ravscore-production-adapters.mjs';
import { createProtectedDmiNativeCurrentInspector, PROTECTED_DMI_NATIVE_PROOF_LIMITS as LIMIT }
  from './protected-dmi-native-current-proofs.mjs';
import { validatedCommittedCoherentCurrentOriginals } from './reproject-coherent-current-originals.mjs';
import { decodeCommittedCoherentOriginalRequests } from './prove-cached-coherent-current-originals.mjs';

const refuse = code => { throw new Error('ACCEPTED_DIRECT_CURRENT_AUDIT_' + code); };
// Match the existing bootstrap's source/tuple hash framing.
function hash(value) {
  const encoded = JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
  if (typeof encoded !== 'string' || Buffer.byteLength(encoded) > LIMIT.recordBytes) refuse('RECORD_BOUND');
  return createHash('sha256').update(encoded).digest('hex');
}

function boundDirectSelectionRequest({ part, row, metadata }) {
  const requests = metadata?.privateRequests;
  const identity = dmiExpectedIdentityForPart(part);
  const source = row?.sources?.current;
  if (!Array.isArray(requests) || requests.length !== 1 || !identity || row?.currentStateOnlyHold != null
    || source?.temporalResolution !== 'native' || source.nativeSteps?.length !== 1
    || ![row.currentUMps, row.currentVMps].every(Number.isFinite)
    || inspectDmiForecastGridSampling(source, 'current', row.time, identity).status !== 'coherent') refuse('AUDIT_DIRECT_SELECTION');
  const [request] = requests;
  const reference = { rowTime: row.time, sourceSha256: hash(source),
    tupleSha256: hash([row.currentUMps, row.currentVMps]) };
  if (request?.partId !== part.partId || !equal(request.identity, identity)
    || !equal(request.selectionReferences, [reference]) || !equal(request.nativeStep, source.nativeSteps[0])) {
    refuse('AUDIT_SELECTION_BINDING');
  }
  return request;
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
  return verifyDecodedAcceptedDirectCurrent({ ...target, ...decoded });
}
