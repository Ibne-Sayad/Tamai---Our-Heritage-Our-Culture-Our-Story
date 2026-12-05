-- Manual read-only preflight for 202612050001_reconcile_profile_details.sql.
-- Run in the intended hosted project's SQL Editor before the migration.
-- No member records, Auth metadata or credential values are selected.
begin transaction read only;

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

select a.attname,pg_catalog.format_type(a.atttypid,a.atttypmod) as type,
 a.attnotnull,pg_catalog.pg_get_expr(d.adbin,d.adrelid) as default_value
from pg_catalog.pg_attribute a
join pg_catalog.pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
where a.attrelid='public.profiles'::regclass
 and a.attname in ('profession','current_address');
select conname,convalidated,pg_catalog.pg_get_constraintdef(oid) as definition
from pg_catalog.pg_constraint
where conrelid='public.profiles'::regclass and contype='c';
select oid::regprocedure as signature,pg_catalog.pg_get_userbyid(proowner) as owner,
 proacl,pg_catalog.pg_get_functiondef(oid) as definition
from pg_catalog.pg_proc
where oid in ('private.handle_new_user()'::regprocedure,
 'public.save_profile(jsonb)'::regprocedure);

rollback;
