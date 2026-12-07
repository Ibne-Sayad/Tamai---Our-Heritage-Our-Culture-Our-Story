-- Apply once, in full, before deploying the matching Community promotion UI.
-- Requires profiles and profiles_public_member_key from existing profile migrations.
-- Additive read-only projections: no role writes, existing RPC replacements or RLS changes.
begin;
create function public.public_member_badges(p_member_keys text[])
returns table(member_key text,is_admin boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if p_member_keys is null then return; end if;
 if cardinality(p_member_keys)>13 or exists(select 1 from unnest(p_member_keys) k where k is null or k !~ '^[0-9a-f]{32}$') then
  raise exception 'invalid_member_keys';
 end if;
 return query select md5(p.id::text),true
 from public.profiles p
 where p.public_profile=true and p.role='admin' and md5(p.id::text)=any(p_member_keys);
end; $$;

create function public.featured_community_members()
returns table(member_key text,full_name text,avatar_url text,para text,para_bn text,is_admin boolean)
language sql stable security definer set search_path='' as $$
 select md5(p.id::text),p.full_name,
 case when p.avatar_url is not null then '/api/community/avatars/'||md5(p.id::text) else null end,
 case when p.para='other' then p.para_other else coalesce(pa.name_en,'') end,
 case when p.para='other' then p.para_other else coalesce(pa.name_bn,'') end,p.role='admin'
 from public.profiles p left join public.paras pa on pa.id::text=p.para
 where p.public_profile=true
 -- Reuses profiles_public_directory; no additional index is needed.
 order by p.full_name,p.id limit 4;
$$;

alter function public.public_member_badges(text[]) owner to postgres;
alter function public.featured_community_members() owner to postgres;
revoke all on function public.public_member_badges(text[]) from public;
revoke all on function public.featured_community_members() from public;
grant execute on function public.public_member_badges(text[]) to anon,authenticated;
grant execute on function public.featured_community_members() to anon,authenticated;
commit;
