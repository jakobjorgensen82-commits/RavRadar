#!/usr/bin/env node
import assert from 'node:assert/strict';
import { buildWeatherOperationalControlSummary, readWeatherBuildMemoryPeaks }
  from './weather-operational-control-summary.mjs';

const input = {
  sourceHead: 'a'.repeat(40),
  runId: '35320738621',
  runAttempt: '1',
};

const degraded = buildWeatherOperationalControlSummary({
  ...input,
  checks: [
    'runtime-audit|diagnostic|failure',
    'full-validation|diagnostic|failure',
    'release-gate|diagnostic|success',
    'protected-admin-sync|operation|failure',
    'pages-privacy|safety|success',
  ],
});
assert.equal(degraded.status, 'DEGRADED');
assert.equal(degraded.deploymentDisposition, 'CONTINUE_WITH_VALID_WEATHER');
assert.equal(degraded.diagnosticFailureCount, 2);
assert.equal(degraded.operationFailureCount, 1);
assert.equal(degraded.safetyFailureCount, 0);
assert.deepEqual(degraded.failureIds, [
  'runtime-audit',
  'full-validation',
  'protected-admin-sync',
]);
assert.equal(degraded.privatePayloadIncluded, false);

const unsafe = buildWeatherOperationalControlSummary({
  ...input,
  checks: [
    'runtime-audit|diagnostic|success',
    'pages-privacy|safety|failure',
  ],
});
assert.equal(unsafe.deploymentDisposition, 'BLOCK_UNSAFE_ARTIFACT');
assert.equal(unsafe.safetyFailureCount, 1);

assert.throws(() => buildWeatherOperationalControlSummary({
  ...input,
  checks: [
    'runtime-audit|diagnostic|success',
    'runtime-audit|diagnostic|failure',
  ],
}), /duplicate/);
assert.throws(() => buildWeatherOperationalControlSummary({
  ...input,
  checks: ['bad|unknown|failure'],
}), /id\|kind\|outcome/);

const basis = { kind: 'ordinary-weather-build-memory', basis: 'linux-cgroup-since-creation' };
const fixture = files => async filename => {
  if (!Object.hasOwn(files, filename)) throw new Error('test file not present');
  return files[filename];
};

assert.deepEqual(await readWeatherBuildMemoryPeaks(1001, fixture({
  '/proc/self/cgroup': '0::/user.slice/user-1001.slice/session-3.scope\n',
  '/sys/fs/cgroup/user.slice/user-1001.slice/memory.peak': '3150766080\n',
})), { ...basis, sharedScopePeakBytes: 3150766080 });

assert.deepEqual(await readWeatherBuildMemoryPeaks(1001, fixture({
  '/proc/self/cgroup': '0::/system.slice/runner.service\n',
  '/sys/fs/cgroup/system.slice/runner.service/memory.peak': '2110000',
  '/sys/fs/cgroup/user.slice/user-1001.slice/memory.peak': '3150000',
})), { ...basis, runnerScopePeakBytes: 2110000, providerScopePeakBytes: 3150000 });

assert.deepEqual(await readWeatherBuildMemoryPeaks(1001, fixture({
  '/proc/self/cgroup': '0::/user.slice/user-1001.slice/session-3.scope\n',
  '/sys/fs/cgroup/user.slice/user-1001.slice/session-3.scope/memory.peak': '2100000',
})), { ...basis, runnerScopePeakBytes: 2100000, providerScopePeakBytes: null });

assert.deepEqual(await readWeatherBuildMemoryPeaks(1001, fixture({
  '/proc/self/cgroup': '0::/\n',
  '/sys/fs/cgroup/user.slice/user-1001.slice/memory.peak': 'not available',
})), { ...basis, runnerScopePeakBytes: null, providerScopePeakBytes: null });

console.log('Weather operational control summary tests: passed');
