-- Avoid scanning the state values twice when validating a complete checkpoint.
begin;
set local lock_timeout = '5s';

do $checkpoint_bounded_privacy_before$
begin
  if not exists (
    select 1 from supabase_migrations.schema_migrations where version::text = '20261128104500'
  ) then
    raise exception 'CHECKPOINT_BOUNDED_PRIVACY_REQUIRES_INSTALLED_DISTINCT_PRIVACY';
  end if;
  if (
    select count(*)
    from (values
      ('public.ravradar_ravscore_checkpoint_payload_valid(jsonb,timestamptz)', 's', 'e80476fb1b98daf5151c9e9a55ba556d8b89b7ba34e031563016c88577a8664f'),
      ('public.ravradar_ravscore_checkpoint_has_forbidden_key(jsonb)', 'i', '3aa7a798dbcd93b9b689920ed023288f3905c8502c725e03de0a692ac629f60d'),
      ('public.ravradar_ravscore_checkpoint_integrated_state_valid(jsonb,text)', 's', 'f8a878beb49a9cded9bee68df49c74fd448b15ed2295e0277827268d83ae77a6'),
      ('public.ravradar_ravscore_checkpoint_candidate_state_valid(jsonb,text)', 's', '4bf3c0f23b225fb0158c300b248d7f2ee090ca7ccac7949fbd1cf336bf531564')
    ) expected(signature, volatility, body_sha)
    join pg_catalog.pg_proc p on p.oid = pg_catalog.to_regprocedure(expected.signature)
    join pg_catalog.pg_language l on l.oid = p.prolang
    where p.prokind = 'f' and l.lanname = 'plpgsql'
      and p.prorettype = 'boolean'::regtype and not p.proretset
      and not p.prosecdef and not p.proisstrict and not p.proleakproof
      and p.provariadic = 0 and p.pronargdefaults = 0
      and p.proconfig = array['search_path=pg_catalog, public']::text[]
      and not pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
      and not pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
      and not exists (
        select 1
        from pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) a
        where a.grantee <> p.proowner
          and (a.grantee <> ('service_role'::regrole)::oid or a.is_grantable)
      )
      and p.provolatile::text = expected.volatility
      and pg_catalog.encode(
        extensions.digest(pg_catalog.convert_to(pg_catalog.btrim(p.prosrc, E' \n\r\t'), 'UTF8'), 'sha256'),
        'hex'
      ) = expected.body_sha
  ) <> 4 then
    raise exception 'CHECKPOINT_BOUNDED_PRIVACY_PREDECESSOR_MISMATCH';
  end if;
end;
$checkpoint_bounded_privacy_before$;

create or replace function public.ravradar_ravscore_checkpoint_payload_valid(
  p_payload jsonb,
  p_target_reference timestamptz
)
returns boolean
language plpgsql
stable
set search_path = pg_catalog, public
as $$
declare
  v_companion jsonb;
  v_integrated_binding jsonb;
  v_candidate_binding jsonb;
  v_privacy constant jsonb := '{
    "compactDerivedStateOnly": true,
    "weatherIncluded": false,
    "scoresIncluded": false,
    "rawVectorsIncluded": false,
    "coordinatesIncluded": false,
    "privateDataIncluded": false
  }'::jsonb;
  v_reference_text text;
begin
  if p_target_reference is null
    or p_payload is null
    or jsonb_typeof(p_payload) is distinct from 'object'
    -- This is PostgreSQL's normalized JSONB-text size. The caller separately
    -- owns the exact compact JSON.stringify UTF-8 byte measurement.
    or pg_catalog.octet_length(pg_catalog.convert_to(p_payload::text, 'UTF8')) > 16777216
    or (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(p_payload)) <> 12
    or exists (
      select 1
      from pg_catalog.jsonb_object_keys(p_payload) as allowed(key)
      where not (allowed.key = any (array[
        'schemaVersion','status','datasetId','productionReferenceAt','modelBinding',
        'continuationStateContractSha256','generationSha256','partCount',
        'stateSha256','states','candidateGRollbackCompanion','privacy'
      ]::text[]))
    )
    or p_payload -> 'schemaVersion' is distinct from '5'::jsonb
    or p_payload ->> 'status'
      is distinct from 'ravscore-schema6-with-measured-candidate-g-continuation'
    or jsonb_typeof(p_payload -> 'datasetId') is distinct from 'string'
    or jsonb_typeof(p_payload -> 'productionReferenceAt') is distinct from 'string'
    or jsonb_typeof(p_payload -> 'continuationStateContractSha256')
      is distinct from 'string'
    or jsonb_typeof(p_payload -> 'generationSha256') is distinct from 'string'
    or jsonb_typeof(p_payload -> 'stateSha256') is distinct from 'string'
    or coalesce(p_payload ->> 'datasetId', '') !~
      '^rr-[A-Za-z0-9][A-Za-z0-9._-]{0,127}$'
    -- RAVSCORE_CHECKPOINT_CONTINUATION_STATE_CONTRACT_GENERATED_BEGIN
    or p_payload ->> 'continuationStateContractSha256' is distinct from
      '5727f060e28abce3a95082a4f969422e147d9804b909b764df892b9d36ea0fb9'
    -- RAVSCORE_CHECKPOINT_CONTINUATION_STATE_CONTRACT_GENERATED_END
    or coalesce(p_payload ->> 'generationSha256', '') !~ '^[0-9a-f]{64}$'
    or coalesce(p_payload ->> 'stateSha256', '') !~ '^[0-9a-f]{64}$'
    or p_payload -> 'privacy' is distinct from v_privacy
    or jsonb_typeof(p_payload -> 'modelBinding') is distinct from 'object'
    or jsonb_typeof(p_payload -> 'partCount') is distinct from 'number'
    or jsonb_typeof(p_payload -> 'states') is distinct from 'object'
    -- The state validators below already scan the contents of both state maps.
    -- Scan the rest here and check the two sets of raw part names in their loops.
    or public.ravradar_ravscore_checkpoint_has_forbidden_key(
      case
        when pg_catalog.jsonb_typeof(p_payload) <> 'object' then p_payload
        when pg_catalog.jsonb_typeof(p_payload -> 'candidateGRollbackCompanion') = 'object'
          then (p_payload - 'states') #- '{candidateGRollbackCompanion,states}'
        else p_payload - 'states'
      end
    )
  then
    return false;
  end if;

  v_reference_text := p_payload ->> 'productionReferenceAt';
  if not public.ravradar_ravscore_checkpoint_canonical_time(v_reference_text)
    or v_reference_text::timestamptz is distinct from p_target_reference
    or p_payload -> 'partCount' is distinct from '673'::jsonb
    or (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(
      p_payload -> 'states'
    )) <> 673
    or exists (
      select 1
      from pg_catalog.jsonb_each(p_payload -> 'states') as state(part_id, value)
      where state.part_id !~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$'
        or public.ravradar_ravscore_checkpoint_has_forbidden_key(
          pg_catalog.jsonb_build_object(state.part_id, 'null'::jsonb)
        )
        or pg_catalog.octet_length(pg_catalog.convert_to(state.part_id, 'UTF8')) > 100
        or not public.ravradar_ravscore_checkpoint_integrated_state_valid(
          state.value,
          v_reference_text
        )
    )
    or (select pg_catalog.count(distinct state.value ->> 'samplingContextKey')
        from pg_catalog.jsonb_each(p_payload -> 'states') as state(part_id, value)) <> 673
  then
    return false;
  end if;

  v_integrated_binding := p_payload -> 'modelBinding';
  -- RAVSCORE_CHECKPOINT_INTEGRATED_BINDING_GENERATED_BEGIN
  if v_integrated_binding is distinct from '{
    "modelId": "RRS-COASTAL-PROCESS-INTEGRATED-1.1.0",
    "stateSchemaVersion": "6.0.0",
    "variantId": "COASTAL-SUPPLY-MOBILISATION-BOUNDED-WAVE-APPROACH-HUNTABILITY-2",
    "profileId": "cn-003-015-in10-out8-full24-cos48-gap3-wave4-48-historybounds12d-lastmileewma4-tail40-atten15-v5",
    "componentSchemaId": "ravscore-components-huntability-delivery-mobilisation-bounds-v5",
    "explanationSchemaId": "ravscore-explanation-integrated-bounds-v5",
    "rankingPolicyId": "direction-broad-19-history-tie-v2",
    "bestTimePolicyId": "score-history-water-tie-earliest-v3",
    "presentationPolicyId": "score-bands-35-55-75-exceptional90-v1",
    "modelContractSha256": "a226e7d10f5c9fa94e122c0e4e3dc1367f1d5e44e763593e4568ac8a3ed1b14b",
    "modelBundleSha256": "256a750c1b04207d2d494afe3657bf3eb2d611e142a00ab6d125b79bc44b040f"
  }'::jsonb then
    return false;
  end if;
  -- RAVSCORE_CHECKPOINT_INTEGRATED_BINDING_GENERATED_END

  v_companion := p_payload -> 'candidateGRollbackCompanion';
  if jsonb_typeof(v_companion) is distinct from 'object'
    or (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(v_companion)) <> 11
    or exists (
      select 1
      from pg_catalog.jsonb_object_keys(v_companion) as allowed(key)
      where not (allowed.key = any (array[
        'schemaVersion','status','datasetId','productionReferenceAt',
        'generationSha256','modelBinding','rollbackId','partCount',
        'stateSha256','states','privacy'
      ]::text[]))
    )
    or v_companion -> 'schemaVersion' is distinct from '2'::jsonb
    or v_companion ->> 'status' is distinct from 'candidate-g-measured-continuation-companion'
    or jsonb_typeof(v_companion -> 'datasetId') is distinct from 'string'
    or jsonb_typeof(v_companion -> 'productionReferenceAt') is distinct from 'string'
    or not public.ravradar_ravscore_checkpoint_canonical_time(
      v_companion ->> 'productionReferenceAt'
    )
    or jsonb_typeof(v_companion -> 'generationSha256') is distinct from 'string'
    or jsonb_typeof(v_companion -> 'stateSha256') is distinct from 'string'
    or jsonb_typeof(v_companion -> 'rollbackId') is distinct from 'string'
    or v_companion ->> 'datasetId' is distinct from p_payload ->> 'datasetId'
    or v_companion ->> 'productionReferenceAt' is distinct from v_reference_text
    or v_companion ->> 'generationSha256'
      is distinct from p_payload ->> 'generationSha256'
    or v_companion ->> 'rollbackId'
      is distinct from 'integrated-schema5-to-candidate-g-schema2-v2'
    or coalesce(v_companion ->> 'stateSha256', '') !~ '^[0-9a-f]{64}$'
    or jsonb_typeof(v_companion -> 'partCount') is distinct from 'number'
    or v_companion -> 'partCount' is distinct from '673'::jsonb
    or v_companion -> 'privacy' is distinct from v_privacy
    or jsonb_typeof(v_companion -> 'modelBinding') is distinct from 'object'
    or jsonb_typeof(v_companion -> 'states') is distinct from 'object'
    or (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(
      v_companion -> 'states'
    )) <> 673
    or exists (
      select 1
      from pg_catalog.jsonb_each(v_companion -> 'states') as state(part_id, value)
      where state.part_id !~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$'
        or public.ravradar_ravscore_checkpoint_has_forbidden_key(
          pg_catalog.jsonb_build_object(state.part_id, 'null'::jsonb)
        )
        or pg_catalog.octet_length(pg_catalog.convert_to(state.part_id, 'UTF8')) > 100
        or not public.ravradar_ravscore_checkpoint_candidate_state_valid(
          state.value,
          v_reference_text
        )
    )
    or (select pg_catalog.count(distinct state.value ->> 'stateKey')
        from pg_catalog.jsonb_each(v_companion -> 'states') as state(part_id, value)) <> 673
    or exists (
      (select key from pg_catalog.jsonb_object_keys(p_payload -> 'states') as x(key)
       except
       select key from pg_catalog.jsonb_object_keys(v_companion -> 'states') as y(key))
      union all
      (select key from pg_catalog.jsonb_object_keys(v_companion -> 'states') as x(key)
       except
       select key from pg_catalog.jsonb_object_keys(p_payload -> 'states') as y(key))
    )
  then
    return false;
  end if;

  v_candidate_binding := v_companion -> 'modelBinding';
  -- RAVSCORE_CHECKPOINT_CANDIDATE_G_ROLLBACK_BINDING_GENERATED_BEGIN
  if v_candidate_binding is distinct from '{
    "modelId": "RRS-CANDIDATE-G-CURRENT-LED-WAVE-MOBILISATION-RESEARCH-3",
    "stateSchemaVersion": "2.0.0",
    "variantId": "G-CURRENT-LED-WAVE-MOBILISATION-WADERS-WIND-LED",
    "profileId": "current-0.03-0.15-in10-out8-exhaust13-window48-boundary0-wave-build4-decay48",
    "componentSchemaId": "ravscore-components-huntability-transport-mobilisation-candidate-g-v1",
    "explanationSchemaId": "ravscore-explanation-candidate-g-v3",
    "rankingPolicyId": "direction-broad-19-v1",
    "bestTimePolicyId": "score-water-tie-earliest-v2",
    "presentationPolicyId": "score-bands-35-55-75-exceptional90-v1",
    "modelContractSha256": "c73dac1b4376005e792580791d84eb79c9370e905a2a7fd0bdee857506a20cf8",
    "modelBundleSha256": "d9a31d8fd49c4e6455894756354a7dbcd0be2ae3f4f176fbcfcf6246e6b45c7e"
  }'::jsonb then
    return false;
  end if;
  -- RAVSCORE_CHECKPOINT_CANDIDATE_G_ROLLBACK_BINDING_GENERATED_END

  return true;
exception
  when others then
    return false;
end;
$$;

do $checkpoint_bounded_privacy_after$
begin
  if not coalesce((
    select p.prokind = 'f' and l.lanname = 'plpgsql'
      and p.prorettype = 'boolean'::regtype and not p.proretset
      and not p.prosecdef and not p.proisstrict and not p.proleakproof
      and p.provariadic = 0 and p.pronargdefaults = 0
      and p.proconfig = array['search_path=pg_catalog, public']::text[]
      and not pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
      and not pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
      and not exists (
        select 1
        from pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) a
        where a.grantee <> p.proowner
          and (a.grantee <> ('service_role'::regrole)::oid or a.is_grantable)
      )
      and p.provolatile = 's'
      and pg_catalog.encode(
        extensions.digest(pg_catalog.convert_to(pg_catalog.btrim(p.prosrc, E' \n\r\t'), 'UTF8'), 'sha256'),
        'hex'
      ) = '54a4ad675232f142c068c08cd4af9cc9c27521751ceaa11ada1c68c8b6f31c56'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_language l on l.oid = p.prolang
    where p.oid = pg_catalog.to_regprocedure('public.ravradar_ravscore_checkpoint_payload_valid(jsonb,timestamptz)')
  ), false) then
    raise exception 'CHECKPOINT_BOUNDED_PRIVACY_RESULT_MISMATCH';
  end if;
end;
$checkpoint_bounded_privacy_after$;

commit;
