-- Apply this entire file once in Supabase SQL Editor before deploying the directory UI.
-- Requires profile reconciliation and public_avatar_privacy migrations.
-- Additive RPC: preserves the legacy directory, RLS, Storage policies and grants.
-- Reuses profiles_public_directory; no unmeasured text-search indexes are added.
-- Twelve visible members plus one pagination sentinel, with a stable tie-breaker.
begin;

create function public.community_directory(p_search text default '',p_para text default '',p_school text default '',p_country text default '',p_relationship text default '',p_page integer default 0,p_city text default '')
returns table(member_key text,full_name text,avatar_url text,para text,para_bn text,school text,current_city text,current_country text,relationship_to_tamai text,join_year integer)
language sql stable security definer set search_path='' as $$
 select md5(p.id::text),p.full_name,case when p.avatar_url is not null then '/api/community/avatars/'||md5(p.id::text) else null end,
 case when p.para='other' then p.para_other else coalesce(pa.name_en,'') end,case when p.para='other' then p.para_other else coalesce(pa.name_bn,'') end,p.school,p.current_city,p.current_country,p.relationship_to_tamai,extract(year from p.created_at)::integer
 from public.profiles p left join public.paras pa on pa.id::text=p.para
 where p.public_profile=true and p.full_name ilike '%'||left(p_search,120)||'%'
 and (p_para='' or p.para=p_para) and (p_school='' or p.school ilike '%'||left(p_school,160)||'%')
 and (p_country='' or p.current_country ilike '%'||left(p_country,120)||'%')
 and (p_city='' or p.current_city ilike '%'||left(p_city,120)||'%')
 and (p_relationship='' or p.relationship_to_tamai=p_relationship)
 order by p.full_name,p.id limit 13 offset least(greatest(p_page,0),10000)*12;
$$;

alter function public.community_directory(text,text,text,text,text,integer,text) owner to postgres;
revoke all on function public.community_directory(text,text,text,text,text,integer,text) from public;
grant execute on function public.community_directory(text,text,text,text,text,integer,text) to anon,authenticated;

commit;
