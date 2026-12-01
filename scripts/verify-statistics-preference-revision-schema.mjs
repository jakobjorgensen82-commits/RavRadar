#!/usr/bin/env node
// Explicit revision-phase readback only. The original schema1 CLI is unchanged.
import {fileURLToPath} from 'node:url';
import {verifyInstalledStatisticsPreferenceRevisionSchema,verifyInstalledStatisticsPreferenceProfileShareSchema}
  from './verify-account-assistant-schema.mjs';
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
  try {
    const current=process.argv.length===3&&process.argv[2]==='--current';
    if((process.argv.length!==2&&!current) || process.env.GITHUB_EVENT_NAME!=='workflow_dispatch'
      || process.env.GITHUB_REF!=='refs/heads/main' || process.env.GITHUB_RUN_ATTEMPT!=='1') {
      throw new Error('STATISTICS_PREFERENCE_REVISION_CALLER_REQUIRED');
    }
    const accessToken=process.env.SUPABASE_ACCESS_TOKEN;
    console.log(JSON.stringify(current
      ?await verifyInstalledStatisticsPreferenceProfileShareSchema({accessToken,phase:'current'})
      :await verifyInstalledStatisticsPreferenceRevisionSchema({accessToken})));
  } catch {
    // Never print response content, raw SQL exception, credentials or user data.
    console.error('STATISTICS_PREFERENCE_REVISION_SCHEMA_READBACK_FAILED');process.exitCode=1;
  }
}
