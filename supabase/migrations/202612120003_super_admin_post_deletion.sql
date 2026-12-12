-- Apply manually after 202612120002. Soft deletion only; no records/files erased.
begin;
alter table public.announcements add column deleted_at timestamptz;
alter table public.contributions add column deleted_at timestamptz;
create table private.post_deletion_events (
 id bigint generated always as identity primary key,
 actor_id uuid not null,post_kind text not null check(post_kind in ('announcement','contribution')),
 post_id uuid not null,previous_status text not null,created_at timestamptz not null default now(),
 unique(post_kind,post_id)
);
alter table private.post_deletion_events enable row level security;
revoke all on private.post_deletion_events from public,anon,authenticated;
create trigger immutable_post_deletion_events before update or delete on private.post_deletion_events
 for each row execute function private.immutable_admin_events();

-- Restrictive policies compose with existing owner/reviewer policies, never broaden them.
create policy hide_deleted_contributions on public.contributions as restrictive for select to authenticated using(deleted_at is null);
create policy hide_deleted_announcements on public.announcements as restrictive for select to authenticated using(deleted_at is null);
create policy hide_deleted_contribution_media on public.contribution_media as restrictive for select to authenticated
 using(exists(select 1 from public.contributions c where c.id=contribution_id and c.deleted_at is null));

-- Existing SECURITY DEFINER editors/publishers bypass RLS: prevent their reuse
-- to revive a removed post. Deletion marker cannot be supplied by members/admins.
create function private.guard_deleted_post() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.deleted_at is not null then raise exception 'forbidden'; end if;
 elsif old.deleted_at is not null then raise exception 'post_deleted';
 elsif new.deleted_at is not null and (not private.is_super_admin() or new.status in ('published','archived')) then raise exception 'forbidden';
 end if;
 return new;
end; $$;
create trigger protect_deleted_contribution before insert or update on public.contributions for each row execute function private.guard_deleted_post();
create trigger protect_deleted_announcement before insert or update on public.announcements for each row execute function private.guard_deleted_post();

create function public.delete_post(p_kind text,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare previous text; removed timestamptz;
begin
 if auth.uid() is null or not private.is_super_admin() then raise exception 'forbidden'; end if;
 if p_kind='announcement' then
  select status,deleted_at into previous,removed from public.announcements where id=p_id for update;
 elsif p_kind='contribution' then
  select status,deleted_at into previous,removed from public.contributions where id=p_id for update;
 else raise exception 'invalid_kind'; end if;
 if previous is null then raise exception 'not_found'; end if;
 if removed is not null then return; end if;
 if p_kind='announcement' then
  update public.announcements set deleted_at=clock_timestamp(),status=case when published_at is null then status else 'unpublished' end,public_authorized=false,
   is_pinned=false,pin_until=null,unpublished_at=clock_timestamp(),lifecycle_reason='super_admin_deleted',updated_at=clock_timestamp() where id=p_id;
 else
  update public.contributions set deleted_at=clock_timestamp(),status='unpublished',updated_at=clock_timestamp() where id=p_id;
  insert into public.review_events(contribution_id,reviewer_id,from_status,to_status,notes)
   values(p_id,auth.uid(),previous,'unpublished','super_admin_deleted');
 end if;
 insert into private.post_deletion_events(actor_id,post_kind,post_id,previous_status) values(auth.uid(),p_kind,p_id,previous);
end; $$;
alter function private.guard_deleted_post() owner to postgres;
alter function public.delete_post(text,uuid) owner to postgres;
revoke all on function private.guard_deleted_post(),public.delete_post(text,uuid) from public,anon,authenticated;
grant execute on function public.delete_post(text,uuid) to authenticated;
commit;
