-- Apply once, in full, after 202612070001 and the existing avatar-proxy setup.
begin;
alter table public.announcements
 add column relevant_date date,
 add column relevant_time time,
 add column location_text text not null default '' check(length(location_text)<=300),
 add column photo_path text;

-- Additional SELECT only: direct mutations remain revoked. Moderators' scope is unchanged.
create policy announcements_admin_read on public.announcements for select to authenticated
 using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy announcement_events_admin_read on public.announcement_events for select to authenticated
 using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

create or replace function public.save_announcement(p_id uuid,p_data jsonb,p_submit boolean default false,p_updated_at timestamptz default null)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements; admin boolean; photo text;
begin
 if auth.uid() is null then raise exception 'unauthorized'; end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' then raise exception 'invalid'; end if;
 if exists(select 1 from jsonb_object_keys(p_data) k where k not in
 ('category','title','body','source_information','permission_basis','permission_confirmed','family_authorized','relevant_date','relevant_time','location_text','photo_path')) then raise exception 'invalid_field'; end if;
 select coalesce(p.role='admin',false) into admin from public.profiles p where p.id=auth.uid();
 if p_id is null then
  insert into public.announcements(user_id,category) values(auth.uid(),coalesce(p_data->>'category','village_news')) returning * into a;
 else
  select * into a from public.announcements where id=p_id for update;
  if not found or not(coalesce(admin,false) or a.user_id=auth.uid()) then raise exception 'forbidden'; end if;
  if not coalesce(admin,false) and a.status not in ('draft','needs_changes') then raise exception 'read_only'; end if;
  if a.updated_at is distinct from p_updated_at then raise exception 'stale_edit'; end if;
 end if;
 if p_submit and a.status not in ('draft','needs_changes') then raise exception 'invalid_transition'; end if;
 photo:=case when p_data ? 'photo_path' then nullif(p_data->>'photo_path','') else a.photo_path end;
 if photo is not null and photo is distinct from a.photo_path then
  if photo !~ ('^'||auth.uid()::text||'/'||a.id::text||'/[0-9a-f-]{36}\.(webp|png|jpg|jpeg)$')
   or not exists(select 1 from storage.objects o where o.bucket_id='announcement-images' and o.name=photo) then raise exception 'invalid_photo'; end if;
 end if;
 update public.announcements set category=coalesce(p_data->>'category',a.category),
 title=trim(coalesce(p_data->>'title',a.title)),body=trim(coalesce(p_data->>'body',a.body)),
 source_information=trim(coalesce(p_data->>'source_information',a.source_information)),
 permission_basis=trim(coalesce(p_data->>'permission_basis',a.permission_basis)),
 permission_confirmed=coalesce((p_data->>'permission_confirmed')::boolean,a.permission_confirmed),
 family_authorized=coalesce((p_data->>'family_authorized')::boolean,a.family_authorized),
 relevant_date=case when p_data ? 'relevant_date' then nullif(p_data->>'relevant_date','')::date else a.relevant_date end,
 relevant_time=case when p_data ? 'relevant_time' then nullif(p_data->>'relevant_time','')::time else a.relevant_time end,
 location_text=trim(coalesce(p_data->>'location_text',a.location_text)),photo_path=photo,
 status=case when p_submit then 'submitted' else a.status end,updated_at=clock_timestamp()
 where id=a.id returning * into a;
 -- An edit must never leave public/review-ready content without the required consent.
 if (p_submit or a.status in ('submitted','under_review','published')) and not private.announcement_ready(a) then raise exception 'consent_or_information_required'; end if;
 return a;
end; $$;
-- CREATE OR REPLACE preserves the existing postgres owner and authenticated-only grants.

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('announcement-images','announcement-images',false,5242880,array['image/jpeg','image/png','image/webp']);
create function private.announcement_media_access(object_name text,writing boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
  select 1 from public.announcements a join public.profiles p on p.id=auth.uid()
  where a.id::text=(storage.foldername(object_name))[2]
  and object_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|png|jpg|jpeg)$'
  and (not writing or (storage.foldername(object_name))[1]=auth.uid()::text)
  and (p.role='admin' or (a.user_id=auth.uid() and (not writing or a.status in ('draft','needs_changes')))
   or (not writing and p.role='moderator' and a.status<>'draft')));
$$;
revoke all on function private.announcement_media_access(text,boolean) from public,anon,authenticated;
grant execute on function private.announcement_media_access(text,boolean) to authenticated;
create policy announcement_image_insert on storage.objects for insert to authenticated
 with check(bucket_id='announcement-images' and private.announcement_media_access(name,true));
create policy announcement_image_private_read on storage.objects for select to authenticated
 using(bucket_id='announcement-images' and private.announcement_media_access(name,false));
-- No overwrite/delete policy: retained originals and historical audit references stay intact.

create function public.public_announcement_information(p_id uuid)
returns table(relevant_date date,relevant_time time,location_text text,photo_url text)
language sql stable security definer set search_path='' as $$
 select a.relevant_date,a.relevant_time,a.location_text,
 case when a.photo_path is not null then '/api/community/announcements/'||a.id::text||'/photo?v='||md5(a.photo_path) else null end
 from public.announcements a where a.id=p_id and a.status='published';
$$;
create function public.resolve_announcement_photo(p_id uuid) returns text
language sql stable security definer set search_path='' as $$
 select a.photo_path from public.announcements a
 where a.id=p_id and a.status='published' and private.avatar_proxy_authorized();
$$;
create function private.announcement_photo_is_public(object_name text) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.avatar_proxy_authorized() or object_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|png|jpg|jpeg)$' then return false; end if;
 return exists(select 1 from public.announcements a where a.id=((storage.foldername(object_name))[2])::uuid
 and a.photo_path=object_name and a.status='published');
exception when invalid_text_representation then return false;
end;
$$;
revoke all on function private.announcement_photo_is_public(text) from public,anon,authenticated;
grant execute on function private.announcement_photo_is_public(text) to anon,authenticated;
create policy announcement_image_proxy_read on storage.objects for select to anon,authenticated
 using(bucket_id='announcement-images' and private.announcement_photo_is_public(name));
alter function private.announcement_media_access(text,boolean) owner to postgres;
alter function private.announcement_photo_is_public(text) owner to postgres;
alter function public.public_announcement_information(uuid) owner to postgres;
alter function public.resolve_announcement_photo(uuid) owner to postgres;
revoke all on function public.public_announcement_information(uuid),public.resolve_announcement_photo(uuid) from public,anon,authenticated;
grant execute on function public.public_announcement_information(uuid),public.resolve_announcement_photo(uuid) to anon,authenticated;
commit;
