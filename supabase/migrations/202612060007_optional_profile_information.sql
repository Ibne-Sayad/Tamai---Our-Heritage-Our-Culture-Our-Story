-- MANUAL: review/apply this entire transaction in SQL Editor before deploying.
-- Prerequisites: reconciled profile schema + public_member_profile (006).
-- Two columns only; existing connection selection is reused. No signup/auth/RLS
-- or directory changes. Defaults are private. Birth year is NEVER public.
-- Unknown save_profile customizations abort instead of being overwritten.
begin;
do $preflight$
declare fn pg_catalog.pg_proc;
begin
 select * into fn from pg_catalog.pg_proc where oid='public.save_profile(jsonb)'::regprocedure;
 if md5(btrim(replace(fn.prosrc,chr(13),''),E' \t\n'))<>'63ba66bde213e498768a7a0a55e3a13c'
 or not fn.prosecdef or not coalesce(fn.proconfig @> array['search_path=""'],false)
 or pg_get_userbyid(fn.proowner)<>'postgres'
 or has_function_privilege('anon',fn.oid,'EXECUTE')
 or not has_function_privilege('authenticated',fn.oid,'EXECUTE')
 or exists(select 1 from aclexplode(coalesce(fn.proacl,acldefault('f',fn.proowner))) a where a.grantee=0)
 then raise exception 'Unverified save_profile definition/security; export and review before applying'; end if;
 if not exists(select 1 from pg_class where oid='public.profiles'::regclass and relrowsecurity) then raise exception 'profiles RLS must be enabled'; end if;
end;
$preflight$;

create function private.valid_profile_url(value text,kind text) returns boolean
language plpgsql immutable set search_path='' as $$
declare host text;
begin
 if value='' then return true; end if;
 if length(value)>500 or value ~ '[[:space:]]' or position(chr(92) in value)>0
 or value !~* '^https?://[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:[0-9]{1,5})?([/?#].*)?$' then return false; end if;
 host:=substring(lower(value) from '^https?://([^/:?#]+)');
 if kind='facebook_url' then return host in ('facebook.com','www.facebook.com','m.facebook.com'); end if;
 if kind='linkedin_url' then return host in ('linkedin.com','www.linkedin.com'); end if;
 return kind='website_url';
end; $$;
revoke all on function private.valid_profile_url(text,text) from public;

create function private.valid_profile_info(info jsonb) returns boolean
language plpgsql stable set search_path='' as $$
declare k text; v jsonb; value text; max_length integer;
begin
 if jsonb_typeof(info) is distinct from 'object' then return false; end if;
 for k,v in select e.key,e.value from jsonb_each(info) e loop
  if k='birth_year' then
   if v='null'::jsonb then continue; end if;
   if jsonb_typeof(v)<>'number' then return false; end if;
   if (v::text)::numeric<>trunc((v::text)::numeric) or (v::text)::numeric not between 1 and extract(year from current_date) then return false; end if;
   continue;
  end if;
  if k not in ('biography','university','organization','years_in_tamai','skills_interests','facebook_url','linkedin_url','website_url','contribution_interests') or jsonb_typeof(v)<>'string' then return false; end if;
  value:=v#>>'{}';
  max_length:=case when k in ('university','organization') then 160 when k='years_in_tamai' then 120 else 500 end;
  if length(value)>max_length then return false; end if;
  if k in ('facebook_url','linkedin_url','website_url') and not private.valid_profile_url(value,k) then return false; end if;
 end loop;
 return true;
end; $$;
revoke all on function private.valid_profile_info(jsonb) from public;

alter table public.profiles
 add column optional_info jsonb not null default '{}'::jsonb check(private.valid_profile_info(optional_info)),
 add column public_fields text[] not null default '{}'::text[] check(cardinality(public_fields)<=9 and array_position(public_fields,null) is null and public_fields <@ array['biography','university','organization','years_in_tamai','skills_interests','facebook_url','linkedin_url','website_url','contribution_interests']::text[]);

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
 optional_info=case when p_data ? 'optional_info' then p_data->'optional_info' else optional_info end,
 public_fields=case when p_data ? 'public_fields' then array(select jsonb_array_elements_text(p_data->'public_fields')) else public_fields end,
 avatar_url=avatar,public_profile=coalesce((p_data->>'public_profile')::boolean,false),updated_at=now()
 where id=auth.uid() returning * into result;
 if not found then raise exception 'profile_missing'; end if;
 return result;
end; $$;

-- CREATE OR REPLACE preserves the existing owner, signature and execution grants.
create function public.public_member_profile_details(p_member_key text)
returns table(member_key text,full_name text,avatar_url text,para text,para_bn text,school text,current_city text,current_country text,relationship_to_tamai text,join_year integer,optional_info jsonb)
language sql stable security definer set search_path='' as $$
 select md5(p.id::text),p.full_name,case when p.avatar_url is not null then '/api/community/avatars/'||md5(p.id::text) else null end,
 case when p.para='other' then p.para_other else coalesce(pa.name_en,'') end,case when p.para='other' then p.para_other else coalesce(pa.name_bn,'') end,p.school,p.current_city,p.current_country,p.relationship_to_tamai,extract(year from p.created_at)::integer,
 coalesce((select jsonb_object_agg(e.key,e.value) from jsonb_each(p.optional_info) e
 where e.key=any(p.public_fields) and e.key in ('biography','university','organization','years_in_tamai','skills_interests','facebook_url','linkedin_url','website_url','contribution_interests') and jsonb_typeof(e.value)='string' and e.value<>'""'::jsonb),'{}'::jsonb)
 from public.profiles p left join public.paras pa on pa.id::text=p.para
 where p.public_profile=true and p_member_key ~ '^[0-9a-f]{32}$' and md5(p.id::text)=p_member_key
 order by p.id limit 1;
$$;

alter function public.public_member_profile_details(text) owner to postgres;
revoke all on function public.public_member_profile_details(text) from public;
grant execute on function public.public_member_profile_details(text) to anon,authenticated;
commit;
