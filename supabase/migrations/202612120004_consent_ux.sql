-- Apply manually after 202612120003. Optional prose is not proof of permission.
-- Preserve explicit consent, death-family authorization, ownership, role checks,
-- media checks, audit triggers, fixed search paths, function owners and grants.
begin;
do $migration$
declare signature text; f record; body text; clause text;
begin
 foreach signature in array array[
 'public.save_contribution(uuid,jsonb,boolean)',
 'public.admin_edit_contribution(uuid,jsonb,timestamp with time zone)',
 'public.admin_publish_contribution(uuid,text)',
 'public.admin_contribution_lifecycle(uuid,text,text)',
 'private.announcement_ready(public.announcements)'] loop
  select * into f from pg_proc where oid=to_regprocedure(signature);
  if not found or pg_get_userbyid(f.proowner)<>'postgres'
   or not coalesce('search_path=""'=any(f.proconfig),false)
   or (signature not like 'private.%' and not f.prosecdef) then
   raise exception 'Unverified consent helper: %',signature;
  end if;
  body:=f.prosrc;
  if signature='private.announcement_ready(public.announcements)' then
   clause:=' and length(trim(a.source_information))>0';
   if position(clause in body)=0 then raise exception 'Unexpected readiness body'; end if;
   body:=replace(body,clause,'');
   clause:='and length(trim(a.permission_basis))>0 ';
  elsif signature in ('public.save_contribution(uuid,jsonb,boolean)','public.admin_edit_contribution(uuid,jsonb,timestamp with time zone)') then
   clause:='or length(trim(coalesce(p_data->>''source_information'','''')))=0 ';
  else
   clause:='or length(trim(c.source_information))=0 ';
  end if;
  if position(clause in body)=0 then raise exception 'Unexpected required prose clause: %',signature; end if;
  body:=replace(body,clause,'');
  if signature='private.announcement_ready(public.announcements)' then
   clause:='(a.category<>''death'' or a.family_authorized)';
   if position(clause in body)=0 then raise exception 'Unexpected family authorization clause'; end if;
   body:=replace(body,clause,'(a.category<>''death'' or (a.family_authorized and length(trim(a.source_information))>0 and length(trim(a.permission_basis))>0))');
  end if;
  execute replace(pg_get_functiondef(f.oid),f.prosrc,body);
  if exists(select 1 from pg_proc where oid=f.oid and
   (proowner<>f.proowner or proacl is distinct from f.proacl or prosecdef<>f.prosecdef or proconfig is distinct from f.proconfig)) then
   raise exception 'Consent helper security attributes changed';
  end if;
 end loop;
end; $migration$;
commit;
