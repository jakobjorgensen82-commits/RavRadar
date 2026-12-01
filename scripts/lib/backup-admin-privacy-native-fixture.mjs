import assert from 'node:assert/strict';
import { BACKUP_ADMIN_PRIVACY_MIGRATION, readBackupAdminPrivacySql } from './backup-admin-privacy-source.mjs';

const rpc = 'public.read_ravradar_backup_admin_privacy()';
const rpcRows = 'select row_to_json(m) from ' + rpc + ' m;';
const testRole = 'rr_backup_catalogue_client';

function asRole(role, sql) {
  return 'set session authorization ' + testRole + '; begin read only; set local role ' + role + '; '
    + sql + ' rollback;';
}
function hasPrivilege(table, action) {
  return "pg_catalog.has_table_privilege('service_role','public." + table + "','" + action + "')";
}
function can(table, actions) {
  return actions.map(action => hasPrivilege(table, action)).join(' and ');
}

export async function exerciseBackupAdminPrivacy({ psql, runSql }) {
  const sql = await readBackupAdminPrivacySql();
  // The checkpoint fixture creates the tables but does not install the admin app.
  // These synthetic helpers exercise catalogue readback without granting access.
  await psql(`
    begin;
    create role ${testRole} nologin noinherit;
    grant anon, authenticated, service_role to ${testRole};
    create function public.has_ravradar_permission(p_key text) returns boolean language sql as $$ select false $$;
    create function public.is_ravradar_owner() returns boolean language sql as $$ select false $$;
    create function public.ravradar_document_permission(p_document_key text) returns text language sql as $$ select 'fixture'::text $$;
    commit;
  `);
  try {
    await psql(sql);
    const signature = JSON.parse(await psql(
      "select jsonb_build_object('definer',p.prosecdef,'volatility',p.provolatile,'args',p.pronargs) "
      + "from pg_catalog.pg_proc p where p.oid='" + rpc + "'::regprocedure;"
    ));
    assert.deepEqual(signature, { definer: false, volatility: 's', args: 0 });
    const directAcl = JSON.parse(await psql(
      "select jsonb_build_array(" + can('admin_documents', ['select','insert','update'])
      + ',' + can('admin_document_versions', ['select','insert','delete'])
      + ',' + can('admin_documents', ['select','insert','delete']) + ');'
    ));
    const roleReceipt = JSON.parse(await psql(asRole('service_role', rpcRows)));
    assert.deepEqual(Object.keys(roleReceipt).sort(), ['current_access','history_access','metadata','prepared_access','version_metadata']);
    assert.deepEqual([roleReceipt.current_access, roleReceipt.history_access, roleReceipt.prepared_access], directAcl);
    for (const metadata of [roleReceipt.metadata, roleReceipt.version_metadata]) {
      assert.deepEqual(Object.keys(metadata).sort(), [
        'anonSelect','authenticatedSelect','functions','ownerRestricted','policies','publicSelect','rls','unsafeRoles',
      ]);
      assert(Array.isArray(metadata.functions), 'BACKUP_ADMIN_PRIVACY_FIXTURE_FUNCTIONS_REQUIRED');
      assert.deepEqual(metadata.functions.map(({ name, arguments: args, result }) => [name, args, result]), [
        ['has_ravradar_permission', 'p_key text', 'boolean'],
        ['is_ravradar_owner', '', 'boolean'],
        ['ravradar_document_permission', 'p_document_key text', 'text'],
      ]);
    }
    for (const role of ['anon', 'authenticated']) {
      const result = await runSql(asRole(role, rpcRows));
      assert.notEqual(result.code, 0);
      assert.equal(result.sqlState, '42501');
    }
    return {
      migrationSha256: BACKUP_ADMIN_PRIVACY_MIGRATION.sha256,
      sqlExecuted: true,
      actualPostgres: true,
      syntheticSqlHost: true,
      readOnlyServiceRoleMetadata: true,
      matchesExistingTableGrants: true,
      publicRolesDenied: true,
    };
  } finally {
    await psql(`
      drop function public.has_ravradar_permission(text),
        public.is_ravradar_owner(), public.ravradar_document_permission(text);
      drop role ${testRole};
    `);
  }
}
