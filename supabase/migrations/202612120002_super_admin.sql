-- Manual application after 202612120001. Does not promote any account.
begin;
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check(role in ('user','moderator','admin','super_admin'));
create unique index profiles_single_super_admin on public.profiles(role) where role='super_admin';

-- Preserve every existing admin capability, owner, ACL and fixed search path.
do $inherit$
declare f record; body text; policy_row record; expression text; function_count integer:=0; policy_count integer:=0;
begin
 for f in select p.* from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname in ('public','private') and p.proname in
 ('admin_publish_contribution','admin_editable_object','admin_edit_contribution','admin_register_media','admin_remove_media',
 'save_announcement','review_announcement','pin_announcement','announcement_media_access','admin_announcement_lifecycle',
 'configure_announcement_lifecycle','announcement_archive_settings','review_announcement_removal','review_contact_request',
 'finalize_contribution','finalize_announcement','publish_reviewed_contribution','publish_reviewed_announcement','admin_contribution_lifecycle',
 'public_member_badges','featured_community_members') loop
  function_count:=function_count+1;
  if pg_get_userbyid(f.proowner)<>'postgres' or not f.prosecdef or not coalesce('search_path=""'=any(f.proconfig),false) then raise exception 'Unexpected role helper security: %',f.proname; end if;
  body:=regexp_replace(f.prosrc,'\mrole\s*=\s*''admin''','role in (''admin'',''super_admin'')','g');
  if body=f.prosrc then raise exception 'Missing reviewed admin clause: %',f.proname; end if;
  execute replace(pg_get_functiondef(f.oid),f.prosrc,body);
  if exists(select 1 from pg_proc where oid=f.oid and (proowner<>f.proowner or proacl is distinct from f.proacl)) then raise exception 'Changed role helper ACL'; end if;
 end loop;
 if function_count<>21 then raise exception 'Missing or unexpected admin function prerequisite'; end if;
 for policy_row in select * from pg_policies where schemaname='public' and policyname in
 ('admin_edit_history','announcements_admin_read','announcement_events_admin_read','removal_admin_read','removal_audit_admin_read','contact_admin_read','contact_audit_admin_read') loop
  policy_count:=policy_count+1;
  expression:=regexp_replace(policy_row.qual,'\mrole\s*=\s*''admin''::text','role = ANY (ARRAY[''admin''::text,''super_admin''::text])','g');
  if expression=policy_row.qual then raise exception 'Unexpected admin policy: %',policy_row.policyname; end if;
  execute format('alter policy %I on %I.%I using (%s)',policy_row.policyname,policy_row.schemaname,policy_row.tablename,expression);
 end loop;
 if policy_count<>7 then raise exception 'Missing admin policy prerequisite'; end if;
end; $inherit$;
create or replace function private.is_reviewer() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','super_admin','moderator'));
$$;
create function private.is_super_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='super_admin');
$$;

create table private.admin_role_permits(transaction_id bigint not null,target uuid not null,new_role text not null,primary key(transaction_id,target));
create table private.super_admin_bootstrap(owner_id uuid primary key,created_at timestamptz not null default now());
create table private.admin_management_events(
 id bigint generated always as identity primary key,actor_id uuid,target_id uuid,action text not null,
 previous_role text,new_role text,application_id uuid,notes text not null default '',created_at timestamptz not null default now()
);
create table private.admin_reauth_limits(actor_id uuid not null,created_at timestamptz not null default now());
create index admin_reauth_actor_time on private.admin_reauth_limits(actor_id,created_at);
create table public.admin_applications(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),
 message text not null check(length(trim(message)) between 10 and 1000),status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decision_notes text not null default '' check(length(decision_notes)<=1000),reviewed_by uuid references public.profiles(id),
 created_at timestamptz not null default now(),reviewed_at timestamptz
);
create unique index admin_application_pending on public.admin_applications(user_id) where status='pending';
create index admin_application_queue on public.admin_applications(status,created_at,id);
alter table public.admin_applications enable row level security;
alter table private.admin_role_permits enable row level security;
alter table private.super_admin_bootstrap enable row level security;
alter table private.admin_management_events enable row level security;
alter table private.admin_reauth_limits enable row level security;
revoke all on public.admin_applications,private.admin_role_permits,private.super_admin_bootstrap,private.admin_management_events,private.admin_reauth_limits from public,anon,authenticated;
create policy applicant_private_read on public.admin_applications for select to authenticated using(user_id=(select auth.uid()) or (select private.is_super_admin()));

create function private.guard_profile_role() returns trigger language plpgsql security definer set search_path='' as $$
declare permitted boolean;
begin
 if tg_op='INSERT' then if new.role<>'user' then raise exception 'role_change_requires_management'; end if;return new;end if;
 if old.role='super_admin' and (tg_op='DELETE' or new.role is distinct from old.role) then raise exception 'super_admin_protected'; end if;
 if tg_op='DELETE' then return old; end if;
 if new.role is distinct from old.role then
  delete from private.admin_role_permits where transaction_id=txid_current() and target=old.id and new_role=new.role returning true into permitted;
  if not coalesce(permitted,false) then raise exception 'role_change_requires_management'; end if;
  insert into private.admin_management_events(actor_id,target_id,action,previous_role,new_role) values(auth.uid(),old.id,'role_changed',old.role,new.role);
 end if;
 return new;
end; $$;
create trigger protect_profile_role before insert or update or delete on public.profiles for each row execute function private.guard_profile_role();
create function private.protect_super_admin_auth() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.profiles where id=old.id and role='super_admin') and
 (tg_op='DELETE' or to_jsonb(new)->>'deleted_at' is not null) then raise exception 'super_admin_protected'; end if;
 if tg_op='DELETE' then return old; end if;return new;
end; $$;
create trigger protect_super_admin_auth before update or delete on auth.users for each row execute function private.protect_super_admin_auth();
create function private.immutable_admin_events() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'append_only'; end; $$;
create trigger immutable_admin_events before update or delete on private.admin_management_events for each row execute function private.immutable_admin_events();

create function private.require_super_admin_recent() returns void language plpgsql security definer set search_path='' as $$
declare claims jsonb:=auth.jwt(); stamp numeric;
begin
 if not private.is_super_admin() then raise exception 'forbidden'; end if;
 if jsonb_typeof(claims->'amr') is distinct from 'array' then raise exception 'reauthenticate'; end if;
 select max((m->>'timestamp')::numeric) into stamp from jsonb_array_elements(claims->'amr') m
 where m->>'method'='password' and m->>'timestamp' ~ '^[0-9]+(\.[0-9]+)?$';
 if stamp is null or stamp<extract(epoch from now())-300 or stamp>extract(epoch from now())+30
 or coalesce((claims->>'exp')::numeric,0)<=extract(epoch from now())
 or not exists(select 1 from auth.sessions s where s.id::text=claims->>'session_id' and s.user_id=auth.uid() and (s.not_after is null or s.not_after>now()))
 then raise exception 'reauthenticate'; end if;
end; $$;

create function private.bootstrap_super_admin(p_owner uuid,p_confirm_owner uuid,p_verified boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if session_user not in ('postgres','supabase_admin') or p_owner is null or p_owner is distinct from p_confirm_owner or p_verified is distinct from true then raise exception 'owner_verification_required'; end if;
 perform pg_advisory_xact_lock(hashtext('tamai-super-admin-bootstrap'));
 if exists(select 1 from private.super_admin_bootstrap) or exists(select 1 from public.profiles where role='super_admin') then raise exception 'bootstrap_already_completed'; end if;
 if not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where u.id=p_owner) then raise exception 'verified_owner_missing'; end if;
 insert into private.admin_role_permits values(txid_current(),p_owner,'super_admin');
 update public.profiles set role='super_admin',updated_at=clock_timestamp() where id=p_owner;
 insert into private.super_admin_bootstrap(owner_id) values(p_owner);
 insert into private.admin_management_events(target_id,action,notes) values(p_owner,'owner_bootstrap','Manually verified immutable Auth UUID by '||session_user);
end; $$;

create function public.apply_for_admin(p_message text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role in ('user','moderator')) then raise exception 'forbidden'; end if;
 if p_message is null or length(trim(p_message)) not between 10 and 1000 then raise exception 'invalid_message'; end if;
 perform pg_advisory_xact_lock(hashtext('admin-application:'||auth.uid()::text));
 if exists(select 1 from public.admin_applications where user_id=auth.uid() and status='pending') then raise exception 'already_pending'; end if;
 if (select count(*) from public.admin_applications where user_id=auth.uid() and created_at>now()-interval '30 days')>=2 then raise exception 'rate_limited'; end if;
 insert into public.admin_applications(user_id,message) values(auth.uid(),trim(p_message));
 insert into private.admin_management_events(actor_id,target_id,action) values(auth.uid(),auth.uid(),'application_submitted');
end; $$;
create function public.reserve_admin_reauthentication() returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_super_admin() then raise exception 'forbidden'; end if;
 perform pg_advisory_xact_lock(hashtext('admin-reauth:'||auth.uid()::text));
 if (select count(*) from private.admin_reauth_limits where actor_id=auth.uid() and created_at>now()-interval '15 minutes')>=5 then raise exception 'rate_limited'; end if;
 insert into private.admin_reauth_limits(actor_id) values(auth.uid());
 delete from private.admin_reauth_limits where created_at<now()-interval '1 day';
end; $$;
create function public.my_admin_applications() returns table(id uuid,message text,status text,decision_notes text,created_at timestamptz,reviewed_at timestamptz)
language sql stable security definer set search_path='' as $$
 select a.id,a.message,a.status,a.decision_notes,a.created_at,a.reviewed_at from public.admin_applications a where a.user_id=auth.uid() order by a.created_at desc,a.id limit 12;
$$;
create function public.manage_admin_role(p_target uuid,p_grant boolean,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare previous text;
begin
 perform private.require_super_admin_recent();
 if p_grant is null or p_target is null or p_target=auth.uid() or p_reason is null or length(trim(p_reason)) not between 3 and 1000 then raise exception 'invalid'; end if;
 select role into previous from public.profiles where id=p_target for update;
 if not found or previous='super_admin' or (p_grant and previous not in ('user','moderator')) or (not p_grant and previous<>'admin') then raise exception 'invalid_target'; end if;
 insert into private.admin_role_permits values(txid_current(),p_target,case when p_grant then 'admin' else 'user' end);
 update public.profiles set role=case when p_grant then 'admin' else 'user' end,updated_at=clock_timestamp() where id=p_target;
 insert into private.admin_management_events(actor_id,target_id,action,previous_role,new_role,notes)
 values(auth.uid(),p_target,case when p_grant then 'grant' else 'revoke' end,previous,case when p_grant then 'admin' else 'user' end,trim(p_reason));
end; $$;
create function public.review_admin_application(p_id uuid,p_approve boolean,p_notes text) returns void
language plpgsql security definer set search_path='' as $$
declare a public.admin_applications;
begin
 perform private.require_super_admin_recent();
 if p_approve is null or p_notes is null or length(trim(p_notes)) not between 3 and 1000 then raise exception 'notes_required'; end if;
 select * into a from public.admin_applications where id=p_id for update;
 if not found or a.status<>'pending' then raise exception 'invalid_application'; end if;
 if p_approve and not exists(select 1 from public.profiles where id=a.user_id and role='admin') then perform public.manage_admin_role(a.user_id,true,p_notes); end if;
 update public.admin_applications set status=case when p_approve then 'approved' else 'rejected' end,decision_notes=trim(p_notes),reviewed_by=auth.uid(),reviewed_at=clock_timestamp() where id=p_id;
 insert into private.admin_management_events(actor_id,target_id,action,application_id,notes)
 values(auth.uid(),a.user_id,case when p_approve then 'application_approved' else 'application_rejected' end,p_id,trim(p_notes));
end; $$;
create function public.admin_management_data(p_page integer default 0,p_search text default '') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare offset_rows integer:=least(greatest(coalesce(p_page,0),0),10000)*12; result jsonb;
begin
 if not private.is_super_admin() then raise exception 'forbidden'; end if;
 if length(coalesce(p_search,''))>120 then raise exception 'invalid'; end if;
 select jsonb_build_object(
 'applications',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select a.id,a.user_id,p.full_name,a.message,a.status,a.created_at from public.admin_applications a join public.profiles p on p.id=a.user_id where a.status='pending' order by a.created_at,a.id limit 13 offset offset_rows) x),
 'admins',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select id,full_name,role from public.profiles where role in ('admin','super_admin') order by full_name,id limit 13 offset offset_rows) x),
 'candidates',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select id,full_name from public.profiles where role in ('user','moderator') and length(trim(p_search))>=2 and (id::text=p_search or full_name ilike '%'||p_search||'%') order by full_name,id limit 13 offset offset_rows) x),
 'events',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select id,actor_id,target_id,action,previous_role,new_role,application_id,notes,created_at from private.admin_management_events order by id desc limit 13 offset offset_rows) x)) into result;
 return result;
end; $$;
create function public.public_member_role_badges(p_member_keys text[]) returns table(member_key text,badge text)
language plpgsql stable security definer set search_path='' as $$
begin
 if p_member_keys is null then return; end if;
 if cardinality(p_member_keys)>13 or exists(select 1 from unnest(p_member_keys) k where k is null or k !~ '^[0-9a-f]{32}$') then raise exception 'invalid_member_keys'; end if;
 return query select md5(p.id::text),p.role from public.profiles p where p.public_profile and p.role in ('admin','super_admin') and md5(p.id::text)=any(p_member_keys);
end; $$;

-- Explicit ownership and least privilege on ALL new functions. Bootstrap is owner-only.
do $acl$ declare f record; begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and p.proname in
 ('is_super_admin','guard_profile_role','protect_super_admin_auth','immutable_admin_events','require_super_admin_recent','bootstrap_super_admin','apply_for_admin','my_admin_applications','reserve_admin_reauthentication','manage_admin_role','review_admin_application','admin_management_data','public_member_role_badges') loop
  execute format('alter function %s owner to postgres',f.signature);
  execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 end loop;
end; $acl$;
grant execute on function private.is_super_admin(),public.apply_for_admin(text),public.my_admin_applications(),public.reserve_admin_reauthentication(),public.manage_admin_role(uuid,boolean,text),public.review_admin_application(uuid,boolean,text),public.admin_management_data(integer,text) to authenticated;
grant execute on function public.public_member_role_badges(text[]) to anon,authenticated;
commit;
