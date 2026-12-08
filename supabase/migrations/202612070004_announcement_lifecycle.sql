-- Apply once after 202612070003. Does NOT enable extensions or schedule jobs.
begin;
alter table public.announcements
 drop constraint announcements_status_check,
 drop constraint announcements_category_check,
 drop constraint announcements_check,
 add constraint announcements_status_check check(status in ('draft','submitted','under_review','needs_changes','rejected','published','archived','unpublished')),
 add constraint announcements_category_check check(category in ('death','good_news','event','village_news','urgent')),
 add constraint announcements_publication_check check((status in ('published','archived','unpublished'))=(published_at is not null)),
 add column public_authorized boolean not null default true,
 add column active_since timestamptz,
 add column archived_at timestamptz,
 add column unpublished_at timestamptz,
 add column archive_at timestamptz,
 add column event_ends_at timestamptz,
 add column expires_at timestamptz,
 add column pin_until timestamptz,
 add column lifecycle_reason text not null default '' check(length(lifecycle_reason)<=2000);

create table private.announcement_archive_defaults(category text primary key,days integer check(days between 1 and 3650));
insert into private.announcement_archive_defaults values('death',30),('good_news',90),('village_news',60),('event',7),('urgent',null);
alter table private.announcement_archive_defaults enable row level security;
revoke all on private.announcement_archive_defaults from public,anon,authenticated;

create function private.announcement_is_public(a public.announcements) returns boolean
language sql stable set search_path='' as $$
 select a.status in ('published','archived') and a.public_authorized and private.announcement_ready(a);
$$;
create function private.announcement_archive_deadline(a public.announcements) returns timestamptz
language sql stable security definer set search_path='' as $$
 select coalesce(a.archive_at,case
 when a.category='urgent' then a.expires_at
 when a.category='event' then a.event_ends_at+make_interval(days=>d.days)
 else coalesce(a.active_since,a.published_at)+make_interval(days=>d.days) end)
 from private.announcement_archive_defaults d where d.category=a.category;
$$;
revoke all on function private.announcement_is_public(public.announcements),private.announcement_archive_deadline(public.announcements) from public,anon,authenticated;

-- Separate RPC: original author/moderator review restrictions remain unchanged.
create function public.admin_announcement_lifecycle(p_id uuid,p_action text,p_reason text default '',p_reviewed boolean default false,p_archive_at timestamptz default null)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements; reason text:=trim(coalesce(p_reason,''));
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 if length(reason)>2000 or (p_action='unpublish' and reason='') then raise exception 'reason_required'; end if;
 select * into a from public.announcements where id=p_id for update;
 if not found then raise exception 'forbidden'; end if;
 if p_action is null or not ((p_action='archive' and a.status='published') or (p_action='restore' and a.status='archived')
  or (p_action='unpublish' and a.status in ('published','archived')) or (p_action='republish' and a.status='unpublished')) then raise exception 'invalid_transition'; end if;
 if p_action in ('restore','republish') then
  if not coalesce(p_reviewed,false) or not private.announcement_ready(a) then raise exception 'review_and_consent_required'; end if;
  a.active_since:=clock_timestamp();a.archive_at:=p_archive_at;
  if private.announcement_archive_deadline(a)<=clock_timestamp() then raise exception 'future_archive_date_required'; end if;
 end if;
 update public.announcements set
 status=case p_action when 'archive' then 'archived' when 'unpublish' then 'unpublished' else 'published' end,
 public_authorized=case when p_action='unpublish' then false when p_action in ('restore','republish') then true else public_authorized end,
 active_since=a.active_since,archive_at=a.archive_at,
 archived_at=case when p_action='archive' then clock_timestamp() when p_action in ('restore','republish') then null else archived_at end,
 unpublished_at=case when p_action='unpublish' then clock_timestamp() else unpublished_at end,
 lifecycle_reason=reason,updated_at=clock_timestamp()
 where id=a.id returning * into a;
 return a;
end; $$;

create function public.configure_announcement_lifecycle(p_id uuid,p_updated_at timestamptz,p_archive_at timestamptz default null,p_event_ends_at timestamptz default null,p_expires_at timestamptz default null,p_pin_until timestamptz default null)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into a from public.announcements where id=p_id for update;
 if not found then raise exception 'forbidden'; end if;
 if a.updated_at is distinct from p_updated_at then raise exception 'stale_edit'; end if;
 update public.announcements set archive_at=p_archive_at,event_ends_at=p_event_ends_at,expires_at=p_expires_at,pin_until=p_pin_until,updated_at=clock_timestamp()
 where id=p_id returning * into a;
 return a;
end; $$;
create function public.announcement_archive_settings(p_category text default null,p_days integer default null)
returns table(category text,days integer) language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 if p_category is not null then
  if p_category not in ('death','good_news','event','village_news','urgent') or (p_category<>'urgent' and p_days is null) or (p_category='urgent' and p_days is not null) then raise exception 'invalid'; end if;
  update private.announcement_archive_defaults d set days=p_days where d.category=p_category;
 end if;
 return query select d.category,d.days from private.announcement_archive_defaults d order by d.category;
end; $$;

-- Bounded, idempotent worker. Only postgres (the function owner) may execute it.
create function private.archive_due_announcements() returns integer
language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
 with due as (select a.id from public.announcements a where a.status='published'
  and not(a.is_pinned and (a.pin_until is null or a.pin_until>now()))
  and private.announcement_archive_deadline(a)<=now()
  order by a.published_at,a.id limit 500 for update skip locked)
 update public.announcements a set status='archived',archived_at=clock_timestamp(),updated_at=clock_timestamp(),lifecycle_reason='automatic_archive'
 from due where a.id=due.id and a.status='published';
 get diagnostics changed=row_count;return changed;
end; $$;
revoke all on function private.archive_due_announcements() from public,anon,authenticated;

create function public.announcement_feed(p_page integer default 0,p_id uuid default null,p_limit integer default 12,p_category text default '',p_pinned boolean default false,p_view text default 'latest')
returns table(id uuid,category text,title text,excerpt text,body text,published_at timestamptz,is_pinned boolean,status text)
language sql stable security definer set search_path='' as $$
 select a.id,a.category,a.title,left(regexp_replace(a.body,'[[:space:]]+',' ','g'),220),case when p_id is not null then a.body else '' end,
 a.published_at,(a.is_pinned and (a.pin_until is null or a.pin_until>now())),a.status
 from public.announcements a where private.announcement_is_public(a) and (p_id is null or a.id=p_id)
 and (p_id is not null or (p_view='latest' and a.status='published') or (p_view='older' and a.status='archived'))
 and (p_category='' or a.category=p_category) and (not coalesce(p_pinned,false) or (a.is_pinned and (a.pin_until is null or a.pin_until>now())))
 order by a.published_at desc,a.id desc
 limit case when p_id is not null then 1 else least(greatest(coalesce(p_limit,12),1),12)+1 end
 offset case when p_id is not null then 0 else least(greatest(coalesce(p_page,0),0),10000)*least(greatest(coalesce(p_limit,12),1),12) end;
$$;
-- Keep old clients safe too; all old public entry points honor revocation.
create or replace function public.public_announcements(p_page integer default 0,p_id uuid default null,p_limit integer default 12,p_category text default '',p_pinned boolean default false)
returns table(id uuid,category text,title text,excerpt text,body text,published_at timestamptz,is_pinned boolean)
language sql stable security definer set search_path='' as $$
 select f.id,f.category,f.title,f.excerpt,f.body,f.published_at,f.is_pinned from public.announcement_feed(p_page,p_id,p_limit,p_category,p_pinned,'latest') f;
$$;
create or replace function public.public_announcement_information(p_id uuid)
returns table(relevant_date date,relevant_time time,location_text text,photo_url text)
language sql stable security definer set search_path='' as $$
 select a.relevant_date,a.relevant_time,a.location_text,
 case when a.photo_path is not null then '/api/community/announcements/'||a.id::text||'/photo?v='||md5(a.photo_path) else null end
 from public.announcements a where a.id=p_id and private.announcement_is_public(a);
$$;
create or replace function public.resolve_announcement_photo(p_id uuid) returns text
language sql stable security definer set search_path='' as $$
 select a.photo_path from public.announcements a where a.id=p_id and private.announcement_is_public(a) and private.avatar_proxy_authorized();
$$;
create or replace function private.announcement_photo_is_public(object_name text) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.avatar_proxy_authorized() or object_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|png|jpg|jpeg)$' then return false; end if;
 return exists(select 1 from public.announcements a where a.id=((storage.foldername(object_name))[2])::uuid and a.photo_path=object_name and private.announcement_is_public(a));
exception when invalid_text_representation then return false;
end; $$;

create index announcements_archived_date on public.announcements(published_at desc,id desc) where status='archived';

create table public.announcement_removal_requests(
 id uuid primary key default gen_random_uuid(),announcement_id uuid not null references public.announcements(id),
 requester_id uuid references public.profiles(id),relationship text not null check(relationship in ('author','affected','representative')),
 contact_email text not null default '' check(length(contact_email)<=254),reason text not null check(length(trim(reason)) between 10 and 2000),
 status text not null default 'open' check(status in ('open','under_review','rejected','resolved')),
 resolution_notes text not null default '' check(length(resolution_notes)<=2000),created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.announcement_removal_events(
 id bigint generated always as identity primary key,request_id uuid not null references public.announcement_removal_requests(id),
 actor_id uuid references public.profiles(id),created_at timestamptz not null default now(),before_values jsonb,after_values jsonb not null
);
create index announcement_removal_queue on public.announcement_removal_requests(status,created_at,id);
alter table public.announcement_removal_requests enable row level security;
alter table public.announcement_removal_events enable row level security;
revoke all on public.announcement_removal_requests,public.announcement_removal_events from public,anon,authenticated;
grant select on public.announcement_removal_requests,public.announcement_removal_events to authenticated;
create policy removal_admin_read on public.announcement_removal_requests for select to authenticated using(exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin'));
create policy removal_audit_admin_read on public.announcement_removal_events for select to authenticated using(exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin'));
create function private.audit_announcement_removal() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.announcement_removal_events(request_id,actor_id,before_values,after_values)
 values(new.id,auth.uid(),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));return new;
end; $$;
create trigger announcement_removal_audit after insert or update on public.announcement_removal_requests for each row execute function private.audit_announcement_removal();
revoke all on function private.audit_announcement_removal() from public,anon,authenticated;
create table private.announcement_removal_limits(client_hash text not null,created_at timestamptz not null default now());
create index announcement_removal_rate on private.announcement_removal_limits(client_hash,created_at);
alter table private.announcement_removal_limits enable row level security;
revoke all on private.announcement_removal_limits from public,anon,authenticated;

create function public.request_announcement_removal(p_id uuid,p_relationship text,p_reason text,p_contact text,p_client_hash text)
returns void language plpgsql security definer set search_path='' as $$
declare a public.announcements; reason text:=trim(coalesce(p_reason,'')); contact text:=trim(coalesce(p_contact,''));
begin
 -- Public EXECUTE is insufficient: only the server proxy holds the configured secret.
 if not private.avatar_proxy_authorized() then raise exception 'forbidden'; end if;
 if p_client_hash is null or p_client_hash !~ '^[0-9a-f]{64}$' or p_relationship is null or p_relationship not in ('author','affected','representative')
  or length(reason) not between 10 and 2000 or length(contact)>254 or (contact<>'' and contact !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then raise exception 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtext(p_client_hash));
 if (select count(*) from private.announcement_removal_limits where client_hash=p_client_hash and created_at>now()-interval '1 hour')>=3
  or (select count(*) from private.announcement_removal_limits where client_hash=p_client_hash and created_at>now()-interval '1 day')>=10 then raise exception 'rate_limited'; end if;
 insert into private.announcement_removal_limits(client_hash) values(p_client_hash);
 delete from private.announcement_removal_limits where created_at<now()-interval '2 days';
 select * into a from public.announcements where id=p_id;
 if not found or not private.announcement_is_public(a) then return; end if;
 if p_relationship='author' and (auth.uid() is null or auth.uid()<>a.user_id) then raise exception 'invalid'; end if;
 insert into public.announcement_removal_requests(announcement_id,requester_id,relationship,contact_email,reason)
 values(a.id,auth.uid(),p_relationship,contact,reason);
end; $$;
create function public.review_announcement_removal(p_id uuid,p_action text,p_notes text default '')
returns public.announcement_removal_requests language plpgsql security definer set search_path='' as $$
declare r public.announcement_removal_requests; a public.announcements; notes text:=trim(coalesce(p_notes,''));
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into r from public.announcement_removal_requests where id=p_id for update;
 if not found or r.status in ('resolved','rejected') then raise exception 'invalid_transition'; end if;
 if p_action is null or p_action not in ('review','unpublish','reject','resolve') or length(notes)>2000 or (p_action in ('unpublish','reject') and notes='') then raise exception 'reason_required'; end if;
 if p_action='unpublish' then
  select * into a from public.announcements where id=r.announcement_id for update;
  if a.status in ('published','archived') then perform public.admin_announcement_lifecycle(a.id,'unpublish',notes); end if;
 end if;
 update public.announcement_removal_requests set status=case p_action when 'review' then 'under_review' when 'reject' then 'rejected' else 'resolved' end,
 resolution_notes=notes,updated_at=clock_timestamp() where id=r.id returning * into r;return r;
end; $$;

-- Existing replaced RPC owners/ACLs are preserved. Explicit owners and least-privilege grants for new functions.
alter function private.announcement_is_public(public.announcements) owner to postgres;
alter function private.announcement_archive_deadline(public.announcements) owner to postgres;
alter function private.archive_due_announcements() owner to postgres;
alter function private.audit_announcement_removal() owner to postgres;
alter function public.announcement_feed(integer,uuid,integer,text,boolean,text) owner to postgres;
alter function public.admin_announcement_lifecycle(uuid,text,text,boolean,timestamptz) owner to postgres;
alter function public.configure_announcement_lifecycle(uuid,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz) owner to postgres;
alter function public.announcement_archive_settings(text,integer) owner to postgres;
alter function public.request_announcement_removal(uuid,text,text,text,text) owner to postgres;
alter function public.review_announcement_removal(uuid,text,text) owner to postgres;
revoke all on function public.announcement_feed(integer,uuid,integer,text,boolean,text),public.request_announcement_removal(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.announcement_feed(integer,uuid,integer,text,boolean,text),public.request_announcement_removal(uuid,text,text,text,text) to anon,authenticated;
revoke all on function public.admin_announcement_lifecycle(uuid,text,text,boolean,timestamptz),public.configure_announcement_lifecycle(uuid,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz),public.announcement_archive_settings(text,integer),public.review_announcement_removal(uuid,text,text) from public,anon,authenticated;
grant execute on function public.admin_announcement_lifecycle(uuid,text,text,boolean,timestamptz),public.configure_announcement_lifecycle(uuid,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz),public.announcement_archive_settings(text,integer),public.review_announcement_removal(uuid,text,text) to authenticated;
commit;
