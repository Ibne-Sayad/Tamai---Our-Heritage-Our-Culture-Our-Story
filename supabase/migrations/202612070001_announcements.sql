-- Apply manually in Supabase SQL Editor after existing community migrations.
-- Additive feature only; no existing data, auth, Storage or RLS is changed.
begin;
create table public.announcements(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),
 category text not null check(category in ('death','good_news','event','village_news')),
 title text not null default '' check(length(title)<=200),body text not null default '' check(length(body)<=10000),
 source_information text not null default '' check(length(source_information)<=2000),
 permission_basis text not null default '' check(length(permission_basis)<=1000),
 permission_confirmed boolean not null default false,family_authorized boolean not null default false,
 status text not null default 'draft' check(status in ('draft','submitted','under_review','needs_changes','rejected','published')),
 is_pinned boolean not null default false,
 reviewer_notes text not null default '' check(length(reviewer_notes)<=2000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),published_at timestamptz,
 check((status='published')=(published_at is not null))
);
create table public.announcement_events(
 id bigint generated always as identity primary key,announcement_id uuid not null references public.announcements(id),
 actor_id uuid references public.profiles(id),from_status text,to_status text not null,
 before_values jsonb,after_values jsonb not null,created_at timestamptz not null default now()
);
create index announcements_public_date on public.announcements(published_at desc,id desc) where status='published';
create index announcements_owner on public.announcements(user_id,updated_at desc,id);
create index announcements_queue on public.announcements(status,updated_at desc,id);
create index announcement_events_record on public.announcement_events(announcement_id,created_at,id);
alter table public.announcements enable row level security;
alter table public.announcement_events enable row level security;
create policy announcements_private_read on public.announcements for select to authenticated using(user_id=(select auth.uid()) or (status<>'draft' and (select private.is_reviewer())));
create policy announcement_events_private_read on public.announcement_events for select to authenticated using(exists(select 1 from public.announcements a where a.id=announcement_id and (a.user_id=(select auth.uid()) or (a.status<>'draft' and (select private.is_reviewer())))));
revoke all on public.announcements,public.announcement_events from public,anon,authenticated;
grant select on public.announcements,public.announcement_events to authenticated;

create function private.audit_announcement() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.announcement_events(announcement_id,actor_id,from_status,to_status,before_values,after_values)
 values(new.id,auth.uid(),case when tg_op='UPDATE' then old.status else null end,new.status,case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 return new;
end; $$;
revoke all on function private.audit_announcement() from public,anon,authenticated;
create trigger announcement_audit after insert or update on public.announcements for each row execute function private.audit_announcement();

create function private.announcement_ready(a public.announcements) returns boolean language sql immutable set search_path='' as $$
 select length(trim(a.title))>0 and length(trim(a.body))>0 and length(trim(a.source_information))>0
 and length(trim(a.permission_basis))>0 and a.permission_confirmed and (a.category<>'death' or a.family_authorized);
$$;
revoke all on function private.announcement_ready(public.announcements) from public,anon,authenticated;

create function public.save_announcement(p_id uuid,p_data jsonb,p_submit boolean default false,p_updated_at timestamptz default null)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements;
begin
 if auth.uid() is null then raise exception 'unauthorized'; end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' then raise exception 'invalid'; end if;
 if p_id is null then
  insert into public.announcements(user_id,category) values(auth.uid(),coalesce(p_data->>'category','village_news')) returning * into a;
 else
  select * into a from public.announcements where id=p_id for update;
  if not found or a.user_id<>auth.uid() then raise exception 'forbidden'; end if;
  if a.status not in ('draft','needs_changes') then raise exception 'read_only'; end if;
  if a.updated_at is distinct from p_updated_at then raise exception 'stale_edit'; end if;
 end if;
 update public.announcements set category=coalesce(p_data->>'category',a.category),title=trim(coalesce(p_data->>'title','')),
 body=trim(coalesce(p_data->>'body','')),source_information=trim(coalesce(p_data->>'source_information','')),
 permission_basis=trim(coalesce(p_data->>'permission_basis','')),permission_confirmed=coalesce((p_data->>'permission_confirmed')::boolean,false),
 family_authorized=coalesce((p_data->>'family_authorized')::boolean,false),status=case when p_submit then 'submitted' else a.status end,updated_at=clock_timestamp()
 where id=a.id returning * into a;
 if p_submit and not private.announcement_ready(a) then raise exception 'consent_or_information_required'; end if;
 return a;
end; $$;

create function public.review_announcement(p_id uuid,p_status text,p_notes text default '') returns public.announcements
language plpgsql security definer set search_path='' as $$
declare a public.announcements; admin boolean; allowed boolean; notes text:=trim(coalesce(p_notes,''));
begin
 if auth.uid() is null or not private.is_reviewer() then raise exception 'forbidden'; end if;
 select role='admin' into admin from public.profiles where id=auth.uid();
 select * into a from public.announcements where id=p_id for update;
 if not found or (a.status='draft' and a.user_id<>auth.uid()) then raise exception 'forbidden'; end if;
 if a.user_id=auth.uid() and not(admin and p_status='published') then raise exception 'self_review'; end if;
 allowed:=case when admin and p_status='published' then a.status in ('draft','submitted','under_review')
 when a.status='submitted' then p_status in ('under_review','needs_changes','rejected')
 when a.status='under_review' then p_status in ('published','needs_changes','rejected') else false end;
 if not coalesce(allowed,false) then raise exception 'invalid_transition'; end if;
 if length(notes)>2000 or (p_status in ('needs_changes','rejected') and notes='') then raise exception 'notes_required'; end if;
 if p_status='published' and not private.announcement_ready(a) then raise exception 'consent_or_information_required'; end if;
 update public.announcements set status=p_status,reviewer_notes=notes,updated_at=clock_timestamp(),published_at=case when p_status='published' then clock_timestamp() else null end where id=p_id returning * into a;
 return a;
end; $$;

create function public.public_announcements(p_page integer default 0,p_id uuid default null,p_limit integer default 12,p_category text default '',p_pinned boolean default false)
returns table(id uuid,category text,title text,excerpt text,body text,published_at timestamptz,is_pinned boolean)
language sql stable security definer set search_path='' as $$
 select a.id,a.category,a.title,left(regexp_replace(a.body,'[[:space:]]+',' ','g'),220),case when p_id is not null then a.body else '' end,a.published_at,a.is_pinned
 from public.announcements a where a.status='published' and (p_id is null or a.id=p_id) and (p_category='' or a.category=p_category) and (not coalesce(p_pinned,false) or a.is_pinned)
 order by a.published_at desc,a.id desc
 limit case when p_id is not null then 1 else least(greatest(coalesce(p_limit,12),1),12)+1 end
 offset case when p_id is not null then 0 else least(greatest(coalesce(p_page,0),0),10000)*least(greatest(coalesce(p_limit,12),1),12) end;
$$;
create function public.pin_announcement(p_id uuid,p_pinned boolean) returns public.announcements
language plpgsql security definer set search_path='' as $$
declare a public.announcements;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into a from public.announcements where id=p_id for update;
 if not found or a.status<>'published' then raise exception 'invalid_transition'; end if;
 update public.announcements set is_pinned=coalesce(p_pinned,false),updated_at=clock_timestamp() where id=p_id returning * into a;
 return a;
end; $$;
alter function public.pin_announcement(uuid,boolean) owner to postgres;
revoke all on function public.pin_announcement(uuid,boolean) from public,anon,authenticated;
grant execute on function public.pin_announcement(uuid,boolean) to authenticated;
alter function public.save_announcement(uuid,jsonb,boolean,timestamptz) owner to postgres;
alter function public.review_announcement(uuid,text,text) owner to postgres;
alter function public.public_announcements(integer,uuid,integer,text,boolean) owner to postgres;
alter function private.audit_announcement() owner to postgres;
alter function private.announcement_ready(public.announcements) owner to postgres;
revoke all on function public.save_announcement(uuid,jsonb,boolean,timestamptz),public.review_announcement(uuid,text,text),public.public_announcements(integer,uuid,integer,text,boolean) from public,anon,authenticated;
grant execute on function public.save_announcement(uuid,jsonb,boolean,timestamptz),public.review_announcement(uuid,text,text) to authenticated;
grant execute on function public.public_announcements(integer,uuid,integer,text,boolean) to anon,authenticated;
commit;
