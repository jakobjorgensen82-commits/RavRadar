-- Local OFF-first prototype. The trigger predicate prevents invoking the
-- observer. Attaching an active predicate requires a separately reviewed change.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '15s';

do $off$
begin
  perform 1 from public.account_automatic_notice_policy
    where singleton and enabled is false for share;
  if not found then
    raise exception 'ACCOUNT_SESSION_OBSERVER_REQUIRES_NOTICE_OFF';
  end if;
  perform 1 from public.account_automatic_erasure_policy
    where singleton and enabled is false for share;
  if not found then
    raise exception 'ACCOUNT_SESSION_OBSERVER_REQUIRES_ERASURE_OFF';
  end if;
  perform 1 from public.account_inactivity_policy
    where singleton and notices_enabled is false for share;
  if not found then
    raise exception 'ACCOUNT_SESSION_OBSERVER_REQUIRES_LIFECYCLE_NOTICE_OFF';
  end if;
  if not pg_catalog.has_function_privilege(
    current_user, 'public.account_native_activity_capture(uuid)', 'EXECUTE'
  ) then
    raise exception 'ACCOUNT_SESSION_OBSERVER_CAPTURE_UNAVAILABLE';
  end if;
end;
$off$;

create function public.account_session_activity_observer()
returns trigger
language plpgsql
security definer
set search_path = ''
set lock_timeout = '250ms'
as $observer$
begin
  if TG_LEVEL <> 'ROW' or TG_WHEN <> 'AFTER' or TG_RELID <> 'auth.sessions'::regclass
    or TG_OP not in ('INSERT', 'UPDATE') then
    raise exception 'ACCOUNT_SESSION_OBSERVER_CONTEXT' using errcode = '42501';
  end if;
  if session_user <> 'supabase_auth_admin' or NEW.user_id is null then
    return null;
  end if;
  if TG_OP = 'UPDATE' then
    if NEW.id is distinct from OLD.id or NEW.user_id is distinct from OLD.user_id
      or NEW.refreshed_at is null or not pg_catalog.isfinite(NEW.refreshed_at)
      or (OLD.refreshed_at is not null and NEW.refreshed_at <= OLD.refreshed_at) then
      return null;
    end if;
  end if;
  -- Preserve the capture kernel's invalidation/rollback contract. Only the
  -- account ID is passed. The kernel uses its own observation time.
  perform public.account_native_activity_capture(NEW.user_id);
  return null;
end;
$observer$;
revoke all on function public.account_session_activity_observer()
  from public, anon, authenticated, service_role, supabase_auth_admin;

create trigger account_session_activity_observer
  after insert or update of refreshed_at on auth.sessions
  for each row when (false) execute function public.account_session_activity_observer();

commit;
