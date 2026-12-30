import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY,
  PROTECTED_RAVSCORE_CHECKPOINT_RPC_MAXIMUM_RESPONSE_BYTES,
  createProtectedRavScoreCheckpointDiagnosticRequester,
  createProtectedRavScoreCheckpointRequester,
  createProtectedRavScoreCheckpointRpcRequester,
  createProtectedRavScoreCheckpointVersionRequester,
  publishProtectedRavScoreContinuationCheckpoint,
} from './protected-ravscore-continuation-checkpoint.mjs';

const GATEWAY_RECOVERY_DELAY_MS = 15_000;
const DATABASE_RECOVERY_DELAY_MS = 45_000;
const checkpointFilter = `?document_key=eq.${encodeURIComponent(PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY)}`;

function exactCheckpointRow(rows) {
  if (Array.isArray(rows) && rows.length === 0) return null;
  const row = Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
  if (row?.document_key !== PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY
      || !Number.isSafeInteger(row.version) || row.version < 1) {
    throw new Error('Unexpected protected checkpoint readback');
  }
  return row;
}

// Inspect only the bounded error response. The original response remains for
// the existing CAS requester's normal structured validation and retry policy.
async function isCheckpointStatementTimeout(response) {
  if (response.status !== 500) return false;
  const reader = response.clone().body?.getReader();
  if (!reader) return false;
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > PROTECTED_RAVSCORE_CHECKPOINT_RPC_MAXIMUM_RESPONSE_BYTES) return false;
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))?.code === '57014';
  } catch {
    return false;
  } finally {
    void reader.cancel().catch(() => {});
  }
}

// The existing requesters expose transport failures and fixed HTTP error
// prefixes. Only a genuinely unavailable read can get a second read-only
// check. A denial, invalid successful response or conflicting row is terminal.
function isTransientCheckpointReadFailure(error) {
  if (error?.code === 'SUPABASE_RESPONSE_BODY_TRANSPORT') return true;
  const message = error?.message ?? '';
  return /^Protected RavScore checkpoint (?:read|version read) could not be reached$/.test(message)
    || /^Protected RavScore checkpoint (?:read|version read) failed: HTTP (?:(?:502|503|504|520)(?: [A-Z0-9_]{1,16})?|500 (?:08[A-Z0-9]{3}|57014|57P0[123]))$/.test(message);
}

export function createCheckpointPublicationRpcRequester({
  fetchImpl = globalThis.fetch,
  delayImpl = ms => new Promise(resolve => setTimeout(resolve, ms)),
  logger = message => console.warn(message),
  ...connection
} = {}) {
  const readOptions = {
    ...connection,
    fetchImpl: (url, options) => fetchImpl(url, { ...options, cache: 'no-store' }),
    delayImpl,
    logger,
  };
  const requestVersion = createProtectedRavScoreCheckpointVersionRequester(readOptions);
  const requestCheckpoint = createProtectedRavScoreCheckpointRequester(readOptions);
  return async (body, operation) => {
    let postAttempts = 0;
    let originalSerializedBody;
    let firstStatementTimeout = false;
    let finalRetryAuthorized = false;
    const request = createProtectedRavScoreCheckpointRpcRequester({
      ...connection, logger,
      delayImpl: ms => delayImpl(firstStatementTimeout && postAttempts === 1
        ? DATABASE_RECOVERY_DELAY_MS : ms),
      fetchImpl: async (url, options) => {
        if (postAttempts >= 3) throw new Error('Protected checkpoint final retry limit reached');
        if (postAttempts === 0) originalSerializedBody = options.body;
        if (options.body !== originalSerializedBody) {
          throw new Error('Protected checkpoint retry changed its serialized request');
        }
        postAttempts += 1;
        const response = await fetchImpl(url, options);
        if (postAttempts === 1) firstStatementTimeout = await isCheckpointStatementTimeout(response);
        const status = response.status;
        if (![502, 503, 504, 520].includes(status)) return response;
        // The gateway can replace the reply with a page larger than the CAS
        // metadata limit. Discard that body and establish the write outcome.
        void response.body?.cancel().catch(() => {});
        const sent = JSON.parse(options.body);
        let observedAdvancedVersion = false;
        let retryFirstPost = false;
        // If a second gateway reply arrives during a database restart, allow
        // one additional read-only check after the database has had time to
        // recover. A conflict is terminal; only unavailability is rechecked.
        for (const delay of postAttempts === 2
          ? [GATEWAY_RECOVERY_DELAY_MS, DATABASE_RECOVERY_DELAY_MS] : [GATEWAY_RECOVERY_DELAY_MS]) {
          try {
            await delayImpl(delay);
            const version = exactCheckpointRow(await requestVersion(
              `${checkpointFilter}&select=document_key,version&limit=2`,
            ))?.version ?? 0;
            if (version === sent.p_expected_version && !observedAdvancedVersion) {
              retryFirstPost = postAttempts === 1;
              finalRetryAuthorized = postAttempts === 2 && firstStatementTimeout;
              break;
            }
            if (version !== sent.p_expected_version + 1) break;
            observedAdvancedVersion = true;
            const row = exactCheckpointRow(await requestCheckpoint(
              `${checkpointFilter}&select=document_key,payload,version&limit=2`,
            ));
            if (row?.version === version && isDeepStrictEqual(row.payload, sent.p_payload)) {
              const payload = row.payload;
              logger(`Protected checkpoint HTTP ${status}: exact readback confirmed the save`);
              return Response.json({
                schemaVersion: '1.0.0',
                documentKey: row.document_key,
                disposition: 'unchanged',
                centralVersion: row.version,
                productionReferenceAt: payload.productionReferenceAt,
                modelId: payload.modelBinding.modelId,
                stateSchemaVersion: payload.modelBinding.stateSchemaVersion,
                modelContractSha256: payload.modelBinding.modelContractSha256,
                modelBundleSha256: payload.modelBinding.modelBundleSha256,
                generationSha256: payload.generationSha256,
                partCount: payload.partCount,
                candidatePartCount: payload.candidateGRollbackCompanion.partCount,
              });
            }
            break;
          } catch (error) {
            if (!isTransientCheckpointReadFailure(error)) break;
            // An unreadable row must never authorize a POST.
          }
        }
        if (retryFirstPost) {
          logger(`Protected checkpoint HTTP ${status}: verified predecessor allows one identical retry`);
          // The shared two-attempt loop resends its original serialized body.
          throw new Error('Protected checkpoint gateway response unavailable');
        }
        return new Response(null, { status });
      },
    });
    try {
      try {
        return await request(body, operation);
      } catch (error) {
        if (!finalRetryAuthorized || postAttempts !== 2) throw error;
        finalRetryAuthorized = false;
        logger('Protected checkpoint outage: verified predecessor allows one final identical retry');
        await delayImpl(1_000);
        // The fetch boundary above caps this call at one physical POST even
        // if the old requester would otherwise retry a transport error.
        return await request(body, operation);
      }
    } catch (error) {
      if (/^HTTP_(502|503|504|520)_UNKNOWN_UNCLASSIFIED$/.test(error.safeDiagnostic ?? '')) {
        error.safeDiagnostic = error.safeDiagnostic.replace('UNCLASSIFIED', 'READBACK_UNRESOLVED');
      }
      throw error;
    }
  };
}

export function rawCheckpointPublicationOutputs(result, metadata, targetReference) {
  if (!Number.isSafeInteger(result.centralVersion) || result.centralVersion < 1
    || result.checkpointAt !== targetReference
    || metadata?.productionReferenceAt !== targetReference
    || metadata.centralVersion !== result.centralVersion
    || typeof metadata.generationSha256 !== 'string'
    || !/^[a-f0-9]{64}$/.test(metadata.generationSha256)) {
    throw new Error('RAW_PUBLICATION_RECEIPT_UNAVAILABLE');
  }
  return `raw_s_central_version=${result.centralVersion}\n`
    + `raw_s_generation_sha256=${metadata.generationSha256}\n`;
}

async function main() {
  if (process.argv.length !== 3) throw new Error('Exactly one target reference is required');
  const targetReference = new Date(process.argv[2]).toISOString();
  const rpcRequest = createCheckpointPublicationRpcRequester();
  let metadata;
  const result = await publishProtectedRavScoreContinuationCheckpoint({
    targetReference,
    request: createProtectedRavScoreCheckpointVersionRequester(),
    diagnosticRequest: createProtectedRavScoreCheckpointDiagnosticRequester(),
    rpcRequest: async (body, operation) => {
      metadata = await rpcRequest(body, operation);
      return metadata;
    },
  });

  try {
    const outputPath = process.env.GITHUB_OUTPUT;
    if (!path.isAbsolute(outputPath ?? '')) throw new Error('Missing GitHub output');
    await fs.appendFile(outputPath, rawCheckpointPublicationOutputs(result, metadata, targetReference));
  } catch {
    // Publication has already been verified. A missing receipt prevents RAW retirement.
    console.warn('RAW_PUBLICATION_RECEIPT_UNAVAILABLE');
  }
  console.log(JSON.stringify(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.safeDiagnostic
      ? `${error.message} [${error.safeDiagnostic}]` : error.message);
    if (error.safeShapeSummary) console.error(JSON.stringify(error.safeShapeSummary));
    if (error.safeRejectionReasons) console.error(JSON.stringify(error.safeRejectionReasons));
    process.exitCode = 1;
  });
}
