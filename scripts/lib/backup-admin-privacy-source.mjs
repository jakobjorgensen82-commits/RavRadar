import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const migrations = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));

export const BACKUP_ADMIN_PRIVACY_MIGRATION = Object.freeze({
  version: '20261201002300',
  filename: '20261201002300_backup_admin_privacy_metadata.sql',
  sha256: '8112f63b6474749bd303e722f1167301f9caee2a2a707cc72f3391fe854096e0',
});

export async function readBackupAdminPrivacySql(directory = migrations) {
  const descriptor = BACKUP_ADMIN_PRIVACY_MIGRATION;
  const file = path.join(directory, descriptor.filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 16_384);
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length, stat.size);
  const sql = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replaceAll('\r\n', '\n');
  assert.equal(createHash('sha256').update(sql).digest('hex'), descriptor.sha256);
  return sql;
}
