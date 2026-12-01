import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const migrations = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));

export const STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION = Object.freeze({
  version:'20261201150000',
  name:'account_statistics_preference_profile_share',
  filename:'20261201150000_account_statistics_preference_profile_share.sql',
  sha256:'b342523404d2697ed58bba4a21e4291e747fab032985015d98dd5dc1c597429f',
  ledgerStatementCount:4,
  setterBodySha256:'973a094ff74a2a60f3ea29aeb55735a9d4c52697ace2e8aa080554896b971a3a',
  setterStatementSha256:'3df59a7aaf9ec5677b479f8b565ac5e08698fbd91bd9559afaed43dbb0156a1b',
});

export async function readStatisticsPreferenceProfileShareSql(directory = migrations) {
  const {filename,sha256} = STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION;
  const file = path.join(directory,filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 16_384);
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length,stat.size);
  const sql = new TextDecoder('utf-8',{fatal:true}).decode(bytes).replaceAll('\r\n','\n');
  assert.equal(createHash('sha256').update(sql).digest('hex'),sha256);
  return sql;
}
