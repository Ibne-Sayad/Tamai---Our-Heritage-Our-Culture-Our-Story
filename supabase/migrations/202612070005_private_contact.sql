-- Apply manually after 202612070004. No public mutations or automatic deletion/export.
begin;
create table public.contact_requests(
 id uuid primary key default gen_random_uuid(),requester_id uuid references public.profiles(id),
 topic text not null check(topic in ('general','correction','privacy','content_removal','data_export','account_deletion')),
 message text not null check(length(trim(message)) between 10 and 2000),
 reply_email text not null default '' check(length(reply_email)<=254),
 reference_path text not null default '' check(length(reference_path)<=200),
 status text not null default 'open' check(status in ('open','under_review','resolved','rejected')),
 review_notes text not null default '' check(length(review_notes)<=2000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.contact_events(
 id bigint generated always as identity primary key,request_id uuid not null references public.contact_requests(id),
 actor_id uuid references public.profiles(id),created_at timestamptz not null default now(),before_values jsonb,after_values jsonb not null
);
create index contact_request_queue on public.contact_requests(status,created_at,id);
create index contact_request_events on public.contact_events(request_id,id desc);
alter table public.contact_requests enable row level security;
alter table public.contact_events enable row level security;
revoke all on public.contact_requests,public.contact_events from public,anon,authenticated;
grant select on public.contact_requests,public.contact_events to authenticated;
create policy contact_admin_read on public.contact_requests for select to authenticated using(exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin'));
create policy contact_audit_admin_read on public.contact_events for select to authenticated using(exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin'));
create function private.audit_contact_request() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.contact_events(request_id,actor_id,before_values,after_values)
 values(new.id,auth.uid(),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));return new;
end; $$;
create trigger contact_request_audit after insert or update on public.contact_requests for each row execute function private.audit_contact_request();
alter function private.audit_contact_request() owner to postgres;
revoke all on function private.audit_contact_request() from public,anon,authenticated;

create function public.submit_contact_request(p_topic text,p_message text,p_reply_email text,p_reference text,p_client_hash text)
returns void language plpgsql security definer set search_path='' as $$
declare message text:=trim(coalesce(p_message,'')); email text:=trim(coalesce(p_reply_email,'')); reference text:=coalesce(p_reference,'');
begin
 if not private.avatar_proxy_authorized() then raise exception 'forbidden'; end if;
 if p_topic is null or p_topic not in ('general','correction','privacy','content_removal','data_export','account_deletion')
 or length(message) not between 10 and 2000 or length(email)>254 or (email<>'' and email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
 or length(reference)>200 or (reference<>'' and reference !~* '^/(archive/[0-9a-f-]{36}|announcements/[0-9a-f-]{36}|community/[0-9a-f]{32}|history|culture|lungi-textile|institutions|people-stories|gallery|announcements|archive|community)?$')
 or p_client_hash is null or p_client_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid'; end if;
 -- Same secret-derived daily hash and transaction lock as announcement removal intake.
 perform pg_advisory_xact_lock(hashtext(p_client_hash));
 if (select count(*) from private.announcement_removal_limits where client_hash=p_client_hash and created_at>now()-interval '1 hour')>=3
 or (select count(*) from private.announcement_removal_limits where client_hash=p_client_hash and created_at>now()-interval '1 day')>=10 then raise exception 'rate_limited'; end if;
 insert into private.announcement_removal_limits(client_hash) values(p_client_hash);
 delete from private.announcement_removal_limits where created_at<now()-interval '2 days';
 insert into public.contact_requests(requester_id,topic,message,reply_email,reference_path) values(auth.uid(),p_topic,message,email,reference);
end; $$;

create function public.review_contact_request(p_id uuid,p_action text,p_notes text default '')
returns void language plpgsql security definer set search_path='' as $$
declare r public.contact_requests; notes text:=trim(coalesce(p_notes,''));
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 if p_action is null or p_action not in ('review','resolve','reject') or length(notes)>2000 or (p_action='reject' and notes='') then raise exception 'invalid'; end if;
 select * into r from public.contact_requests where id=p_id for update;
 if not found or r.status in ('resolved','rejected') then raise exception 'invalid_transition'; end if;
 update public.contact_requests set status=case p_action when 'review' then 'under_review' when 'resolve' then 'resolved' else 'rejected' end,
 review_notes=notes,updated_at=clock_timestamp() where id=r.id;
end; $$;
alter function public.submit_contact_request(text,text,text,text,text) owner to postgres;
alter function public.review_contact_request(uuid,text,text) owner to postgres;
revoke all on function public.submit_contact_request(text,text,text,text,text),public.review_contact_request(uuid,text,text) from public,anon,authenticated;
grant execute on function public.submit_contact_request(text,text,text,text,text) to anon,authenticated;
grant execute on function public.review_contact_request(uuid,text,text) to authenticated;
commit;
