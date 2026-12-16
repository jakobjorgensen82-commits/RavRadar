// Normal-weather boundary: pinned Python plan/transport -> real byte authority
// -> opaque PART index. No score formula, central geometry or datum changes.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { RAVSCORE_PUBLIC_FORECAST_HOURS } from '../../js/core/ravscore-model-contract.js';
import { loadCopernicusComponentAuthority, validateCopernicusComponentCandidates } from './copernicus-component-index.mjs';

const KOLLUND_TEMPERATURE_PART_ID = 'dk-b12-05-national-part-03';
const TEMPERATURE_CONTRACTS = new Set(['nws-temperature', 'baltic-temperature', 'baltic-temperature-202611']);
const TEMPERATURE_ATTEMPT_STATES = new Set(['PARSED', 'RETRYABLE_ERROR', 'STATIC_EVIDENCE_READY']);
const SAFE_TEMPERATURE_FAILURES = new Set([
  'CP_COMPONENT_DATASET_UPDATING',
  'CP_COMPONENT_STATIC_CELL_INELIGIBLE',
  'CP_COMPONENT_STATIC_FIELD_VALUE_MISSING',
  'CP_COMPONENT_STATIC_EVIDENCE_UNAVAILABLE',
  'CP_COMPONENT_STATIC_GRID_REFRESH_UNAVAILABLE',
  'CP_COMPONENT_SUBSET_TIMEOUT',
  'CP_COMPONENT_SUBSET_FAILED',
  'CP_COMPONENT_TRANSPORT_BUDGET_REACHED',
  'CP_COMPONENT_DOWNLOAD_BYTE_BUDGET_REACHED',
]);

// Use the original bounded attempt result, before it is aggregated or replaced
// by the upgrade pass. Keep the public location and counts only.
export function copernicusKollundTemperatureGapTrace({ needs, productionReferenceAt, result, transportFailure }) {
  const start = Date.parse(productionReferenceAt);
  const end = start + (RAVSCORE_PUBLIC_FORECAST_HOURS - 4) * 3_600_000;
  const times = new Set(needs.filter(row => row.partId === KOLLUND_TEMPERATURE_PART_ID
    && row.component === 'waterTemperature' && row.purpose === 'GAP')
    .map(row => Date.parse(row.validTime)).filter(time => time >= start && time < end));
  if (!times.size) return null;

  const admittedHours = new Set(result.candidates.filter(row => row.partId === KOLLUND_TEMPERATURE_PART_ID
    && row.component === 'waterTemperature').map(row => Date.parse(row.time)).filter(time => times.has(time)));
  const hourCount = value => Number.isSafeInteger(value) && value >= 0 && value <= 121 ? value : null;
  const attempts = transportFailure ? null : result.attempts.filter(attempt =>
    attempt?.partId === KOLLUND_TEMPERATURE_PART_ID && TEMPERATURE_CONTRACTS.has(attempt.contractKey))
    .map(attempt => ({
      contract: attempt.contractKey,
      state: TEMPERATURE_ATTEMPT_STATES.has(attempt.status) ? attempt.status : 'UNKNOWN',
      reason: SAFE_TEMPERATURE_FAILURES.has(attempt.reason) ? attempt.reason : attempt.reason ? 'OTHER' : null,
      requestParsedHours: hourCount(attempt.positiveCount),
      requestMissingHours: hourCount(attempt.missingCount),
    }));
  return {
    partId: KOLLUND_TEMPERATURE_PART_ID,
    productionReferenceAt,
    plannedGapHours: times.size,
    admittedGapHours: admittedHours.size,
    // These describe whole requests in the pass, which can include other hours.
    attempts,
  };
}

export function copernicusRetryableReasonCounts(attempts) {
  const counts = {};
  for (const attempt of attempts) {
    if (attempt?.status !== 'RETRYABLE_ERROR') continue;
    const supplied = attempt.reason;
    const code = typeof supplied === 'string' && /^CP_[A-Z0-9_]{1,80}$/.test(supplied)
      ? supplied : 'CP_COMPONENT_REQUEST_RETRYABLE_ERROR';
    counts[code] = (counts[code] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right, 'en')));
}

export async function runCopernicusComponentRuntime({ privateCacheRoot, bankPath, cacheDirectory,
  parts, productionReferenceAt, needs, retentionStartAt, retentionEndAt, budgetMs = 0,
  requestTimeoutMs, maximumRequests, maximumDownloadBytes,
  pythonExecutable = process.env.PYTHON ?? 'python', verificationTimeoutMs = 120_000,
} = {}) {
  if (!Array.isArray(parts) || !parts.length || !Array.isArray(needs)
    || typeof privateCacheRoot !== 'string' || !privateCacheRoot
    || typeof budgetMs !== 'number' || !Number.isFinite(budgetMs) || budgetMs < 0) {
    throw new Error('CP_COMPONENT_RUNTIME_ARGUMENTS_INVALID');
  }
  bankPath ??= path.join(privateCacheRoot, 'copernicus-component-bank.json');
  cacheDirectory ??= path.join(privateCacheRoot, 'copernicus-components');
  // Water level is DMI-only even for direct callers with an old need list.
  needs = needs.filter(row => row.component !== 'waterLevel');
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-cp-component-plan-'));
  let failed = false;
  try {
    const planInputPath = path.join(temporary, 'input.json');
    await fs.writeFile(planInputPath, JSON.stringify({ parts: parts.map(part => ({ partId: part.partId,
      parentZoneId: part.zoneId ?? part.parentZoneId ?? part.sourceZoneId, waterPoint: part.waterPoint })),
      productionReferenceAt, needs, retentionStartAt, retentionEndAt }), 'utf8');
    const base = { planInputPath, bankPath, cacheDirectory, pythonExecutable, timeoutMs: verificationTimeoutMs };
    let result, transportFailure = null;
    if (budgetMs > 0 && needs.length > 0) {
      try {
        result = await loadCopernicusComponentAuthority({ ...base, timeoutMs: budgetMs + verificationTimeoutMs,
          transportBudget: { budgetMs, requestTimeoutMs, maximumRequests, maximumDownloadBytes } });
      } catch (error) {
        // Checkpointed siblings survive a bounded process/transport failure.
        // Re-verification is offline and cannot start a fresh provider run.
        transportFailure = 'CP_COMPONENT_PRODUCER_FAILED_OR_TIMED_OUT';
        result = await loadCopernicusComponentAuthority(base);
      }
    } else result = await loadCopernicusComponentAuthority(base);
    const all = [...result.candidates, ...result.privateSupportCandidates];
    const index = validateCopernicusComponentCandidates(all, { parts, authority: result.authority });
    if (budgetMs > 0 && process.env.RAVSCORE_CURRENT_TRACE_PATH?.trim()) {
      const trace = copernicusKollundTemperatureGapTrace({ needs, productionReferenceAt, result, transportFailure });
      if (trace) console.log('COPERNICUS_KOLLUND_TEMPERATURE_GAPS ' + JSON.stringify(trace));
    }
    return { index, bankSha256: result.bankSha256, summary: { status: result.status, admittedCandidates: result.candidates.length,
      privateSupportCandidates: result.privateSupportCandidates.length, remainingNeeds: result.remainingNeeds.length,
      recordFailures: result.recordFailures.length, attempts: result.attempts.length,
      invalidOriginalRecordsReleasedForRetry: result.invalidOriginalRecordsReleasedForRetry,
      retryableAttempts: result.attempts.filter(row => row.status === 'RETRYABLE_ERROR').length,
      retryableReasons: copernicusRetryableReasonCounts(result.attempts), transportFailure,
      // Offline re-verification recovers the bank, not the interrupted
      // invocation's attempt log. Zero recovered attempts is not zero work.
      attemptCountsComplete: transportFailure === null } };
  } catch (error) { failed = true; throw error; }
  finally {
    try { await fs.rm(temporary, { recursive: true, force: true }); }
    catch (error) { if (!failed) throw error; }
  }
}
