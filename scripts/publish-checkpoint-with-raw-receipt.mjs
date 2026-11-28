import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  PROTECTED_RAVSCORE_CHECKPOINT_DOCUMENT_KEY,
  createProtectedRavScoreCheckpointDiagnosticRequester,
  createProtectedRavScoreCheckpointRequester,
  createProtectedRavScoreCheckpointRpcRequester,
  createProtectedRavScoreCheckpointVersionRequester,
  publishProtectedRavScoreContinuationCheckpoint,
} from './protected-ravscore-continuation-checkpoint.mjs';

const GATEWAY_RECOVERY_DELAY_MS = 15_000;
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
    const request = createProtectedRavScoreCheckpointRpcRequester({
      ...connection, delayImpl, logger,
      fetchImpl: async (url, options) => {
        postAttempts += 1;
        const response = await fetchImpl(url, options);
        if (response.status !== 520) return response;
        // The gateway can replace the reply with a page larger than the CAS
        // metadata limit. Discard that body and establish the write outcome.
        void response.body?.cancel().catch(() => {});
        let retry = false;
        try {
          await delayImpl(GATEWAY_RECOVERY_DELAY_MS);
          const sent = JSON.parse(options.body);
          const version = exactCheckpointRow(await requestVersion(
            `${checkpointFilter}&select=document_key,version&limit=2`,
          ))?.version ?? 0;
          retry = postAttempts === 1 && version === sent.p_expected_version;
          if (version === sent.p_expected_version + 1) {
            const row = exactCheckpointRow(await requestCheckpoint(
              `${checkpointFilter}&select=document_key,payload,version&limit=2`,
            ));
            if (row?.version === version && isDeepStrictEqual(row.payload, sent.p_payload)) {
              const payload = row.payload;
              logger('Protected checkpoint HTTP 520: exact readback confirmed the save');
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
          }
        } catch {
          // An unreadable or conflicting row must never trigger a POST retry.
        }
        if (retry) {
          logger('Protected checkpoint HTTP 520: verified predecessor allows one identical retry');
          // Signal transport unavailability to the existing, shared two-attempt
          // POST loop so it resends the original serialized request.
          throw new Error('Protected checkpoint gateway response unavailable');
        }
        return new Response(null, { status: 520 });
      },
    });
    try {
      return await request(body, operation);
    } catch (error) {
      if (error.safeDiagnostic === 'HTTP_520_UNKNOWN_UNCLASSIFIED') {
        error.safeDiagnostic = 'HTTP_520_UNKNOWN_READBACK_UNRESOLVED';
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
