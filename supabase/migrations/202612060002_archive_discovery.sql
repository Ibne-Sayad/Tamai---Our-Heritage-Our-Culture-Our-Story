-- New read-only projections; no table, policy, bucket or existing RPC changes.
begin;
create function public.published_archive(p_search text default '',p_type text default '',p_page integer default 0,p_id uuid default null,p_images_only boolean default false)
returns table(id uuid,contribution_type text,title text,description text,approximate_year text,location_text text,source_information text,published_at timestamptz,contributor_name text,image_id uuid)
language sql stable security definer set search_path='' as $$
 select c.id,c.contribution_type,c.title,c.description,c.approximate_year,c.location_text,c.source_information,c.published_at,
 case when p.public_profile then p.full_name else '' end,
 image.id
 from public.contributions c join public.profiles p on p.id=c.user_id
 left join lateral (
  select m.id from public.contribution_media m
  where m.contribution_id=c.id and m.bucket='contribution-images'
  order by m.created_at,m.id limit 1
 ) image on true
 where c.status='published'
 and (p_id is null or c.id=p_id)
 and (coalesce(p_type,'')='' or c.contribution_type=p_type)
 and (not coalesce(p_images_only,false) or image.id is not null)
 and (coalesce(trim(p_search),'')='' or strpos(lower(c.title||' '||c.description),lower(left(trim(p_search),120)))>0)
 order by c.published_at desc nulls last,c.id
 limit 13 offset least(greatest(coalesce(p_page,0),0),10000)*12;
$$;
revoke all on function public.published_archive(text,text,integer,uuid,boolean) from public,anon,authenticated;
grant execute on function public.published_archive(text,text,integer,uuid,boolean) to anon,authenticated;

-- Paths are returned only to the backend holding the existing proxy secret.
-- Recheck publication and the image/contribution relationship on every request.
create function public.resolve_published_image(p_contribution uuid,p_image uuid) returns text
language sql stable security definer set search_path='' as $$
 select m.path from public.contribution_media m
 join public.contributions c on c.id=m.contribution_id
 where private.avatar_proxy_authorized() and c.status='published'
 and c.id=p_contribution and m.id=p_image and m.bucket='contribution-images';
$$;
revoke all on function public.resolve_published_image(uuid,uuid) from public,anon,authenticated;
grant execute on function public.resolve_published_image(uuid,uuid) to anon,authenticated;
commit;
