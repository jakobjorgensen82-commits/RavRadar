import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS_DIRECTORY = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));

export const ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION = Object.freeze({
  version: '20261129003000',
  filename: '20261129003000_account_erasure_expert_address.sql',
  sha256: 'b107476264ed4cf48190e072f44bc76a5e422470088f20f78cd48af59acebf8d',
});

export async function readAccountErasureExpertAddressSql(migrationsDirectory = MIGRATIONS_DIRECTORY) {
  const migration = ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION;
  const file = path.join(migrationsDirectory, migration.filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 65_536,
    'Expert address migration must be a bounded regular file');
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length, stat.size);
  const sql = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replaceAll('\r\n', '\n');
  assert.equal(createHash('sha256').update(sql).digest('hex'), migration.sha256,
    'Exact account erasure expert address SQL required');
  return sql;
}
