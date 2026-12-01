-- Serialize the owner's statistics choice on its preference row. The profile
-- SHARE lock admits native Auth activity and still excludes account erasure.
-- The linked CLI batch commits these statements with its migration ledger.
set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $predecessor$
declare setter pg_catalog.pg_proc%rowtype;
begin
  select * into setter from pg_catalog.pg_proc
  where oid = pg_catalog.to_regprocedure('public.set_own_statistics_preference(boolean,bigint)');
  if not found or setter.prokind <> 'f' or setter.prolang <> (
    select oid from pg_catalog.pg_language where lanname = 'plpgsql')
    or setter.prorettype <> 'jsonb'::regtype or setter.proretset or setter.proisstrict
    or not setter.prosecdef or setter.provolatile <> 'v' or setter.pronargdefaults <> 0
    or setter.proargnames is distinct from array['p_enabled','p_expected_revision']
    or setter.proconfig is distinct from array['search_path=""']
    or pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
      pg_catalog.btrim(setter.prosrc,E' \n\r\t'),'UTF8')),'hex')
      <> 'acd4d566a25d0fc251cd52bb58a8edccfb1aa7de02e4f751f69becb95a0e7bf1'
    or not pg_catalog.has_function_privilege('authenticated',setter.oid,'EXECUTE')
    or pg_catalog.has_function_privilege('anon',setter.oid,'EXECUTE')
    or exists(select 1 from pg_catalog.aclexplode(coalesce(setter.proacl,pg_catalog.acldefault('f',setter.proowner))) a
      where (a.grantee <> setter.proowner and a.grantee not in (
        select oid from pg_catalog.pg_roles where rolname in ('authenticated','service_role')))
        or (a.is_grantable and a.grantee = 'authenticated'::regrole))
  then
    raise exception 'STATISTICS_PREFERENCE_PROFILE_SHARE_PREDECESSOR_MISMATCH';
  end if;
end;
$predecessor$;

create or replace function public.set_own_statistics_preference(p_enabled boolean, p_expected_revision bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  own_user_id uuid := auth.uid();
  stored_revision bigint;
  next_revision bigint;
  saved_value boolean;
begin
  if own_user_id is null or auth.role() is distinct from 'authenticated' then
    raise exception 'ACCOUNT_PREFERENCE_AUTH_REQUIRED' using errcode = '42501';
  end if;
  -- The profile lock is shared with Auth. First writes serialize on the preference row.
  -- No caller owner, browser time, receipt JSON or aggregate processing authority.
  perform 1 from public.profiles where id = own_user_id for share;
  if not found then
    raise exception 'ACCOUNT_PREFERENCE_AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_enabled is null or (p_expected_revision is not null and p_expected_revision < 0) then
    raise exception 'ACCOUNT_PREFERENCE_INPUT_INVALID' using errcode = '22023';
  end if;
  insert into public.account_statistics_preferences (user_id, enabled, revision)
    values (own_user_id, false, 0) on conflict (user_id) do nothing;
  select revision into stored_revision from public.account_statistics_preferences
    where user_id = own_user_id for update;
  if not found then stored_revision := 0; end if;
  if p_enabled and (p_expected_revision is null or p_expected_revision <> stored_revision) then
    raise exception 'ACCOUNT_PREFERENCE_REVISION_CONFLICT' using errcode = '40001';
  end if;
  -- OFF may use an older read, never a fabricated future revision. Legacy OFF
  -- has no read receipt and is also safe: it still increments this owner revision.
  if not p_enabled and p_expected_revision is not null and p_expected_revision > stored_revision then
    raise exception 'ACCOUNT_PREFERENCE_REVISION_CONFLICT' using errcode = '40001';
  end if;
  if stored_revision = 9223372036854775807 then
    raise exception 'ACCOUNT_PREFERENCE_REVISION_EXHAUSTED' using errcode = '22003';
  end if;
  next_revision := stored_revision + 1;
  insert into public.account_statistics_preferences (user_id, enabled, revision)
    values (own_user_id, p_enabled, next_revision)
    on conflict (user_id) do update set enabled = excluded.enabled, revision = excluded.revision
    returning enabled, revision into saved_value, next_revision;
  return jsonb_build_object('enabled', saved_value, 'source', 'stored', 'revision', next_revision::text);
end;
$$;
