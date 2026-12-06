-- Allow reviewed contributions to be published without a separate approval step.
-- Run the whole file in SQL Editor as postgres. No rows, policies or grants change.
begin;
do $migration$
declare
 expected_body text := $baseline$
declare c public.contributions; previous text;
begin
 if not private.is_reviewer() then raise exception 'forbidden'; end if;
 select * into c from public.contributions where id=p_id for update;
 if not found or c.user_id=auth.uid() then raise exception 'forbidden'; end if;
 previous:=c.status;
 if not ((previous='submitted' and p_status in ('under_review','needs_changes','rejected')) or
 (previous='under_review' and p_status in ('needs_changes','approved','rejected')) or
 (previous='approved' and p_status in ('published','needs_changes','rejected'))) then raise exception 'invalid_transition'; end if;
 if p_status in ('needs_changes','rejected') and length(trim(p_notes))=0 then raise exception 'notes_required'; end if;
 update public.contributions set status=p_status,reviewer_notes=p_notes,updated_at=now(),published_at=case when p_status='published' then now() else published_at end where id=p_id returning * into c;
 insert into public.review_events(contribution_id,reviewer_id,from_status,to_status,notes) values(p_id,auth.uid(),previous,p_status,p_notes);
 return c;
end; $baseline$;
 patched_body text;
 f record;
 definition text;
begin
 select p.* into f from pg_proc p where p.oid=to_regprocedure('public.review_contribution(uuid,text,text)');
 if not found then raise exception 'Missing review_contribution function'; end if;
 if pg_get_userbyid(f.proowner)<>'postgres' or not f.prosecdef
    or f.prorettype<>'public.contributions'::regtype
    or not coalesce('search_path=""'=any(f.proconfig),false) then
  raise exception 'Unexpected moderation function owner or security configuration';
 end if;
 if not has_function_privilege('authenticated',f.oid,'EXECUTE')
    or has_function_privilege('anon',f.oid,'EXECUTE')
    or exists(select 1 from aclexplode(coalesce(f.proacl,acldefault('f',f.proowner))) a
              where a.grantee=0 and a.privilege_type='EXECUTE') then
  raise exception 'Unexpected moderation execution permissions';
 end if;
 patched_body:=replace(expected_body,
  '(previous=''under_review'' and p_status in (''needs_changes'',''approved'',''rejected''))',
  '(previous=''under_review'' and p_status in (''needs_changes'',''approved'',''published'',''rejected''))');
 if patched_body=expected_body then raise exception 'Missing expected transition clause'; end if;
 if regexp_replace(f.prosrc,'[[:space:]]','','g')=regexp_replace(patched_body,'[[:space:]]','','g') then
  return; -- Already reconciled; do not touch the function.
 end if;
 if regexp_replace(f.prosrc,'[[:space:]]','','g')<>regexp_replace(expected_body,'[[:space:]]','','g') then
  raise exception 'Unverified moderation body; inspect hosted definition before reconciliation';
 end if;
 definition:=pg_get_functiondef(f.oid);
 execute replace(definition,f.prosrc,patched_body);
 if exists(select 1 from pg_proc p where p.oid=f.oid
           and (p.proowner<>f.proowner or p.proacl is distinct from f.proacl)) then
  raise exception 'Moderation owner or grants changed unexpectedly';
 end if;
end;
$migration$;
commit;
