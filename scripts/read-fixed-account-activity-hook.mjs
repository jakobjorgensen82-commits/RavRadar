import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { appendFileSync, constants as fsFlags, closeSync, fstatSync, openSync, readSync, unlinkSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { readFixedNativeActivityReceiptSource, fixedNativeActivityReceiptMigration, fixedNativeActivityReceiptArmQuery, buildFixedNativeActivityReceiptQuery } from './lib/account-native-activity-receipt-source.mjs';
export { readFixedNativeActivityReceiptSource, fixedNativeActivityReceiptMigration, fixedNativeActivityReceiptArmQuery };

const ACCOUNT_PROJECT_REF = 'afqhhdrkjfjtpadntdzo';
export const FIXED_ACCOUNT_SUPABASE_ORIGIN = `https://${ACCOUNT_PROJECT_REF}.supabase.co`;
const AUTH_CONFIG_URL = `https://api.supabase.com/v1/projects/${ACCOUNT_PROJECT_REF}/config/auth`;
const DATABASE_QUERY_URL = 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query';
const ACTIVITY_HOOK_URI = 'pg-functions://postgres/public/account_native_activity_token_hook';
const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const MAX_RESPONSE_BYTES = 64 * 1024;
const REQUEST_TIMEOUT_MS = 12000;
const VERIFIED_NATIVE_RECEIPT_STATES = new Set(['NATIVE_RECEIPT_UNARMED', 'NATIVE_RECEIPT_ARMED', 'NATIVE_CAPTURE_OBSERVED']);
const SIGNUP_BOOTSTRAP_BODIES = new Map([
  // Immutable shipped installer bodies, trimmed like the existing catalog hashes.
  ['c505d852be7a5000f4068e6b3f69dc130a34403d1e491664f1be1b6cc019f247', '4.0.43'],
  // The same 4.0.43 body with CRLF at its 12 existing line breaks, outside literals.
  ['efba65291e0a6a96806fcb7bcbf325c9fe15d562d612b954e05a3c117bb7ef2b', '4.0.43'],
  ['d4df42879d3f192c86ef8a33fd094e21bbdd30835006531793c5f5ba08a4dbd3', '4.0.41'],
]);

// Project the trigger and its target function directly from the catalogs.
// In particular, the query never reads rows from auth.users or public.profiles.
function includeSignupBootstrapMetadata(receiptQuery) {
  return String.raw`select receipt.*, (
    select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'triggerMatches', not t.tgisinternal and t.tgenabled = 'O' and t.tgtype = 21
        and t.tgnargs = 0 and t.tgqual is null and t.tgattr::text = email.attnum::text
        and t.tgoldtable is null and t.tgnewtable is null,
      'functionMatches', pn.nspname = 'public' and p.proname = 'handle_new_ravradar_user'
        and p.pronargs = 0 and p.prokind = 'f' and p.prorettype = 'pg_catalog.trigger'::pg_catalog.regtype
        and p.prosecdef and not p.proretset and p.provolatile = 'v' and l.lanname = 'plpgsql'
        and p.proconfig = array['search_path=public'],
      'ownerMatches', owner.rolname = 'postgres' and (owner.rolsuper or owner.rolbypassrls),
      'bodySha256', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
        pg_catalog.btrim(p.prosrc, E' \n\r\t'), 'UTF8')), 'hex'),
      'executeAcl', (select case
        when pg_catalog.bool_or(a.grantee <> p.proowner and a.privilege_type = 'EXECUTE' and a.is_grantable)
          then 'NON_OWNER_GRANT_OPTION'
        when pg_catalog.bool_or(a.grantee <> p.proowner and
          (a.grantor <> p.proowner or a.privilege_type <> 'EXECUTE' or a.is_grantable
            or (a.grantee <> 0 and not coalesce(grantee.rolname in ('anon', 'authenticated', 'service_role'), false))))
          then 'UNREVIEWED'
        when pg_catalog.bool_or(a.grantee <> p.proowner and a.grantee <> 0)
          then 'DOCUMENTED_API_ROLE_GRANTS_ONLY'
        when pg_catalog.bool_or(a.grantee = 0)
          then 'HISTORICAL_PUBLIC_EXECUTE'
        else 'OWNER_ONLY' end
        from pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) a
        left join pg_catalog.pg_roles grantee on grantee.oid = a.grantee)))
    from pg_catalog.pg_trigger t
    join pg_catalog.pg_class c on c.oid = t.tgrelid
    join pg_catalog.pg_namespace cn on cn.oid = c.relnamespace
    join pg_catalog.pg_attribute email on email.attrelid = c.oid
      and email.attname = 'email' and email.attnum > 0 and not email.attisdropped
    join pg_catalog.pg_proc p on p.oid = t.tgfoid
    join pg_catalog.pg_namespace pn on pn.oid = p.pronamespace
    join pg_catalog.pg_language l on l.oid = p.prolang
    join pg_catalog.pg_roles owner on owner.oid = p.proowner
    where cn.nspname = 'auth' and c.relname = 'users' and c.relkind = 'r'
      and t.tgname = 'on_auth_user_created_ravradar'
  ) as "signupBootstrap" from (${receiptQuery.trim().replace(/;$/, '')}) receipt;`;
}

function projectSignupBootstrap(rows) {
  if (rows === null) return { status: 'SIGNUP_BOOTSTRAP_MISSING' };
  const row = Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
  if (!onlyKeys(row, ['triggerMatches', 'functionMatches', 'ownerMatches', 'bodySha256', 'executeAcl'])
    || row.triggerMatches !== true || row.functionMatches !== true || row.ownerMatches !== true)
    return { status: 'SIGNUP_BOOTSTRAP_REFUSED' };
  const installerVersion = SIGNUP_BOOTSTRAP_BODIES.get(row.bodySha256);
  if (!installerVersion) return { status: 'SIGNUP_BOOTSTRAP_UNRECOGNIZED_BODY' };
  if (!['OWNER_ONLY', 'HISTORICAL_PUBLIC_EXECUTE'].includes(row.executeAcl)) {
    const executeAcl = ['DOCUMENTED_API_ROLE_GRANTS_ONLY', 'NON_OWNER_GRANT_OPTION'].includes(row.executeAcl)
      ? row.executeAcl : 'UNREVIEWED';
    return { status: 'SIGNUP_BOOTSTRAP_UNREVIEWED_ACL', installerVersion, executeAcl };
  }
  return { status: 'SIGNUP_BOOTSTRAP_CATALOG_VERIFIED', installerVersion, executeAcl: row.executeAcl };
}

export function isFixedActivityHookReadOwner(env) {
  return isFixedHostedWorkflowOwner(env, 'deploy-trip-storage.yml');
}

function isFixedHostedWorkflowOwner(env, workflow) {
  return env?.GITHUB_ACTIONS === 'true'
    && env.RUNNER_ENVIRONMENT === 'github-hosted'
    && env.GITHUB_REPOSITORY === REPOSITORY
    && env.GITHUB_EVENT_NAME === 'workflow_dispatch'
    && env.GITHUB_REF === 'refs/heads/main'
    && env.GITHUB_RUN_ATTEMPT === '1'
    && env.GITHUB_WORKFLOW_REF === REPOSITORY + '/.github/workflows/' + workflow + '@refs/heads/main';
}

async function readBoundedJson(response, maximumBytes = MAX_RESPONSE_BYTES) {
  const declaredLength = response.headers.get('content-length');
  if (declaredLength !== null && (!/^[0-9]+$/.test(declaredLength) || Number(declaredLength) > maximumBytes)) {
    return null;
  }
  if (!response.body) return null;

  // The management response may contain secrets. Keep it transient and return no fields from it.
  const bytes = new Uint8Array(maximumBytes);
  let length = 0;
  for await (const chunk of response.body) {
    if (!(chunk instanceof Uint8Array) || chunk.byteLength > bytes.length - length) return null;
    bytes.set(chunk, length);
    length += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
}

async function readConfig(response) {
  const config = await readBoundedJson(response);
  return config && typeof config === 'object' && !Array.isArray(config) ? config : null;
}

function classifyDisabledHookUri(uri) {
  if (uri === null || uri === '') return 'EMPTY';
  if (typeof uri !== 'string' || !uri.trim()) return 'UNPROVED';
  return uri === ACTIVITY_HOOK_URI ? 'EXPECTED' : 'DIFFERENT';
}

async function readFixedAccountActivityHookConfig({ accessToken, fetchImpl = globalThis.fetch }) {
  if (typeof accessToken !== 'string' || !accessToken.trim()) return { status: 'CREDENTIAL_UNAVAILABLE' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(AUTH_CONFIG_URL, {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json' },
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (response.redirected) return { status: 'CONFIG_UNAVAILABLE' };
    if (response.status === 401 || response.status === 403) return { status: 'PERMISSION_REFUSED' };
    if (response.status !== 200) return { status: 'CONFIG_UNAVAILABLE' };

    const config = await readConfig(response);
    return config ? { status: 'CONFIG_READ', config } : { status: 'CONFIG_UNAVAILABLE' };
  } catch {
    // Do not expose provider messages, the response, or the exception cause.
    return { status: 'CONFIG_UNAVAILABLE' };
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}

function projectHookConfig(config) {
  const enabled = config.hook_custom_access_token_enabled;
  const uri = config.hook_custom_access_token_uri;
  if (enabled === false) return { status: 'HOOK_DISABLED', disabledHookUri: classifyDisabledHookUri(uri) };
  if (enabled !== true || typeof uri !== 'string' || !uri.trim()) return { status: 'CONFIG_UNAVAILABLE' };
  return { status: uri === ACTIVITY_HOOK_URI ? 'HOOK_ENABLED_EXPECTED' : 'HOOK_ENABLED_DIFFERENT' };
}

export async function readFixedAccountActivityHookProjection(options) {
  const result = await readFixedAccountActivityHookConfig(options);
  return result.status === 'CONFIG_READ' ? projectHookConfig(result.config) : result;
}

// Library-only preparation: no CLI/write owner or hosted activation is supplied here.
// One admitted caller must hold the production writer window and qualify the live
// schema/ACL and Auth configuration before using this controller. GET is no proof
// of auth:write. Keep the exact prior null/empty URI only in this transient closure.
export function createFixedAccountActivityHookController({ accessToken, fetchImpl = globalThis.fetch }) {
  let busy = false;
  let unresolved = false;
  let rollbackAvailable = false;
  let priorUri;
  const attempted = new Set();

  async function patch(payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetchImpl(AUTH_CONFIG_URL, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      });
      if (response.redirected) return 'UNKNOWN';
      if (response.status === 401 || response.status === 403) return 'PERMISSION_REFUSED';
      if (response.status !== 200) return 'UNKNOWN';
      // The response can contain unrelated secrets; bound it, then discard it.
      return await readConfig(response) ? 'ACKNOWLEDGED' : 'UNKNOWN';
    } catch {
      return 'UNKNOWN';
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  }

  async function operate(operation) {
    if (busy) return { status: 'OPERATION_IN_PROGRESS' };
    if (unresolved) return { status: 'WRITE_UNRESOLVED' };
    if (operation === 'rollback' && !rollbackAvailable) return { status: 'ROLLBACK_NOT_AVAILABLE' };
    // GET may return null, but the supported PATCH body documents a string URI.
    // Preserve that distinction; explicit disable remains available without a
    // speculative null PATCH or a false claim of exact prior-state restoration.
    if (operation === 'rollback' && priorUri === null) return { status: 'ROLLBACK_URI_UNPROVED' };
    if (attempted.has(operation)) return { status: 'OPERATION_ALREADY_ATTEMPTED' };
    attempted.add(operation);
    busy = true;
    try {
      const before = await readFixedAccountActivityHookConfig({ accessToken, fetchImpl });
      if (before.status !== 'CONFIG_READ') return { status: before.status };
      const enabled = before.config.hook_custom_access_token_enabled;
      const uri = before.config.hook_custom_access_token_uri;
      if (operation === 'enable') {
        if (enabled !== false || (uri !== null && uri !== '')) return { status: 'PRECONDITION_REFUSED' };
        priorUri = uri;
      } else if (enabled !== true || uri !== ACTIVITY_HOOK_URI) {
        return { status: 'PRECONDITION_REFUSED' };
      }
      const target = {
        hook_custom_access_token_enabled: operation === 'enable',
        hook_custom_access_token_uri: operation === 'rollback' ? priorUri : ACTIVITY_HOOK_URI,
      };
      rollbackAvailable = false;
      const outcome = await patch(target);
      if (outcome === 'PERMISSION_REFUSED') return { status: 'PERMISSION_REFUSED' };
      // An unknown PATCH can still be in flight. Even a matching GET is only an
      // observation: never turn it into rollback/retry authority in this instance.
      const after = await readFixedAccountActivityHookConfig({ accessToken, fetchImpl });
      const matches = after.status === 'CONFIG_READ'
        && after.config.hook_custom_access_token_enabled === target.hook_custom_access_token_enabled
        && after.config.hook_custom_access_token_uri === target.hook_custom_access_token_uri;
      if (outcome !== 'ACKNOWLEDGED' || !matches) {
        unresolved = true;
        return { status: 'WRITE_UNRESOLVED', patchOutcome: outcome,
          readback: after.status === 'CONFIG_READ' ? projectHookConfig(after.config) : { status: after.status } };
      }
      rollbackAvailable = operation === 'enable';
      return { status: operation === 'enable' ? 'HOOK_ENABLED_VERIFIED'
        : operation === 'rollback' ? 'HOOK_ROLLBACK_VERIFIED' : 'HOOK_DISABLED_VERIFIED' };
    } finally {
      busy = false;
    }
  }

  return Object.freeze({
    enable: () => operate('enable'),
    disable: () => operate('disable'),
    rollback: () => operate('rollback'),
  });
}


const WRITE_CONFIRMATIONS = Object.freeze({
  enable: 'ENABLE-FIXED-ACCOUNT-ACTIVITY-HOOK',
  disable: 'DISABLE-FIXED-ACCOUNT-ACTIVITY-HOOK',
  arm: 'ARM-FIXED-ACCOUNT-ACTIVITY-RECEIPT',
  'coverage-start': 'START-COVERAGE-AFTER-OBSERVED-ORDINARY-LOGIN',
});

function isFixedActivityHookConfigurationOwner(env) {
  return env !== null && typeof env === 'object' && !Array.isArray(env)
    && isFixedActivityHookReadOwner(env)
    && env.GITHUB_JOB === 'configure-fixed-account-activity-hook'
    && /^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '');
}

export function isFixedActivityHookWriteOwner(env, operation) {
  return isFixedActivityHookConfigurationOwner(env)
    && Object.hasOwn(WRITE_CONFIRMATIONS, operation)
    && env.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION === operation
    && env.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION === WRITE_CONFIRMATIONS[operation]
    && (operation !== 'coverage-start' || env.RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED === 'false');
}

function isFixedAccountActivityMetadataReadOwner(env, operation) {
  return env !== null && typeof env === 'object' && !Array.isArray(env)
    && isFixedActivityHookReadOwner(env)
    && env.GITHUB_JOB === 'read-fixed-supabase-metadata'
    && /^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '')
    && env.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION === operation;
}

export function isFixedActivityHookCatalogReadOwner(env) {
  return isFixedAccountActivityMetadataReadOwner(env, 'catalog-read');
}

function onlyKeys(value, expected) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === expected.length
    && Object.keys(value).sort().join('\n') === [...expected].sort().join('\n');
}

const MANUAL_CATALOG_MAX_BYTES = 32768;
const MANUAL_CATALOG_HTTP_STATUSES = new Set([400,401,403,404,408,409,422,429,500,502,503,504]);
const MANUAL_CATALOG_SQLSTATES = new Set(['42501','42703','42883','42P01','55P03','57014','25006']);
const MANUAL_CATALOG_PERMISSION_TARGETS = new Map([
  ['permission denied for function account_erasure_check_metadata', 'CHECK_METADATA_EXECUTE'],
  ['permission denied for schema auth', 'AUTH_SCHEMA_USAGE'],
  ['permission denied for schema extensions', 'EXTENSIONS_SCHEMA_USAGE'],
  ['permission denied for function digest', 'DIGEST_EXECUTE'],
  ['permission denied for table pg_constraint', 'CHECK_CATALOG_READ'],
]);
const MANUAL_CATALOG_VALIDATION = new Set([
  'CATALOG_ENVELOPE','TABLE_CONTRACT','COLUMN_CONTRACT','INDEX_CONTRACT',
  'FUNCTION_CONTRACT','TRIGGER_CONTRACT','CHECK_FORMAT',
]);

function manualCatalogSqlState(value) {
  const message = typeof value?.message === 'string' ? value.message : '';
  const reported = [value?.code, value?.sqlstate, value?.error?.code,
    /^(?:Failed to run SQL query: )?ERROR:\s+([A-Z0-9]{5})(?=[:\s])/i.exec(message)?.[1]?.toUpperCase()];
  return reported.find(code => MANUAL_CATALOG_SQLSTATES.has(code));
}

export async function diagnoseFixedManualAccountErasureCatalog({ env, accessToken, fetchImpl = globalThis.fetch }) {
  const refused = (category, detail = {}) => ({ status: 'MANUAL_CATALOG_DIAGNOSTIC_REFUSED', category, ...detail });
  if (!isFixedAccountActivityMetadataReadOwner(env, 'manual-catalog-diagnose')) return refused('OWNER_REQUIRED');
  if (typeof accessToken !== 'string' || !accessToken.length || /[\r\n]/.test(accessToken)) return refused('CREDENTIAL_UNAVAILABLE');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let phase = 'REQUEST';
  try {
    const { accountErasureCatalogQuery, verifyAccountErasureCatalogMetadata } = await import('./verify-account-erasure-schema.mjs');
    const response = await fetchImpl('https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query', {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { authorization: 'Bearer ' + accessToken, 'content-type': 'application/json' },
      body: JSON.stringify({ query: accountErasureCatalogQuery, read_only: true }),
    });
    if (response.redirected) return refused('HTTP_REDIRECT');
    if (response.status !== 201) {
      const httpStatus = MANUAL_CATALOG_HTTP_STATUSES.has(response.status) ? response.status : null;
      const error = [400,422,500].includes(httpStatus)
        ? await readBoundedJson(response, MANUAL_CATALOG_MAX_BYTES).catch(() => null) : null;
      const sqlState = manualCatalogSqlState(error);
      // The provider message remains private. Only exact known permission targets get a category.
      const permissionMessage = sqlState === '42501' && typeof error?.message === 'string'
        ? error.message.split(/\r?\n/, 1)[0]
          .replace(/^(?:Failed to run SQL query: )?ERROR:\s+(?:42501:\s+)?/i, '').trim() : null;
      const permissionTarget = MANUAL_CATALOG_PERMISSION_TARGETS.get(permissionMessage);
      return refused('HTTP_STATUS', { httpStatus, ...(sqlState ? { sqlState } : {}),
        ...(permissionTarget ? { permissionTarget } : {}) });
    }
    phase = 'RESPONSE_BODY';
    const value = await readBoundedJson(response, MANUAL_CATALOG_MAX_BYTES);
    if (value === null) return refused('RESPONSE_BODY');
    phase = 'CATALOG_UNCLASSIFIED';
    const rows = Array.isArray(value) ? value : onlyKeys(value, ['result']) ? value.result
      : onlyKeys(value, ['data']) ? value.data : null;
    verifyAccountErasureCatalogMetadata(rows);
    return { status: 'MANUAL_CATALOG_DIAGNOSTIC_PASS', checkExpressionSemanticsVerified: false };
  } catch (error) {
    if (controller.signal.aborted) return refused('RESPONSE_DEADLINE');
    return refused(MANUAL_CATALOG_VALIDATION.has(error?.catalogCategory) ? error.catalogCategory : phase);
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}

// Reuse the installed OFF catalog and its source/body/ACL verifier. The sole
// additional catalog fact is schema USAGE, never table rows or arbitrary SQL.
// Historical CHECK-expression qualification remains the installation's proof;
// this read must not manufacture a fresh native or hosted login result.
export async function readFixedAccountActivityHookCatalog({ accessToken, fetchImpl = globalThis.fetch }) {
  if (typeof accessToken !== 'string' || !accessToken.trim()) return { status: 'CREDENTIAL_UNAVAILABLE' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const { accountInactivityCatalogQuery, verifyAccountInactivityCatalogMetadata } = await import('./verify-account-erasure-schema.mjs');
    const query = "select saved.metadata, pg_catalog.has_schema_privilege('supabase_auth_admin','public','USAGE') as \"authAdminPublicUsage\" from ("
      + accountInactivityCatalogQuery.trim().replace(/;$/, '') + ') as saved;';
    const response = await fetchImpl('https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query', {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, read_only: true }),
    });
    if (response.redirected) return { status: 'HOOK_CATALOG_UNAVAILABLE' };
    if (response.status === 401 || response.status === 403) return { status: 'HOOK_CATALOG_PERMISSION_REFUSED' };
    if (response.status !== 201) return { status: 'HOOK_CATALOG_UNAVAILABLE' };
    const value = await readBoundedJson(response);
    const rows = Array.isArray(value) ? value : onlyKeys(value, ['result']) ? value.result : onlyKeys(value, ['data']) ? value.data : null;
    if (!Array.isArray(rows) || rows.length !== 1 || !onlyKeys(rows[0], ['metadata', 'authAdminPublicUsage'])
      || rows[0].authAdminPublicUsage !== true) return { status: 'HOOK_CATALOG_REFUSED' };
    let result;
    try { result = verifyAccountInactivityCatalogMetadata([{ metadata: rows[0].metadata }]); }
    catch { return { status: 'HOOK_CATALOG_REFUSED' }; }
    // The reused validator also serves isolated rr_native_test databases.
    // The hosted activation owner accepts only the actual production owner.
    if (result.catalogVerified !== true || rows[0].metadata.functions.account_native_activity_token_hook.owner !== 'postgres')
      return { status: 'HOOK_CATALOG_REFUSED' };
    return { status: 'HOOK_CATALOG_VERIFIED', publicSchemaUsage: true,
      sourceBodyAndAclVerified: true, checkExpressionSemanticsVerified: result.checkExpressionSemanticsVerified };
  } catch {
    return { status: 'HOOK_CATALOG_UNAVAILABLE' };
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}

async function armFixedNativeActivityReceipt({ accessToken, fetchImpl }) {
  const before = await readFixedNativeActivityReceiptState({ accessToken, fetchImpl });
  if (['NATIVE_RECEIPT_ARMED', 'NATIVE_CAPTURE_OBSERVED'].includes(before.status)) {
    return { status: 'NATIVE_RECEIPT_ARM_PRECONDITION_REFUSED', receiptStatus: before.status };
  }
  if (before.status !== 'NATIVE_RECEIPT_UNARMED') return { status: before.status };
  const hook = await readFixedAccountActivityHookProjection({ accessToken, fetchImpl });
  if (hook.status !== 'HOOK_DISABLED' || hook.disabledHookUri !== 'EMPTY') {
    return { status: 'NATIVE_RECEIPT_ARM_AUTH_DISABLED_EMPTY_REQUIRED' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let acknowledged = false;
  try {
    const response = await fetchImpl(DATABASE_QUERY_URL, {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: fixedNativeActivityReceiptArmQuery, read_only: false }),
    });
    if (!response.redirected && (response.status === 401 || response.status === 403)) {
      return { status: 'NATIVE_RECEIPT_ARM_PERMISSION_REFUSED' };
    }
    acknowledged = !response.redirected && response.status === 201;
  } catch {
    // The transaction may still commit after an interrupted request.
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }

  const { policyEpochSha256, ...after } = await readFixedNativeActivityReceiptState({ accessToken, fetchImpl });
  if (!acknowledged || after.status !== 'NATIVE_RECEIPT_ARMED'
    || after.armEpochSha256 !== before.armEpochSha256
    || policyEpochSha256 !== before.policyEpochSha256
    || after.coverageEpochSha256 !== policyEpochSha256 || after.armedAt <= before.observedAt) {
    return { status: 'NATIVE_RECEIPT_ARM_WRITE_UNRESOLVED', receiptStatus: after.status };
  }
  return { ...after, status: 'NATIVE_RECEIPT_ARMED_VERIFIED' };
}

async function startFixedAccountActivityCoverage({ accessToken, fetchImpl }) {
  const hook = await readFixedAccountActivityHookProjection({ accessToken, fetchImpl });
  if (hook.status !== 'HOOK_ENABLED_EXPECTED') return { status: 'COVERAGE_START_AUTH_HOOK_REQUIRED' };

  const before = await readFixedNativeActivityReceipt({ accessToken, fetchImpl });
  if (before.status !== 'NATIVE_CAPTURE_OBSERVED') {
    return { status: 'COVERAGE_START_CAPTURE_REQUIRED', receiptStatus: before.status };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let acknowledged = false;
  try {
    const response = await fetchImpl(DATABASE_QUERY_URL, {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: fixedAccountActivityCoverageStartQuery, read_only: false }),
    });
    if (!response.redirected && (response.status === 401 || response.status === 403)) {
      return { status: 'COVERAGE_START_PERMISSION_REFUSED' };
    }
    acknowledged = !response.redirected && response.status === 201;
  } catch {
    // A transport error can follow a committed write. Read back without retrying.
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }

  const after = await readFixedAccountActivityCoverage({ accessToken, fetchImpl });
  const liveHook = await readFixedAccountActivityHookProjection({ accessToken, fetchImpl });
  if (!acknowledged || after.status !== 'COVERAGE_CAPTURING_OBSERVED'
    || after.coverageEpochSha256 !== before.coverageEpochSha256
    || after.coverageStartedAt < before.observedAt || liveHook.status !== 'HOOK_ENABLED_EXPECTED') {
    return { status: 'COVERAGE_START_UNRESOLVED', coverageStatus: after.status, hookStatus: liveHook.status };
  }
  return { status: 'COVERAGE_STARTED_VERIFIED', coverageStartedAt: after.coverageStartedAt,
    operatorAttestedOrdinaryAuthResponse: true, nativeCaptureObserved: true,
    noticesEnabled: false, deliveryQualified: false, automaticDeletionEnabled: false };
}

// Only the admitted writer can submit this fixed query. It changes just the
// current policy singleton and cannot start an old, invalid or unobserved epoch.
export const fixedAccountActivityCoverageStartQuery = `begin;
set local lock_timeout = '250ms';
set local statement_timeout = '5s';
update public.account_inactivity_policy p
set coverage_status = 'CAPTURING', coverage_started_at = pg_catalog.clock_timestamp()
where p.singleton and p.coverage_status = 'UNKNOWN' and p.coverage_started_at is null
  and not p.notices_enabled and not p.delivery_qualified
  and exists (
    select 1 from public.account_native_activity_receipt r
    where r.singleton and r.coverage_epoch = p.coverage_epoch
      and r.armed_at is not null and r.native_started_at >= r.armed_at
      and r.native_captured_at >= r.native_started_at
      and r.native_captured_at <= pg_catalog.clock_timestamp()
  );
commit;`;

export async function runFixedAccountActivityHookOperation({ operation, env, accessToken, fetchImpl = globalThis.fetch }) {
  if (!isFixedActivityHookWriteOwner(env ?? {}, operation)) return { status: 'OWNER_REQUIRED' };
  if (operation === 'arm') return armFixedNativeActivityReceipt({ accessToken, fetchImpl });
  if (operation === 'coverage-start') return startFixedAccountActivityCoverage({ accessToken, fetchImpl });
  if (operation === 'enable') {
    // SQL80 extends the token-hook body. Verify the exact installed append,
    // receipt table and existing OFF/ACL contract instead of the legacy body.
    // Require an armed receipt for the current epoch before a first login can be observed.
    // This configuration change does not establish Auth-response or coverage-start authority.
    const receipt = await readFixedNativeActivityReceipt({ accessToken, fetchImpl });
    if (receipt.status !== 'NATIVE_RECEIPT_ARMED') {
      return { status: receipt.status };
    }
  }
  // Disabling must remain available if capture conservatively invalidated the
  // policy or the database is unavailable. Its exact own-URI read is mandatory.
  return createFixedAccountActivityHookController({ accessToken, fetchImpl })[operation]();
}


// Operational metadata readback only. The installed OFF verifier keeps its exact
// UNKNOWN/OFF oracle; this projection never qualifies Auth acceptance or starts
// coverage. All dates come from this fixed database query, not caller arguments.
function accountActivityCoverageQuery(observeGuard) {
  return `select
  pg_catalog.to_char(pg_catalog.clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "observedAt",
  (select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'coverageStatus', coverage_status,
    'coverageEpoch', coverage_epoch::text,
    'coverageStartedAt', case when coverage_started_at is null then null else
      pg_catalog.to_char(coverage_started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') end,
    'noticesEnabled', notices_enabled,
    'deliveryQualified', delivery_qualified${observeGuard ? ", 'observerEnabled', session_guard_enabled" : ''}))
   from public.account_inactivity_policy) as "policy";`;
}

export const fixedAccountActivityCoverageQuery = accountActivityCoverageQuery(false);

function coverageTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(value)) return false;
  const milliseconds = value.slice(0, 23) + 'Z';
  const parsed = Date.parse(milliseconds);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === milliseconds;
}

export async function readFixedAccountActivityCoverage({ accessToken, fetchImpl = globalThis.fetch, observeGuard = false }) {
  if (typeof accessToken !== 'string' || !accessToken.trim()) return { status: 'CREDENTIAL_UNAVAILABLE' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl('https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/database/query', {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: accountActivityCoverageQuery(observeGuard), read_only: true }),
    });
    if (response.redirected) return { status: 'COVERAGE_UNAVAILABLE' };
    if (response.status === 401 || response.status === 403) return { status: 'COVERAGE_PERMISSION_REFUSED' };
    if (response.status !== 201) return { status: 'COVERAGE_UNAVAILABLE' };
    const value = await readBoundedJson(response);
    if (value === null) return { status: 'COVERAGE_UNAVAILABLE' };
    const rows = Array.isArray(value) ? value : onlyKeys(value, ['result']) ? value.result : onlyKeys(value, ['data']) ? value.data : null;
    if (!Array.isArray(rows) || rows.length !== 1 || !onlyKeys(rows[0], ['observedAt', 'policy'])
      || !coverageTime(rows[0].observedAt) || !Array.isArray(rows[0].policy) || rows[0].policy.length !== 1)
      return { status: 'COVERAGE_STATE_REFUSED' };
    const policy = rows[0].policy[0];
    const policyKeys = ['coverageStatus', 'coverageEpoch', 'coverageStartedAt', 'noticesEnabled', 'deliveryQualified'];
    if (observeGuard) policyKeys.push('observerEnabled');
    if (!onlyKeys(policy, policyKeys) || (observeGuard && typeof policy.observerEnabled !== 'boolean')
      || typeof policy.coverageEpoch !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(policy.coverageEpoch)
      || policy.coverageEpoch === '00000000-0000-0000-0000-000000000000'
      || policy.noticesEnabled !== false || policy.deliveryQualified !== false
      || !['UNKNOWN', 'CAPTURING', 'INVALID'].includes(policy.coverageStatus)
      || !(policy.coverageStartedAt === null || coverageTime(policy.coverageStartedAt))
      || policy.coverageStartedAt !== null && policy.coverageStartedAt > rows[0].observedAt
      || policy.coverageStatus === 'UNKNOWN' && policy.coverageStartedAt !== null
      || policy.coverageStatus === 'CAPTURING' && policy.coverageStartedAt === null)
      return { status: 'COVERAGE_STATE_REFUSED' };
    return {
      status: policy.coverageStatus === 'CAPTURING' ? 'COVERAGE_CAPTURING_OBSERVED'
        : policy.coverageStatus === 'INVALID' ? 'COVERAGE_INVALID_OBSERVED' : 'COVERAGE_UNKNOWN_OBSERVED',
      observedAt: rows[0].observedAt,
      coverageStartedAt: policy.coverageStartedAt,
      coverageEpochSha256: createHash('sha256').update(policy.coverageEpoch, 'utf8').digest('hex'),
      activityEligibility: 'HOLD', noticesEnabled: false, deliveryQualified: false,
      automaticDeletionEnabled: false, authAcceptanceProved: false, activationAuthority: false,
      ...(observeGuard ? { observerEnabled: policy.observerEnabled } : {}),
    };
  } catch {
    return { status: 'COVERAGE_UNAVAILABLE' };
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}


async function nativeReceiptQueryAndSource() {
  const base = await import('./verify-account-erasure-schema.mjs');
  const append = readFixedNativeActivityReceiptSource();
  const source = base.readAccountInactivitySource();
  const query = buildFixedNativeActivityReceiptQuery(base.accountInactivityCatalogQuery);
  return { base, append, query, source: { ...source, bodies: { ...source.bodies, account_native_activity_token_hook: append.hookBodySha256 } } };
}

const MANAGED_OWNER_LOGIN_PENDING = 'MANAGED_OWNER_LOGIN_PENDING';
const managedOwnerLoginStatuses = new Set([
  MANAGED_OWNER_LOGIN_PENDING, 'MANAGED_OWNER_LOGIN_OBSERVED', 'MANAGED_OWNER_LOGIN_OWNER_UNVERIFIED',
  'MANAGED_OWNER_LOGIN_WINDOW_UNVERIFIED', 'MANAGED_OWNER_LOGIN_SESSION_UNVERIFIED',
  'MANAGED_OWNER_LOGIN_COVERAGE_UNVERIFIED', 'MANAGED_OWNER_LOGIN_TRANSACTION_UNVERIFIED',
]);
const managedOwnerLoginDiagnosticStatuses = new Set([
  'MANAGED_OWNER_LOGIN_MULTIPLE_NO_MATCH',
  'MANAGED_OWNER_LOGIN_MULTIPLE_ONE_MATCH',
  'MANAGED_OWNER_LOGIN_MULTIPLE_NONUNIQUE_MATCH',
]);

function validManagedOwnerLoginAnchor(anchor) {
  return onlyKeys(anchor, ['ownerHash', 'coverageHash', 'observedAt', 'snapshotUpperXid'])
    && [anchor.ownerHash, anchor.coverageHash].every(hash => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash))
    && coverageTime(anchor.observedAt) && typeof anchor.snapshotUpperXid === 'string'
    && /^[1-9][0-9]{0,19}$/.test(anchor.snapshotUpperXid)
    && BigInt(anchor.snapshotUpperXid) >= 3n && BigInt(anchor.snapshotUpperXid) < 2n ** 64n;
}

const coverageFingerprint = `pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(
      p.coverage_epoch, p.coverage_status, pg_catalog.to_char(p.coverage_started_at at time zone 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), p.xmin::text
    )::text, 'UTF8')), 'hex')`;

function managedOwnerLoginQuery(catalogQuery, anchor, waitForOwner, diagnoseMultiple) {
  const transactionMatch = anchor === null ? '' : `
          from fresh_sessions s join public.account_lifecycle_activity a on a.user_id = s.user_id
          where a.revision > 0 and a.last_activity_at >= s.created_at and a.last_activity_at <= c.observed_at
            and case when a.last_native_issue_xact::text::numeric >= ${anchor.snapshotUpperXid}
              and a.last_native_issue_xact < c.upper_xid
              and s.row_xid >= 3
              and pg_catalog.mod(a.last_native_issue_xact::text::numeric, 4294967296) = s.row_xid
              then pg_catalog.pg_xact_status(a.last_native_issue_xact) = 'committed'
              else false end`;
  // Only the standalone diagnostic explains a rejected multi-session window.
  // One matching row in that window is never returned as successful proof.
  const multipleDiagnostic = diagnoseMultiple && anchor !== null ? `
        when (select count(*) from fresh_sessions) > 1 then
          case (select count(*) ${transactionMatch}
            and a.coverage_epoch = (select coverage_epoch from public.account_inactivity_policy where singleton))
            when 0 then 'MANAGED_OWNER_LOGIN_MULTIPLE_NO_MATCH'
            when 1 then 'MANAGED_OWNER_LOGIN_MULTIPLE_ONE_MATCH'
            else 'MANAGED_OWNER_LOGIN_MULTIPLE_NONUNIQUE_MATCH'
          end` : '';
  const projection = anchor === null
    ? `pg_catalog.jsonb_build_object(
        'ownerHash', (select owner_hash from existing_owner),
        'coverageHash', (select coverage_hash from coverage_binding),
        'observedAt', pg_catalog.to_char(c.observed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
        'snapshotUpperXid', c.upper_xid::text
      )`
    : `case
        when not exists (select from existing_owner where owner_hash = '${anchor.ownerHash}')
          then 'MANAGED_OWNER_LOGIN_OWNER_UNVERIFIED'
        when not exists (select from coverage_binding where coverage_hash = '${anchor.coverageHash}')
          then 'MANAGED_OWNER_LOGIN_COVERAGE_UNVERIFIED'
        when c.observed_at <= '${anchor.observedAt}'::timestamptz
          or c.observed_at > '${anchor.observedAt}'::timestamptz + interval '5 minutes'
          or c.upper_xid::text::numeric ${waitForOwner ? '<' : '<='} ${anchor.snapshotUpperXid}
          or c.upper_xid::text::numeric - ${anchor.snapshotUpperXid} > 1000000
          or pg_catalog.trunc(c.upper_xid::text::numeric / 4294967296)
            <> pg_catalog.trunc(${anchor.snapshotUpperXid}::numeric / 4294967296)
          then 'MANAGED_OWNER_LOGIN_WINDOW_UNVERIFIED'${waitForOwner ? "\n        when not exists (select from fresh_sessions) then '" + MANAGED_OWNER_LOGIN_PENDING + "'" : ''}${multipleDiagnostic}
        when (select count(*) from fresh_sessions) <> 1
          then 'MANAGED_OWNER_LOGIN_SESSION_UNVERIFIED'
        when not exists (select ${transactionMatch}) then 'MANAGED_OWNER_LOGIN_TRANSACTION_UNVERIFIED'
        else 'MANAGED_OWNER_LOGIN_OBSERVED'
      end`;
  const freshSessions = anchor === null ? '' : `, fresh_sessions as materialized (
    select s.user_id, s.created_at, s.xmin::text::numeric as row_xid
    from auth.sessions s join existing_owner o on o.id = s.user_id cross join observation_clock c
    where pg_catalog.pg_typeof(s.created_at) = 'pg_catalog.timestamptz'::regtype
      and s.created_at > '${anchor.observedAt}'::timestamptz and s.created_at <= c.observed_at
  )`;
  return `with observation_clock as materialized (
    select pg_catalog.clock_timestamp() as observed_at, pg_catalog.pg_snapshot_xmax(pg_catalog.pg_current_snapshot()) as upper_xid
  ), coverage_binding as materialized (
    select ${coverageFingerprint} as coverage_hash
    from public.account_inactivity_policy p where p.singleton
  ), existing_owner as materialized (
    select p.id, pg_catalog.encode(pg_catalog.sha256(pg_catalog.uuid_send(p.id)), 'hex') as owner_hash
    from public.profiles p join auth.users u on u.id = p.id
    where p.role = 'owner' and p.is_active
      and (select count(*) from public.profiles where role = 'owner') = 1
  )${freshSessions}
  select receipt.*, ${projection} as "managedOwnerLogin"
  from (${catalogQuery.trim().replace(/;$/, '')}) receipt cross join observation_clock c;`;
}

// Fixed read-only procedure. Keep the observation markers in the closure;
// returning a proof never publishes session/owner identifiers or transaction IDs.
export async function beginFixedManagedOwnerLoginObservation({ accessToken, expectedCheckReference, fetchImpl = globalThis.fetch }) {
  return beginManagedOwnerLoginReadback({ accessToken, expectedCheckReference, fetchImpl }, false);
}

async function beginManagedOwnerLoginReadback({ accessToken, expectedCheckReference, fetchImpl, observerEnabled = false }, requireCapturing, diagnoseMultiple = false, window = {}) {
  const read = anchor => readFixedNativeActivityReceiptState({
    accessToken, fetchImpl, expectedCheckReference, sessionGuardPhase: observerEnabled ? 'installed-on' : 'installed-off', managedOwnerLoginAnchor: anchor,
    requireCapturingForManagedLogin: requireCapturing, diagnoseMultipleManagedSessions: diagnoseMultiple,
  });
  if (expectedCheckReference === undefined) throw new Error('MANAGED_OWNER_LOGIN_CATALOG_REQUIRED');
  const initial = window.anchor ?? (await read(null)).managedOwnerLogin;
  if (!validManagedOwnerLoginAnchor(initial)) throw new Error('MANAGED_OWNER_LOGIN_BASELINE_REFUSED');
  const anchor = Object.freeze(initial);
  window.save?.(anchor);
  return async () => {
    const after = await read(anchor);
    if (!managedOwnerLoginStatuses.has(after.managedOwnerLogin)
      && !(diagnoseMultiple && managedOwnerLoginDiagnosticStatuses.has(after.managedOwnerLogin))) {
      return { status: 'MANAGED_OWNER_LOGIN_READ_REFUSED', activationAuthority: false };
    }
    if (after.managedOwnerLogin === 'MANAGED_OWNER_LOGIN_OBSERVED' && window.captureProof) {
      window.captureProof({
        ownerHash: anchor.ownerHash, coverageHash: anchor.coverageHash,
        observedAt: after.observedAt, epochSha256: after.policyEpochSha256,
        armEpochSha256: after.armEpochSha256, armedAt: after.armedAt,
        nativeStartedAt: after.nativeStartedAt, nativeCapturedAt: after.nativeCapturedAt,
      });
    }
    return {
      status: after.managedOwnerLogin, observerEnabled, noticesEnabled: false,
      automaticDeletionEnabled: false, activationAuthority: false,
    };
  };
}

// A future fixed writer can start this readback under its own locks before the
// owner signs in. Both probes stay in one process. This helper never writes or
// treats a login as permission to change an operational policy.
export async function beginFixedSessionGuardEnableReadback(options) {
  return beginCapturingManagedOwnerLoginReadback({ ...options, observerEnabled: false }, false);
}

async function beginCapturingManagedOwnerLoginReadback({ accessToken, fetchImpl = globalThis.fetch, observerEnabled }, diagnoseMultiple, window) {
  const { readFixedAccountInactivityCheckReference } = await import('./verify-account-erasure-schema.mjs');
  const expectedCheckReference = readFixedAccountInactivityCheckReference();
  const hookOptions = { accessToken, fetchImpl };
  if ((await readFixedAccountActivityHookProjection(hookOptions)).status !== 'HOOK_ENABLED_EXPECTED')
    throw new Error('MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED');
  const finish = await beginManagedOwnerLoginReadback({ ...hookOptions, expectedCheckReference, observerEnabled }, true, diagnoseMultiple, window);
  let mayRead = true;
  return async () => {
    if (!mayRead) return { status: 'MANAGED_OWNER_LOGIN_READ_REFUSED', activationAuthority: false };
    mayRead = false;
    const result = await finish();
    // Only a positive read of zero fresh sessions permits another read of this anchor.
    mayRead = result.status === MANAGED_OWNER_LOGIN_PENDING;
    if (result.status === 'MANAGED_OWNER_LOGIN_OBSERVED'
      && (await readFixedAccountActivityHookProjection(hookOptions)).status !== 'HOOK_ENABLED_EXPECTED')
      return { status: 'MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED', activationAuthority: false };
    return result;
  };
}

// This is the read-only part of the future hook job. Call it only after that
// job has the fixed locks and has separately verified the installed SQL92.
// The ready signal contains only a fixed status and carries no authority.
export async function observeFixedSessionGuardEnableReadback(options) {
  return observeCapturingManagedOwnerLogin({ ...options, observerEnabled: false }, false);
}

async function observeCapturingManagedOwnerLogin({ onReady, ...options }, diagnoseMultiple, window) {
  if (typeof onReady !== 'function') throw new Error('MANAGED_OWNER_LOGIN_READY_CALLBACK_REQUIRED');
  const finish = await beginCapturingManagedOwnerLoginReadback(options, diagnoseMultiple, window);
  const deadline = performance.now() + (window ? 150_000 : 60_000);
  onReady('MANAGED_OWNER_LOGIN_READY');
  while (performance.now() < deadline) {
    const result = await finish();
    if (performance.now() >= deadline) break;
    if (result.status !== MANAGED_OWNER_LOGIN_PENDING) return result;
    const remaining = deadline - performance.now();
    if (remaining > 0) await wait(Math.min(window ? 10_000 : 5_000, remaining));
  }
  return { status: 'MANAGED_OWNER_LOGIN_WINDOW_UNVERIFIED', activationAuthority: false };
}

// The two hosted steps share a private runner-local anchor. It is consumed
// before reading again and is never placed in the repository or Actions metadata.
function ownerLoginAnchorFile(env) {
  if (typeof env.RUNNER_TEMP !== 'string' || !isAbsolute(env.RUNNER_TEMP)
    || !/^[1-9][0-9]{0,19}$/.test(env.GITHUB_RUN_ID ?? ''))
    throw new Error('MANAGED_OWNER_LOGIN_BASELINE_REFUSED');
  return join(env.RUNNER_TEMP, 'ravradar-owner-login-' + env.GITHUB_RUN_ID + '-' + env.GITHUB_RUN_ATTEMPT + '.json');
}

function readOwnerLoginAnchor(env, observerEnabled) {
  const path = ownerLoginAnchorFile(env);
  const file = openSync(path, fsFlags.O_RDONLY | (fsFlags.O_NOFOLLOW ?? 0) | (fsFlags.O_NONBLOCK ?? 0));
  try {
    const stat = fstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 512
      || (process.platform !== 'win32' && (stat.mode & 0o777) !== 0o600))
      throw new Error('MANAGED_OWNER_LOGIN_BASELINE_REFUSED');
    const bytes = Buffer.alloc(stat.size);
    if (readSync(file, bytes) !== bytes.length) throw new Error('MANAGED_OWNER_LOGIN_BASELINE_REFUSED');
    const saved = JSON.parse(bytes.toString('utf8'));
    if (!onlyKeys(saved, ['head', 'anchor', 'observerEnabled']) || saved.head !== env.GITHUB_SHA
      || saved.observerEnabled !== observerEnabled
      || !validManagedOwnerLoginAnchor(saved.anchor))
      throw new Error('MANAGED_OWNER_LOGIN_BASELINE_REFUSED');
    return saved.anchor;
  } finally {
    closeSync(file);
    unlinkSync(path);
  }
}

function saveOwnerLoginAnchor(env, observerEnabled, anchor) {
  writeFileSync(ownerLoginAnchorFile(env), JSON.stringify({ head: env.GITHUB_SHA, anchor, observerEnabled }),
    { flag: 'wx', mode: 0o600 });
}

// The owner login observation uses the same fixed job as hook configuration,
// but never reaches the hook writer or changes the inactivity policy.
export async function runFixedSessionGuardLoginReadback({ env, accessToken, onReady, fetchImpl = globalThis.fetch, stage = 'one-step' }) {
  const confirmation = env?.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION;
  const observerEnabled = confirmation === 'OBSERVE-FRESH-OWNER-LOGIN-WITH-SESSION-GUARD-ON';
  if (!isFixedActivityHookConfigurationOwner(env) || env.RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED !== 'false'
    || env.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION !== 'session-guard-login-readback'
    || (!observerEnabled && confirmation !== 'OBSERVE-FRESH-OWNER-LOGIN-WITH-SESSION-GUARD-OFF')) {
    return { status: 'OWNER_REQUIRED', activationAuthority: false };
  }
  try {
    const options = { accessToken, onReady, fetchImpl, observerEnabled };
    if (stage === 'prepare') {
      await beginCapturingManagedOwnerLoginReadback(options, true, {
        save: anchor => saveOwnerLoginAnchor(env, observerEnabled, anchor),
      });
      return { status: 'MANAGED_OWNER_LOGIN_PREPARED', activationAuthority: false };
    }
    if (stage !== 'one-step' && stage !== 'observe') return { status: 'OWNER_REQUIRED', activationAuthority: false };
    const window = stage === 'observe' ? { anchor: readOwnerLoginAnchor(env, observerEnabled) } : undefined;
    const result = await observeCapturingManagedOwnerLogin(options, true, window);
    return result.status === 'MANAGED_OWNER_LOGIN_OBSERVED'
      ? { ...result, authHookStatus: 'HOOK_ENABLED_EXPECTED' } : result;
  } catch (error) {
    const knownStatus = ['MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED', 'MANAGED_OWNER_LOGIN_BASELINE_REFUSED',
      'FIXED_INACTIVITY_SQL_PREFIX_CHANGED'].includes(error?.message) ? error.message : 'MANAGED_OWNER_LOGIN_READ_REFUSED';
    return { status: knownStatus, activationAuthority: false };
  }
}

const GUARDED_COVERAGE_STATUS = Object.freeze({
  prepare: 'GUARDED_COVERAGE_BASELINE_READY',
  arm: 'GUARDED_COVERAGE_PILOT_READY',
  start: 'GUARDED_COVERAGE_STARTED',
});
const GUARDED_COVERAGE_START = 'START-FIRST-GUARDED-ACCOUNT-COVERAGE';
const GUARDED_COVERAGE_WITH_NOTICES = 'START-FIRST-GUARDED-ACCOUNT-COVERAGE-AND-NOTICES-AFTER-VERIFIED-DELIVERY';
const GUARDED_COVERAGE_RESUME = 'RESUME-FIRST-GUARDED-ACCOUNT-COVERAGE@';
const NOTICE_ACTIVATION_RESUME = /^ENABLE-VERIFIED-ACCOUNT-NOTICES@([1-9][0-9]{0,15})$/;
const GUARDED_COVERAGE_PROOF_KIND = 'RAVRADAR_GUARDED_COVERAGE_PROOF';

function firstGuardedCoverageQuery(proof, observerEnabled, expectedProvisionalStart) {
  if (!coverageTime(proof?.observedAt) || ![proof.armedAt, proof.nativeStartedAt, proof.nativeCapturedAt].every(coverageTime)
    || ![proof.ownerHash, proof.coverageHash, proof.epochSha256, proof.armEpochSha256]
      .every(value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)))
    throw new Error('GUARDED_COVERAGE_PROOF_REQUIRED');
  // Match the database observation under the policy lock. Neither a previous
  // pilot clock nor a failed/wrong-owner login supplies the new start time.
  // The table lock drains session DML. At finalization also exclude an open
  // Auth transaction that could already hold a pre-guard snapshot without
  // having touched auth.sessions yet. The proof time is after guard enable.
  const authTransactionCheck = observerEnabled ? `
  perform pg_catalog.pg_stat_clear_snapshot();
  if exists (
    select 1 from pg_catalog.pg_stat_activity a
    where a.datname = pg_catalog.current_database() and a.usename = 'supabase_auth_admin'
      and (a.state is null or a.state = 'disabled'
        or a.xact_start <= '${proof.observedAt}'::timestamptz
        or (a.state <> 'idle' and a.xact_start is null))
  ) then raise exception 'GUARDED_COVERAGE_AUTH_TRANSACTION_OPEN'; end if;` : '';
  if (expectedProvisionalStart !== undefined && (!observerEnabled || !coverageTime(expectedProvisionalStart)))
    throw new Error('GUARDED_COVERAGE_PROOF_REQUIRED');
  const provisionalStart = expectedProvisionalStart === undefined ? ''
    : `\n    and p.coverage_started_at = '${expectedProvisionalStart}'::timestamptz`;
  return `begin isolation level read committed;
set local lock_timeout = '250ms';
set local statement_timeout = '5s';
do $guarded_coverage$
begin
  perform 1 from public.trip_erasure_recovery_gate where singleton and hold_id is null for share nowait;
  if not found then raise exception 'GUARDED_COVERAGE_RECOVERY_HELD'; end if;
  perform 1 from public.account_automatic_notice_policy where singleton and not enabled for share nowait;
  if not found then raise exception 'GUARDED_COVERAGE_AUTOMATION_NOT_OFF'; end if;
  perform 1 from public.account_automatic_erasure_policy where singleton and not enabled and not recovery_qualified for share nowait;
  if not found then raise exception 'GUARDED_COVERAGE_AUTOMATION_NOT_OFF'; end if;
  lock table auth.sessions in share mode nowait;${authTransactionCheck}
  perform 1 from public.account_inactivity_policy where singleton for update nowait;
  lock table public.account_inactivity_notices in share row exclusive mode nowait;
  perform 1 from public.account_native_activity_receipt where singleton for share nowait;

  update public.account_inactivity_policy p
  set session_guard_enabled = true, coverage_started_at = pg_catalog.clock_timestamp()
  where p.singleton and p.session_guard_enabled = ${observerEnabled} and p.coverage_status = 'CAPTURING'
    and not p.notices_enabled and not p.delivery_qualified
    and p.coverage_started_at < '${proof.observedAt}'::timestamptz${provisionalStart}
    and pg_catalog.clock_timestamp() > '${proof.observedAt}'::timestamptz
    and pg_catalog.clock_timestamp() <= '${proof.observedAt}'::timestamptz + interval '5 minutes'
    and ${coverageFingerprint} = '${proof.coverageHash}'
    and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p.coverage_epoch::text, 'UTF8')), 'hex') = '${proof.epochSha256}'
    and (select count(*) from public.profiles where role = 'owner') = 1
    and exists (select 1 from public.profiles o join auth.users u on u.id = o.id
      where o.role = 'owner' and o.is_active and u.deleted_at is null
        and pg_catalog.encode(pg_catalog.sha256(pg_catalog.uuid_send(o.id)), 'hex') = '${proof.ownerHash}')
    and exists (select 1 from public.account_native_activity_receipt r
      where r.singleton and r.coverage_epoch = p.coverage_epoch
        and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(r.arm_epoch::text, 'UTF8')), 'hex') = '${proof.armEpochSha256}'
        and r.armed_at = '${proof.armedAt}'::timestamptz and r.native_started_at = '${proof.nativeStartedAt}'::timestamptz
        and r.native_captured_at = '${proof.nativeCapturedAt}'::timestamptz)
    and not exists (select 1 from public.account_inactivity_notices where state <> 'CANCELLED')
    and not exists (select 1 from public.account_erasure_operations
      where mode = 'AUTOMATIC_INACTIVITY' and pg_staged_at is not null and state <> 'COMPLETE');
  if not found then raise exception 'GUARDED_COVERAGE_STATE_CHANGED'; end if;
end;
$guarded_coverage$;
commit;`;
}

async function writeFirstGuardedCoverage({ accessToken, fetchImpl, observerEnabled, expectedProvisionalStart }, proof) {
  const query = firstGuardedCoverageQuery(proof, observerEnabled, expectedProvisionalStart);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let acknowledged = false;
  try {
    const response = await fetchImpl(DATABASE_QUERY_URL, {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, read_only: false }),
    });
    if (!response.redirected && (response.status === 401 || response.status === 403))
      return { status: 'GUARDED_COVERAGE_PERMISSION_REFUSED' };
    acknowledged = !response.redirected && response.status === 201;
  } catch {
    // A transport error can follow a committed write. Read back once and stop.
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
  const options = { accessToken, fetchImpl };
  const after = await readFixedAccountActivityCoverage({ ...options, observeGuard: true });
  const liveHook = await readFixedAccountActivityHookProjection(options);
  if (!acknowledged || after.status !== 'COVERAGE_CAPTURING_OBSERVED' || after.observerEnabled !== true
    || after.coverageEpochSha256 !== proof.epochSha256 || after.coverageStartedAt <= proof.observedAt
    || liveHook.status !== 'HOOK_ENABLED_EXPECTED')
    return { status: 'GUARDED_COVERAGE_WRITE_UNRESOLVED', coverageStatus: after.status, observerEnabled: after.observerEnabled };
  const { readFixedAccountInactivityCheckReference } = await import('./verify-account-erasure-schema.mjs');
  const receipt = await readFixedNativeActivityReceiptState({
    ...options, expectedCheckReference: readFixedAccountInactivityCheckReference(), sessionGuardPhase: 'installed-on',
  });
  if (receipt.status !== 'NATIVE_CAPTURE_OBSERVED' || receipt.coverageEpochSha256 !== proof.epochSha256
    || !['armEpochSha256', 'armedAt', 'nativeStartedAt', 'nativeCapturedAt'].every(key => receipt[key] === proof[key]))
    return { status: 'GUARDED_COVERAGE_WRITE_UNRESOLVED', coverageStatus: after.status, observerEnabled: after.observerEnabled };
  return { status: 'GUARDED_COVERAGE_WRITE_VERIFIED', coverageStartedAt: after.coverageStartedAt };
}

function guardedCoveragePredicate(coverageStartedAt, proof) {
  return `p.singleton and p.session_guard_enabled and p.coverage_status = 'CAPTURING'
    and p.coverage_started_at = '${coverageStartedAt}'::timestamptz
    and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p.coverage_epoch::text, 'UTF8')), 'hex') = '${proof.epochSha256}'
    and exists (select 1 from public.account_native_activity_receipt r
      where r.singleton and r.coverage_epoch = p.coverage_epoch
        and r.native_captured_at = '${proof.nativeCapturedAt}'::timestamptz
        and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(r.arm_epoch::text, 'UTF8')), 'hex') = '${proof.armEpochSha256}')`;
}

export function verifiedNoticeActivationQueries(coverageStartedAt, proof) {
  if (!coverageTime(coverageStartedAt) || !/^[a-f0-9]{64}$/.test(proof.epochSha256)
    || !/^[a-f0-9]{64}$/.test(proof.armEpochSha256) || !coverageTime(proof.nativeCapturedAt))
    throw new Error('ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED');

  const coverage = guardedCoveragePredicate(coverageStartedAt, proof);
  const write = `begin isolation level read committed;
set local lock_timeout = '250ms';
set local statement_timeout = '5s';
do $enable_verified_notices$
begin
  perform 1 from public.trip_erasure_recovery_gate where singleton and hold_id is null for share nowait;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_RECOVERY_HELD'; end if;
  perform 1 from public.account_automatic_notice_policy where singleton and not enabled for update nowait;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_NOT_OFF'; end if;
  perform 1 from public.account_automatic_erasure_policy where singleton and not enabled and not recovery_qualified for share nowait;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_ERASURE_NOT_OFF'; end if;
  perform 1 from public.account_inactivity_policy where singleton for update nowait;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_COVERAGE_CHANGED'; end if;
  perform 1 from public.account_native_activity_receipt where singleton for share nowait;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_RECEIPT_MISSING'; end if;

  update public.account_inactivity_policy p set notices_enabled = true, delivery_qualified = true
  where ${coverage} and not p.notices_enabled and not p.delivery_qualified;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_COVERAGE_CHANGED'; end if;
  update public.account_automatic_notice_policy set enabled = true where singleton and not enabled;
  if not found then raise exception 'ACCOUNT_NOTICE_ACTIVATION_NOT_OFF'; end if;
end;
$enable_verified_notices$;
commit;`;
  const read = `select
  exists(select 1 from public.account_inactivity_policy p
    where ${coverage} and p.notices_enabled and p.delivery_qualified) as coverage_verified,
  (select count(*)=1 and bool_and(singleton and enabled) from public.account_automatic_notice_policy) as notices_enabled,
  (select count(*)=1 and bool_and(singleton and not enabled and not recovery_qualified)
    from public.account_automatic_erasure_policy) as erasure_off,
  (select count(*)=1 and bool_and(singleton and hold_id is null) from public.trip_erasure_recovery_gate) as recovery_clear;`;

  const readOff = `select
  exists(select 1 from public.account_inactivity_policy p
    where ${coverage} and not p.notices_enabled and not p.delivery_qualified)
  and (select count(*)=1 and bool_and(singleton and not enabled) from public.account_automatic_notice_policy)
  and (select count(*)=1 and bool_and(singleton and not enabled and not recovery_qualified)
    from public.account_automatic_erasure_policy)
  and (select count(*)=1 and bool_and(singleton and hold_id is null) from public.trip_erasure_recovery_gate)
  as ready_to_enable;`;
  return { write, read, readOff };
}

function validGuardedCoverageProof(proof, runId, sourceHead = proof?.sourceHead) {
  return onlyKeys(proof, ['kind', 'runId', 'attempt', 'sourceHead', 'coverageStartedAt', 'epochSha256', 'armEpochSha256', 'nativeCapturedAt'])
    && proof.kind === GUARDED_COVERAGE_PROOF_KIND && proof.attempt === 1
    && Number.isSafeInteger(runId) && runId > 0 && proof.runId === runId
    && typeof sourceHead === 'string' && /^[a-f0-9]{40}$/.test(sourceHead) && proof.sourceHead === sourceHead
    && coverageTime(proof.coverageStartedAt) && coverageTime(proof.nativeCapturedAt)
    && proof.nativeCapturedAt <= proof.coverageStartedAt
    && [proof.epochSha256, proof.armEpochSha256].every(hash => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash));
}

// Query plan only. The caller must independently verify provider delivery
// and hosted recovery before it may use the write query.
export function verifiedErasureActivationQueries(proof) {
  if (arguments.length !== 1 || !validGuardedCoverageProof(proof, proof?.runId))
    throw new Error('ACCOUNT_ERASURE_ACTIVATION_PROOF_REQUIRED');

  const qualifiedCoverage = `${guardedCoveragePredicate(proof.coverageStartedAt, proof)}
    and p.coverage_started_at <= pg_catalog.statement_timestamp()
    and p.notices_enabled and p.delivery_qualified`;
  const read = `select
  exists(select 1 from public.account_inactivity_policy p where ${qualifiedCoverage}) as coverage_verified,
  (select count(*)=1 and bool_and(singleton and enabled) from public.account_automatic_notice_policy) as notices_enabled,
  (select count(*)=1 and bool_and(singleton and hold_id is null) from public.trip_erasure_recovery_gate) as recovery_clear,
  (select count(*)=1 and bool_and(singleton and not enabled and not recovery_qualified)
    from public.account_automatic_erasure_policy) as erasure_off,
  (select count(*)=1 and bool_and(singleton and enabled and recovery_qualified)
    from public.account_automatic_erasure_policy) as erasure_enabled;`;
  const write = `begin isolation level read committed;
set local lock_timeout = '250ms';
set local statement_timeout = '5s';
do $enable_verified_erasure$
begin
  perform 1 from public.trip_erasure_recovery_gate where singleton and hold_id is null for share nowait;
  if not found then raise exception 'ACCOUNT_ERASURE_ACTIVATION_RECOVERY_HELD'; end if;
  perform 1 from public.account_automatic_notice_policy where singleton and enabled for share nowait;
  if not found then raise exception 'ACCOUNT_ERASURE_ACTIVATION_NOTICES_DISABLED'; end if;
  perform 1 from public.account_automatic_erasure_policy
    where singleton and not enabled and not recovery_qualified for update nowait;
  if not found then raise exception 'ACCOUNT_ERASURE_ACTIVATION_NOT_OFF'; end if;
  perform 1 from public.account_inactivity_policy where singleton for share nowait;
  if not found then raise exception 'ACCOUNT_ERASURE_ACTIVATION_COVERAGE_CHANGED'; end if;
  perform 1 from public.account_native_activity_receipt where singleton for share nowait;
  if not found then raise exception 'ACCOUNT_ERASURE_ACTIVATION_RECEIPT_MISSING'; end if;

  update public.account_automatic_erasure_policy
  set enabled = true, recovery_qualified = true
  where singleton and not enabled and not recovery_qualified
    and exists(select 1 from public.account_inactivity_policy p where ${qualifiedCoverage});
  if not found then raise exception 'ACCOUNT_ERASURE_ACTIVATION_COVERAGE_CHANGED'; end if;
end;
$enable_verified_erasure$;
commit;`;
  return { read, write };
}

export function classifyVerifiedErasureActivationReadback(rows) {
  const refused = 'ACCOUNT_ERASURE_ACTIVATION_PRECONDITION_REFUSED';
  const required = ['coverage_verified', 'notices_enabled', 'recovery_clear'];
  if (!Array.isArray(rows) || rows.length !== 1
    || !onlyKeys(rows[0], [...required, 'erasure_off', 'erasure_enabled'])
    || !required.every(key => rows[0][key] === true)) return refused;
  const { erasure_off: off, erasure_enabled: enabled } = rows[0];
  if (off === true && enabled === false) return 'ACCOUNT_ERASURE_ACTIVATION_READY';
  if (off === false && enabled === true) return 'ACCOUNT_ERASURE_ACTIVATION_VERIFIED';
  return refused;
}

function sameRunGuardedCoverageProof(env) {
  const raw = env.RAVRADAR_GUARDED_COVERAGE_PROOF;
  if (typeof raw !== 'string' || Buffer.byteLength(raw, 'utf8') > 1024) throw new Error('ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED');
  const proof = JSON.parse(raw);
  if (!validGuardedCoverageProof(proof, Number(env.GITHUB_RUN_ID), env.GITHUB_SHA))
    throw new Error('ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED');
  return proof;
}

async function enableNoticesAfterGuardedCoverage({ accessToken, env, fetchImpl }, proof) {
  const { write, read, readOff } = verifiedNoticeActivationQueries(proof.coverageStartedAt, proof);
  const request = (query, readOnly) => fetchImpl(DATABASE_QUERY_URL, {
    method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, read_only: readOnly }),
  });
  async function checksPass(query, checks) {
    const response = await request(query, true);
    if (response.status !== 201 || response.redirected) return false;
    const value = await readBoundedJson(response);
    const rows = Array.isArray(value) ? value : onlyKeys(value, ['result']) ? value.result : onlyKeys(value, ['data']) ? value.data : null;
    return Array.isArray(rows) && rows.length === 1 && onlyKeys(rows[0], checks)
      && checks.every(key => rows[0][key] === true);
  }
  const enabledChecks = ['coverage_verified', 'notices_enabled', 'erasure_off', 'recovery_clear'];
  if (await checksPass(read, enabledChecks)) return 'ACCOUNT_NOTICE_ACTIVATION_VERIFIED';
  if (!await checksPass(readOff, ['ready_to_enable'])) return 'ACCOUNT_NOTICE_ACTIVATION_PRECONDITION_REFUSED';

  const { verifyAutomaticAdmissionSchema } = await import('./verify-account-automatic-off-schema.mjs');
  await verifyAutomaticAdmissionSchema({
    phase: 'installed', accessToken, fetchImpl, requireSessionFence: true, expectedObserverEnabled: true,
  });
  const { checkFixedSupabaseAccountReadIdle } = await import('./check-fixed-supabase-account-read-idle.mjs');
  await checkFixedSupabaseAccountReadIdle({
    repository: env.GITHUB_REPOSITORY, runId: Number(env.GITHUB_RUN_ID), githubToken: env.GITHUB_TOKEN,
    expectedMain: env.GITHUB_SHA, fetchImpl,
  });

  let acknowledged = false;
  try {
    const response = await request(write, false);
    acknowledged = response.status === 201 && !response.redirected;
    if (response.body) await response.body.cancel().catch(() => {});
  } catch {
    // A lost response can follow a commit. Do one readback and never write again.
  }
  try {
    const verified = await checksPass(read, enabledChecks);
    if (acknowledged && verified) return 'ACCOUNT_NOTICE_ACTIVATION_VERIFIED';
  } catch {
    // No retry after an unknown write or readback.
  }
  return 'ACCOUNT_NOTICE_ACTIVATION_UNCONFIRMED';
}

export async function runFixedGuardedNoticeActivation({ env, accessToken, fetchImpl = globalThis.fetch, readProof }) {
  const confirmation = env?.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION;
  const operation = env?.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION;
  const prior = typeof confirmation === 'string' && NOTICE_ACTIVATION_RESUME.exec(confirmation);
  const sameRun = operation === 'guarded-coverage-start' && confirmation === GUARDED_COVERAGE_WITH_NOTICES;
  const currentRunId = Number(env?.GITHUB_RUN_ID);
  if (!isFixedActivityHookConfigurationOwner(env) || env.RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED !== 'false'
    || !Number.isSafeInteger(currentRunId) || currentRunId <= 0
    || (!sameRun && (operation !== 'notice-activation' || !prior))
    || typeof accessToken !== 'string' || !accessToken.trim())
    return { status: 'OWNER_REQUIRED' };

  const deliveryRun = env.RAVRADAR_NOTICE_DELIVERY_RUN_ID;
  const deliveryRunId = typeof deliveryRun === 'string' && /^[1-9][0-9]{0,15}$/.test(deliveryRun)
    ? Number(deliveryRun) : NaN;
  const deliveryRequired = 'ACCOUNT_NOTICE_ACTIVATION_DELIVERY_PROOF_REQUIRED';
  if (!Number.isSafeInteger(deliveryRunId) || deliveryRunId >= currentRunId
    || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '')
    || typeof env.GITHUB_TOKEN !== 'string' || !env.GITHUB_TOKEN.trim())
    return { status: deliveryRequired };

  try {
    const runId = sameRun ? currentRunId : Number(prior[1]);
    let proof;
    if (sameRun) {
      proof = sameRunGuardedCoverageProof(env);
    } else {
      if (!Number.isSafeInteger(runId) || runId >= currentRunId)
        return { status: 'ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED' };
      const readPrior = readProof ?? (await import('./lib/account-guarded-coverage-proof.mjs')).readVerifiedGuardedCoverageProof;
      proof = await readPrior({ runId, githubToken: env.GITHUB_TOKEN, fetchImpl });
      if (!validGuardedCoverageProof(proof, runId)) return { status: 'ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED' };
    }
    try {
      const { readVerifiedInactivityTestDelivery } = await import('./lib/account-guarded-coverage-proof.mjs');
      await readVerifiedInactivityTestDelivery({ runId: deliveryRunId, sourceHead: env.GITHUB_SHA,
        githubToken: env.GITHUB_TOKEN, supabaseToken: accessToken, fetchImpl });
    } catch {
      return { status: deliveryRequired };
    }
    const hook = await readFixedAccountActivityHookProjection({ accessToken, fetchImpl });
    if (hook.status !== 'HOOK_ENABLED_EXPECTED') return { status: 'ACCOUNT_NOTICE_ACTIVATION_HOOK_UNVERIFIED' };
    const status = await enableNoticesAfterGuardedCoverage({ accessToken, env, fetchImpl }, proof);
    if (status === 'ACCOUNT_NOTICE_ACTIVATION_VERIFIED')
      return { status, noticesEnabled: true, automaticDeletionEnabled: false };
    return { status };
  } catch (error) {
    const status = ['FIXED_READ_MAIN_NOT_IDLE', 'FIXED_READ_MAIN_CHANGED', 'ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED']
      .includes(error?.message) ? error.message : 'ACCOUNT_NOTICE_ACTIVATION_PRECONDITION_REFUSED';
    return { status };
  }
}

const ERASURE_ACTIVATION_CONFIRMATION = /^ENABLE-VERIFIED-ACCOUNT-ERASURE@([1-9][0-9]{0,15})@([1-9][0-9]{0,15})$/;

export async function runFixedGuardedErasureActivation({ env, accessToken, fetchImpl = globalThis.fetch }) {
  const match = ERASURE_ACTIVATION_CONFIRMATION.exec(env?.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION ?? '');
  const currentRun = Number(env?.GITHUB_RUN_ID);
  if (!isFixedHostedWorkflowOwner(env, 'apply-weather-model-binding-only.yml')
    || env.GITHUB_JOB !== 'maintain-trip-log-and-erasure-policy' || !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '')
    || env.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION !== 'erasure-activation'
    || env.RAVRADAR_AUTOMATIC_ACCOUNT_NOTICES_ENABLED !== 'true'
    || env.RAVRADAR_AUTOMATIC_ACCOUNT_ERASURE_ENABLED !== 'false'
    || !match || !Number.isSafeInteger(currentRun) || currentRun < 1
    || typeof accessToken !== 'string' || !accessToken.trim()
    || typeof env.GITHUB_TOKEN !== 'string' || !env.GITHUB_TOKEN.trim())
    return { status: 'OWNER_REQUIRED' };

  const [coverageRunId, deliveryRunId] = match.slice(1).map(Number);
  const proofRequired = 'ACCOUNT_ERASURE_ACTIVATION_PROOF_REQUIRED';
  if ([coverageRunId, deliveryRunId].some(id => !Number.isSafeInteger(id) || id >= currentRun))
    return { status: proofRequired };

  try {
    const { readVerifiedGuardedCoverageProof, readVerifiedInactivityTestDelivery,
      readVerifiedIsolatedErasureRestoreProof } = await import('./lib/account-guarded-coverage-proof.mjs');
    const githubToken = env.GITHUB_TOKEN;
    const [coverage] = await Promise.all([
      readVerifiedGuardedCoverageProof({ runId: coverageRunId, githubToken, fetchImpl }),
      readVerifiedInactivityTestDelivery({ runId: deliveryRunId, sourceHead: env.GITHUB_SHA,
        githubToken, supabaseToken: accessToken, fetchImpl }),
      readVerifiedIsolatedErasureRestoreProof({ githubToken, fetchImpl }),
    ]);
    if (!validGuardedCoverageProof(coverage, coverageRunId)) return { status: proofRequired };
    const hook = await readFixedAccountActivityHookProjection({ accessToken, fetchImpl });
    if (hook.status !== 'HOOK_ENABLED_EXPECTED') return { status: 'ACCOUNT_ERASURE_ACTIVATION_HOOK_UNVERIFIED' };

    const { read, write } = verifiedErasureActivationQueries(coverage);
    const request = (query, readOnly) => fetchImpl(DATABASE_QUERY_URL, {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, read_only: readOnly }),
    });
    async function readBack() {
      const response = await request(read, true);
      if (response.status !== 201 || response.redirected) return 'ACCOUNT_ERASURE_ACTIVATION_PRECONDITION_REFUSED';
      const value = await readBoundedJson(response);
      const rows = Array.isArray(value) ? value : onlyKeys(value, ['result']) ? value.result : onlyKeys(value, ['data']) ? value.data : null;
      return classifyVerifiedErasureActivationReadback(rows);
    }
    const before = await readBack();
    if (before !== 'ACCOUNT_ERASURE_ACTIVATION_READY') return { status: before };

    const { verifyAutomaticAdmissionSchema } = await import('./verify-account-automatic-off-schema.mjs');
    await verifyAutomaticAdmissionSchema({ phase: 'installed', accessToken, fetchImpl, requireSessionFence: true,
      expectedObserverEnabled: true, expectedNoticesEnabled: true });
    const { checkFixedSupabaseAccountReadIdle } = await import('./check-fixed-supabase-account-read-idle.mjs');
    await checkFixedSupabaseAccountReadIdle({ repository: env.GITHUB_REPOSITORY, runId: currentRun,
      githubToken, expectedMain: env.GITHUB_SHA, fetchImpl });

    try {
      const response = await request(write, false);
      if (response.body) await response.body.cancel().catch(() => {});
    } catch {
      // The write may have committed. Read back once and never repeat it.
    }
    try {
      if (await readBack() === 'ACCOUNT_ERASURE_ACTIVATION_VERIFIED')
        return { status: 'ACCOUNT_ERASURE_ACTIVATION_VERIFIED' };
    } catch {
      // Nothing authorizes a second write after an unconfirmed outcome.
    }
    return { status: 'ACCOUNT_ERASURE_ACTIVATION_UNCONFIRMED' };
  } catch (error) {
    const status = ['FIXED_READ_MAIN_NOT_IDLE', 'FIXED_READ_MAIN_CHANGED'].includes(error?.message)
      ? error.message : 'ACCOUNT_ERASURE_ACTIVATION_PRECONDITION_REFUSED';
    return { status };
  }
}

export async function runFixedGuardedCoverageStart({ env, accessToken, stage, onReady, onFinalProof, fetchImpl = globalThis.fetch }) {
  const confirmation = env?.RAVRADAR_FIXED_ACTIVITY_HOOK_CONFIRMATION;
  const expectedProvisionalStart = typeof confirmation === 'string' && confirmation.startsWith(GUARDED_COVERAGE_RESUME)
    ? confirmation.slice(GUARDED_COVERAGE_RESUME.length) : undefined;
  const resuming = expectedProvisionalStart !== undefined && coverageTime(expectedProvisionalStart);
  const enableNotices = confirmation === GUARDED_COVERAGE_WITH_NOTICES;
  if (!isFixedActivityHookConfigurationOwner(env) || !Object.hasOwn(GUARDED_COVERAGE_STATUS, stage)
    || env.RAVRADAR_AUTOMATIC_ACCOUNT_SCHEDULE_ENABLED !== 'false'
    || env.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION !== 'guarded-coverage-start'
    || (!enableNotices && confirmation !== GUARDED_COVERAGE_START && (!resuming || stage === 'arm')))
    return { status: 'OWNER_REQUIRED', activationAuthority: false };

  const options = { accessToken, fetchImpl, onReady, observerEnabled: stage === 'start' || resuming, expectedProvisionalStart };
  try {
    if (stage === 'prepare') {
      const { verifyAutomaticAdmissionSchema } = await import('./verify-account-automatic-off-schema.mjs');
      await verifyAutomaticAdmissionSchema({
        phase: 'installed', accessToken, fetchImpl, requireSessionFence: true, expectedObserverEnabled: resuming,
      });
      if (resuming) {
        const current = await readFixedAccountActivityCoverage({ ...options, observeGuard: true });
        if (current.status !== 'COVERAGE_CAPTURING_OBSERVED' || current.observerEnabled !== true
          || current.coverageStartedAt !== expectedProvisionalStart)
          return { status: 'GUARDED_COVERAGE_PROVISIONAL_START_CHANGED', activationAuthority: false };
      }
      await beginCapturingManagedOwnerLoginReadback(options, false, {
        save: anchor => saveOwnerLoginAnchor(env, resuming, anchor),
      });
      return { status: GUARDED_COVERAGE_STATUS.prepare, activationAuthority: false };
    }

    let proof;
    const observed = await observeCapturingManagedOwnerLogin(options, false, {
      anchor: readOwnerLoginAnchor(env, options.observerEnabled),
      captureProof: value => { proof = value; },
    });
    if (observed.status !== 'MANAGED_OWNER_LOGIN_OBSERVED') return observed;

    const { checkFixedSupabaseAccountReadIdle } = await import('./check-fixed-supabase-account-read-idle.mjs');
    await checkFixedSupabaseAccountReadIdle({
      repository: env.GITHUB_REPOSITORY, runId: Number(env.GITHUB_RUN_ID), githubToken: env.GITHUB_TOKEN,
      expectedMain: env.GITHUB_SHA, fetchImpl,
    });
    const result = await writeFirstGuardedCoverage(options, proof);
    if (result.status !== 'GUARDED_COVERAGE_WRITE_VERIFIED') return { ...result, activationAuthority: false };
    if (stage === 'arm') {
      await beginCapturingManagedOwnerLoginReadback({ ...options, observerEnabled: true }, false, {
        save: anchor => saveOwnerLoginAnchor(env, true, anchor),
      });
    }
    if (stage === 'start' && onFinalProof) {
      onFinalProof({
        kind: GUARDED_COVERAGE_PROOF_KIND, runId: Number(env.GITHUB_RUN_ID), attempt: 1, sourceHead: env.GITHUB_SHA,
        coverageStartedAt: result.coverageStartedAt, epochSha256: proof.epochSha256, armEpochSha256: proof.armEpochSha256,
        nativeCapturedAt: proof.nativeCapturedAt,
      });
    }
    return { ...result, status: GUARDED_COVERAGE_STATUS[stage],
      noticesEnabled: false, automaticDeletionEnabled: false, activationAuthority: false };
  } catch (error) {
    const status = ['FIXED_READ_MAIN_NOT_IDLE', 'FIXED_READ_MAIN_CHANGED', 'MANAGED_OWNER_LOGIN_AUTH_HOOK_REQUIRED',
      'ACCOUNT_AUTOMATIC_ADMISSION_CATALOG_MISMATCH', 'GUARDED_COVERAGE_PROOF_REQUIRED',
      'GUARDED_COVERAGE_SESSION_FENCE_UNAVAILABLE', 'GUARDED_COVERAGE_AUTH_TRANSACTIONS_UNAVAILABLE'].includes(error?.message)
      ? error.message : 'GUARDED_COVERAGE_PRECONDITION_REFUSED';
    return { status, activationAuthority: false };
  }
}

async function readFixedNativeActivityReceiptState({
  accessToken, fetchImpl = globalThis.fetch, expectedCheckReference, includeSignupBootstrap = false, sessionGuardPhase,
  managedOwnerLoginAnchor, requireCapturingForManagedLogin = false, diagnoseMultipleManagedSessions = false,
}) {
  if (typeof accessToken !== 'string' || !accessToken.trim()) return { status: 'CREDENTIAL_UNAVAILABLE' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const { base, append, query, source } = await nativeReceiptQueryAndSource();
    if(expectedCheckReference!==undefined)base.verifyAccountInactivityCheckReference(expectedCheckReference);
    const receiptQuery = includeSignupBootstrap ? includeSignupBootstrapMetadata(query) : query;
    const catalogQuery = sessionGuardPhase === undefined ? receiptQuery : base.accountSessionActivityGuardCatalogQuery(receiptQuery);
    if (managedOwnerLoginAnchor !== undefined && (expectedCheckReference === undefined
      || !(sessionGuardPhase === 'installed-off' || (sessionGuardPhase === 'installed-on' && requireCapturingForManagedLogin))
      || managedOwnerLoginAnchor !== null && !validManagedOwnerLoginAnchor(managedOwnerLoginAnchor))) {
      return { status: 'NATIVE_RECEIPT_REFUSED' };
    }
    const queryToRun = managedOwnerLoginAnchor === undefined ? catalogQuery
      : managedOwnerLoginQuery(catalogQuery, managedOwnerLoginAnchor, requireCapturingForManagedLogin, diagnoseMultipleManagedSessions);
    const response = await fetchImpl(DATABASE_QUERY_URL, {
      method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: queryToRun, read_only: true }),
    });
    if (response.redirected) return { status: 'NATIVE_RECEIPT_UNAVAILABLE' };
    if (response.status === 401 || response.status === 403) return { status: 'NATIVE_RECEIPT_PERMISSION_REFUSED' };
    if (response.status !== 201) return { status: 'NATIVE_RECEIPT_UNAVAILABLE' };
    const value = await readBoundedJson(response);
    if (value === null) return { status: 'NATIVE_RECEIPT_UNAVAILABLE' };
    const rows = Array.isArray(value) ? value : onlyKeys(value, ['result']) ? value.result : onlyKeys(value, ['data']) ? value.data : null;
    const rowKeys = ['metadata', 'authAdminPublicUsage', 'policyEpoch', 'observedAt', 'receipt'];
    if (includeSignupBootstrap) rowKeys.push('signupBootstrap');
    if (sessionGuardPhase !== undefined) rowKeys.push('sessionGuard');
    if (managedOwnerLoginAnchor !== undefined) rowKeys.push('managedOwnerLogin');
    if (!Array.isArray(rows) || rows.length !== 1 || !onlyKeys(rows[0], rowKeys)
      || rows[0].authAdminPublicUsage !== true || !coverageTime(rows[0].observedAt)) return { status: 'NATIVE_RECEIPT_REFUSED' };
    const metadata = structuredClone(rows[0].metadata);
    const table = metadata?.tables?.account_native_activity_receipt;
    const oldTable = metadata?.tables?.account_inactivity_policy;
    const expectedColumns = [['singleton','bool',true,true,0],['arm_epoch','uuid',true,true,0],['coverage_epoch','uuid',false,false,0],
      ['armed_at','timestamptz',false,false,0],['native_started_at','timestamptz',false,false,0],['native_captured_at','timestamptz',false,false,0]];
    if (!table || !oldTable || Object.keys(table).sort().join('\n') !== Object.keys(oldTable).sort().join('\n')
      || table.present !== true || table.regular !== true || table.rls !== true || table.forceRls !== true
      || table.owner !== 'postgres' || table.ownerBypassesRls !== true
      || JSON.stringify(table.columns) !== JSON.stringify(expectedColumns) || table.foreignKeys !== null
      || table.checks !== 7 || table.constraintCount !== 8 || table.primaryKey !== 1
      || table.policies !== 0 || table.userTriggers !== 0 || table.unexpectedAcl !== false
      || table.unexpectedColumnAcl !== false || table.directAccess !== false) return { status: 'NATIVE_RECEIPT_REFUSED' };
    // Existing public API: supply the exact append-derived source, never replace
    // actual metadata/body hashes to make the old OFF oracle accept new code.
    delete metadata.tables.account_native_activity_receipt;
    let sessionGuardCatalog;
    try {
      if (sessionGuardPhase === undefined) {
        base.verifyAccountInactivityCatalogMetadata([{ metadata }], { source, expectedCheckReference });
      } else {
        sessionGuardCatalog = base.verifyAccountSessionActivityGuardCatalogMetadata(
          [{ metadata, sessionGuard: rows[0].sessionGuard }],
          { phase: sessionGuardPhase, receiptSource: source, expectedCheckReference },
        );
      }
    }
    catch { return { status: 'NATIVE_RECEIPT_REFUSED' }; }
    if (metadata.functions.account_native_activity_token_hook.owner !== 'postgres') return { status: 'NATIVE_RECEIPT_REFUSED' };
    // The catalog and the managed-session observation come from one snapshot.
    if (requireCapturingForManagedLogin && (metadata.policy.coverageStatus !== 'CAPTURING' || metadata.policy.coverageStartedNull !== false))
      return { status: 'NATIVE_RECEIPT_REFUSED' };
    const values = rows[0].receipt;
    if (!Array.isArray(values) || values.length !== 1 || !onlyKeys(values[0], ['armEpoch','coverageEpoch','armedAt','nativeStartedAt','nativeCapturedAt']))
      return { status: 'NATIVE_RECEIPT_REFUSED' };
    const receipt = values[0], uuid = v => typeof v === 'string'
      && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) && v !== '00000000-0000-0000-0000-000000000000';
    if (!uuid(rows[0].policyEpoch) || !uuid(receipt.armEpoch) || !(receipt.coverageEpoch === null || uuid(receipt.coverageEpoch))
      || receipt.coverageEpoch !== null && receipt.coverageEpoch !== rows[0].policyEpoch
      || [receipt.armedAt,receipt.nativeStartedAt,receipt.nativeCapturedAt].some(v => v !== null && !coverageTime(v))
      || (receipt.armedAt === null) !== (receipt.coverageEpoch === null)
      || (receipt.nativeStartedAt === null) !== (receipt.nativeCapturedAt === null)
      || receipt.armedAt !== null && receipt.armedAt > rows[0].observedAt
      || receipt.nativeCapturedAt !== null && (receipt.armedAt === null || receipt.nativeStartedAt < receipt.armedAt
        || receipt.nativeCapturedAt < receipt.nativeStartedAt || receipt.nativeCapturedAt > rows[0].observedAt))
      return { status: 'NATIVE_RECEIPT_REFUSED' };
    const captured = receipt.nativeCapturedAt !== null;
    return { status: captured ? 'NATIVE_CAPTURE_OBSERVED' : receipt.armedAt === null ? 'NATIVE_RECEIPT_UNARMED' : 'NATIVE_RECEIPT_ARMED',
      observedAt: rows[0].observedAt, armedAt: receipt.armedAt, nativeStartedAt: receipt.nativeStartedAt, nativeCapturedAt: receipt.nativeCapturedAt,
      armEpochSha256: createHash('sha256').update(receipt.armEpoch,'utf8').digest('hex'),
      policyEpochSha256: createHash('sha256').update(rows[0].policyEpoch,'utf8').digest('hex'),
      coverageEpochSha256: receipt.coverageEpoch === null ? null : createHash('sha256').update(receipt.coverageEpoch,'utf8').digest('hex'),
      appendSha256: append.sha256, sourceBodyAndAclVerified: true, checkExpressionSemanticsVerified: false, nativeCaptureObserved: captured,
      authResponseObserved: false, activityEligibility: 'HOLD', coverageStartAuthority: false,
      noticesEnabled: false, automaticDeletionEnabled: false,
      ...(includeSignupBootstrap ? { signupBootstrap: projectSignupBootstrap(rows[0].signupBootstrap) } : {}),
      ...(sessionGuardCatalog ? { sessionGuardCatalog } : {}),
      ...(managedOwnerLoginAnchor === undefined ? {} : { managedOwnerLogin: rows[0].managedOwnerLogin }),
      ...(expectedCheckReference===undefined?{}:{originalOffCheckExpressionSemanticsVerified:true}) };
  } catch {
    return { status: 'NATIVE_RECEIPT_UNAVAILABLE' };
  } finally {
    clearTimeout(timeout); controller.abort();
  }
}

// Installer-only catalog readback for the explicit pending or installed OFF
// phase. An operational observer requires separate Auth and recovery proof.
export async function verifyInstalledAccountSessionActivityGuardSchema({phase,accessToken,expectedCheckReference,fetchImpl=globalThis.fetch}) {
  if (phase !== 'before' && phase !== 'installed-off') throw new Error('ACCOUNT_SESSION_ACTIVITY_GUARD_PHASE_REQUIRED');
  return verifySessionGuardCatalog({phase,accessToken,expectedCheckReference,fetchImpl});
}

async function verifySessionGuardCatalog({phase,accessToken,expectedCheckReference,fetchImpl}) {
  const result = await readFixedNativeActivityReceiptState({accessToken,fetchImpl,expectedCheckReference,sessionGuardPhase:phase});
  if (!VERIFIED_NATIVE_RECEIPT_STATES.has(result.status) || result.sessionGuardCatalog?.phase !== phase)
    throw new Error('ACCOUNT_SESSION_ACTIVITY_GUARD_CATALOG_REFUSED');
  return result.sessionGuardCatalog;
}

// Read the actual operational flag with the same exact installed schema.
// Keep the migration installer constrained to its before and OFF phases.
export async function verifyFixedRuntimeAccountSessionActivityGuard({
  accessToken, observerEnabled, fetchImpl = globalThis.fetch,
}) {
  if (typeof observerEnabled !== 'boolean') throw new Error('ACCOUNT_SESSION_ACTIVITY_GUARD_RUNTIME_STATE_REQUIRED');
  const { readFixedAccountInactivityCheckReference } = await import('./verify-account-erasure-schema.mjs');
  const expectedCheckReference = readFixedAccountInactivityCheckReference();
  const phase = observerEnabled ? 'installed-on' : 'installed-off';
  return verifySessionGuardCatalog({phase,accessToken,expectedCheckReference,fetchImpl});
}

export async function readFixedNativeActivityReceipt(options) {
  const { policyEpochSha256, managedOwnerLogin, ...result } = await readFixedNativeActivityReceiptState(options);
  return result;
}

// Installation readback only; no SQL write, arm, Auth PATCH or policy start.
export async function verifyFixedNativeActivityReceiptInstallState({phase,accessToken,expectedManualCheckReference,expectedInactivityCheckReference,expectedAppendSha256,fetchImpl=globalThis.fetch}) {
  if(!['before','installed'].includes(phase)||expectedAppendSha256!==readFixedNativeActivityReceiptSource().sha256)
    throw new Error('NATIVE_RECEIPT_INSTALL_STATE_REQUIRED');
  const base=await import('./verify-account-erasure-schema.mjs');
  base.verifyAccountInactivityCheckReference(expectedInactivityCheckReference);
  // The unchanged manual verifier validates its qualified CHECK reference before transport.
  await base.verifyInstalledAccountErasureSchema({accessToken,expectedCheckReference:expectedManualCheckReference,fetchImpl});
  const hook=await readFixedAccountActivityHookProjection({accessToken,fetchImpl});
  if(hook.status!=='HOOK_DISABLED'||!['EMPTY','EXPECTED'].includes(hook.disabledHookUri))
    throw new Error('NATIVE_RECEIPT_INSTALL_AUTH_DISABLED_REQUIRED');
  if(phase==='before') {
    const catalog=await readFixedAccountActivityHookCatalog({accessToken,fetchImpl});
    if(catalog.status!=='HOOK_CATALOG_VERIFIED')throw new Error('NATIVE_RECEIPT_INSTALL_CATALOG_REQUIRED');
    await base.verifyInstalledAccountInactivitySchema({accessToken,expectedCheckReference:expectedInactivityCheckReference,fetchImpl});
  } else {
    const receipt=await readFixedNativeActivityReceipt({accessToken,fetchImpl,expectedCheckReference:expectedInactivityCheckReference});
    if(receipt.status!=='NATIVE_RECEIPT_UNARMED'||receipt.originalOffCheckExpressionSemanticsVerified!==true
      ||receipt.appendSha256!==expectedAppendSha256||receipt.nativeCaptureObserved!==false
      ||receipt.activityEligibility!=='HOLD'||receipt.coverageStartAuthority!==false
      ||receipt.noticesEnabled!==false||receipt.automaticDeletionEnabled!==false)
      throw new Error('NATIVE_RECEIPT_INSTALL_UNARMED_OFF_REQUIRED');
  }
  return {kind:'ACCOUNT_NATIVE_RECEIPT_INSTALL_READBACK',phase,appendSha256:expectedAppendSha256,
    authHookStatus:'HOOK_DISABLED',originalOffCheckExpressionSemanticsVerified:true,
    receiptCheckExpressionSemanticsVerified:false,receiptStatus:phase==='before'?'NOT_INSTALLED':'UNARMED',
    activityEligibility:'HOLD',coverageStarted:false,noticesEnabled:false,automaticDeletionEnabled:false,activationAuthority:false};
}

// The operational catalogue uses the installed SQL91 OFF contract.
export async function runFixedAccountActivityCatalogRead({ env, accessToken, fetchImpl = globalThis.fetch }) {
  if (!isFixedActivityHookCatalogReadOwner(env)) return { status: 'OWNER_REQUIRED' };
  const { readFixedAccountInactivityCheckReference } = await import('./verify-account-erasure-schema.mjs');
  let expectedCheckReference;
  try {
    expectedCheckReference = readFixedAccountInactivityCheckReference();
  } catch {
    return { status: 'NATIVE_RECEIPT_REFUSED' };
  }
  const result = await readFixedNativeActivityReceipt({
    accessToken, fetchImpl, expectedCheckReference, includeSignupBootstrap: true, sessionGuardPhase: 'installed-off',
  });
  if (!VERIFIED_NATIVE_RECEIPT_STATES.has(result.status)) return { status: result.status };
  const { status: authHookStatus } = await readFixedAccountActivityHookProjection({ accessToken, fetchImpl });
  const {
    status, sourceBodyAndAclVerified, nativeCaptureObserved, authResponseObserved,
    activityEligibility, coverageStartAuthority, noticesEnabled, automaticDeletionEnabled, signupBootstrap,
  } = result;
  return {
    status, sourceBodyAndAclVerified, nativeCaptureObserved, authResponseObserved,
    activityEligibility, coverageStartAuthority, noticesEnabled, automaticDeletionEnabled, signupBootstrap, authHookStatus,
  };
}

export async function readFixedAccountActivityHook(options) {
  return (await readFixedAccountActivityHookProjection(options)).status;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const operation = process.argv.length === 3 && process.argv[2] === '--enable' ? 'enable'
    : process.argv.length === 3 && process.argv[2] === '--disable' ? 'disable'
      : process.argv.length === 3 && process.argv[2] === '--arm' ? 'arm'
        : process.argv.length === 3 && process.argv[2] === '--coverage-start' ? 'coverage-start' : null;
  if (process.argv.length === 3 && process.argv[2] === '--catalog') {
    const result = await runFixedAccountActivityCatalogRead({ env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN });
    console.log(JSON.stringify(result));
    if (!VERIFIED_NATIVE_RECEIPT_STATES.has(result.status)) process.exitCode = 1;
  } else if (process.argv.length === 3 && process.argv[2] === '--manual-catalog-diagnose') {
    const result = await diagnoseFixedManualAccountErasureCatalog({ env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN });
    console.log(JSON.stringify(result));
    if (result.status !== 'MANUAL_CATALOG_DIAGNOSTIC_PASS') process.exitCode = 1;
  } else if (process.argv.length === 3 && ['--prepare-session-guard-login-readback', '--session-guard-login-readback'].includes(process.argv[2])) {
    const preparing = process.argv[2] === '--prepare-session-guard-login-readback';
    const result = await runFixedSessionGuardLoginReadback({
      env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN,
      stage: preparing ? 'prepare' : 'observe',
      onReady: status => console.log(JSON.stringify({ status })),
    });
    console.log(JSON.stringify(result));
    if (result.status !== (preparing ? 'MANAGED_OWNER_LOGIN_PREPARED' : 'MANAGED_OWNER_LOGIN_OBSERVED')) process.exitCode = 1;
  } else if (process.argv.length === 3 && process.argv[2] === '--save-guarded-coverage-proof') {
    try {
      const env = process.env;
      if (!isFixedActivityHookConfigurationOwner(env) || env.RAVRADAR_FIXED_ACTIVITY_HOOK_OPERATION !== 'guarded-coverage-start')
        throw new Error('ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED');
      console.log(GUARDED_COVERAGE_PROOF_KIND + ' ' + JSON.stringify(sameRunGuardedCoverageProof(env)));
    } catch {
      console.error('ACCOUNT_NOTICE_ACTIVATION_PROOF_REQUIRED');
      process.exitCode = 1;
    }
  } else if (process.argv.length === 3 && process.argv[2] === '--activate-verified-notices') {
    const result = await runFixedGuardedNoticeActivation({ env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN });
    console.log(JSON.stringify(result));
    if (result.status !== 'ACCOUNT_NOTICE_ACTIVATION_VERIFIED') process.exitCode = 1;
  } else if (process.argv.length === 3 && process.argv[2] === '--activate-verified-erasures') {
    const result = await runFixedGuardedErasureActivation({ env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN });
    console.log(JSON.stringify(result));
    if (result.status !== 'ACCOUNT_ERASURE_ACTIVATION_VERIFIED') process.exitCode = 1;
  } else if (process.argv.length === 3 && ['--prepare-guarded-coverage-start', '--arm-guarded-coverage-start', '--guarded-coverage-start'].includes(process.argv[2])) {
    const stage = process.argv[2] === '--prepare-guarded-coverage-start' ? 'prepare'
      : process.argv[2] === '--arm-guarded-coverage-start' ? 'arm' : 'start';
    const result = await runFixedGuardedCoverageStart({
      env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN, stage,
      onReady: status => console.log(JSON.stringify({ status })),
      onFinalProof: proof => {
        if (!isAbsolute(process.env.GITHUB_OUTPUT ?? '')
          || !validGuardedCoverageProof(proof, Number(process.env.GITHUB_RUN_ID), process.env.GITHUB_SHA))
          throw new Error('GUARDED_COVERAGE_PROOF_REQUIRED');
        appendFileSync(process.env.GITHUB_OUTPUT, 'proof=' + JSON.stringify(proof) + '\n');
      },
    });
    console.log(JSON.stringify(result));
    if (result.status !== GUARDED_COVERAGE_STATUS[stage]) process.exitCode = 1;
  } else if (operation !== null) {
    const result = await runFixedAccountActivityHookOperation({ operation, env: process.env, accessToken: process.env.SUPABASE_ACCESS_TOKEN });
    console.log(JSON.stringify(result));
    if (!['HOOK_ENABLED_VERIFIED', 'HOOK_DISABLED_VERIFIED', 'NATIVE_RECEIPT_ARMED_VERIFIED', 'COVERAGE_STARTED_VERIFIED'].includes(result.status)) process.exitCode = 1;
  } else {
    const permitted = process.argv.length === 2 && isFixedActivityHookReadOwner(process.env);
    const { status, disabledHookUri } = permitted
      ? await readFixedAccountActivityHookProjection({ accessToken: process.env.SUPABASE_ACCESS_TOKEN })
      : { status: 'OWNER_REQUIRED' };
    console.log(JSON.stringify({ status }));
    if (status === 'HOOK_DISABLED') console.log(JSON.stringify({ disabledHookUri }));
    if (!['HOOK_DISABLED', 'HOOK_ENABLED_EXPECTED', 'HOOK_ENABLED_DIFFERENT'].includes(status)) process.exitCode = 1;
  }
}
