-- Manual application after 202612120005. No records are recategorized or deleted.
begin;
-- Preserve reviewed bodies and security attributes; tighten ONLY their public branches.
do $migration$
declare signature text; f record; body text; clause text:='c.status=''published''';
begin
 foreach signature in array array['public.published_archive(text,text,integer,uuid,boolean)',
 'public.published_contributions(integer)','public.resolve_published_image(uuid,uuid)','private.can_read_object(text,text)'] loop
  select * into f from pg_proc where oid=to_regprocedure(signature);
  if not found or pg_get_userbyid(f.proowner)<>'postgres' or not f.prosecdef
   or not coalesce('search_path=""'=any(f.proconfig),false) or position(clause in f.prosrc)=0 then
   raise exception 'Unverified public contribution helper: %',signature;
  end if;
  body:=replace(f.prosrc,clause,'(c.status=''published'' and c.contribution_type<>''correction'' and c.deleted_at is null)');
  execute replace(pg_get_functiondef(f.oid),f.prosrc,body);
  if exists(select 1 from pg_proc where oid=f.oid and (proowner<>f.proowner or proacl is distinct from f.proacl or prosecdef<>f.prosecdef or proconfig is distinct from f.proconfig)) then raise exception 'Helper security attributes changed'; end if;
 end loop;
end; $migration$;
-- Applies to every existing publisher/editor RPC and direct privileged writes.
-- Existing published correction records are untouched and excluded by projections above.
create function private.guard_private_correction() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.contribution_type='correction' and new.status='published' then raise exception 'correction_private'; end if;
 return new;
end; $$;
alter function private.guard_private_correction() owner to postgres;
revoke all on function private.guard_private_correction() from public,anon,authenticated;
create trigger protect_private_correction before insert or update on public.contributions
 for each row execute function private.guard_private_correction();
commit;
