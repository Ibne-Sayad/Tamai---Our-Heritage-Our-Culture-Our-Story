-- Reconcile the manual hosted column correction reported on 2026-12-05.
-- The owner already added profession/current_address using migration 002's
-- column definitions. This migration records and verifies that correction;
-- it does NOT rerun the non-idempotent ALTER TABLE in migration 002.
-- Fresh databases: apply 001, 002, then this migration in order.
-- Manually corrected host: review/apply this file only after its preconditions
-- pass. Do not mark 002 applied or run a pending-migrations push blindly.
-- Unknown function customizations or column drift abort the whole transaction.
-- Function bodies below are copied unchanged from 002; owners/grants, RLS,
-- public projections and existing data are preserved. No metadata backfill.
begin;

do $preflight$
declare
 field_name text;
 max_length integer;
 signature text;
 baseline_hash text;
 updated_hash text;
 fn pg_catalog.pg_proc;
begin
 if not exists(select 1 from pg_catalog.pg_class
   where oid='public.profiles'::regclass and relrowsecurity
   and pg_catalog.pg_get_userbyid(relowner)='postgres') then
  raise exception 'profiles RLS/owner differs; review before applying';
 end if;
 for field_name,max_length in
  select * from (values ('profession',160),('current_address',500)) v(name,max_len)
 loop
  if not exists(
   select 1 from pg_catalog.pg_attribute a
   join pg_catalog.pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
   where a.attrelid='public.profiles'::regclass and a.attname=field_name
    and not a.attisdropped and a.atttypid='text'::regtype and a.attnotnull
    and pg_catalog.pg_get_expr(d.adbin,d.adrelid)='''''::text'
  ) then
   raise exception 'Column % must be text NOT NULL DEFAULT empty string',field_name;
  end if;
  if not exists(
   select 1 from pg_catalog.pg_constraint c
   where c.conrelid='public.profiles'::regclass and c.contype='c' and c.convalidated
    and pg_catalog.regexp_replace(pg_catalog.pg_get_expr(c.conbin,c.conrelid),
      '[[:space:]()]','','g')='length'||field_name||'<='||max_length::text
  ) then
   raise exception 'Column % lacks expected validated length constraint',field_name;
  end if;
 end loop;
 for signature,baseline_hash,updated_hash in
  select * from (values
   ('private.handle_new_user()','f212dda6a93adc12a773e231d3dc8f49','2861d16da9dd652abee9f0b1c76a15ca'),
   ('public.save_profile(jsonb)','66e17833c93c0ce95d6c31d4150c1f39','63ba66bde213e498768a7a0a55e3a13c')
  ) v(signature,baseline_hash,updated_hash)
 loop
  select * into fn from pg_catalog.pg_proc
   where oid=pg_catalog.to_regprocedure(signature);
  if not found then raise exception 'Missing function %',signature; end if;
  -- Hashes compare complete prosrc bodies from 001/002, ignoring only outer
  -- whitespace and CRLF differences; they are drift checks, not credentials.
  if pg_catalog.md5(pg_catalog.btrim(pg_catalog.replace(fn.prosrc,chr(13),''),E' \t\n'))
      not in (baseline_hash,updated_hash)
   or not fn.prosecdef
   or not coalesce(fn.proconfig @> array['search_path=""'],false)
   or fn.prolang<>(select oid from pg_catalog.pg_language where lanname='plpgsql')
   or pg_catalog.pg_get_userbyid(fn.proowner)<>'postgres' then
   raise exception 'Unverified body/security configuration for %; export and review it',signature;
  end if;
  if pg_catalog.has_function_privilege('anon',fn.oid,'EXECUTE')
   or exists(select 1 from pg_catalog.aclexplode(
       coalesce(fn.proacl,pg_catalog.acldefault('f',fn.proowner))) acl
       where acl.grantee=0 and acl.privilege_type='EXECUTE')
   or pg_catalog.has_function_privilege('authenticated',fn.oid,'EXECUTE')
      <> (signature='public.save_profile(jsonb)') then
   raise exception 'Unexpected execution permissions for %',signature;
  end if;
  if signature='public.save_profile(jsonb)' and
     (fn.proargnames is distinct from array['p_data']::text[]
      or fn.prorettype<>'public.profiles'::regtype) then
   raise exception 'Unexpected profile function signature';
  elsif signature='private.handle_new_user()' and fn.prorettype<>'trigger'::regtype then
   raise exception 'Unexpected signup function return type';
  end if;
 end loop;
end;
$preflight$;

create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name,relationship_to_tamai,para,para_other,profession,current_address,public_profile)
 values(new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),'Community member'),120),
 case when new.raw_user_meta_data->>'relationship_to_tamai' in ('born','family','lived','current','connected') then new.raw_user_meta_data->>'relationship_to_tamai' else 'connected' end,
 left(coalesce(nullif(new.raw_user_meta_data->>'para',''),'other'),120),
 left(coalesce(new.raw_user_meta_data->>'para_other',''),120),
 left(trim(coalesce(new.raw_user_meta_data->>'profession','')),160),
 left(trim(coalesce(new.raw_user_meta_data->>'current_address','')),500),
 coalesce(new.raw_user_meta_data->>'public_profile','false')='true');
 return new;
end; $$;

create or replace function public.save_profile(p_data jsonb) returns public.profiles language plpgsql security definer set search_path='' as $$
declare result public.profiles; para_value text:=coalesce(nullif(p_data->>'para',''),'other'); avatar text:=nullif(p_data->>'avatar_url','');
begin
 if auth.uid() is null then raise exception 'unauthorized'; end if;
 if para_value<>'other' and not exists(select 1 from public.paras where id::text=para_value and active) then raise exception 'invalid_para'; end if;
 if avatar is not null and not exists(select 1 from storage.objects where bucket_id='avatars' and name=avatar and (storage.foldername(name))[1]=auth.uid()::text) then raise exception 'invalid_avatar'; end if;
 update public.profiles set full_name=trim(p_data->>'full_name'),
 relationship_to_tamai=coalesce(p_data->>'relationship_to_tamai',relationship_to_tamai),para=para_value,para_other=coalesce(p_data->>'para_other',''),
 profession=trim(coalesce(p_data->>'profession',profession)),current_address=trim(coalesce(p_data->>'current_address',current_address)),
 school=coalesce(p_data->>'school',''),current_city=coalesce(p_data->>'current_city',''),current_country=coalesce(p_data->>'current_country',''),
 avatar_url=avatar,public_profile=coalesce((p_data->>'public_profile')::boolean,false),updated_at=now()
 where id=auth.uid() returning * into result;
 if not found then raise exception 'profile_missing'; end if;
 return result;
end; $$;


commit;
