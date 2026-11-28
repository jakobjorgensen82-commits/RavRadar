begin;

-- Keep the designated expert outside both manual and automatic erasure.
create or replace function public.account_erasure_policy_hold(p_target uuid)
returns text language plpgsql security definer set search_path = '' as $policy$
declare profile public.profiles%rowtype; item record; relation_oid oid; has_reference boolean;
begin
  select * into profile from public.profiles where id = p_target;
  if not found then return 'TARGET_MISSING'; end if;
  if profile.role is null or profile.role = 'owner' or profile.role not in ('expert','user')
    or lower(btrim(coalesce(profile.email,''))) = 'ekspert@ravradar.dk'
    or exists(select 1 from public.user_permissions where user_id = p_target and enabled) then
    return 'PRIVILEGED_TARGET';
  end if;
  -- Existing protected categories/rights are authority; a UI category is not.
  -- A link is HOLD, never permission to guess role/review/SCIM retention policy.
  for item in select * from (values
    ('public.app_user_roles','user_id'),
    ('public.handbook_reviews','created_by'),
    ('public.handbook_reviews','resolved_by'),
    ('public.handbook_review_versions','changed_by'),
    ('public.admin_documents','updated_by'),
    ('public.admin_document_versions','created_by'),
    ('public.admin_audit_log','actor_id'),
    ('auth.scim_users','user_id')) as refs(relation_name,column_name)
  loop
    relation_oid := pg_catalog.to_regclass(item.relation_name);
    if relation_oid is null or not exists(select 1 from pg_catalog.pg_class where oid = relation_oid and relkind = 'r')
      or not exists(select 1 from pg_catalog.pg_attribute where attrelid = relation_oid
        and attname = item.column_name and atttypid = 'uuid'::regtype and attnum > 0 and not attisdropped) then
      return 'REFERENCE_CATALOG_UNKNOWN';
    end if;
    execute pg_catalog.format('select exists(select 1 from %s where %I = $1)',relation_oid::regclass,item.column_name)
      into has_reference using p_target;
    if has_reference then return 'REFERENCE_POLICY'; end if;
  end loop;
  return public.account_erasure_storage_hold(p_target);
end;
$policy$;
revoke all on function public.account_erasure_policy_hold(uuid) from public, anon, authenticated, service_role;

commit;
