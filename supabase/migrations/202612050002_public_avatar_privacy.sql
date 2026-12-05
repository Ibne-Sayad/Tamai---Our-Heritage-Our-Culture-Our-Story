-- Public avatar references contain no owner UUID or original storage path.
-- Requires a server-only COMMUNITY_AVATAR_PROXY_SECRET and matching private
-- SHA-256 digest; see supabase/AVATAR-PRIVACY.md. Missing config fails closed.
-- No bucket, object, upload, profile, review or contribution data is changed.
begin;
do $guard$
begin
 if not exists(select 1 from pg_catalog.pg_proc
  where oid='public.community_members(text,text,text,text,text,integer)'::regprocedure
   and md5(btrim(replace(prosrc,chr(13),''),E' \t\n'))='ee3548197c7877bcfb4fe95746075eab')
 or not exists(select 1 from pg_catalog.pg_proc
  where oid='private.can_read_object(text,text)'::regprocedure
   and md5(btrim(replace(prosrc,chr(13),''),E' \t\n'))='593d6fc519333f8f8d2ae91d6931015a') then
  raise exception 'Unexpected directory/storage function body; review before applying';
 end if;
end;
$guard$;

create table private.avatar_proxy_config (
 singleton boolean primary key default true check(singleton),
 secret_hash text not null check(secret_hash ~ '^[0-9a-f]{64}$')
);
alter table private.avatar_proxy_config enable row level security;
revoke all on private.avatar_proxy_config from public,anon,authenticated;

create function private.avatar_proxy_authorized() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.avatar_proxy_config c
 where length(coalesce(nullif(current_setting('request.headers',true),'')::jsonb
   ->>'x-tamai-avatar-proxy',''))>=32
 and c.secret_hash=encode(sha256(convert_to(
   nullif(current_setting('request.headers',true),'')::jsonb
   ->>'x-tamai-avatar-proxy','UTF8')),'hex'));
$$;
revoke all on function private.avatar_proxy_authorized() from public,anon,authenticated;

-- Accessible only to the backend holding the dedicated proxy secret. The
-- browser's public Supabase key alone cannot resolve original paths.
create function public.resolve_community_avatar(p_member_key text) returns text
language sql stable security definer set search_path='' as $$
 select p.avatar_url from public.profiles p
 where private.avatar_proxy_authorized() and p.public_profile
 and p_member_key ~ '^[0-9a-f]{32}$' and md5(p.id::text)=p_member_key
 and p.avatar_url is not null;
$$;
revoke all on function public.resolve_community_avatar(text) from public,anon,authenticated;
grant execute on function public.resolve_community_avatar(text) to anon,authenticated;

create or replace function public.community_members(p_search text default '',p_para text default '',p_school text default '',p_country text default '',p_relationship text default '',p_page integer default 0)
returns table(member_key text,full_name text,avatar_url text,para text,para_bn text,school text,current_city text,current_country text,relationship_to_tamai text,join_year integer)
language sql stable security definer set search_path='' as $$
 select md5(p.id::text),p.full_name,case when p.avatar_url is not null then '/api/community/avatars/'||md5(p.id::text) else null end,
 case when p.para='other' then p.para_other else coalesce(pa.name_en,'') end,case when p.para='other' then p.para_other else coalesce(pa.name_bn,'') end,p.school,p.current_city,p.current_country,p.relationship_to_tamai,extract(year from p.created_at)::integer
 from public.profiles p left join public.paras pa on pa.id::text=p.para
 where p.public_profile=true and p.full_name ilike '%'||left(p_search,120)||'%'
 and (p_para='' or p.para=p_para) and (p_school='' or p.school ilike '%'||left(p_school,160)||'%')
 and (p_country='' or p.current_country ilike '%'||left(p_country,120)||'%')
 and (p_relationship='' or p.relationship_to_tamai=p_relationship)
 order by p.full_name,p.id limit 13 offset least(greatest(p_page,0),10000)*12;
$$;

create or replace function private.can_read_object(bucket text,object_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select case when bucket='avatars' then
 ((storage.foldername(object_name))[1]=auth.uid()::text or exists(select 1 from public.profiles p where p.public_profile and p.avatar_url=object_name and private.avatar_proxy_authorized()))
 else ((storage.foldername(object_name))[1]=auth.uid()::text) or exists(select 1 from public.contribution_media m join public.contributions c on c.id=m.contribution_id where m.bucket=bucket and m.path=object_name and
 (c.status='published' or c.user_id=auth.uid() or (c.status<>'draft' and private.is_reviewer()))) end;
$$;

commit;
