-- Explicit admin-only publishing, including the admin's own submissions.
-- Does not change the normal moderation RPC, RLS, grants on tables, or data.
begin;
create function public.admin_publish_contribution(p_id uuid,p_notes text default '')
returns public.contributions language plpgsql security definer set search_path='' as $$
declare c public.contributions; previous text; notes text:=coalesce(p_notes,'');
begin
 if auth.uid() is null or not exists(
  select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'
 ) then raise exception 'forbidden'; end if;
 select * into c from public.contributions where id=p_id for update;
 if not found then raise exception 'forbidden'; end if;
 previous:=c.status;
 if previous not in ('submitted','under_review','approved') then
  raise exception 'invalid_transition';
 end if;
 if length(trim(c.title))=0 or length(trim(c.description))=0
    or length(trim(c.source_information))=0 or not c.good_faith then
  raise exception 'incomplete';
 end if;
 if exists(select 1 from public.contribution_media m where m.contribution_id=c.id)
    and not c.rights_confirmed then raise exception 'rights_required'; end if;
 if length(notes)>4000 then raise exception 'invalid_notes'; end if;
 update public.contributions set status='published',reviewer_notes=notes,
  published_at=now(),updated_at=now() where id=p_id returning * into c;
 insert into public.review_events(contribution_id,reviewer_id,from_status,to_status,notes,created_at)
 values(p_id,auth.uid(),previous,'published',notes,now());
 return c;
end; $$;
alter function public.admin_publish_contribution(uuid,text) owner to postgres;
revoke all on function public.admin_publish_contribution(uuid,text) from public,anon,authenticated;
grant execute on function public.admin_publish_contribution(uuid,text) to authenticated;
commit;
