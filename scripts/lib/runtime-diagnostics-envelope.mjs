import crypto from 'node:crypto';
import zlib from 'node:zlib';

export const RUNTIME_DIAGNOSTICS_ARCHIVE_SCHEMA_VERSION = 1;

const sha256 = buffer => crypto.createHash('sha256').update(buffer).digest('hex');

export function buildRuntimeDiagnosticsEnvelope(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Runtime-diagnostikken skal være et JSON-objekt');
  }

  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  const compressed = zlib.gzipSync(raw, { level: 9, mtime: 0 });
  const summary = {
    schemaVersion: payload.schemaVersion ?? null,
    generatedAt: payload.generatedAt ?? null,
    version: payload.version ?? null,
    componentCoverage: payload.componentCoverage ?? null,
    protectedRuntimeArchive: {
      schemaVersion: RUNTIME_DIAGNOSTICS_ARCHIVE_SCHEMA_VERSION,
      encoding: 'gzip-base64',
      mediaType: 'application/json',
      sha256: sha256(raw),
      uncompressedBytes: raw.length,
      compressedBytes: compressed.length,
      data: compressed.toString('base64')
    }
  };

  return {
    payload: summary,
    originalBytes: raw.length,
    storedBytes: Buffer.byteLength(JSON.stringify(summary), 'utf8')
  };
}

// Optional read-only measurements from the existing final public audit. A missing
// or mismatched report never becomes a new release gate or an invented zero.
export function attachPublicWeatherDiagnostics(payload, { manifestText, audit, coverage, trace } = {}) {
  const components = ['wind', 'wave', 'current', 'waterLevel', 'waterTemperature'];
  const count = value => Number.isSafeInteger(value) && value >= 0;
  try {
    const manifest = JSON.parse(manifestText);
    if (audit?.status !== 'passed' || audit.datasetId !== manifest.datasetId
      || audit.productionReferenceAt !== manifest.productionReferenceAt
      || payload.datasetId !== manifest.datasetId || payload.generatedAt !== manifest.generatedAt
      || payload.productionReferenceAt !== manifest.productionReferenceAt
      || manifest.zoneCount !== audit.coverage?.zoneCount
      || manifest.coastalPartCount !== audit.coverage?.partCount) return payload;
    const result = { ...payload };
    const expected = audit.coverage.partCount * audit.coverage.publicForecastHours;
    if (coverage?.scope === 'FINAL_PUBLIC_WEATHER_PER_COASTAL_PART_AND_FORECAST_HOUR'
      && coverage.publicManifestSha256 === sha256(Buffer.from(manifestText, 'utf8'))
      && coverage.productionReferenceAt === manifest.productionReferenceAt
      && coverage.expectedParts === manifest.coastalPartCount
      && coverage.expectedHours === audit.coverage.publicForecastHours
      && coverage.rawValuesIncluded === false && count(expected) && expected > 0) {
      const entries = [...components, 'allFive'].map(key => {
        const row = coverage.counts?.[key];
        if (!row || row.expected !== expected || ![row.available, row.missing, row.unknown].every(count)
          || row.available + row.missing + row.unknown !== expected) return null;
        return [key, { expected, available: row.available, missing: row.missing, unknown: row.unknown }];
      });
      const validEntries = entries.every(Boolean);
      const counts = validEntries ? Object.fromEntries(entries) : null;
      if (counts && components.every(key => counts[key].unknown === counts.allFive.unknown
        && counts[key].available >= counts.allFive.available && counts[key].missing <= counts.allFive.missing)
        && counts.allFive.missing <= components.reduce((sum,key)=>sum+counts[key].missing,0)) {
        result.publicWeatherCoverage = { datasetId: manifest.datasetId,
          productionReferenceAt: manifest.productionReferenceAt, detailsSha256: manifest.publicConditionDetailsSha256,
          zoneCount: manifest.zoneCount, partCount: manifest.coastalPartCount,
          expectedHours: coverage.expectedHours, counts };
      }
    }
    const ageComponents = components.slice(0, 4), groups = trace?.sourceAgeComparison;
    const publicAge = manifest.weatherSourceAge;
    if (trace?.datasetId === manifest.datasetId && trace.productionReferenceAt === manifest.productionReferenceAt
      && Array.isArray(groups) && publicAge?.productionReferenceAt === manifest.productionReferenceAt
      && groups.every(row => ageComponents.includes(row.component) && count(row.knownCount)
        && count(row.unknownComparableAgeCount) && (row.knownCount === 0 ? row.oldestKnownAgeHours === null
          : Number.isFinite(row.oldestKnownAgeHours) && row.oldestKnownAgeHours >= 0))) {
      const entries = ageComponents.map(component => {
        const matches = groups.filter(row => row.component === component);
        const knownCount = matches.reduce((sum, row) => sum + row.knownCount, 0);
        const unknownComparableAgeCount = matches.reduce((sum, row) => sum + row.unknownComparableAgeCount, 0);
        if (knownCount + unknownComparableAgeCount !== manifest.coastalPartCount) return null;
        return [component, { knownCount, unknownComparableAgeCount, oldestKnownAgeHours: knownCount
          ? Math.max(...matches.filter(row => row.knownCount).map(row => row.oldestKnownAgeHours)) : null }];
      });
      if (entries.every(Boolean) && ['knownCount', 'unknownComparableAgeCount'].every(key =>
        entries.reduce((sum, [, row]) => sum + row[key], 0) === publicAge[key])) {
        const ages = entries.map(([, row]) => row.oldestKnownAgeHours).filter(value => value !== null);
        const expectedOldest = publicAge.oldestKnownSourceReferenceAt === null ? null
          : (Date.parse(manifest.productionReferenceAt) - Date.parse(publicAge.oldestKnownSourceReferenceAt)) / 3600000;
        if ((ages.length ? Math.max(...ages) : null) === expectedOldest) {
          result.publicWeatherAgeByComponent = { datasetId: manifest.datasetId,
            productionReferenceAt: manifest.productionReferenceAt, detailsSha256: manifest.publicConditionDetailsSha256,
            components: Object.fromEntries(entries) };
        }
      }
    }
    return result;
  } catch { return payload; }
}
