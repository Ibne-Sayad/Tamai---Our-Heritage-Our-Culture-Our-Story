-- Manual application only, after 202612070005. Does not require deferred Phase 4/006.
begin;
-- Uploads remain private drafts; final text, validation, transition and audit commit together.
create function public.finalize_contribution(p_id uuid,p_data jsonb,p_publish boolean default false)
returns public.contributions language plpgsql security definer set search_path='' as $$
declare c public.contributions;
begin
 if auth.uid() is null or p_publish is null then raise exception 'forbidden'; end if;
 if p_publish and not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 c:=public.save_contribution(p_id,p_data,true);
 if p_publish then c:=public.admin_publish_contribution(c.id,''); end if;
 return c;
end; $$;
create function public.finalize_announcement(p_id uuid,p_data jsonb,p_publish boolean default false,p_updated_at timestamptz default null)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements;
begin
 if auth.uid() is null or p_publish is null then raise exception 'forbidden'; end if;
 if p_publish and not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 a:=public.save_announcement(p_id,p_data,true,p_updated_at);
 if p_publish then a:=public.review_announcement(a.id,'published',''); end if;
 return a;
end; $$;
-- Keep moderator self-review restrictions and existing permissions. Internal transitions
-- are transactional and remain in audit history, not separate user-facing tasks.
create function public.publish_reviewed_contribution(p_id uuid,p_notes text default '')
returns public.contributions language plpgsql security definer set search_path='' as $$
declare c public.contributions;
begin
 if not private.is_reviewer() then raise exception 'forbidden'; end if;
 if exists(select 1 from public.profiles where id=auth.uid() and role='admin') then return public.admin_publish_contribution(p_id,p_notes); end if;
 select * into c from public.contributions where id=p_id for update;
 if not found or c.user_id=auth.uid() then raise exception 'forbidden'; end if;
 if c.status='submitted' then c:=public.review_contribution(p_id,'under_review',''); end if;
 return public.review_contribution(p_id,'published',p_notes);
end; $$;
create function public.publish_reviewed_announcement(p_id uuid,p_notes text default '',p_data jsonb default null,p_updated_at timestamptz default null)
returns public.announcements language plpgsql security definer set search_path='' as $$
declare a public.announcements;
begin
 if not private.is_reviewer() then raise exception 'forbidden'; end if;
 select * into a from public.announcements where id=p_id for update;
 if not found then raise exception 'forbidden'; end if;
 if p_data is not null then a:=public.save_announcement(p_id,p_data,false,p_updated_at); end if;
 if not exists(select 1 from public.profiles where id=auth.uid() and role='admin') and a.status='submitted' then
  a:=public.review_announcement(p_id,'under_review','');
 end if;
 return public.review_announcement(p_id,'published',p_notes);
end; $$;

-- Contribution lifecycle was missing. Preserve first publication and all media/audits;
-- archived/unpublished contributions are private (public archive stays published-only).
alter table public.contributions drop constraint contributions_status_check;
alter table public.contributions add constraint contributions_status_check
 check(status in ('draft','submitted','under_review','needs_changes','approved','rejected','published','archived','unpublished'));
create function public.admin_contribution_lifecycle(p_id uuid,p_action text,p_reason text default '')
returns public.contributions language plpgsql security definer set search_path='' as $$
declare c public.contributions; previous text; notes text:=trim(coalesce(p_reason,''));
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'forbidden'; end if;
 select * into c from public.contributions where id=p_id for update;
 if not found then raise exception 'forbidden'; end if;
 previous:=c.status;
 if p_action is null or not ((p_action='archive' and previous='published') or
 (p_action='unpublish' and previous in ('published','archived')) or
 (p_action='republish' and previous in ('archived','unpublished'))) then raise exception 'invalid_transition'; end if;
 if length(notes)>4000 or (p_action='unpublish' and notes='') then raise exception 'notes_required'; end if;
 if p_action='republish' and (length(trim(c.title))=0 or length(trim(c.description))=0 or length(trim(c.source_information))=0 or not c.good_faith
 or (exists(select 1 from public.contribution_media where contribution_id=c.id) and not c.rights_confirmed)) then raise exception 'incomplete'; end if;
 update public.contributions set status=case p_action when 'archive' then 'archived' when 'unpublish' then 'unpublished' else 'published' end,
 reviewer_notes=notes,updated_at=clock_timestamp() where id=p_id returning * into c;
 insert into public.review_events(contribution_id,reviewer_id,from_status,to_status,notes)
 values(c.id,auth.uid(),previous,c.status,notes);
 return c;
end; $$;
-- Extend existing audited ADMIN-only editing, never owner/moderator write permissions.
-- Fail closed on unexpected security attributes or missing reviewed clauses.
do $patch$
declare signature text; f record; body text;
begin
 foreach signature in array array['private.admin_editable_object(text,text)','public.admin_edit_contribution(uuid,jsonb,timestamp with time zone)','public.admin_remove_media(uuid)'] loop
  select p.* into f from pg_proc p where oid=to_regprocedure(signature);
  if not found or pg_get_userbyid(f.proowner)<>'postgres' or not f.prosecdef
   or not coalesce('search_path=""'=any(f.proconfig),false) then raise exception 'Unverified admin helper: %',signature; end if;
  body:=replace(f.prosrc,'''submitted'',''under_review'',''approved''','''submitted'',''under_review'',''approved'',''published'',''archived'',''unpublished''');
  if body=f.prosrc then raise exception 'Unverified editable states: %',signature; end if;
  execute replace(pg_get_functiondef(f.oid),f.prosrc,body);
  if exists(select 1 from pg_proc where oid=f.oid and (proowner<>f.proowner or proacl is distinct from f.proacl)) then raise exception 'Helper ACL changed'; end if;
 end loop;
end; $patch$;

alter function public.finalize_contribution(uuid,jsonb,boolean) owner to postgres;
alter function public.finalize_announcement(uuid,jsonb,boolean,timestamptz) owner to postgres;
alter function public.publish_reviewed_contribution(uuid,text) owner to postgres;
alter function public.publish_reviewed_announcement(uuid,text,jsonb,timestamptz) owner to postgres;
alter function public.admin_contribution_lifecycle(uuid,text,text) owner to postgres;
revoke all on function public.finalize_contribution(uuid,jsonb,boolean),public.finalize_announcement(uuid,jsonb,boolean,timestamptz),public.publish_reviewed_contribution(uuid,text),public.publish_reviewed_announcement(uuid,text,jsonb,timestamptz),public.admin_contribution_lifecycle(uuid,text,text) from public,anon,authenticated;
grant execute on function public.finalize_contribution(uuid,jsonb,boolean),public.finalize_announcement(uuid,jsonb,boolean,timestamptz),public.publish_reviewed_contribution(uuid,text),public.publish_reviewed_announcement(uuid,text,jsonb,timestamptz),public.admin_contribution_lifecycle(uuid,text,text) to authenticated;
commit;
