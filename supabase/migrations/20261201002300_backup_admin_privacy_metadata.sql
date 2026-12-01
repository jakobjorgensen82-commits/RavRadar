-- Fixed catalogue readback for the existing private backup and history jobs.
begin;

create function public.read_ravradar_backup_admin_privacy()
returns table (
  metadata jsonb,
  version_metadata jsonb,
  current_access boolean,
  history_access boolean,
  prepared_access boolean
)
language sql
stable
security invoker
set search_path = pg_catalog, pg_temp
as $catalogue$
  with helpers as (
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'arguments', pg_get_function_identity_arguments(p.oid),
      'result', pg_get_function_result(p.oid),
      'language', l.lanname,
      'securityDefiner', p.prosecdef,
      'strict', p.proisstrict,
      'volatility', p.provolatile,
      'settings', p.proconfig,
      'source', p.prosrc
    ) order by p.proname) as definitions
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    join pg_catalog.pg_language l on l.oid = p.prolang
    where n.nspname = 'public'
      and p.proname in ('is_ravradar_owner', 'has_ravradar_permission', 'ravradar_document_permission')
  ),
  catalogue as (
    select c.relname, jsonb_build_object(
      'rls', c.relrowsecurity,
      'ownerRestricted', c.relowner not in (
        select oid from pg_catalog.pg_roles where rolname in ('anon', 'authenticated')
      ),
      'anonSelect', has_table_privilege('anon', c.oid, 'SELECT'),
      'authenticatedSelect', has_table_privilege('authenticated', c.oid, 'SELECT'),
      'unsafeRoles', exists (
        select 1 from pg_catalog.pg_roles where rolname in ('anon', 'authenticated') and (rolsuper or rolbypassrls)
      ),
      'publicSelect', exists (
        select 1 from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
        where a.grantee = 0 and a.privilege_type = 'SELECT'
      ),
      'policies', (
        select jsonb_agg(jsonb_build_object(
          'name', policyname, 'permissive', permissive, 'roles', roles, 'command', cmd, 'qual', qual
        ) order by policyname)
        from pg_catalog.pg_policies
        where schemaname = 'public' and tablename = c.relname and cmd in ('ALL', 'SELECT')
      ),
      'functions', helpers.definitions
    ) as metadata,
    has_table_privilege('service_role', c.oid, 'SELECT') as can_select,
    has_table_privilege('service_role', c.oid, 'INSERT') as can_insert,
    has_table_privilege('service_role', c.oid, 'UPDATE') as can_update,
    has_table_privilege('service_role', c.oid, 'DELETE') as can_delete
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    cross join helpers
    where current_user = 'service_role'
      and n.nspname = 'public' and c.relkind = 'r'
      and c.relname in ('admin_documents', 'admin_document_versions')
  )
  select current_table.metadata, history_table.metadata,
    current_table.can_select and current_table.can_insert and current_table.can_update,
    history_table.can_select and history_table.can_insert and history_table.can_delete,
    current_table.can_select and current_table.can_insert and current_table.can_delete
  from catalogue current_table
  cross join catalogue history_table
  where current_table.relname = 'admin_documents'
    and history_table.relname = 'admin_document_versions';
$catalogue$;

revoke all on function public.read_ravradar_backup_admin_privacy()
  from public, anon, authenticated, service_role;
grant execute on function public.read_ravradar_backup_admin_privacy() to service_role;

commit;
