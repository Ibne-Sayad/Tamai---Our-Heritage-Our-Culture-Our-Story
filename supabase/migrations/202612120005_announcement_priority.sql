-- Manual application after 202612120004. Existing records keep automatic ordering.
begin;
alter table public.announcements add column pin_order integer not null default 100
 check(pin_order between 1 and 100);

create function public.set_announcement_priority(p_id uuid,p_position integer,p_updated_at timestamptz)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','super_admin')) then raise exception 'forbidden'; end if;
 if p_position is null or p_position not between 0 and 100 then raise exception 'invalid_priority'; end if;
 select * into a from public.announcements where id=p_id for update;
 if not found or a.deleted_at is not null or a.status<>'published' or not private.announcement_is_public(a) then raise exception 'not_published'; end if;
 if a.updated_at is distinct from p_updated_at then raise exception 'stale_edit'; end if;
 -- Preserve configured future pin expiry; an expired pin must be explicitly rescheduled.
 if p_position>0 and a.pin_until is not null and a.pin_until<=now() then raise exception 'pin_expired'; end if;
 update public.announcements set is_pinned=p_position>0,
 pin_order=case when p_position=0 then 100 else p_position end,updated_at=clock_timestamp()
 where id=a.id returning * into a;
 -- Existing append-only announcement audit trigger records actor and before/after values.
 return a;
end; $$;
alter function public.set_announcement_priority(uuid,integer,timestamptz) owner to postgres;
revoke all on function public.set_announcement_priority(uuid,integer,timestamptz) from public,anon,authenticated;
grant execute on function public.set_announcement_priority(uuid,integer,timestamptz) to authenticated;

-- Change ordering only; preserve the complete public authorization, projection,
-- filtering and pagination implementation, as well as its owner and ACL.
do $migration$
declare f record; body text; clause text:='order by a.published_at desc,a.id desc';
begin
 select * into f from pg_proc where oid='public.announcement_feed(integer,uuid,integer,text,boolean,text)'::regprocedure;
 if pg_get_userbyid(f.proowner)<>'postgres' or not f.prosecdef
 or not coalesce('search_path=""'=any(f.proconfig),false)
 or position(clause in f.prosrc)=0 or position('private.announcement_is_public(a)' in f.prosrc)=0 then
  raise exception 'Unverified announcement feed';
 end if;
 body:=replace(f.prosrc,clause,'order by case when p_view=''latest'' then (a.is_pinned and (a.pin_until is null or a.pin_until>now())) else false end desc,
 case when p_view=''latest'' and a.is_pinned and (a.pin_until is null or a.pin_until>now()) then a.pin_order else 100 end asc,
 a.published_at desc,a.id desc');
 execute replace(pg_get_functiondef(f.oid),f.prosrc,body);
 if exists(select 1 from pg_proc where oid=f.oid and (proowner<>f.proowner or proacl is distinct from f.proacl or prosecdef<>f.prosecdef or proconfig is distinct from f.proconfig)) then raise exception 'Feed security attributes changed'; end if;
end; $migration$;
commit;
