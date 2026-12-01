import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const migrations = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));

export const ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION = Object.freeze({
  version: '20261201101600',
  filename: '20261201101600_account_session_activity_guard_off.sql',
  sha256: '74988d2f9096f8106ec130165617257873de91b8a5e2e9a4ddec7e9fc988709b',
});

export async function readAccountSessionActivityGuardSql(directory = migrations) {
  const descriptor = ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION;
  const file = path.join(directory, descriptor.filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 16_384);
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length, stat.size);
  const sql = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replaceAll('\r\n', '\n');
  assert.equal(createHash('sha256').update(sql).digest('hex'), descriptor.sha256);
  return sql;
}
