-- Apply once in SQL Editor before deploying public member detail pages.
-- Requires the existing profile schema and public_avatar_privacy migration.
-- Only the existing consented directory fields are returned. Profession and
-- biography are excluded: no public consent flag / biography support exists.
-- Exact opaque-key lookup cannot use the UUID primary key. This partial index
-- avoids hashing/scanning the whole member table for each detail request.
begin;
create index profiles_public_member_key on public.profiles ((md5(id::text))) where public_profile;
create function public.public_member_profile(p_member_key text)
returns table(member_key text,full_name text,avatar_url text,para text,para_bn text,school text,current_city text,current_country text,relationship_to_tamai text,join_year integer)
language sql stable security definer set search_path='' as $$
 select md5(p.id::text),p.full_name,case when p.avatar_url is not null then '/api/community/avatars/'||md5(p.id::text) else null end,
 case when p.para='other' then p.para_other else coalesce(pa.name_en,'') end,case when p.para='other' then p.para_other else coalesce(pa.name_bn,'') end,p.school,p.current_city,p.current_country,p.relationship_to_tamai,extract(year from p.created_at)::integer
 from public.profiles p left join public.paras pa on pa.id::text=p.para
 where p.public_profile=true and p_member_key ~ '^[0-9a-f]{32}$' and md5(p.id::text)=p_member_key
 order by p.id limit 1;
$$;
alter function public.public_member_profile(text) owner to postgres;
revoke all on function public.public_member_profile(text) from public;
grant execute on function public.public_member_profile(text) to anon,authenticated;
commit;
