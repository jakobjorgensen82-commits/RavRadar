begin;

-- Accept a provider receipt through the service-only Edge handler. The
-- existing acknowledgement owns the eligibility check, lock order and deadline.
create function public.confirm_account_notice_webhook_delivery(
  p_provider uuid,
  p_recipient_digest text,
  p_recipient_address_sha256 text
)
returns text language plpgsql security definer set search_path = '' set lock_timeout = '3s' as $delivery$
declare
  notice public.account_inactivity_notices%rowtype;
  outcome jsonb;
begin
  if auth.role() is distinct from 'service_role'
    or p_provider is null
    or p_recipient_digest is null or p_recipient_digest !~ '^[a-f0-9]{64}$'
    or p_recipient_address_sha256 is null or p_recipient_address_sha256 !~ '^[a-f0-9]{64}$' then
    raise exception 'ACCOUNT_NOTICE_DELIVERY_REQUIRED' using errcode = '42501';
  end if;
  begin
    select n.* into strict notice
    from public.account_inactivity_notices n
    where n.provider_id = p_provider and n.recipient_digest = p_recipient_digest and n.accepted_at is not null;
  exception
    when no_data_found then return 'RETRY';
    when too_many_rows then return 'REFUSED';
  end;
  if notice.state in ('CANCELLED','DELIVERED') then return 'COMPLETE'; end if;
  if notice.state not in ('ACCEPTED','HELD') or notice.attempt_id is null
    or notice.auth_user_created_at is null then return 'REFUSED'; end if;

  -- Hash the current address inside the owned transaction. No account email
  -- is returned or persisted. A change in identity invalidates this receipt.
  perform 1 from auth.users u
  where u.id = notice.target_user_id
    and u.created_at = notice.auth_user_created_at::timestamptz
    and pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(u.email,'UTF8')),'hex') = p_recipient_address_sha256
  for share;
  if not found then return 'REFUSED'; end if;

  outcome := public.acknowledge_account_inactivity_notice(
    notice.notice_id,notice.requested_by,notice.revision,notice.attempt_id,'delivered',p_provider);
  if outcome->>'state' in ('CANCELLED','DELIVERED') then return 'COMPLETE'; end if;
  return 'RETRY';
end;
$delivery$;
revoke all on function public.confirm_account_notice_webhook_delivery(uuid,text,text)
  from public,anon,authenticated,service_role;
grant execute on function public.confirm_account_notice_webhook_delivery(uuid,text,text) to service_role;

commit;
